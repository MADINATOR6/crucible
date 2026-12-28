# CAPS-1 review 8: Codex's check of the CAPS-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at b9ee9dc (commit b9ee9dcbea7a4350da26022d137e8e1228593137), built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1-review8. Review cycle 8, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Mon 21 Dec 2026 ("Fix and recheck all"). Not yet fixed. Codex's text is unedited except two test inputs in findings 2 and 3, written out in words in square brackets because they hold a synthetic email address and a secret-shaped value that guard diff refuses.

Findings:
1. `scripts/team/usage.mjs:96` — **Fixed.** Ordinary task corrections accept `team/job-2`. Dispatch task IDs and all corrected correlation IDs retain their restrictions. No accepted correction failed ledger validation. The ordinary correction fails on f2f4763.
2. `scripts/team/usage.mjs:75` — **Partially fixed.** The original 80-address case now stops after two passes. However, adding the pattern `email` and using `[a short synthetic email address, a space, the keyword pwd with a colon and a space four times, the same address]` produces successive lengths 53, 61, 56, 51, 46, 46. The new guard rejects this convergent chain. f2f4763 accepts it.
3. `scripts/team/usage.mjs:71-76` — A shrinking portion can conceal another portion’s growth. With the added pattern `REDACTED:secret`, `[the keyword pwd with a colon, a space and an eight-letter value, then the keyword pwd with a colon and a space 6,000 times, then a short synthetic email address]` required 6,002 passes and 2.06 seconds before rejection. The aggregate length guard still permits excessive work.
4. `scripts/test-team-route.mjs:1141-1143` — Truncation leaves 33 complete addresses. The old implementation rejected that input in 723 ms in memory, below the assertion’s threshold. The timing assertion does not reliably distinguish the revisions. Prefer a deterministic pass-count assertion.

Untested: The targeted Node suite exited 1 without individual diagnostics. Child-process probes confirmed EPERM. I compared both revisions in memory. Findings 2 and 3 require additional configured patterns. Ordinary shrinking chains passed with the shipped policy.

Verdict for CAPS-1: REQUEST_CHANGES
