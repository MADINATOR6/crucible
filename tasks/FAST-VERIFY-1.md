# FAST-VERIFY-1: Speed up PowerShell regression suites

Owner: gemini (implements). Reviewer: claude. Type refactor, class normal, risk low.

## Goal

Cut wall-clock runtime of Crucible's three slowest PowerShell regression suites (`test-ccx.ps1`, `test-ccx-ops.ps1`, `test-codex-dispatch.ps1`) without dropping, skipping, or weakening any test case or assertion, and without editing any production `ccx` or launcher scripts.

## Baseline (measured from AGY-PARITY-1 verify logs, 2026-12-09)

- `scripts/test-ccx.ps1` (46/46): 852s (184 `Run-Cli`/`Start-Cli`/`Cli-Json` subprocess spawns + 46×5 fixture `git.exe` spawns)
- `scripts/test-ccx-ops.ps1` (25/25): ~540s (104 `Run-Cli` subprocess spawns + 25×5 fixture `git.exe` spawns)
- `scripts/test-codex-dispatch.ps1` (97/97): 937s (132 serial `Run-Launcher` subprocess spawns)

## Approach

1. `scripts/test-ccx.ps1` and `scripts/test-ccx-ops.ps1`:
   - Build the synthetic base git fixture once per suite into `$scratch\template-repo` and copy it via .NET `[IO.Directory]`/`[IO.File]::Copy` (bracket-safe, copies `.git/`) instead of running 5 `git.exe` processes per case.
   - Route sequential `Run-Cli` calls through a single persistent warm child `powershell.exe` worker process (separate OS process with redirected stdin/stdout/stderr, per-call env + working directory sync, clean script-scope invocation of `ccx.ps1`), keeping fresh subprocess spawns for `-File` invocation (`Start-Child -FileArguments`) and concurrent lock contention (`Start-Cli`).
2. `scripts/test-codex-dispatch.ps1`:
   - Run `Run-Launcher` and `Run-Ccx` through warm persistent worker(s) and/or shard independent `Case`/`Ccx-Case` blocks across parallel child workers with isolated scratch/capture/state directories, preserving exact output order, exit codes, and all 97 assertions.

## Write allowlist

`scripts/test-ccx.ps1`, `scripts/test-ccx-ops.ps1`, `scripts/test-codex-dispatch.ps1`, `tasks/FAST-VERIFY-1.md`.

## Out of scope

No edits to `scripts/ccx.ps1`, `scripts/ccx-core.ps1`, `scripts/ccx-ops.ps1`, `scripts/codex-dispatch.ps1`, `ccx/policy.json`, or docs.

## Done When

1. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-ccx.ps1` passes `46/46` with zero skips and significantly reduced runtime.
2. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-ccx-ops.ps1` passes `25/25` (no new skips) with significantly reduced runtime.
3. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-codex-dispatch.ps1` passes `97/97` (no new skips) with significantly reduced runtime.
4. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId FAST-VERIFY-1 -Parallel` passes all applicable stages cleanly.
5. Every existing `Case`/`Ccx-Case` name and assertion remains intact (no loosened checks, no skipped coverage).

## Verify

- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-ccx.ps1`
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-ccx-ops.ps1`
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-codex-dispatch.ps1`
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId FAST-VERIFY-1 -Parallel`
