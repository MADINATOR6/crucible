# WORKTREE-MATCH-1: never offer to prune a worktree a live task still uses

Found by Codex's DOCTOR-PV verifier (2026-12-06), split out by the user. Pre-existing since CCX-2 (e826230).

## Problem

`scripts/ccx-ops.ps1` (worktree listing, around the `foreach ($item in $items)` loop) matches a worktree to the **first** task whose `worktree` path equals it. When two tasks share a path and the first is finished, the worktree is treated as finished: `ccx doctor` lists it under `worktree-prune`, and `ccx worktree prune -Apply` can remove it while a later task at the same path is still `planned`, `active`, `verifying` or `blocked`.

## Change

Check every task at the path. If any is unfinished (status not `done` or `abandoned`), the worktree is live: never a prune candidate in doctor or in `worktree prune` / `-Apply`.

## Write allowlist

- `scripts/ccx-ops.ps1`
- `scripts/test-ccx-ops.ps1`
- `scripts/test-doctor.ps1`
- `tasks/WORKTREE-MATCH-1.md`

## Done When

1. Two tasks at one clean, merged worktree path, finished one first and active one second: doctor shows no `worktree-prune` for it, and `ccx worktree prune -Apply` leaves the folder in place (test in a synthetic repo).
2. A worktree whose only tasks are finished is still offered for pruning as before.
3. `test-ccx-ops.ps1`, `test-doctor.ps1` and `ccx verify -TaskId WORKTREE-MATCH-1` pass.

## Stop if

The fix needs a change to the task state format, or to which statuses count as finished.

Risk: destructive operation (prune deletes folders), so Codex verifier per AGENTS.md Routing.
