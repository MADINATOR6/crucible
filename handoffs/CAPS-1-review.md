# CAPS-1 review 1: Codex's first check (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at 1096aad, built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1 (correlation id cor-3de99a182196, 91.1 s, 73,353 tokens as Codex's one total). Review cycle 1 of 2. Each finding was read in the code and held; all eight are fixed in cb9e32a (fix round 1, listed in handoffs/CAPS-1-report.md on the slice branch).

Findings:
1. **High — scripts/team-route.mjs:356–374,409.** `run` accepts all three capped workers without calling `claimDispatch`. With three Dots dispatches already recorded, an in-memory test reached the mocked command for a fourth job and wrote only usage rows. Reject capped workers in `run`, regardless of the supplied class.
2. **High — scripts/team/usage.mjs:659,670.** Session IDs are compared literally but redacted before storage. Three jobs using the same email-shaped session ID all passed. Reject IDs changed by redaction or compare stable, privacy-safe identifiers.
3. **High — scripts/team/usage.mjs:663–670, scripts/team-route.mjs:286–293.** Retrying an identical job consumes another place. An oversized job ID also caused event writing to fail after the ledger row was committed. Validate before claiming and make retries idempotent.
4. **High — scripts/team-route.mjs:283–292.** The kill switch is checked before preflight and lock acquisition. Activating it during lock acquisition still returned `go: true` and recorded a dispatch. Recheck inside the lock.
5. **Medium — scripts/team/usage.mjs:338,365,679–681.** A newer estimate hides an earlier official reading across all meters. `reconcileDue` also accepts a valid `source: dashboard, estimated: true` row and waits past exactly seven days. Select the newest genuinely official reading independently and use `>=`.
6. **Medium — scripts/team/cockpit.mjs:51–57.** A 90% Dots estimate appears in the Inbox as “at 90%” with a forecast, implying current knowledge.
7. **Medium — scripts/team-route.mjs:230–236,333.** `check` accepted adding Gemini’s capped meter to `codex_cli`, making Codex dispatch-eligible. Gemini also accepts fractional task counts.
8. **Medium — Reference/Cloud device.md:73.** “Each answer” overstates event coverage. Dry runs and kill-switch refusals produce none.

Untested: Full suite and real concurrent processes. I inspected the tests, reproduced failures in memory, and ran `check` successfully. The lock protects one shared checkout only. The report acknowledges pending Desk integration.

Verdict for CAPS-1: REQUEST_CHANGES