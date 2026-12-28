# COLAB-GUARD-1, Codex review cycle 2 (commit 9f45ef839e7eaa307b6cf10b47ab3b5b1a9750e1)

Reviewer: codex-cli, read-only, through the run hook. Its text, unedited:

Findings:
1. **High — scripts/team/colab.mjs:103–113.** Cycle-1 finding 1 is partially fixed. Retries recheck registry and meters, but the kill switch races with `colabRefusal()`. I reproduced both failures in memory. When `route()` detects a newly set stop or drain, its refusal becomes a CPU fallback, ending in `review` with a null reason. When the kill arrives during `route()`’s subsequent preflight, a second `colab new` runs with the switch already set. Preserve the kill’s queue decision and recheck immediately before either attempt. This contradicts handoffs/COLAB-GUARD-1-report.md:4.
2. **Medium — scripts/test-team-route.mjs:470–532.** Cycle-1 finding 2 is fixed for the requested cases. The isolated CLI, legacy lookup decoy, exact poll count, explicit-Colab fallback permission and retry assertions cover the original regressions. However, the drain test sets the switch before the retry begins, missing both races above. Add deterministic coverage for those timings and assert the final job event alongside the returned reason.
3. **Low — handoffs/COLAB-GUARD-1-report.md:44.** The three `new` calls were failed allocation requests, with only two occurring after the change. They were not three sessions after the change.

Untested: The sandbox returned empty child-process output for all four new tests, preventing independent confirmation of the integrator’s suite and mutation results. In-memory probes confirmed registry refusal, meter refusal, ordinary kill queueing, matching final-event and return reasons, and checkpoint handoff after a simulated lost runtime. The new allocation-failure tests themselves never exercise checkpoint restoration. No real Colab session or default CLI installation was tested.

Verdict for COLAB-GUARD-1: REQUEST_CHANGES