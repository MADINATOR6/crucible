# CAPS-1 review 7: Codex's check of the CAPS-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at f2f4763 (commit f2f4763f06c279c496f809dfcc9a8863480b4569), built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1-review7. Review cycle 7, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Mon 21 Dec 2026. Not yet fixed. Codex's text is unedited.

Findings:
1. `scripts/team/usage.mjs:92` — The dispatch ID rule now applies to every task correction. An ordinary usage row accepts `team/job-1`, but correcting it to `team/job-2` fails. Confirmed that c18e237 accepts this correction and the resulting ledger passes current validation. Restrict the dispatch-specific task ID rule to dispatch targets.
2. `scripts/team/usage.mjs:69–74` — The loop terminates, but its bound permits excessive work. With the test’s `REDACTED` pattern, a 560-character note containing 80 synthetic email addresses took 4.2 seconds to reject. Each pass grows and rescans the row. Detect persistent growth early while preserving valid shrinking chains.

Untested: Full suite rerun. In-memory probes confirmed both original findings are fixed, valid dispatch corrections succeed, and nonconverging rows are refused without appending. `team-route check` exited 0.

Verdict for CAPS-1: REQUEST_CHANGES