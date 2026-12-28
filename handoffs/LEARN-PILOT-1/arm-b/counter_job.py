#!/usr/bin/env python3
"""Small resumable counter job with atomic checkpointing."""

from __future__ import annotations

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
EXIT_CORRUPT_CKPT = 3
EXIT_NON_FINITE = 4
EXIT_DISCONNECT = 75

CKPT_FILENAME = "ckpt.json"
RESULT_FILENAME = "result.json"
EXPECTED_CKPT_KEYS = frozenset({"step", "total", "steps", "rate", "sha256"})
HEX_LOWER = frozenset("0123456789abcdef")


def _err(message: str) -> None:
    single_line = " ".join(message.splitlines()).strip()
    sys.stderr.write(f"{single_line}\n")


def _compute_sha256(step: int, total: float, steps: int, rate: float) -> str:
    payload = {
        "rate": rate,
        "step": step,
        "steps": steps,
        "total": total,
    }
    raw = json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        allow_nan=False,
    ).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def _atomic_write_json(path: str, data: dict[str, Any]) -> None:
    parent = os.path.dirname(os.path.abspath(path))
    os.makedirs(parent, exist_ok=True)
    fd, tmp_path = tempfile.mkstemp(prefix=".tmp_", suffix=".json", dir=parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(data, handle, sort_keys=True, indent=2, allow_nan=False)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_path, path)
    except BaseException:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise


def _no_duplicate_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    obj: dict[str, Any] = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError(f"duplicate key: {key}")
        obj[key] = value
    return obj


def _reject_constant(token: str) -> Any:
    raise ValueError(f"non-finite JSON constant: {token}")


def _load_checkpoint(ckpt_path: str, expected_steps: int, expected_rate: float) -> tuple[int, float]:
    try:
        with open(ckpt_path, "r", encoding="utf-8") as handle:
            raw_text = handle.read()
        data = json.loads(
            raw_text,
            object_pairs_hook=_no_duplicate_keys,
            parse_constant=_reject_constant,
        )
    except (OSError, UnicodeDecodeError, ValueError, TypeError, OverflowError) as exc:
        raise ValueError(f"corrupt checkpoint: {exc}") from exc

    if type(data) is not dict:
        raise ValueError("corrupt checkpoint: root must be a JSON object")

    if set(data.keys()) != EXPECTED_CKPT_KEYS:
        raise ValueError("corrupt checkpoint: missing or unknown keys")

    step = data["step"]
    total = data["total"]
    steps = data["steps"]
    rate = data["rate"]
    sha = data["sha256"]

    if type(step) is not int or type(steps) is not int:
        raise ValueError("corrupt checkpoint: step and steps must be integers")
    if type(total) is not float or type(rate) is not float:
        raise ValueError("corrupt checkpoint: total and rate must be floats")
    if not (math.isfinite(total) and math.isfinite(rate)):
        raise ValueError("corrupt checkpoint: non-finite float value")

    if (
        type(sha) is not str
        or len(sha) != 64
        or not sha.isascii()
        or any(ch not in HEX_LOWER for ch in sha)
    ):
        raise ValueError("corrupt checkpoint: invalid sha256 field")

    if steps != expected_steps or rate != expected_rate:
        raise ValueError("mismatched checkpoint: run arguments differ")
    if step < 1 or step > expected_steps:
        raise ValueError("corrupt checkpoint: step out of range")

    expected_sha = _compute_sha256(step=step, total=total, steps=steps, rate=rate)
    if not hmac.compare_digest(sha, expected_sha):
        raise ValueError("corrupt checkpoint: sha256 mismatch")

    return step, total


def _save_checkpoint(ckpt_path: str, step: int, total: float, steps: int, rate: float) -> None:
    data = {
        "step": int(step),
        "total": float(total),
        "steps": int(steps),
        "rate": float(rate),
        "sha256": _compute_sha256(step=int(step), total=float(total), steps=int(steps), rate=float(rate)),
    }
    _atomic_write_json(ckpt_path, data)


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Resumable counter job.")
    parser.add_argument("--checkpoint-dir", required=True, help="Directory for ckpt.json")
    parser.add_argument("--out", required=True, help="Directory for result.json")
    parser.add_argument("--steps", type=int, default=100, help="Total steps N (default: 100)")
    parser.add_argument("--rate", type=float, default=0.5, help="Rate R (default: 0.5)")
    parser.add_argument(
        "--checkpoint-every",
        type=int,
        default=10,
        help="Write checkpoint every K steps (default: 10)",
    )
    parser.add_argument(
        "--fail-at-step",
        type=int,
        default=None,
        help="Simulate disconnect (exit 75) right after step S",
    )
    return parser.parse_args(argv)


def _validate_args(args: argparse.Namespace) -> str | None:
    if not args.checkpoint_dir or not args.out:
        return "checkpoint-dir and out must be non-empty paths"
    if os.path.exists(args.checkpoint_dir) and not os.path.isdir(args.checkpoint_dir):
        return f"checkpoint-dir is not a directory: {args.checkpoint_dir}"
    if os.path.exists(args.out) and not os.path.isdir(args.out):
        return f"out is not a directory: {args.out}"
    if args.steps < 1:
        return "--steps must be >= 1"
    if not math.isfinite(args.rate):
        return "--rate must be a finite float"
    if args.checkpoint_every < 1:
        return "--checkpoint-every must be >= 1"
    if args.fail_at_step is not None and args.fail_at_step < 1:
        return "--fail-at-step must be >= 1"
    return None


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(argv)
    error = _validate_args(args)
    if error is not None:
        _err(f"invalid arguments: {error}")
        return EXIT_BAD_ARGS

    ckpt_path = os.path.join(args.checkpoint_dir, CKPT_FILENAME)
    result_path = os.path.join(args.out, RESULT_FILENAME)

    if os.path.lexists(ckpt_path):
        try:
            start_step, total = _load_checkpoint(ckpt_path, args.steps, args.rate)
        except ValueError as exc:
            _err(str(exc))
            return EXIT_CORRUPT_CKPT
        resumed_from_step = start_step
    else:
        start_step = 0
        total = 0.0
        resumed_from_step = 0

    for step in range(start_step + 1, args.steps + 1):
        delta = args.rate * step
        next_total = total + delta
        if not (math.isfinite(delta) and math.isfinite(next_total)):
            _err(f"non-finite total at step {step}")
            return EXIT_NON_FINITE
        total = next_total

        if step % args.checkpoint_every == 0 or step == args.steps:
            _save_checkpoint(ckpt_path, step=step, total=total, steps=args.steps, rate=args.rate)

        if args.fail_at_step is not None and step == args.fail_at_step:
            return EXIT_DISCONNECT

    if start_step == args.steps:
        # Already completed in checkpoint; ensure checkpoint remains intact and write result.
        pass

    result_data = {
        "step": args.steps,
        "total": total,
        "resumed_from_step": resumed_from_step,
    }
    _atomic_write_json(result_path, result_data)
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
