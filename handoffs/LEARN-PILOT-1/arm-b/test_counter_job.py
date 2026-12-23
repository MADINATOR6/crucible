#!/usr/bin/env python3
"""Unit tests for colab/jobs/counter_job.py."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import unittest

SCRIPT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "counter_job.py")


def run_job(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, "-B", SCRIPT_PATH, *args],
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )


class TestCounterJob(unittest.TestCase):
    def test_uninterrupted_run_defaults(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            proc = run_job("--checkpoint-dir", ckpt_dir, "--out", out_dir)
            self.assertEqual(proc.returncode, 0, proc.stderr)
            self.assertEqual(proc.stderr, "")

            with open(os.path.join(out_dir, "result.json"), "r", encoding="utf-8") as fh:
                result = json.load(fh)
            expected_total = 0.0
            for i in range(1, 101):
                expected_total += 0.5 * i
            self.assertEqual(result, {"step": 100, "total": expected_total, "resumed_from_step": 0})

            with open(os.path.join(ckpt_dir, "ckpt.json"), "r", encoding="utf-8") as fh:
                ckpt = json.load(fh)
            self.assertEqual(ckpt["step"], 100)
            self.assertEqual(ckpt["total"], expected_total)
            self.assertEqual(ckpt["steps"], 100)
            self.assertEqual(ckpt["rate"], 0.5)
            self.assertIsInstance(ckpt["sha256"], str)
            self.assertEqual(len(ckpt["sha256"]), 64)

            # No temporary files left behind.
            self.assertEqual(os.listdir(ckpt_dir), ["ckpt.json"])
            self.assertEqual(os.listdir(out_dir), ["result.json"])

    def test_disconnect_and_resume_exact_float_match(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            base_ckpt = os.path.join(tmp, "base_ckpt")
            base_out = os.path.join(tmp, "base_out")
            p_base = run_job(
                "--checkpoint-dir", base_ckpt,
                "--out", base_out,
                "--steps", "37",
                "--rate", "0.1",
                "--checkpoint-every", "7",
            )
            self.assertEqual(p_base.returncode, 0, p_base.stderr)
            with open(os.path.join(base_out, "result.json"), "r", encoding="utf-8") as fh:
                base_result = json.load(fh)

            res_ckpt = os.path.join(tmp, "res_ckpt")
            res_out = os.path.join(tmp, "res_out")
            p_fail = run_job(
                "--checkpoint-dir", res_ckpt,
                "--out", res_out,
                "--steps", "37",
                "--rate", "0.1",
                "--checkpoint-every", "7",
                "--fail-at-step", "19",
            )
            self.assertEqual(p_fail.returncode, 75, p_fail.stderr)
            self.assertFalse(os.path.exists(os.path.join(res_out, "result.json")))
            with open(os.path.join(res_ckpt, "ckpt.json"), "r", encoding="utf-8") as fh:
                mid_ckpt = json.load(fh)
            self.assertEqual(mid_ckpt["step"], 14)

            p_resume = run_job(
                "--checkpoint-dir", res_ckpt,
                "--out", res_out,
                "--steps", "37",
                "--rate", "0.1",
                "--checkpoint-every", "7",
            )
            self.assertEqual(p_resume.returncode, 0, p_resume.stderr)
            with open(os.path.join(res_out, "result.json"), "r", encoding="utf-8") as fh:
                res_result = json.load(fh)

            self.assertEqual(res_result["step"], 37)
            self.assertEqual(res_result["resumed_from_step"], 14)
            self.assertEqual(res_result["total"], base_result["total"])

    def test_multiple_disconnects_and_boundary_resume(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            base_out = os.path.join(tmp, "base_out")
            p_base = run_job(
                "--checkpoint-dir", os.path.join(tmp, "base_ckpt"),
                "--out", base_out,
                "--steps", "30",
                "--rate", "0.3",
                "--checkpoint-every", "10",
            )
            self.assertEqual(p_base.returncode, 0, p_base.stderr)
            with open(os.path.join(base_out, "result.json"), "r", encoding="utf-8") as fh:
                base_total = json.load(fh)["total"]

            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            p1 = run_job(
                "--checkpoint-dir", ckpt_dir,
                "--out", out_dir,
                "--steps", "30",
                "--rate", "0.3",
                "--checkpoint-every", "10",
                "--fail-at-step", "10",
            )
            self.assertEqual(p1.returncode, 75)

            p2 = run_job(
                "--checkpoint-dir", ckpt_dir,
                "--out", out_dir,
                "--steps", "30",
                "--rate", "0.3",
                "--checkpoint-every", "10",
                "--fail-at-step", "23",
            )
            self.assertEqual(p2.returncode, 75)

            p3 = run_job(
                "--checkpoint-dir", ckpt_dir,
                "--out", out_dir,
                "--steps", "30",
                "--rate", "0.3",
                "--checkpoint-every", "10",
            )
            self.assertEqual(p3.returncode, 0, p3.stderr)
            with open(os.path.join(out_dir, "result.json"), "r", encoding="utf-8") as fh:
                res = json.load(fh)
            self.assertEqual(res["resumed_from_step"], 20)
            self.assertEqual(res["total"], base_total)

    def test_disconnect_at_final_step(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            p1 = run_job(
                "--checkpoint-dir", ckpt_dir,
                "--out", out_dir,
                "--steps", "10",
                "--rate", "0.5",
                "--checkpoint-every", "5",
                "--fail-at-step", "10",
            )
            self.assertEqual(p1.returncode, 75)
            self.assertFalse(os.path.exists(os.path.join(out_dir, "result.json")))

            p2 = run_job(
                "--checkpoint-dir", ckpt_dir,
                "--out", out_dir,
                "--steps", "10",
                "--rate", "0.5",
                "--checkpoint-every", "5",
            )
            self.assertEqual(p2.returncode, 0, p2.stderr)
            with open(os.path.join(out_dir, "result.json"), "r", encoding="utf-8") as fh:
                res = json.load(fh)
            self.assertEqual(res, {"step": 10, "total": 27.5, "resumed_from_step": 10})

    def test_bad_arguments_exit_2(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            not_a_dir = os.path.join(tmp, "file.txt")
            with open(not_a_dir, "w", encoding="utf-8") as fh:
                fh.write("x")

            cases = [
                [],
                ["--checkpoint-dir", ckpt_dir],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--steps", "0"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--steps", "-3"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--checkpoint-every", "0"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--fail-at-step", "0"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--rate", "nan"],
                ["--checkpoint-dir", ckpt_dir, "--out", out_dir, "--rate", "inf"],
                ["--checkpoint-dir", not_a_dir, "--out", out_dir],
                ["--checkpoint-dir", ckpt_dir, "--out", not_a_dir],
            ]
            for argv in cases:
                with self.subTest(argv=argv):
                    proc = run_job(*argv)
                    self.assertEqual(proc.returncode, 2, f"argv={argv} stderr={proc.stderr}")

    def test_corrupt_and_mismatched_checkpoints_exit_3_untouched(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            # Generate a valid checkpoint first as a template.
            seed_ckpt_dir = os.path.join(tmp, "seed_ckpt")
            seed_out_dir = os.path.join(tmp, "seed_out")
            p_seed = run_job(
                "--checkpoint-dir", seed_ckpt_dir,
                "--out", seed_out_dir,
                "--steps", "20",
                "--rate", "0.5",
                "--checkpoint-every", "10",
                "--fail-at-step", "10",
            )
            self.assertEqual(p_seed.returncode, 75)
            with open(os.path.join(seed_ckpt_dir, "ckpt.json"), "r", encoding="utf-8") as fh:
                valid = json.load(fh)

            big_400 = "9" * 400
            big_5000 = "9" * 5000
            valid_sha = valid["sha256"]

            corrupt_payloads: dict[str, bytes] = {
                "malformed_json": b"{not valid json",
                "root_list": b"[1, 2, 3]",
                "missing_key": json.dumps(
                    {"step": 10, "total": valid["total"], "steps": 20, "rate": 0.5}
                ).encode("utf-8"),
                "unknown_key": json.dumps({**valid, "extra": 1}).encode("utf-8"),
                "duplicate_key": (
                    f'{{"step": 10, "step": 10, "total": {valid["total"]}, '
                    f'"steps": 20, "rate": 0.5, "sha256": "{valid_sha}"}}'
                ).encode("utf-8"),
                "bool_step": json.dumps({**valid, "step": True}).encode("utf-8"),
                "int_total": json.dumps({**valid, "total": 27}).encode("utf-8"),
                "str_rate": json.dumps({**valid, "rate": "0.5"}).encode("utf-8"),
                "400_digit_total": (
                    f'{{"step": 10, "total": {big_400}, "steps": 20, "rate": 0.5, "sha256": "{valid_sha}"}}'
                ).encode("utf-8"),
                "400_digit_step": (
                    f'{{"step": {big_400}, "total": {valid["total"]}, "steps": 20, "rate": 0.5, "sha256": "{valid_sha}"}}'
                ).encode("utf-8"),
                "5000_digit_total": (
                    f'{{"step": 10, "total": {big_5000}, "steps": 20, "rate": 0.5, "sha256": "{valid_sha}"}}'
                ).encode("utf-8"),
                "float_overflow_1e400": (
                    f'{{"step": 10, "total": 1e400, "steps": 20, "rate": 0.5, "sha256": "{valid_sha}"}}'
                ).encode("utf-8"),
                "json_nan": (
                    f'{{"step": 10, "total": NaN, "steps": 20, "rate": 0.5, "sha256": "{valid_sha}"}}'
                ).encode("utf-8"),
                "wrong_sha256": json.dumps({**valid, "sha256": "0" * 64}).encode("utf-8"),
                "uppercase_sha256": json.dumps({**valid, "sha256": valid_sha.upper()}).encode("utf-8"),
                "non_ascii_sha256": json.dumps({**valid, "sha256": "а" * 64}, ensure_ascii=False).encode("utf-8"),
                "step_zero": json.dumps({**valid, "step": 0}).encode("utf-8"),
                "step_above_steps": json.dumps({**valid, "step": 21}).encode("utf-8"),
                "invalid_utf8": b"\xff\xfe\x00\x01",
            }

            for name, raw_bytes in corrupt_payloads.items():
                with self.subTest(case=name):
                    case_ckpt_dir = os.path.join(tmp, f"ckpt_{name}")
                    case_out_dir = os.path.join(tmp, f"out_{name}")
                    os.makedirs(case_ckpt_dir, exist_ok=True)
                    ckpt_file = os.path.join(case_ckpt_dir, "ckpt.json")
                    with open(ckpt_file, "wb") as fh:
                        fh.write(raw_bytes)

                    proc = run_job(
                        "--checkpoint-dir", case_ckpt_dir,
                        "--out", case_out_dir,
                        "--steps", "20",
                        "--rate", "0.5",
                        "--checkpoint-every", "10",
                    )
                    self.assertEqual(proc.returncode, 3, f"{name}: stderr={proc.stderr!r}")
                    lines = proc.stderr.splitlines()
                    self.assertEqual(len(lines), 1, f"{name}: expected 1 stderr line, got {lines!r}")
                    self.assertNotIn("Traceback", proc.stderr)
                    self.assertFalse(os.path.exists(os.path.join(case_out_dir, "result.json")))
                    with open(ckpt_file, "rb") as fh:
                        self.assertEqual(fh.read(), raw_bytes, f"{name}: checkpoint was modified")

            # Mismatched arguments against a valid checkpoint.
            for name, extra in [
                ("mismatched_steps", ["--steps", "25", "--rate", "0.5"]),
                ("mismatched_rate", ["--steps", "20", "--rate", "0.25"]),
            ]:
                with self.subTest(case=name):
                    with open(os.path.join(seed_ckpt_dir, "ckpt.json"), "rb") as fh:
                        before = fh.read()
                    mismatch_out = os.path.join(tmp, f"out_{name}")
                    proc = run_job(
                        "--checkpoint-dir", seed_ckpt_dir,
                        "--out", mismatch_out,
                        *extra,
                    )
                    self.assertEqual(proc.returncode, 3, proc.stderr)
                    self.assertEqual(len(proc.stderr.splitlines()), 1)
                    self.assertNotIn("Traceback", proc.stderr)
                    self.assertFalse(os.path.exists(os.path.join(mismatch_out, "result.json")))
                    with open(os.path.join(seed_ckpt_dir, "ckpt.json"), "rb") as fh:
                        self.assertEqual(fh.read(), before)

    def test_non_finite_total_exit_4_writes_nothing_new(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            # Divergence before any checkpoint is written.
            ckpt_dir = os.path.join(tmp, "ckpt_none")
            out_dir = os.path.join(tmp, "out_none")
            proc = run_job(
                "--checkpoint-dir", ckpt_dir,
                "--out", out_dir,
                "--steps", "5",
                "--rate", "1e308",
                "--checkpoint-every", "5",
            )
            self.assertEqual(proc.returncode, 4, proc.stderr)
            self.assertEqual(len(proc.stderr.splitlines()), 1)
            self.assertNotIn("Traceback", proc.stderr)
            self.assertFalse(os.path.exists(os.path.join(ckpt_dir, "ckpt.json")))
            self.assertFalse(os.path.exists(os.path.join(out_dir, "result.json")))

            # Divergence after step-1 checkpoint: step-1 checkpoint stays untouched, no result.json.
            ckpt_dir2 = os.path.join(tmp, "ckpt_after_1")
            out_dir2 = os.path.join(tmp, "out_after_1")
            proc2 = run_job(
                "--checkpoint-dir", ckpt_dir2,
                "--out", out_dir2,
                "--steps", "5",
                "--rate", "1e308",
                "--checkpoint-every", "1",
            )
            self.assertEqual(proc2.returncode, 4, proc2.stderr)
            self.assertEqual(len(proc2.stderr.splitlines()), 1)
            self.assertFalse(os.path.exists(os.path.join(out_dir2, "result.json")))
            with open(os.path.join(ckpt_dir2, "ckpt.json"), "r", encoding="utf-8") as fh:
                ckpt_after = json.load(fh)
            self.assertEqual(ckpt_after["step"], 1)
            self.assertEqual(ckpt_after["total"], 1e308)

    def test_divergence_at_fail_at_step_exits_4_not_75(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            proc = run_job(
                "--checkpoint-dir", ckpt_dir,
                "--out", out_dir,
                "--steps", "5",
                "--rate", "1e308",
                "--checkpoint-every", "5",
                "--fail-at-step", "2",
            )
            self.assertEqual(proc.returncode, 4, proc.stderr)
            self.assertEqual(len(proc.stderr.splitlines()), 1)
            self.assertNotIn("Traceback", proc.stderr)
            self.assertFalse(os.path.exists(os.path.join(ckpt_dir, "ckpt.json")))
            self.assertFalse(os.path.exists(os.path.join(out_dir, "result.json")))


if __name__ == "__main__":
    unittest.main()
