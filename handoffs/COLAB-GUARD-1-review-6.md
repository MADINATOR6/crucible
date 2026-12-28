# COLAB-GUARD-1 review 6: Codex's check of the COLAB-GUARD-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/colab-guard at 2fd451f (commit 2fd451f02976799226ef6f75bb1dcef34fdf5fea), built by Claude (claude-code-cloud). Run through the run hook as job COLAB-GUARD-1-review6. Review cycle 6, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Push the backups, then fix and recheck all ... DO 1 2 and 3"). Not yet fixed. Codex's text is unedited. Finding 5 is a wrong lead: the live task spec on the integration branch has listed scripts/team/route.mjs under this slice since before review 5; only the slice's own older copy lacks it.

Findings:
1. **High — scripts/team/colab.mjs:104–111**. A full meter recorded during `colab usage` is superseded by the subsequent healthy reading before routing. An in-memory probe recorded usage fractions `[0.008, 1, 0.008]` and reached `new`. A future-dated healthy reading also masked a live zero balance.
2. **High — scripts/team/usage.mjs:285**. The balance regex crosses lines. `Current balance: unavailable\nUsage rate: 24.00/hr` becomes 24 available units. The probe reached `new`. The unreadable-balance test at `scripts/test-team-route.mjs:625` misses this case.
3. **High — scripts/team/colab.mjs:71,82**. Both cleanup paths ignore failed stops. Simulated stop failures allowed another allocation and, separately, a successful job result with cleanup unconfirmed. The tests count stop requests without checking their outcome.
4. **Low — scripts/team/colab.mjs:157**. The final event remains outside the exception handler. A valid 7,970-character job ID followed by a drain exceeded the event size limit, leaving `running` as the last job status.
5. **Low — Reference/tasks/practical10.yaml:33**. Previous finding 5 remains open in this checkout, pending the stated integration change.

Previous findings 1, 3, 4 and 6 are fixed for their reported cases. Finding 2 is partially fixed. Every `new` call passes through the guard. I found no observed kill that moved execution to Python.

Untested: The permitted test command exited 1 without individual results. I used in-memory probes instead. Live Colab, the integrator’s full suite, mutations and integration ownership change remain unverified.

Verdict for COLAB-GUARD-1: REQUEST_CHANGES
