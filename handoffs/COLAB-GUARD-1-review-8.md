# COLAB-GUARD-1 review 8: Codex's check of the COLAB-GUARD-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/colab-guard at 909bc0a (commit 909bc0af8b4619663d182489f5f44a3edd49dbd0), built by Claude (claude-code-cloud). Run through the run hook as job COLAB-GUARD-1-review8. Review cycle 8, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Fix and check both"). Codex's text is unedited. Claude reproduced findings 1 and 2. Not yet fixed.

Findings:
1. **High — scripts/team/colab.mjs:59–64,83.** A timed-out allocation can still escape cleanup. If `stop` fails and `usage` reports zero before the outstanding allocation completes, the job treats cleanup as certain. An in-memory probe simulated the assignment appearing on the next usage call. The runner opened another session and reported success while the first remained active. The real CLI acknowledges uncertain allocation timeouts in `commands/session.py:140–148`.
2. **Medium — scripts/team/usage.mjs:289–293.** A 310-digit balance becomes `Infinity`, passes parsing and produces zero usage. An in-memory probe reached `new`. Require finite numbers and a nonnegative integer assignment count.
3. **Low — scripts/test-team-route.mjs:541–560.** The download tests exercise permanent failure but never assert two download attempts or recovery on the second. Removing the retry preserves their expected outcomes.
4. **Low — handoffs/COLAB-GUARD-1-report.md:30.** Checkpoint retention is overstated. `scripts/team/colab.mjs:91` ignores checkpoint download failure. The underlying transfer gap predates this slice. Likewise, a successful CPU process that writes no result can still expose an earlier result at line 190.

**Review 7:** All five specific defects are fixed. Approval revocation, unique session names, exact approval paths, conflicting readings and missing rates, and failed result downloads are addressed. I found no additional approval bypass or kill-to-CPU regression.

Untested: Live Colab behavior, full suite and integrator undo checks. Reviewed the real CLI source, ran syntax and diff checks, and exercised failure paths in memory. Working tree remains clean.

Verdict for COLAB-GUARD-1: REQUEST_CHANGES
