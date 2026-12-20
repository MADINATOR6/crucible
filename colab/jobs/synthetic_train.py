#!/usr/bin/env python3
"""Deterministic synthetic linear regression trainer with atomic checkpointing."""

from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import math
import os
import random
import subprocess
import sys
import tempfile
import time
from typing import Any

NUM_POINTS = 256
TRUE_W = 3.0
TRUE_B = 2.0
NOISE_SIGMA = 0.1
CKPT_FIELDS = ("step", "w", "b", "seed", "lr", "steps")


def _is_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _is_finite_number(value: Any) -> bool:
    if not isinstance(value, (int, float)) or isinstance(value, bool):
        return False
    try:
        return math.isfinite(float(value))
    except OverflowError:
        return False


def _reject_duplicate_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    obj: dict[str, Any] = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError(f"duplicate key {key!r}")
        obj[key] = value
    return obj


def compute_ckpt_sha256(payload: dict[str, Any]) -> str:
    canonical = json.dumps(
        {key: payload[key] for key in CKPT_FIELDS},
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(canonical).hexdigest()


def atomic_write_json(target_path: str, data: dict[str, Any]) -> None:
    dir_path = os.path.dirname(os.path.abspath(target_path))
    os.makedirs(dir_path, exist_ok=True)
    tmp_path: str | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=dir_path,
            prefix=".tmp-",
            suffix=".tmp",
            delete=False,
        ) as tmp_file:
            tmp_path = tmp_file.name
            json.dump(data, tmp_file, indent=2, sort_keys=True, allow_nan=False)
            tmp_file.write("\n")
            tmp_file.flush()
            os.fsync(tmp_file.fileno())
        os.replace(tmp_path, target_path)
        tmp_path = None
    finally:
        if tmp_path is not None:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass


def write_checkpoint(
    ckpt_path: str,
    step: int,
    w: float,
    b: float,
    seed: int,
    lr: float,
    steps: int,
) -> None:
    payload: dict[str, Any] = {
        "step": step,
        "w": w,
        "b": b,
        "seed": seed,
        "lr": lr,
        "steps": steps,
    }
    payload["sha256"] = compute_ckpt_sha256(payload)
    atomic_write_json(ckpt_path, payload)


def load_checkpoint(
    ckpt_path: str,
    expected_seed: int,
    expected_lr: float,
    expected_steps: int,
) -> tuple[int, float, float]:
    try:
        with open(ckpt_path, "r", encoding="utf-8") as handle:
            data = json.load(handle, object_pairs_hook=_reject_duplicate_keys)
    except (OSError, ValueError, RecursionError) as exc:
        raise ValueError(f"corrupt checkpoint {ckpt_path}: {exc}") from exc

    if not isinstance(data, dict):
        raise ValueError(f"corrupt checkpoint {ckpt_path}: top-level JSON is not an object")

    expected_keys = set(CKPT_FIELDS) | {"sha256"}
    actual_keys = set(data.keys())
    missing = [key for key in (*CKPT_FIELDS, "sha256") if key not in actual_keys]
    if missing:
        raise ValueError(
            f"corrupt checkpoint {ckpt_path}: missing fields {', '.join(missing)}"
        )
    unknown = sorted(actual_keys - expected_keys)
    if unknown:
        raise ValueError(
            f"corrupt checkpoint {ckpt_path}: unknown fields {', '.join(unknown)}"
        )

    if not (
        _is_int(data["step"])
        and _is_int(data["seed"])
        and _is_int(data["steps"])
        and _is_finite_number(data["w"])
        and _is_finite_number(data["b"])
        and _is_finite_number(data["lr"])
        and isinstance(data["sha256"], str)
    ):
        raise ValueError(f"corrupt checkpoint {ckpt_path}: invalid field types")

    expected_hash = compute_ckpt_sha256(data)
    if not hmac.compare_digest(
        data["sha256"].encode("utf-8"), expected_hash.encode("ascii")
    ):
        raise ValueError(f"corrupt checkpoint {ckpt_path}: sha256 mismatch")

    if data["seed"] != expected_seed:
        raise ValueError(
            f"checkpoint seed mismatch: file has {data['seed']}, expected {expected_seed}"
        )
    if float(data["lr"]) != expected_lr:
        raise ValueError(
            f"checkpoint lr mismatch: file has {data['lr']}, expected {expected_lr}"
        )
    if data["steps"] != expected_steps:
        raise ValueError(
            f"checkpoint steps mismatch: file has {data['steps']}, expected {expected_steps}"
        )

    step = int(data["step"])
    if step < 0 or step > expected_steps:
        raise ValueError(
            f"corrupt checkpoint {ckpt_path}: step {step} out of range [0, {expected_steps}]"
        )

    return step, float(data["w"]), float(data["b"])


