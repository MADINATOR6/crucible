# CAPS-1 review 5: Codex's re-check after fix round 4 (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/dispatch-caps at a40d91b, built by Claude (claude-code-cloud). Run through the run hook as job CAPS-1. Review cycle 5, past the cap of two review cycles (AGENTS.md, Caps), disclosed here: the brief limited it to the round-4 diff; the findings shrank from 8 to 5 to 3 to 1 to 1. The finding was read in the code and held; Codex's suggested root fix is c18e237 (fix round 5, listed in handoffs/CAPS-1-report.md on the slice branch). The integrator stopped the cycles here: whether Codex checks c18e237 once more is the owner's decision. Codex's made-up test address in finding 1 is written in the tests' fakeMail notation, because the secret scan refuses any address in an added line; the first copy of this file, in 39fb38a, held it as typed.

Findings:
1. `scripts/team/usage.mjs:76` — The correlation ID fix works, but reason truncation can still invalidate the ledger. Reproduced in memory with `fakeMail('ab', 'cd.ef') + ' ' + 'r'.repeat(272) + ' 04' + '0'.repeat(9)`. Email redaction and truncation leave a phone-shaped suffix. The subsequent storage redaction expands the validated 300-character note to 306, causing `validateRow` to reject it. Validate the final stored representation before appending.

Untested: Full suite and disk writes. Used in-memory storage to preserve the read-only checkout.

Verdict for CAPS-1: REQUEST_CHANGES