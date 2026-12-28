# COLAB-GUARD-1, Codex review cycle 3 (commit 749805815a03f5a5dfd2de2f71d6808926072db3)

Reviewer: codex-cli (gpt-6.3-astra, effort high), read-only in a scratch clone, through the run hook as job COLAB-GUARD-1-review3. Review cycle 3, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this one extra cycle on Mon 21 Dec 2026. All three findings were read in the code and held; the fix is bab53ce on claude/colab-guard (handoffs/COLAB-GUARD-1-report.md there, item 7). A fourth cycle needs the owner's yes. Its text, unedited:

Findings:
1. **High — scripts/team/colab.mjs:88,108–116.** Cycle-2 finding 1 is partially fixed. Both reported races now queue correctly while the switch remains set. However, if `route()` observes a kill and the switch clears before the final read, its refusal becomes a CPU fallback. I reproduced this with both stop and drain, including a simulated disappearing `team/KILL` file. The job finishes in `review` with `reason: null`. Preserve the route’s kill decision separately from ordinary refusals.
2. **Medium — scripts/test-team-route.mjs:462,543–557.** Cycle-2 finding 2 is fixed for the reported timings and final statuses. The tests still inherit `TEAM_EVENTS_DIR`, which overrides the fixture’s event directory in `core.mjs:76`. I confirmed that events land in the inherited directory. Isolate that variable and add a regression test for finding 1.
3. **Low — handoffs/COLAB-GUARD-1-report.md:4–6.** Cycle-2 finding 3 is fixed. The report correctly counts three requests, two after the change. Its claim that a kill always queues the job remains too broad. Also, creating the checkpoint directory does not guarantee that `driver.py` is writable before allocation.

Untested: No live Colab session, default CLI installation, or interruption of an active attempt. I did not rerun the full suite or report checker. All seven focused tests passed with a stdout capture workaround. Against `9f45ef8`, the six new tests reproduced three passes and three failures. The registry refusal resumed locally from checkpoint step 2. Persistent kills and the meter stop prevented another allocation and produced the expected queued events and reasons. I found no path to `colab new` after an observed route refusal.

Verdict for COLAB-GUARD-1: REQUEST_CHANGES
