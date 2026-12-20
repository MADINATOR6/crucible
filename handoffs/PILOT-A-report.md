## Result

Implemented `colab/jobs/synthetic_train.py` using only the Python 3 standard library for deterministic full-batch gradient descent on 256 synthetic linear-regression points with atomic `ckpt.json` checkpointing, SHA-256 and argument validation on resume, `--fail-at-step` simulation (exit 75), `result.json` output, and exit-2 argument validation. Added `colab/jobs/test_synthetic_train.py` covering convergence, fail-and-resume bit-identity, corrupt/mismatched checkpoint refusal without modification, absence of leftover `*.tmp` files, and bad-argument exits. All 5 unittest cases pass.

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

----------------------------------------------------------------------
Ran 5 tests in 1.359s

OK
```

Status: done
Worker: antigravity-cli
Branch: gemini/pilot-job
Commit: integrator
Untested: `device` returning `"cuda: <name>"` via `nvidia-smi` (no GPU in this offline sandbox) and live execution on Google Colab; crash-mid-write fsync/replace atomicity (verified by code inspection only). Next owner: integrator / Colab runner.
