# AGY-USAGE-BOARD-1: Show live Google AI Pro (`agy` + Colab) quota on `Status/Board.md`

Owner: gemini (implements). Reviewer: claude. Type implement, class normal, risk low.

## Goal

Surface live Google AI Pro quota on `Status/Board.md` whenever `crucible.ps1 board` runs:
- Antigravity (`agy usage`): remaining 5-hour and weekly percentages for both `Gemini Models` and `Claude and GPT models`.
- Google Colab (`colab usage`): remaining Colab compute units balance.
- Strictly read-only, bounded timeout (5 s per probe), graceful omission when a CLI is absent, offline, or exits nonzero (never breaks `board`).

## Write allowlist

- `scripts/crucible.ps1`
- `scripts/test-crucible.ps1`
- `tasks/AGY-USAGE-BOARD-1.md`

## Out of scope

- `scripts/ccx-ops.ps1` (`ccx health`) and `AGENTS.md`/`CLAUDE.md` — tracked separately in `AGY-USAGE-HEALTH-1` (`-DependsOn WORKTREE-MATCH-1`) to keep file ownership disjoint.

## Done When

1. `crucible.ps1 board` includes a compact `> **AI Pro quota:** ...` line at the top of `Status/Board.md` when `agy usage` and/or `colab usage` succeed, while keeping all existing sections and footer unchanged.
2. When `agy usage` and `colab usage` fail or are absent, `crucible.ps1 board` still exits 0 and omits the quota line cleanly.
3. `scripts/test-crucible.ps1` tests both the live-quota rendering and the failed-probe fallback using fake CLIs (no network, no real account).
4. `ccx verify -TaskId AGY-USAGE-BOARD-1 -Parallel` passes.

## Verify

- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-crucible.ps1`
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId AGY-USAGE-BOARD-1 -Parallel`
