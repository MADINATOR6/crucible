# COLAB-GUARD-1 review 7: Codex's check of the COLAB-GUARD-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/colab-guard at 8752238 (commit 875223872534c9ca0e36157e0d86b64ed95a2703), built by Claude (claude-code-cloud). Run through the run hook as job COLAB-GUARD-1-review7. Review cycle 7, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Do all of that"). Codex's text is unedited. Not yet fixed.

Findings:
1. **High — scripts/team/colab.mjs:119–133.** Revoking approval during the final `usage` call still permits `new`. An in-memory probe observed two subsequent approval reads returning empty, followed by allocation. Recheck job approval immediately before the final kill check.
2. **High — scripts/team/colab.mjs:59–63,150.** Session names repeat across runs. The installed CLI stores sessions by name. If a retry times out after server allocation but before updating that mapping, `stop` can successfully terminate the previous session. My probe left one active assignment while the job reported only “attempts used up.” Use unique session names per run.
3. **Medium — scripts/team/colab.mjs:119.** An archived approval under `team/approvals/archive/old.json` authorized the job in my probe. Removing the documented approval file therefore need not disable spending. Require the exact approval path.
4. **Medium — scripts/team/usage.mjs:286–289.** Conflicting balance lines of 190 and zero passed my probe because the first match wins. Missing rate lines also pass, contrary to report item 10.
5. **Medium — scripts/team/colab.mjs:92,179.** A failed result download still produces the claim that the result was kept when stopping fails.

Untested: No real CLI execution, paid runtime, suite rerun or independent nine undo checks. The configuration check and diff check passed. Review 6 findings 1, 2 and 4 are fixed for their reported cases. Finding 3 is partially fixed. Finding 5 remains excluded. I found no new kill-to-CPU path.

Verdict for COLAB-GUARD-1: REQUEST_CHANGES
