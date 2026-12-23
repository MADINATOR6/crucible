# COLAB-GUARD-1, Codex review cycle 1 (commit d43805a33e991c09e30e102516f5e3daaee88f02)

Reviewer: codex-cli, read-only, through the run hook. Its text, unedited:

Findings:
1. **High — `scripts/team/colab.mjs:84-93,96-102`.** `route()` runs once before the attempt loop. Every subsequent `colabAttempt` trusts that original decision. I reproduced a second `new` after changing the registry to `blocked` during an allocation failure, dropped session and exit-75 resume. The same happened after activating the kill switch or recording 100% meter usage. A fresh `route()` denied Colab in every case. Recheck immediately before each allocation, preserve the refusal reason, and add regression tests for changes between attempts. `handoffs/COLAB-GUARD-1-report.md:3,6` overstates the spending guarantee.
2. **Medium — `scripts/test-team-route.mjs:476-489`.** Both jobs have `maxAttempts: 1`, leaving the retry bypass uncovered. The explicit Colab case also disables CPU fallback, so it cannot independently prove that an explicit request queues even when fallback is allowed. The poll assertion checks only the reading count, and the CLI log is inspected before polling. A regression to a signed-in CLI on PATH could pass. Assert one additional `usage` call on the stand-in and isolate the legacy CLI lookup.

Untested: The sandbox returned empty child stdout for the new test and AUTH-1 test. I could not independently confirm the full suite or old-code failure. In-memory probes confirmed initial blocking for high-memory jobs, explicit Colab queuing with CPU fallback allowed, refusal reasons, re-auth event metadata and the shared CLI override. The existing sign-in check and Inbox handling remain intact by inspection. No real Colab runtime was started.

Verdict for COLAB-GUARD-1: REQUEST_CHANGES