# CAPS-1 review 4: Codex's re-check after fix round 3 (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at 4cef5d3, built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1 (correlation id cor-1ca5db8adb77, 54 s, 47,088 tokens as Codex's one total). Review cycle 4, past the cap of two review cycles (AGENTS.md, Caps), disclosed here: the brief limited it to the round-3 diff and what it breaks; the findings shrank from 8 to 5 to 3 to 1. The finding was read in the code and held; it and its twin in the same function are fixed in a40d91b (fix round 4, listed in handoffs/CAPS-1-report.md on the slice branch).

Findings:
1. `scripts/team/usage.mjs:41` — `usage fix` checks the ID regex but omits the redaction check in `dispatchIdProblems`. A synthetic `04` followed by eight zeros passes validation, gets stored as `[REDACTED:phone]`, and subsequently fails ledger validation. Reproduced in memory. Apply the full dispatch ID rule before appending the correction.

Untested: Full suite and mutation checks were not rerun. The repository check passed, as did 15 in-memory staleness boundary cases. Both staleness fixes and the retry safeguard are correct.

Verdict for CAPS-1: REQUEST_CHANGES