def generate_data(seed: int) -> tuple[list[float], list[float]]:
    rng = random.Random(seed)
    xs: list[float] = []
    ys: list[float] = []
    for _ in range(NUM_POINTS):
        x = rng.uniform(-1.0, 1.0)
        y = TRUE_W * x + TRUE_B + rng.gauss(0.0, NOISE_SIGMA)
        xs.append(x)
        ys.append(y)
    return xs, ys


def compute_mse(xs: list[float], ys: list[float], w: float, b: float) -> float:
    total = 0.0
    for x, y in zip(xs, ys):
        err = w * x + b - y
        total += err * err
    return total / len(xs)


def detect_accelerator() -> str | None:
    try:
        proc = subprocess.run(
            ["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return None

    if proc.returncode == 0:
        for line in proc.stdout.splitlines():
            name = line.strip()
            if name:
                return name
    return None


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Deterministic synthetic linear regression trainer."
    )
    parser.add_argument("--checkpoint-dir", required=True, help="Directory for ckpt.json")
    parser.add_argument("--out", required=True, help="Directory for result.json")
    parser.add_argument("--steps", type=int, default=400, help="Total GD steps (default: 400)")
    parser.add_argument(
        "--checkpoint-every",
        type=int,
        default=50,
        help="Write checkpoint every K steps (default: 50)",
    )
    parser.add_argument("--seed", type=int, default=7, help="RNG seed (default: 7)")
    parser.add_argument("--lr", type=float, default=0.05, help="Learning rate (default: 0.05)")
    parser.add_argument(
        "--fail-at-step",
        type=int,
        default=None,
        help="Optional step after which to exit 75 to simulate a lost session",
    )

    args = parser.parse_args(argv)

    if not args.checkpoint_dir.strip():
        parser.error("--checkpoint-dir must be non-empty")
    if not args.out.strip():
        parser.error("--out must be non-empty")
    if args.steps < 1:
        parser.error("--steps must be >= 1")
    if args.checkpoint_every < 1:
        parser.error("--checkpoint-every must be >= 1")
    if not math.isfinite(args.lr) or args.lr <= 0.0:
        parser.error("--lr must be a finite positive number")
    if args.fail_at_step is not None and args.fail_at_step < 1:
        parser.error("--fail-at-step must be >= 1")

    return args


def main(argv: list[str] | None = None) -> int:
    start_time = time.monotonic()
    args = parse_args(argv)

    ckpt_path = os.path.join(args.checkpoint_dir, "ckpt.json")
    start_step = 0
    w = 0.0
    b = 0.0
    resumed_from_step: int | None = None

    if os.path.lexists(ckpt_path):
        try:
            start_step, w, b = load_checkpoint(
                ckpt_path,
                expected_seed=args.seed,
                expected_lr=args.lr,
                expected_steps=args.steps,
            )
        except (ValueError, TypeError, OverflowError) as exc:
            msg = str(exc).splitlines()[0] if str(exc) else "corrupt checkpoint"
            print(msg, file=sys.stderr)
            return 3
        resumed_from_step = start_step

    xs, ys = generate_data(args.seed)
    inv_n = 1.0 / len(xs)
    checkpoints_written = 0

    for step in range(start_step + 1, args.steps + 1):
        sum_err_x = 0.0
        sum_err = 0.0
        for x, y in zip(xs, ys):
            err = w * x + b - y
            sum_err_x += err * x
            sum_err += err
        grad_w = 2.0 * sum_err_x * inv_n
        grad_b = 2.0 * sum_err * inv_n
        w -= args.lr * grad_w
        b -= args.lr * grad_b

        if not (math.isfinite(w) and math.isfinite(b)):
            print(f"diverged: non-finite weights at step {step}", file=sys.stderr)
            return 4

        if step % args.checkpoint_every == 0:
            if not math.isfinite(compute_mse(xs, ys, w, b)):
                print(f"diverged: non-finite weights at step {step}", file=sys.stderr)
                return 4
            write_checkpoint(ckpt_path, step, w, b, args.seed, args.lr, args.steps)
            checkpoints_written += 1

        if args.fail_at_step is not None and step == args.fail_at_step:
            return 75

    final_loss = compute_mse(xs, ys, w, b)
    if not (math.isfinite(w) and math.isfinite(b) and math.isfinite(final_loss)):
        print(f"diverged: non-finite weights at step {args.steps}", file=sys.stderr)
        return 4

    if args.steps % args.checkpoint_every != 0 and start_step < args.steps:
        write_checkpoint(ckpt_path, args.steps, w, b, args.seed, args.lr, args.steps)
        checkpoints_written += 1

    accelerator = detect_accelerator()
    runtime_seconds = time.monotonic() - start_time

    result = {
        "steps": args.steps,
        "w": w,
        "b": b,
        "final_loss": final_loss,
        "resumed_from_step": resumed_from_step,
        "checkpoints_written": checkpoints_written,
        "device": "cpu",
        "accelerator": accelerator,
        "runtime_seconds": runtime_seconds,
    }
    result_path = os.path.join(args.out, "result.json")
    atomic_write_json(result_path, result)
    return 0


if __name__ == "__main__":
    sys.exit(main())
