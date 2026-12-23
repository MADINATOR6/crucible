#!/usr/bin/env python3
"""Subprocess unittest suite for colab/jobs/synthetic_train.py."""

from __future__ import annotations

import json
import math
import os
import pathlib
import stat
import subprocess
import sys
import tempfile
import unittest

SCRIPT_PATH = pathlib.Path(__file__).resolve().parent / "synthetic_train.py"
SUBPROCESS_TIMEOUT_S = 60


def run_trainer(
    args: list[str], env: dict[str, str] | None = None
) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(SCRIPT_PATH), *args],
        capture_output=True,
        text=True,
        timeout=SUBPROCESS_TIMEOUT_S,
        check=False,
        env=env,
    )


class TestSyntheticTrain(unittest.TestCase):
    def assert_no_tmp_files(self, *dirs: pathlib.Path) -> None:
        leftovers: list[str] = []
        for directory in dirs:
            if directory.exists():
                leftovers.extend(str(p) for p in directory.rglob("*.tmp"))
        self.assertEqual(leftovers, [], f"Leftover .tmp files found: {leftovers}")

    def test_1_full_run_converges(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            ckpt_dir = root / "ckpt"
            out_dir = root / "out"

            proc = run_trainer(
                ["--checkpoint-dir", str(ckpt_dir), "--out", str(out_dir)]
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)

            result_path = out_dir / "result.json"
            ckpt_path = ckpt_dir / "ckpt.json"
            self.assertTrue(result_path.is_file())
            self.assertTrue(ckpt_path.is_file())

            result = json.loads(result_path.read_text(encoding="utf-8"))
            self.assertEqual(result["steps"], 400)
            self.assertLess(abs(result["w"] - 3.0), 0.05)
            self.assertLess(abs(result["b"] - 2.0), 0.05)
            self.assertIsNone(result["resumed_from_step"])
            self.assertEqual(result["checkpoints_written"], 8)
            self.assertIsInstance(result["final_loss"], float)
            self.assertIsInstance(result["runtime_seconds"], float)
            self.assertGreaterEqual(result["runtime_seconds"], 0.0)
            self.assertEqual(result["device"], "cpu")
            self.assertIn("accelerator", result)
            self.assertTrue(
                result["accelerator"] is None
                or (
                    isinstance(result["accelerator"], str)
                    and bool(result["accelerator"].strip())
                ),
                f"Unexpected accelerator value: {result['accelerator']!r}",
            )

            ckpt = json.loads(ckpt_path.read_text(encoding="utf-8"))
            self.assertEqual(ckpt["step"], 400)
            self.assertEqual(ckpt["w"], result["w"])
            self.assertEqual(ckpt["b"], result["b"])
            self.assertEqual(len(ckpt["sha256"]), 64)

            self.assert_no_tmp_files(ckpt_dir, out_dir)

    def test_2_fail_at_step_and_resume_bit_identical(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            ref_ckpt = root / "ref_ckpt"
            ref_out = root / "ref_out"
            res_ckpt = root / "res_ckpt"
            res_out = root / "res_out"

            ref_proc = run_trainer(
                ["--checkpoint-dir", str(ref_ckpt), "--out", str(ref_out)]
            )
            self.assertEqual(ref_proc.returncode, 0, msg=ref_proc.stderr)
            ref_result = json.loads((ref_out / "result.json").read_text(encoding="utf-8"))

            fail_proc = run_trainer(
                [
                    "--checkpoint-dir",
                    str(res_ckpt),
                    "--out",
                    str(res_out),
                    "--fail-at-step",
                    "130",
                ]
            )
            self.assertEqual(fail_proc.returncode, 75, msg=fail_proc.stderr)
            self.assertFalse((res_out / "result.json").exists())
            ckpt_mid = json.loads((res_ckpt / "ckpt.json").read_text(encoding="utf-8"))
            self.assertEqual(ckpt_mid["step"], 100)
            self.assert_no_tmp_files(res_ckpt, res_out)

            resume_proc = run_trainer(
                ["--checkpoint-dir", str(res_ckpt), "--out", str(res_out)]
            )
            self.assertEqual(resume_proc.returncode, 0, msg=resume_proc.stderr)
            resumed_result = json.loads(
                (res_out / "result.json").read_text(encoding="utf-8")
            )
            self.assertEqual(resumed_result["resumed_from_step"], 100)
            self.assertEqual(resumed_result["checkpoints_written"], 6)
            self.assertEqual(resumed_result["w"], ref_result["w"])
            self.assertEqual(resumed_result["b"], ref_result["b"])
            self.assertEqual(resumed_result["final_loss"], ref_result["final_loss"])
            self.assertEqual(resumed_result["device"], "cpu")
            self.assertIn("accelerator", resumed_result)

            self.assert_no_tmp_files(ref_ckpt, ref_out, res_ckpt, res_out)

    def test_3_corrupt_and_mismatched_checkpoints_exit_3_untouched(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)

            # 3a: Corrupt JSON checkpoint
            corrupt_ckpt = root / "corrupt_ckpt"
            corrupt_out = root / "corrupt_out"
            corrupt_ckpt.mkdir()
            corrupt_file = corrupt_ckpt / "ckpt.json"
            corrupt_bytes = b"{not valid json\n"
            corrupt_file.write_bytes(corrupt_bytes)

            proc = run_trainer(
                ["--checkpoint-dir", str(corrupt_ckpt), "--out", str(corrupt_out)]
            )
            self.assertEqual(proc.returncode, 3)
            self.assertEqual(len(proc.stderr.strip().splitlines()), 1)
            self.assertEqual(corrupt_file.read_bytes(), corrupt_bytes)
            self.assert_no_tmp_files(corrupt_ckpt, corrupt_out)

            # 3b: Tampered hash checkpoint
            tampered_ckpt = root / "tampered_ckpt"
            tampered_out = root / "tampered_out"
            init_proc = run_trainer(
                [
                    "--checkpoint-dir",
                    str(tampered_ckpt),
                    "--out",
                    str(tampered_out),
                    "--steps",
                    "50",
                ]
            )
            self.assertEqual(init_proc.returncode, 0, msg=init_proc.stderr)
            tampered_file = tampered_ckpt / "ckpt.json"
            data = json.loads(tampered_file.read_text(encoding="utf-8"))
            data["w"] = data["w"] + 1.0
            tampered_bytes = json.dumps(data).encode("utf-8")
            tampered_file.write_bytes(tampered_bytes)

            proc = run_trainer(
                [
                    "--checkpoint-dir",
                    str(tampered_ckpt),
                    "--out",
                    str(tampered_out),
                    "--steps",
                    "50",
                ]
            )
            self.assertEqual(proc.returncode, 3)
            self.assertEqual(len(proc.stderr.strip().splitlines()), 1)
            self.assertEqual(tampered_file.read_bytes(), tampered_bytes)
            self.assert_no_tmp_files(tampered_ckpt, tampered_out)

            # 3c: Checkpoint from another seed (plus lr and steps mismatches)
            seed_ckpt = root / "seed_ckpt"
            seed_out = root / "seed_out"
            seed_init = run_trainer(
                [
                    "--checkpoint-dir",
                    str(seed_ckpt),
                    "--out",
                    str(seed_out),
                    "--seed",
                    "99",
                    "--steps",
                    "50",
                ]
            )
            self.assertEqual(seed_init.returncode, 0, msg=seed_init.stderr)
            seed_file = seed_ckpt / "ckpt.json"
            seed_bytes = seed_file.read_bytes()

            for extra_args in (
                ["--seed", "7", "--steps", "50"],
                ["--seed", "99", "--steps", "50", "--lr", "0.01"],
                ["--seed", "99", "--steps", "100"],
            ):
                proc = run_trainer(
                    [
                        "--checkpoint-dir",
                        str(seed_ckpt),
                        "--out",
                        str(seed_out),
                        *extra_args,
                    ]
                )
                self.assertEqual(proc.returncode, 3, msg=f"args={extra_args}")
                self.assertEqual(len(proc.stderr.strip().splitlines()), 1)
                self.assertEqual(seed_file.read_bytes(), seed_bytes)
            self.assert_no_tmp_files(seed_ckpt, seed_out)

    def test_4_no_tmp_files_remain_across_scenarios(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            ckpt_dir = root / "ckpt"
            out_dir = root / "out"

            # Interrupted run, resumed run, and mismatched-seed error run in one tree
            p1 = run_trainer(
                [
                    "--checkpoint-dir",
                    str(ckpt_dir),
                    "--out",
                    str(out_dir),
                    "--steps",
                    "120",
                    "--checkpoint-every",
                    "50",
                    "--fail-at-step",
                    "75",
                ]
            )
            self.assertEqual(p1.returncode, 75)
            self.assert_no_tmp_files(root)

            p2 = run_trainer(
                [
                    "--checkpoint-dir",
                    str(ckpt_dir),
                    "--out",
                    str(out_dir),
                    "--steps",
                    "120",
                    "--checkpoint-every",
                    "50",
                ]
            )
            self.assertEqual(p2.returncode, 0, msg=p2.stderr)
            self.assert_no_tmp_files(root)

            p3 = run_trainer(
                [
                    "--checkpoint-dir",
                    str(ckpt_dir),
                    "--out",
                    str(out_dir),
                    "--steps",
                    "120",
                    "--seed",
                    "123",
                ]
            )
            self.assertEqual(p3.returncode, 3)
            self.assert_no_tmp_files(root)

    def test_5_bad_arguments_exit_2(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            ckpt_dir = str(root / "ckpt")
            out_dir = str(root / "out")

            bad_invocations = [
                [],
                ["--checkpoint-dir", ckpt_dir],
                ["--out", out_dir],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--unknown-flag"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--steps", "0"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--steps", "-10"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--steps", "abc"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--checkpoint-every", "0"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--lr", "0"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--lr", "-0.05"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--lr", "nan"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--fail-at-step", "0"],
            ]

            for args in bad_invocations:
                with self.subTest(args=args):
                    proc = run_trainer(args)
                    self.assertEqual(
                        proc.returncode,
                        2,
                        msg=f"Expected exit 2 for {args}, got {proc.returncode}: {proc.stderr}",
                    )
            self.assert_no_tmp_files(root)

    def test_6_malformed_checkpoint_edge_cases_exit_3_untouched(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            base_ckpt = root / "base_ckpt"
            base_out = root / "base_out"

            init_proc = run_trainer(
                [
                    "--checkpoint-dir",
                    str(base_ckpt),
                    "--out",
                    str(base_out),
                    "--steps",
                    "50",
                ]
            )
            self.assertEqual(init_proc.returncode, 0, msg=init_proc.stderr)
            valid_data = json.loads(
                (base_ckpt / "ckpt.json").read_text(encoding="utf-8")
            )

            non_ascii_sha = dict(valid_data, sha256="é" * 64)
            huge_w = dict(valid_data, w=10**400)
            huge_b = dict(valid_data, b=10**400)
            missing_field = {k: v for k, v in valid_data.items() if k != "b"}
            extra_field = dict(valid_data, extra="unexpected")

            # Raw JSON with duplicate key where the second value matches the valid sha256
            valid_json = json.dumps(valid_data)
            dup_key_json = '{"w": 999.0, ' + valid_json[1:]

            cases: list[tuple[str, bytes]] = [
                ("non_ascii_sha256", json.dumps(non_ascii_sha, ensure_ascii=False).encode("utf-8")),
                ("huge_int_w", json.dumps(huge_w).encode("utf-8")),
                ("huge_int_b", json.dumps(huge_b).encode("utf-8")),
                ("missing_field", json.dumps(missing_field).encode("utf-8")),
                ("extra_field", json.dumps(extra_field).encode("utf-8")),
                ("duplicate_key", dup_key_json.encode("utf-8")),
            ]

            for name, raw_bytes in cases:
                with self.subTest(case=name):
                    ckpt_dir = root / f"ckpt_{name}"
                    out_dir = root / f"out_{name}"
                    ckpt_dir.mkdir()
                    ckpt_file = ckpt_dir / "ckpt.json"
                    ckpt_file.write_bytes(raw_bytes)

                    proc = run_trainer(
                        [
                            "--checkpoint-dir",
                            str(ckpt_dir),
                            "--out",
                            str(out_dir),
                            "--steps",
                            "50",
                        ]
                    )
                    self.assertEqual(
                        proc.returncode,
                        3,
                        msg=f"case={name} rc={proc.returncode} stderr={proc.stderr!r}",
                    )
                    self.assertEqual(
                        len(proc.stderr.strip().splitlines()),
                        1,
                        msg=f"case={name} stderr={proc.stderr!r}",
                    )
                    self.assertEqual(ckpt_file.read_bytes(), raw_bytes)
                    self.assertFalse((out_dir / "result.json").exists())
                    self.assert_no_tmp_files(ckpt_dir, out_dir)

    def test_7_diverging_lr_exits_4_and_writes_nothing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)

            for name, extra_args in (
                ("non_finite_weights", ["--lr", "1e308", "--steps", "10", "--checkpoint-every", "1"]),
                ("non_finite_loss", ["--lr", "1e200", "--steps", "1", "--checkpoint-every", "1"]),
                (
                    "non_finite_loss_with_fail_at_step",
                    [
                        "--lr",
                        "1e200",
                        "--steps",
                        "1",
                        "--checkpoint-every",
                        "50",
                        "--fail-at-step",
                        "1",
                    ],
                ),
            ):
                with self.subTest(case=name):
                    ckpt_dir = root / f"ckpt_{name}"
                    out_dir = root / f"out_{name}"
                    proc = run_trainer(
                        [
                            "--checkpoint-dir",
                            str(ckpt_dir),
                            "--out",
                            str(out_dir),
                            *extra_args,
                        ]
                    )
                    self.assertEqual(proc.returncode, 4, msg=proc.stderr)
                    self.assertEqual(
                        proc.stderr.strip(),
                        "diverged: non-finite weights at step 1",
                    )
                    self.assertFalse((ckpt_dir / "ckpt.json").exists())
                    self.assertFalse((out_dir / "result.json").exists())
                    self.assert_no_tmp_files(ckpt_dir, out_dir)

    def test_8_device_is_cpu_and_accelerator_reports_nvidia_smi(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            fake_bin = root / "bin"
            fake_bin.mkdir()
            fake_nvidia_smi = fake_bin / "nvidia-smi"
            fake_nvidia_smi.write_text(
                "#!/bin/sh\necho 'Tesla T4'\n", encoding="utf-8"
            )
            fake_nvidia_smi.chmod(
                fake_nvidia_smi.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH
            )

            env_with_gpu = dict(os.environ)
            env_with_gpu["PATH"] = f"{fake_bin}{os.pathsep}{env_with_gpu.get('PATH', '')}"

            ckpt_gpu = root / "ckpt_gpu"
            out_gpu = root / "out_gpu"
            proc_gpu = run_trainer(
                [
                    "--checkpoint-dir",
                    str(ckpt_gpu),
                    "--out",
                    str(out_gpu),
                    "--steps",
                    "10",
                ],
                env=env_with_gpu,
            )
            self.assertEqual(proc_gpu.returncode, 0, msg=proc_gpu.stderr)
            res_gpu = json.loads((out_gpu / "result.json").read_text(encoding="utf-8"))
            self.assertEqual(res_gpu["device"], "cpu")
            self.assertEqual(res_gpu["accelerator"], "Tesla T4")

            # Without nvidia-smi on PATH, accelerator must be None (JSON null)
            empty_bin = root / "empty_bin"
            empty_bin.mkdir()
            env_no_gpu = dict(os.environ)
            env_no_gpu["PATH"] = str(empty_bin)

            ckpt_cpu = root / "ckpt_cpu"
            out_cpu = root / "out_cpu"
            proc_cpu = run_trainer(
                [
                    "--checkpoint-dir",
                    str(ckpt_cpu),
                    "--out",
                    str(out_cpu),
                    "--steps",
                    "10",
                ],
                env=env_no_gpu,
            )
            self.assertEqual(proc_cpu.returncode, 0, msg=proc_cpu.stderr)
            res_cpu = json.loads((out_cpu / "result.json").read_text(encoding="utf-8"))
            self.assertEqual(res_cpu["device"], "cpu")
            self.assertIsNone(res_cpu["accelerator"])

    def test_9_late_divergence_keeps_earlier_valid_checkpoint(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            ckpt_dir = root / "ckpt"
            out_dir = root / "out"

            proc = run_trainer(
                [
                    "--checkpoint-dir",
                    str(ckpt_dir),
                    "--out",
                    str(out_dir),
                    "--lr",
                    "10",
                    "--steps",
                    "200",
                    "--checkpoint-every",
                    "50",
                ]
            )
            self.assertEqual(proc.returncode, 4, msg=proc.stderr)
            self.assertEqual(
                proc.stderr.strip(),
                "diverged: non-finite weights at step 120",
            )
            ckpt_path = ckpt_dir / "ckpt.json"
            self.assertTrue(ckpt_path.is_file())
            ckpt = json.loads(ckpt_path.read_text(encoding="utf-8"))
            self.assertEqual(ckpt["step"], 100)
            self.assertTrue(math.isfinite(ckpt["w"]))
            self.assertTrue(math.isfinite(ckpt["b"]))
            self.assertTrue(math.isfinite(ckpt["lr"]))
            self.assertFalse((out_dir / "result.json").exists())
            self.assert_no_tmp_files(ckpt_dir, out_dir)


if __name__ == "__main__":
    unittest.main()
