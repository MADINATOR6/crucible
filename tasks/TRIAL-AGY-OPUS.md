# TRIAL-AGY-OPUS: which ccx verify stages can run in parallel (model trial)

Owner: gemini. Read-only research; write only `handoffs/TRIAL-AGY-OPUS-report.md`. This is one of two identical briefs given to different Antigravity models, so work on your own and do not look for the other report.

## Goal
`ccx verify -TaskId <id>` takes about 17 minutes. Its test stages run one after another. Find which stages could safely run at the same time, and what would have to change.

## Read
- `scripts/ccx-ops.ps1`, function `Invoke-CcxVerify` (around line 281), and what it calls.
- `ccx/policy.json`, the `verify` stage list (around line 230-250): names, commands, `when` globs, timeouts.
- The test scripts the stages run (`scripts/test-ccx.ps1`, `scripts/test-ccx-ops.ps1`, `scripts/test-codex-dispatch.ps1`, `scripts/test-crucible.ps1`, `scripts/test-external-tools.ps1`): only their setup, what they share and where they write (state dir, temp/scratch dirs, git repos, env vars, ports, files in the checkout).

## Deliverable: `handoffs/TRIAL-AGY-OPUS-report.md`
1. A table of the test stages: shared resources, whether each is safe to run beside the others, and why (cite file:line).
2. The smallest design that runs the safe ones in parallel, in PowerShell 5.1 with no new dependency, keeping each stage's log, timeout and PASS/FAIL result and the order of the report.
3. Risks: anything that could make a parallel run pass when a serial run would fail, or the reverse.
4. An estimate of the new wall-clock time, with your reasoning.
5. End with `Untested:` naming what you could not check.

Keep it under 120 lines. Cite file:line for every claim about the code. Do not edit any other file.