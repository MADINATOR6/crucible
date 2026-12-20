# MPT-5: instructions and lessons for MoneyPrinterTurbo

Owner: Claude. Type: docs. Class: routine. Risk: low. Reviewer: Gemini or Codex.

## Goal

EXTERNAL-TOOLS.md describes `scripts/mpt.ps1` as it is after MPT-4, and LESSONS.md holds what that task taught. Friction on the way: a `ccx status -Json` call of mine ran into its time limit, stayed alive in the background and held the state lock for about three minutes (21:43 to 21:46); the bookkeeping of a Gemini review failed with LOCK TIMEOUT.

## Write allowlist

`EXTERNAL-TOOLS.md` (the MoneyPrinterTurbo section and its row in the tools table), `LESSONS.md`, this file.

## Done When

- [x] Every option, path and number in the section matches `scripts/mpt.ps1`, `scripts/mpt-launch.py` and `tasks/MPT-4.md`.
- [x] `node .agents/lessons-hook.mjs --check` passes.
- [x] A non-author read it against the code. (Gemini, round 2: verified; round 1 had looked at a branch without the code.)

## Verify

`node .agents/lessons-hook.mjs --check`
