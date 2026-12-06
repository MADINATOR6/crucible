# Phase 1 plan: `ccx doctor` and parallel verify (DOCTOR-PV)

Written by Claude from the code and the two model-trial reports (`handoffs/TRIAL-AGY-OPUS-report.md`, `handoffs/TRIAL-AGY-ORCH-report.md`); Codex checks it read-only before implementation. The user said "do the rest" on 2026-11-29, so Phase 2 follows without a separate "go".

## Parallel verify: which meaning is safe

Today `ccx verify` runs its checks one after another in one loop (`scripts/ccx-ops.ps1:311-363`). It photographs the owned files before the first check (`:309`) and again after the last one, and fails if anything changed (`:364-366`). It calls no AI model; the slow part is the test suites, separate PowerShell processes.

**(i) Across tasks** (two tasks verifying at once in their own worktrees) already works today: verify only takes the state lock briefly to write a log or its result (`:269-274`, `:370`), and each suite uses its own temporary folder and state (both trial reports, section 1). Nothing to build. It also rarely helps: it needs two tasks ready at the same moment.

**(ii) Within one task** (its test suites at the same time) is the one that saves time, and it is safe:
- The photograph is taken before every check starts and compared after every check ends, whatever the order inside. So a check that edits an owned file still fails the run, exactly as now. The set of files photographed (`Get-CcxFingerprint`, all owned files, committed or not) does not change.
- The quick built-in checks (parse, JSON, secrets, scope, memory, symmetry) stay first and in order, unchanged.
- No two suites share a writable folder, state, git repo, port or scheduled task (OPUS report table). The only shared thing is the PC itself: under load a suite can trip one of its own tight timers (15-30 s). That makes a false FAIL, never a false PASS; the fix is to rerun without the flag.

Your suspicion that (ii) breaks the fingerprint check is understandable but, from the code, not the case. The real risks are a bookkeeping slip that loses a FAIL (prevented below) and flaky timers (only ever a false FAIL).

## Measured, not guessed (ARCHIVE-2 verify logs, today)

| Suite | Time |
|---|---|
| tests-dispatch | ~390 s |
| tests-ccx | 315 s |
| tests-ccx-ops | ~225 s |
| tests-crucible | ~139 s |
| tests-external-tools | ~12 s |
| **in a row** | **~18 min** |

With three at a time the longest suite (6.5 min) sets the pace, plus slowdown from sharing the PC (16 logical CPUs, but each PowerShell start costs ~4 s). **Expected: about 8-10 minutes instead of 18, roughly half.** Not more: tests-dispatch alone is 6.5 minutes, and splitting it is out of scope.

## Table

| Item | What it does | Risk | Effort | Files touched |
|---|---|---|---|---|
| `ccx doctor` | Read-only health check of leftovers; verdict line first; exit 0 safe / 1 clean up | Low: reads state and runs read-only git (`--no-optional-locks`) | Small | `scripts/ccx-ops.ps1` (new `Invoke-CcxCmdDoctor`; `Get-CcxWorktrees` status gets `--no-optional-locks`), `scripts/ccx.ps1` (help line) |
| `scripts/test-doctor.ps1` | Fake repo with a dirty checkout, a prune-ready worktree, a stale approval, an idle claim, an old notification; asserts each is flagged, the verdict, and that state.json is byte-identical after | Low | Small | new file; `ccx/policy.json` gains one verify stage `tests-doctor` (an added check, not a rule change) |
| Parallel verify | `ccx verify -Parallel` (or `CCX_VERIFY_PARALLEL=1`) runs the applicable test suites three at a time; off by default | Medium: flaky timers under load (false FAIL only) | Medium | `scripts/ccx-ops.ps1` (split `Invoke-CcxProcess` into start, stop-tree, finish; split `Invoke-CcxCommandStage`; pool in `Invoke-CcxVerify`), `scripts/ccx.ps1` (`-Parallel` switch) |
| Parallel tests | In `test-ccx-ops.ps1`: suites overlap (faster than in a row), order kept, a failing suite fails the run, a timeout is caught, and **an owned file changed mid-run fails verify in both modes** | Low | Small | `scripts/test-ccx-ops.ps1` |
| README | "Doctor" section, one line on enabling parallel verify | None | Tiny | `README.md` |
| Gemini as specialist (your yes in Phase 0) | `implement`/`refactor` back to Codex, `docs` back to Claude (the values before `c12e2f0`, GEMINI-PRIMARY); docs updated; owner still wins | Medium: Gemini routing, must be authored by Claude/Codex with your approval (given) | Small | `ccx/policy.json` (three `agent` values), `AGENTS.md` + `CLAUDE.md` (together), tests that assume the old default |

## How parallel verify keeps the guarantees

- Each parallel suite's slot is filled with a FAIL placeholder first, so a suite that never reports cannot count as passing.
- Results are written back in the policy's order, so the report reads exactly as today.
- Each suite's own time limit is enforced while it runs; one that ran past its limit counts as a timeout even if it finished before being checked (compared by its exit time).
- A failure in one suite does not stop the others; every result is shown, and any FAIL makes verify FAIL as today (`:367`).
- If verify itself is interrupted, still-running suites are killed (`finally`).
- Logs are written one at a time after each suite ends, so the state lock is not fought over.
- The fingerprint, the set of certified files, the pass rule and what `task done` accepts are untouched. The record notes `parallel: true` for transparency.
- Cap of three at a time is a fixed value in code (`ponytail:` comment); both trials found little gain above three.

## `ccx doctor` checks

Verdict first: `safe to run a task` (only PASS and WARN) or `clean up first: <the first FAIL's fix>`. One "do this" line under every WARN or FAIL. `-Json` works like other commands.

| Check | PASS / WARN / FAIL | Ties to |
|---|---|---|
| base-checkout | 0 loose files / 1-19 / 20+ uncommitted or untracked files in the main checkout | FRICTION rows 34, 42 |
| worktrees | WARN: finished, clean, merged (ready for `ccx worktree prune -Apply`); WARN: finished task with unmerged or dirty work; WARN: git lists a missing folder; FAIL: a live task's worktree folder is gone | rows 28, 42 |
| approvals | WARN: pending approvals older than 24 h (`ccx deny -Id ...`) | today's A-0118/0129/0149 |
| notifications | WARN: unread notifications older than 7 days (`ccx ack -Id all`) | today's 100 |
| claims | WARN: live or blocked tasks idle past `runtime.staleTaskHours`, whose owned files block other tasks (GEMINI-REVIEWER-2 blocked ARCHIVE-1 today); WARN: event leases expired (`ccx tick`) | row 32 |
| branches | WARN: local `claude/`, `codex/`, `gemini/` branches not merged into main whose task is finished, abandoned or unknown | |
| git-writable | FAIL: this shell is denied writing `.git` (read-only flag or a deny rule). Only sees the shell doctor runs in, not another agent's sandbox | row 15 |
| disk | WARN under 10 GB free, FAIL under 2 GB; reports `media-out/` size | |

## What I will not do

- Change verify's pass/fail rules, the fingerprint, or what `task done` accepts.
- Change policy meanings: only one added verify stage (`tests-doctor`) and the three Gemini default agents you approved.
- Make parallel the default, or touch the dispatch launcher.
- Give doctor any `--fix`: it only reports. A `--fix` would be a separate proposal.
- Touch the 22 queue events, the old worktrees, or the archived products.
