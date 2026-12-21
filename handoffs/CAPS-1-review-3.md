# CAPS-1 review 3: Codex's re-check after fix round 2 (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at a7585fb, built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1 (correlation id cor-cd8ee8e9fc0c, 69.1 s, 53,392 tokens as Codex's one total). Review cycle 3, past the cap of two review cycles (AGENTS.md, Caps), disclosed here: the integrator ran it because fix round 2 changed staleness, the retry window and the id checks, which would otherwise have joined unchecked; the findings shrank from 8 to 5 to 3. Each finding was read in the code and held; all three are fixed in 4cef5d3 (fix round 3, listed in handoffs/CAPS-1-report.md on the slice branch).

Findings:
1. `scripts/team/usage.mjs:619-620` — `usage reconcile` still uses the newest reading and the 24-hour threshold for every fraction meter. Reproduced both errors with Dots. A two-day-old official reading is incorrectly stale, and a fresh estimate hides an eight-day-old official reading.
2. `scripts/team/usage.mjs:370,704` — At exactly seven days, `reconcileDue` returns true (`>=`) while `meterStatus.stale` returns false (`>`). The new test checks one second past that boundary.
3. `scripts/team-route.mjs:300` — Retries reuse the stored correlation ID without validation. Reproduced with a 9,000-character ID supplied through `usage fix`. The retry passes `claimDispatch` but event writing fails. Previously stored oversized IDs have the same problem.

Untested: Full suite and mutation checks were not rerun independently. Read-only `check` passed. In-memory probes confirmed all three findings. The retry window, `--used` range and report wording are fixed.

Verdict for CAPS-1: REQUEST_CHANGES