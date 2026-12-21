# AUTH-1 review 1: Codex's check of Claude's sign-in slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/signin-preflight at abcc7bb, built by Claude (claude-code-cloud). Run through the run hook as job AUTH-1-review (correlation id cor-819a469edafb, 101.4 s, 64,503 tokens as Codex's one total; the meter's headroom went from 53% to 47%). First review cycle. Codex's answer follows unchanged.

Findings:
1. `scripts/team-route.mjs:333` — Unknown probes permit execution, even when a fresh record says the agent is signed out. A missing, hung or unrecognized CLI can therefore lead to a failed task. This contradicts the stated guarantee. Queue unknown results or explicitly narrow the guarantee.
2. `scripts/team-route.mjs:348–357` — Sign-in is checked outside the retry loop. After a transient failure and backoff, the next attempt starts without checking again. The report’s “before every run” claim is too broad.
3. `scripts/team/cockpit.mjs:68` — Waiting jobs are matched by worker alone. Two containers missing Codex each display both containers’ waiting jobs. The queued event at `scripts/team-route.mjs:335` needs the host key.
4. `scripts/team/colab.mjs:80–83` — GPU-only and explicitly requested Colab jobs queue without `worker` or `needs: 'reauth'`. The Inbox consequently omits those waiting jobs.
5. `scripts/test-team-route.mjs:784–800` — The frozen clock gives separate processes identical auth timestamps. Their random event IDs can sort `ok` before `missing`. Reproduced three failures in four targeted runs with synchronous console output to accommodate this sandbox. Advance the clock before signing back in. The successful-run path also reads machine-local Codex usage through `pollCodex()`, so the test is not fully hermetic.
6. `scripts/team/signin.mjs:22` — Both supplied exit-1 messages correctly classify as missing. With exit 0, however, both signed-out messages classify as signed in. Check negative text first and add Antigravity coverage.

Untested: The unmodified suite failed under this sandbox’s child-process output handling. `node scripts/team-route.mjs check` passed. Live authentication, actual timeouts and retry transitions were not exercised. The linked `Reference/Re-auth.md` is absent pending DOCS-1. Static inspection found no raw probe output persisted and confirmed host and age filtering in routing.

Verdict for AUTH-1: REQUEST_CHANGES