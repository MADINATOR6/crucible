# CAPS-1 review 6: Codex's re-check after fix round 5 (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at c18e237 (commit c18e2378a46483d34a8d34e122f061850c9b31ab), built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1-review6. Review cycle 6, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this one extra cycle on Mon 21 Dec 2026. Both findings were read in the code and held; the fix is f2f4763 (fix round 6, listed in handoffs/CAPS-1-report.md on the slice branch). A seventh cycle needs the owner's yes. Codex's text is unedited except its example in finding 2, written in the tests' notation (`kw` is `['p', 'wd'].join('') + ': '`; `fakeMail` builds the address), because the secret scan refuses that keyword before a value, and any address, as typed in an added line.

Findings:
1. `scripts/team/usage.mjs:84` — `usage fix --task-id ''` accepts a correction that makes the resulting dispatch row fail `check`. A missing value also stores `true`. Apply the dispatch ID rule to corrected dispatch task IDs before appending.
2. `scripts/team/usage.mjs:69` — The original 306-character failure is fixed, but four passes still do not guarantee validation of the stored form. With current patterns, `'n'.repeat(279) + ' ' + kw.repeat(4) + fakeMail('a', 'b.cd')` measures 302 characters after four passes and 297 after the storage pass. The valid final note is refused.

Untested: Full suite and concurrency tests were not independently rerun. In-memory probes reproduced both findings and confirmed the original regression is fixed. `team-route.mjs check` passed on all 183 checkout rows.

Verdict for CAPS-1: REQUEST_CHANGES
