# DOCTOR-PV: `ccx doctor` (read-only) and opt-in parallel verify

Plan: `handoffs/DOCTOR-PV-plan.md` (Claude, from the code and the TRIAL-AGY reports; Codex checks it read-only). The user approved Phases 1 and 2 ("do the rest", 2026-11-29). The Gemini-as-specialist change is a separate task.

## Steps, one commit each

1. `ccx doctor`: `Invoke-CcxCmdDoctor` in `scripts/ccx-ops.ps1`, help line in `scripts/ccx.ps1`, `Get-CcxWorktrees` status with `--no-optional-locks`. `scripts/test-doctor.ps1` plus verify stage `tests-doctor` in `ccx/policy.json`.
2. Parallel verify behind `-Parallel` / `CCX_VERIFY_PARALLEL=1`, off by default; tests in `scripts/test-ccx-ops.ps1`, including an owned file changed mid-run failing verify in both modes.
3. `README.md`: Doctor section and one line on parallel verify.

## Done When

- `ccx doctor` exits 0 with `safe to run a task` or 1 with `clean up first: ...`, a PASS/WARN/FAIL line per check and one fix line per WARN/FAIL; `test-doctor.ps1` proves each planted problem is flagged and state.json is byte-identical after a run.
- `ccx verify` without the flag behaves exactly as before (existing suites pass). With `-Parallel`: suites overlap, results keep policy order, a failing or timed-out suite fails the run, and an owned file edited mid-run fails verify.
- `ccx verify -TaskId DOCTOR-PV` passes; Codex review approves.

## Stop

Any change that would weaken the fingerprint, the certified file set or the pass rule; a parallel flake that cannot be explained; doctor needing to write anything.
