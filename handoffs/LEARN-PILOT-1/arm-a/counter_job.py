#!/usr/bin/env python3
"""Resumable counter job with atomic SHA-256-verified checkpoints."""

import argparse
import hashlib
import hmac
import json
import math
import os
import sys
import tempfile
from typing import Any


EXIT_OK = 0
EXIT_BAD_ARGS = 2
EXIT_BAD_CHECKPOINT = 3
EXIT_NON_FINITE = 4
EXIT_DISCONNECT = 75

CKPT_FILENAME = "ckpt.json"
RESULT_FILENAME = "result.json"
CKPT_FIELDS = ("step", "total", "steps", "rate")


class CheckpointError(Exception):
    """Raised when a checkpoint file is corrupt or mismatched."""


def _reject_non_finite(constant: str) -> Any:
    raise ValueError(f"non-finite JSON constant: {constant}")


def compute_checkpoint_sha256(step: int, total: float, steps: int, rate: float) -> str:
    body = {
        "step": step,
        "total": total,
        "steps": steps,
        "rate": rate,
    }
    canonical = json.dumps(
        body, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode("utf-8")
    return hashlib.sha256(canonical).hexdigest()


def atomic_write_json(path: str, payload: dict[str, Any]) -> None:
    directory = os.path.dirname(os.path.abspath(path))
    os.makedirs(directory, exist_ok=True)
    serialized = json.dumps(payload, indent=2, sort_keys=True, allow_nan=False) + "\n"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=directory,
            prefix=f".{os.path.basename(path)}.",
            suffix=".tmp",
            delete=False,
        ) as tmp:
            tmp_path = tmp.name
            tmp.write(serialized)
            tmp.flush()
            os.fsync(tmp.fileno())
        os.replace(tmp_path, path)
        tmp_path = None
    finally:
        if tmp_path is not None:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass


def load_and_verify_checkpoint(
    path: str, expected_steps: int, expected_rate: float
) -> tuple[int, float]:
    try:
        with open(path, "r", encoding="utf-8") as fh:
            raw = fh.read()
    except OSError as exc:
        raise CheckpointError(f"cannot read checkpoint: {exc.strerror or exc}") from exc
    except UnicodeDecodeError as exc:
        raise CheckpointError("checkpoint is not valid UTF-8") from exc

    try:
        data = json.loads(raw, parse_constant=_reject_non_finite)
    except (json.JSONDecodeError, ValueError) as exc:
        raise CheckpointError(f"invalid checkpoint JSON: {exc}") from exc

    if not isinstance(data, dict):
        raise CheckpointError("checkpoint JSON must be an object")

    expected_keys = set(CKPT_FIELDS) | {"sha256"}
    if set(data.keys()) != expected_keys:
        raise CheckpointError("checkpoint has missing or unexpected fields")

    step = data["step"]
    total = data["total"]
    steps = data["steps"]
    rate = data["rate"]
    digest = data["sha256"]

    if isinstance(step, bool) or not isinstance(step, int):
        raise CheckpointError("checkpoint field 'step' must be an integer")
    if isinstance(steps, bool) or not isinstance(steps, int):
        raise CheckpointError("checkpoint field 'steps' must be an integer")
    if isinstance(total, bool) or not isinstance(total, (int, float)):
        raise CheckpointError("checkpoint field 'total' must be a number")
    if isinstance(rate, bool) or not isinstance(rate, (int, float)):
        raise CheckpointError("checkpoint field 'rate' must be a number")
    if not isinstance(digest, str):
        raise CheckpointError("checkpoint field 'sha256' must be a string")

    if not math.isfinite(total) or not math.isfinite(rate):
        raise CheckpointError("checkpoint contains non-finite numbers")

    expected_digest = compute_checkpoint_sha256(step, total, steps, rate)
    if not hmac.compare_digest(digest, expected_digest):
        raise CheckpointError("checkpoint sha256 mismatch")

    if steps < 1 or step < 0 or step > steps:
        raise CheckpointError("checkpoint step range is invalid")

    if steps != expected_steps or float(rate) != expected_rate:
        raise CheckpointError(
            f"checkpoint arguments (steps={steps}, rate={rate}) do not match "
            f"requested (steps={expected_steps}, rate={expected_rate})"
        )

    return step, float(total)


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Resumable counter job.")
    parser.add_argument(
        "--checkpoint-dir",
        required=True,
        help="Directory for ckpt.json.",
    )
    parser.add_argument(
        "--out",
        required=True,
        help="Directory for result.json.",
    )
    parser.add_argument(
        "--steps",
        type=int,
        default=100,
        help="Total number of steps (default: 100).",
    )
    parser.add_argument(
        "--rate",
        type=float,
        default=0.5,
        help="Multiplier per step (default: 0.5).",
    )
    parser.add_argument(
        "--checkpoint-every",
        type=int,
        default=10,
        help="Checkpoint cadence in steps (default: 10).",
    )
    parser.add_argument(
        "--fail-at-step",
        type=int,
        default=None,
        help="Simulate disconnect (exit 75) right after this step.",
    )

    args = parser.parse_args(argv)

    if not args.checkpoint_dir or not args.checkpoint_dir.strip():
        parser.error("--checkpoint-dir must be a non-empty path")
    if not args.out or not args.out.strip():
        parser.error("--out must be a non-empty path")
    if os.path.exists(args.checkpoint_dir) and not os.path.isdir(args.checkpoint_dir):
        parser.error("--checkpoint-dir exists and is not a directory")
    if os.path.exists(args.out) and not os.path.isdir(args.out):
        parser.error("--out exists and is not a directory")
    if args.steps < 1:
        parser.error("--steps must be >= 1")
    if args.checkpoint_every < 1:
        parser.error("--checkpoint-every must be >= 1")
    if args.fail_at_step is not None and args.fail_at_step < 1:
        parser.error("--fail-at-step must be >= 1")

    return args


def _stderr_line(message: str) -> None:
    single_line = " ".join(str(message).splitlines()).strip()
    print(single_line, file=sys.stderr)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)

    ckpt_path = os.path.join(args.checkpoint_dir, CKPT_FILENAME)
    result_path = os.path.join(args.out, RESULT_FILENAME)

    resumed_from_step = 0
    current_step = 0
    total = 0.0

    if os.path.lexists(ckpt_path):
        try:
            current_step, total = load_and_verify_checkpoint(
                ckpt_path, args.steps, args.rate
            )
            resumed_from_step = current_step
        except CheckpointError as exc:
            _stderr_line(f"checkpoint error: {exc}")
            return EXIT_BAD_CHECKPOINT

    for step in range(current_step + 1, args.steps + 1):
        next_total = total + (args.rate * step)
        if not math.isfinite(next_total):
            _stderr_line(f"non-finite total at step {step}: {next_total}")
            return EXIT_NON_FINITE

        total = next_total
        current_step = step

        if step % args.checkpoint_every == 0 or step == args.steps:
            ckpt_payload = {
                "step": current_step,
                "total": total,
                "steps": args.steps,
                "rate": args.rate,
                "sha256": compute_checkpoint_sha256(
                    current_step, total, args.steps, args.rate
                ),
            }
            atomic_write_json(ckpt_path, ckpt_payload)

        if args.fail_at_step is not None and step == args.fail_at_step:
            return EXIT_DISCONNECT

    result_payload = {
        "step": current_step,
        "total": total,
        "resumed_from_step": resumed_from_step,
    }
    atomic_write_json(result_path, result_payload)
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
