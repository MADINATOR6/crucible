# AGY-MODEL-1: replace the retired routine Gemini model

User-approved 2026-12-06 ("Yes, fix it"). Gemini does not author or review this change (it touches Gemini routing).

## Problem

Antigravity removed Gemini 3.8 Flash on 2026-11-30 (Dot AI updates digest, Google model docs). `agy models` on agy 1.5.25 no longer lists `gemini-3.8-flash-low`, but `ccx/policy.json` `classes.routine.geminiModel` still routes every routine Gemini run to it.

## Change

Route routine Gemini work to `gemini-4-neon-low` (listed by `agy models`, same family as the other classes, so retries step low -> medium -> high inside Neon). Update the docs that name the old slug.

## Write allowlist

`ccx/policy.json`, `scripts/test-crucible.ps1`, `AGENTS.md`, `CLAUDE.md`, `Start Here.md`, `ccx/ARCHITECTURE.md`, `tasks/AGY-MODEL-1.md`. Historical files under `handoffs/` and `tasks/UPGRADE-3.md` stay as written.

## Done When

1. No active file outside `handoffs/`, `archive/` and older task specs names `gemini-3.8-flash`.
2. `ccx route` for a routine Gemini task returns `gemini-4-neon-low`; a retry returns `gemini-4-neon-medium` (test-crucible asserts both).
3. `scripts\test-crucible.ps1` and `ccx verify -TaskId AGY-MODEL-1` pass.
4. Codex (or the user) reviews the diff; not Gemini.

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-crucible.ps1`
`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId AGY-MODEL-1`

## Stop if

`gemini-4-neon-low` fails a real headless run, or tests fail twice.
