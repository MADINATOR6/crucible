#!/usr/bin/env python3
"""Unit tests for colab/jobs/counter_job.py."""

import hashlib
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
    )


def read_json(path: str) -> dict:
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def read_bytes(path: str) -> bytes:
    with open(path, "rb") as fh:
        return fh.read()


class CounterJobTests(unittest.TestCase):
    def test_uninterrupted_run_defaults(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")

            proc = run_job("--checkpoint-dir", ckpt_dir, "--out", out_dir)
            self.assertEqual(proc.returncode, 0, proc.stderr)
            self.assertEqual(proc.stderr, "")

            ckpt_path = os.path.join(ckpt_dir, "ckpt.json")
            result_path = os.path.join(out_dir, "result.json")
            self.assertTrue(os.path.isfile(ckpt_path))
            self.assertTrue(os.path.isfile(result_path))

            # No leftover temp files.
            self.assertEqual(os.listdir(ckpt_dir), ["ckpt.json"])
            self.assertEqual(os.listdir(out_dir), ["result.json"])

            ckpt = read_json(ckpt_path)
            self.assertEqual(ckpt["step"], 100)
            self.assertEqual(ckpt["steps"], 100)
            self.assertEqual(ckpt["rate"], 0.5)
            self.assertEqual(ckpt["total"], 2525.0)
            self.assertEqual(len(ckpt["sha256"]), 64)

            result = read_json(result_path)
            self.assertEqual(
                result,
                {
                    "step": 100,
                    "total": 2525.0,
                    "resumed_from_step": 0,
                },
            )

    def test_fail_and_resume_exact_float_match(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            # Uninterrupted reference run with non-dyadic float rate.
            ref_ckpt = os.path.join(tmp, "ref_ckpt")
            ref_out = os.path.join(tmp, "ref_out")
            ref_proc = run_job(
                "--checkpoint-dir",
                ref_ckpt,
                "--out",
                ref_out,
                "--steps",
                "50",
                "--rate",
                "0.3",
                "--checkpoint-every",
                "7",
            )
            self.assertEqual(ref_proc.returncode, 0, ref_proc.stderr)
            expected_total = read_json(os.path.join(ref_out, "result.json"))["total"]

            # Interrupted run: fail between checkpoints, then on a checkpoint, then finish.
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            ckpt_path = os.path.join(ckpt_dir, "ckpt.json")
            result_path = os.path.join(out_dir, "result.json")

            p1 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "50",
                "--rate",
                "0.3",
                "--checkpoint-every",
                "7",
                "--fail-at-step",
                "25",
            )
            self.assertEqual(p1.returncode, 75, p1.stderr)
            self.assertFalse(os.path.exists(result_path))
            self.assertEqual(read_json(ckpt_path)["step"], 21)

            p2 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "50",
                "--rate",
                "0.3",
                "--checkpoint-every",
                "7",
                "--fail-at-step",
                "42",
            )
            self.assertEqual(p2.returncode, 75, p2.stderr)
            self.assertFalse(os.path.exists(result_path))
            self.assertEqual(read_json(ckpt_path)["step"], 42)

            p3 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "50",
                "--rate",
                "0.3",
                "--checkpoint-every",
                "7",
            )
            self.assertEqual(p3.returncode, 0, p3.stderr)
            result = read_json(result_path)
            self.assertEqual(result["step"], 50)
            self.assertEqual(result["resumed_from_step"], 42)
            self.assertEqual(result["total"], expected_total)

    def test_resume_from_final_step_checkpoint(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")

            p1 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "10",
                "--rate",
                "1.5",
                "--checkpoint-every",
                "4",
                "--fail-at-step",
                "10",
            )
            self.assertEqual(p1.returncode, 75)
            self.assertFalse(os.path.exists(os.path.join(out_dir, "result.json")))
            self.assertEqual(read_json(os.path.join(ckpt_dir, "ckpt.json"))["step"], 10)

            p2 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "10",
                "--rate",
                "1.5",
                "--checkpoint-every",
                "4",
            )
            self.assertEqual(p2.returncode, 0, p2.stderr)
            result = read_json(os.path.join(out_dir, "result.json"))
            self.assertEqual(result["step"], 10)
            self.assertEqual(result["resumed_from_step"], 10)
            self.assertEqual(result["total"], 82.5)

    def test_bad_arguments_exit_2(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            bad_invocations = [
                ("--out", out_dir),
                ("--checkpoint-dir", ckpt_dir),
                ("--checkpoint-dir", ckpt_dir, "--out", out_dir, "--steps", "0"),
                ("--checkpoint-dir", ckpt_dir, "--out", out_dir, "--steps", "-5"),
                ("--checkpoint-dir", ckpt_dir, "--out", out_dir, "--checkpoint-every", "0"),
                ("--checkpoint-dir", ckpt_dir, "--out", out_dir, "--fail-at-step", "0"),
                ("--checkpoint-dir", ckpt_dir, "--out", out_dir, "--rate", "not-a-float"),
            ]
            for args in bad_invocations:
                with self.subTest(args=args):
                    proc = run_job(*args)
                    self.assertEqual(proc.returncode, 2)

    def test_corrupt_checkpoint_exit_3_and_untouched(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            os.makedirs(ckpt_dir)
            ckpt_path = os.path.join(ckpt_dir, "ckpt.json")
            result_path = os.path.join(out_dir, "result.json")

            # 1. Invalid JSON
            raw_invalid = b"{not valid json\n"
            with open(ckpt_path, "wb") as fh:
                fh.write(raw_invalid)
            p1 = run_job("--checkpoint-dir", ckpt_dir, "--out", out_dir)
            self.assertEqual(p1.returncode, 3)
            self.assertEqual(len(p1.stderr.strip().splitlines()), 1)
            self.assertEqual(read_bytes(ckpt_path), raw_invalid)
            self.assertFalse(os.path.exists(result_path))

            # 2. Tampered total (bad sha256)
            valid_body = {"step": 10, "total": 27.5, "steps": 100, "rate": 0.5}
            digest = hashlib.sha256(
                json.dumps(valid_body, sort_keys=True, separators=(",", ":")).encode("utf-8")
            ).hexdigest()
            tampered = dict(valid_body, total=999.0, sha256=digest)
            raw_tampered = (json.dumps(tampered) + "\n").encode("utf-8")
            with open(ckpt_path, "wb") as fh:
                fh.write(raw_tampered)
            p2 = run_job("--checkpoint-dir", ckpt_dir, "--out", out_dir)
            self.assertEqual(p2.returncode, 3)
            self.assertEqual(len(p2.stderr.strip().splitlines()), 1)
            self.assertEqual(read_bytes(ckpt_path), raw_tampered)
            self.assertFalse(os.path.exists(result_path))

            # 3. Non-finite JSON constant (Infinity)
            raw_inf = b'{"step": 10, "total": Infinity, "steps": 100, "rate": 0.5, "sha256": "0"}\n'
            with open(ckpt_path, "wb") as fh:
                fh.write(raw_inf)
            p3 = run_job("--checkpoint-dir", ckpt_dir, "--out", out_dir)
            self.assertEqual(p3.returncode, 3)
            self.assertEqual(len(p3.stderr.strip().splitlines()), 1)
            self.assertEqual(read_bytes(ckpt_path), raw_inf)
            self.assertFalse(os.path.exists(result_path))

    def test_mismatched_checkpoint_exit_3_and_untouched(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            ckpt_path = os.path.join(ckpt_dir, "ckpt.json")
            result_path = os.path.join(out_dir, "result.json")

            p1 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "20",
                "--rate",
                "0.5",
                "--checkpoint-every",
                "5",
                "--fail-at-step",
                "7",
            )
            self.assertEqual(p1.returncode, 75)
            before = read_bytes(ckpt_path)

            # Different --steps
            p2 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "30",
                "--rate",
                "0.5",
            )
            self.assertEqual(p2.returncode, 3)
            self.assertEqual(len(p2.stderr.strip().splitlines()), 1)
            self.assertEqual(read_bytes(ckpt_path), before)
            self.assertFalse(os.path.exists(result_path))

            # Different --rate
            p3 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "20",
                "--rate",
                "0.25",
            )
            self.assertEqual(p3.returncode, 3)
            self.assertEqual(len(p3.stderr.strip().splitlines()), 1)
            self.assertEqual(read_bytes(ckpt_path), before)
            self.assertFalse(os.path.exists(result_path))

    def test_non_finite_total_exit_4_nothing_written(self) -> None:
        for rate in ("1e308", "inf", "nan"):
            with self.subTest(rate=rate):
                with tempfile.TemporaryDirectory() as tmp:
                    ckpt_dir = os.path.join(tmp, "ckpt")
                    out_dir = os.path.join(tmp, "out")
                    proc = run_job(
                        "--checkpoint-dir",
                        ckpt_dir,
                        "--out",
                        out_dir,
                        "--steps",
                        "10",
                        "--rate",
                        rate,
                        "--checkpoint-every",
                        "10",
                    )
                    self.assertEqual(proc.returncode, 4)
                    self.assertEqual(len(proc.stderr.strip().splitlines()), 1)
                    self.assertFalse(os.path.exists(os.path.join(ckpt_dir, "ckpt.json")))
                    self.assertFalse(os.path.exists(os.path.join(out_dir, "result.json")))

    def test_non_finite_after_checkpoint_preserves_last_checkpoint(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            ckpt_dir = os.path.join(tmp, "ckpt")
            out_dir = os.path.join(tmp, "out")
            ckpt_path = os.path.join(ckpt_dir, "ckpt.json")
            result_path = os.path.join(out_dir, "result.json")

            # Step 1 is finite (1e308); fail right after step 1 so ckpt.json is written.
            p1 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "5",
                "--rate",
                "1e308",
                "--checkpoint-every",
                "1",
                "--fail-at-step",
                "1",
            )
            self.assertEqual(p1.returncode, 75)
            before = read_bytes(ckpt_path)

            # Resume: step 2 overflows to inf; exit 4 and leave ckpt.json untouched.
            p2 = run_job(
                "--checkpoint-dir",
                ckpt_dir,
                "--out",
                out_dir,
                "--steps",
                "5",
                "--rate",
                "1e308",
                "--checkpoint-every",
                "1",
            )
            self.assertEqual(p2.returncode, 4)
            self.assertEqual(len(p2.stderr.strip().splitlines()), 1)
            self.assertEqual(read_bytes(ckpt_path), before)
            self.assertFalse(os.path.exists(result_path))


if __name__ == "__main__":
    unittest.main()
