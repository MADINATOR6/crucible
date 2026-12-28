# CAPS-1 review 2: Codex's re-check after fix round 1 (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at cb9e32a, built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1 (correlation id cor-5dbaccddb483, 77.8 s, 75,602 tokens as Codex's one total). Review cycle 2 of 2. Each finding was read in the code and held; all five are fixed in a7585fb (fix round 2, listed in handoffs/CAPS-1-report.md on the slice branch).

Findings:
1. `scripts/team/usage.mjs:684–685` — Retry deduplication searches the entire ledger before enforcing the daily cap. I reproduced three new jobs followed by a successful retry of yesterday’s failed delivery. That permits four distinct handoffs within 24 hours. Expired reservations must compete for a current place.
2. `scripts/team-route.mjs:287–300` — `--correlation` remains unvalidated. A 9,000-character value produces one ledger row and zero events, then fails. Retrying with a shorter value still fails because `already-counted` reuses the original ID. This leaves finding 3 partially unresolved.
3. `scripts/team/usage.mjs:364,435,492` — Staleness and official-reading warnings still use `officialAt`. I reproduced an estimated dashboard reading dated December 20 being reported as the last official reading despite `officialValueAt` correctly identifying December 19.
4. `scripts/team-route.mjs:339–340`, `scripts/team/usage.mjs:303` — The CLI advertises fractions through 1.5, but `1.2` produces negative headroom and fails ledger validation. The report’s fix 7 overstates the accepted range.
5. `handoffs/CAPS-1-report.md:8` — “Each answer writes a dispatch event” still contradicts the dry-run behavior and the corrected wording on line 26.

Untested: Live agent launches and concurrent dispatches. I verified the registry mappings preserve Codex, Antigravity, Claude and both compute backends. The remaining fixes passed inspection. Router and report checks passed. Reproductions used synthetic, in-memory data with filesystem writes disabled. I did not rerun the integrator’s suite.

Verdict for CAPS-1: REQUEST_CHANGES