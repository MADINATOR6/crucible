## Result

Addressed all three findings from Codex's review on commit `fb185a9` in `colab/jobs/synthetic_train.py` and `colab/jobs/test_synthetic_train.py`:

1. **Strict malformed-checkpoint refusal (exit 3, untouched bytes):** Added `_reject_duplicate_keys` via `json.load(..., object_pairs_hook=...)`, rejected unknown/extra fields alongside missing fields, handled `OverflowError` in `_is_finite_number`, compared `sha256` as encoded bytes in `hmac.compare_digest` (avoiding `TypeError` on non-ASCII values), and caught `(ValueError, TypeError, OverflowError)` in `main` to exit 3 with one stderr line. Added `test_6_malformed_checkpoint_edge_cases_exit_3_untouched`.
2. **Divergence guard before writing (exit 4):** Checked `math.isfinite` on `w`, `b` after every step and on `compute_mse` before writing `ckpt.json` or `result.json` (plus `allow_nan=False` in `atomic_write_json`); on non-finite values, writes nothing new and exits 4 with `diverged: non-finite weights at step N` on stderr. Added `test_7_diverging_lr_exits_4_and_writes_nothing`.
3. **Accurate `device` and `accelerator` fields:** Set `result["device"]` to `"cpu"` and added `result["accelerator"]` from `detect_accelerator()` (`nvidia-smi` GPU name or `null`). Updated `test_1` and `test_2`, and added `test_8_device_is_cpu_and_accelerator_reports_nvidia_smi`.

All 8 unittest cases pass.

## Evidence

- `colab/jobs/synthetic_train.py`
- `colab/jobs/test_synthetic_train.py`
- `handoffs/PILOT-A-report.md`

## Checks

Command: `timeout 120 python3 -B -m unittest -v colab/jobs/test_synthetic_train.py`

```text
test_1_full_run_converges (colab.jobs.test_synthetic_train.TestSyntheticTrain.test_1_full_run_converges) ... ok
test_2_fail_at_step_and_resume_bit_identical (colab.jobs.test_synthetic_train.TestSyntheticTrain.test_2_fail_at_step_and_resume_bit_identical) ... ok
test_3_corrupt_and_mismatched_checkpoints_exit_3_untouched (colab.jobs.test_synthetic_train.TestSyntheticTrain.test_3_corrupt_and_mismatched_checkpoints_exit_3_untouched) ... ok
test_4_no_tmp_files_remain_across_scenarios (colab.jobs.test_synthetic_train.TestSyntheticTrain.test_4_no_tmp_files_remain_across_scenarios) ... ok
test_5_bad_arguments_exit_2 (colab.jobs.test_synthetic_train.TestSyntheticTrain.test_5_bad_arguments_exit_2) ... ok
test_6_malformed_checkpoint_edge_cases_exit_3_untouched (colab.jobs.test_synthetic_train.TestSyntheticTrain.test_6_malformed_checkpoint_edge_cases_exit_3_untouched) ... ok
test_7_diverging_lr_exits_4_and_writes_nothing (colab.jobs.test_synthetic_train.TestSyntheticTrain.test_7_diverging_lr_exits_4_and_writes_nothing) ... ok
test_8_device_is_cpu_and_accelerator_reports_nvidia_smi (colab.jobs.test_synthetic_train.TestSyntheticTrain.test_8_device_is_cpu_and_accelerator_reports_nvidia_smi) ... ok

----------------------------------------------------------------------
Ran 8 tests in 2.152s

OK
```

Status: done
Worker: antigravity-cli
Branch: gemini/pilot-job
Commit: integrator
Untested: real `nvidia-smi` hardware output on Google Colab (covered with a stubbed `nvidia-smi` binary in `test_8`) and crash-mid-write fsync/replace atomicity (verified by code inspection only). Next owner: integrator / Colab runner.
