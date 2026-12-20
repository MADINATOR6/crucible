# MPT-5: instructions and lessons for MoneyPrinterTurbo

Owner: Claude. Type: docs. Class: routine. Risk: low. Reviewer: Gemini or Codex.

## Goal

EXTERNAL-TOOLS.md describes `scripts/mpt.ps1` as it is after MPT-4, and LESSONS.md holds what that task taught. Friction on the way: a `ccx status -Json` call of mine ran into its time limit, stayed alive in the background and held the state lock for about three minutes (21:43 to 21:46); the bookkeeping of a Gemini review failed with LOCK TIMEOUT.

## Write allowlist

`EXTERNAL-TOOLS.md` (the MoneyPrinterTurbo section only), `LESSONS.md`, this file.

## Done When

- [x] Every option, path and number in the section matches `scripts/mpt.ps1`, `scripts/mpt-launch.py` and `tasks/MPT-4.md`.
- [x] `node .agents/lessons-hook.mjs --check` passes.
- [ ] A non-author read it against the code.

## Verify

`node .agents/lessons-hook.mjs --check`
