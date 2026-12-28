# CAPS-1 review 9: Codex's check of the CAPS-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at 77453da (commit 77453da27a3a205b7ec4f4c988ab734ce5dbe25a), built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1-review9. Review cycle 9, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Push the backups, then fix and recheck all ... DO 1 2 and 3"). Not yet fixed. Codex's text is unedited except test inputs written out in words in square brackets, because they are secret- or address-shaped and guard diff refuses them.

Findings:
1. **Medium** — `scripts/team/usage.mjs:70–75`. The 20,000-character limit is bypassed when the first redaction grows the row and the second leaves it unchanged. An in-memory `fixRow` probe with `[a short synthetic email address and a space, 1,200 times]` as the phase grew from 8,722 to 20,722 characters, was appended, and passed validation. This contradicts `handoffs/CAPS-1-report.md:64`. Check the first redacted row’s length before the next pass.
2. **Low** — `scripts/test-team-route.mjs:1151`. The multiplying-pattern assertion accepts any five-digit size. A 30,000-character limit would still pass because the probe reaches 33,010 characters on pass 11. Add a boundary test covering first-pass growth and the exact limit.

Prior findings **(2), (3) and (4) are fixed**. In-memory probes confirmed that the growing-then-converging chain succeeds, hidden growth stops at pass 13, and the deterministic 11/12-keyword boundary works. No ordinary-row regression or stored row rejected by validation was reproduced.

Untested: The permitted test command exited 1 without individual test diagnostics. I verified the affected paths in memory and could not independently confirm the integrator’s full-suite result.

Verdict for CAPS-1: REQUEST_CHANGES
