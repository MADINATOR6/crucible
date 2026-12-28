# COLAB-GUARD-1 review 9: Codex's check of the COLAB-GUARD-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/colab-guard at ca6dd44 (commit ca6dd440cf0b46b7e28d394abff538493f6a2430), built by Claude (claude-code-cloud). Run through the run hook as job COLAB-GUARD-1-review9. Review cycle 9, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Fix and check again"). Codex's text is unedited. Claude confirmed finding 1 in the CLI's source. Not yet fixed.

Findings:
1. **High — scripts/team/colab.mjs:71,86–88.** A final refusal can conceal an earlier uncertain allocation. The installed CLI retries timed-out and 502–504 allocation requests internally by default (`colab_cli/client.py:447–476`). A subsequent 412 or 400 produces a recognized refusal. An in-memory probe with the retry warning followed by either refusal produced two `new` calls, zero stops and no session warning. The earlier request may still complete. Set `COLAB_CLI_ASSIGN_RETRIES=0` for `new` and test that setting. Review 8’s direct timeout case is fixed, but the underlying risk remains.
2. **Low — handoffs/COLAB-GUARD-1-report.md:24.** The claimed 30-minute attempt limit exceeds what the code guarantees. `colab.mjs:94` allows 1,920 seconds for execution alone, plus separate allocation, transfer and cleanup timeouts.
3. **Low — handoffs/COLAB-GUARD-1-report.md:30.** The checkpoint wording is improved, but successful resumption remains conditional. `colab.mjs:92` ignores checkpoint upload failure. This is an older implementation gap. Qualify the report accordingly.

Review 8’s other fixes hold. The oversized balance is rejected, the second download succeeds under the new test, and an unchanged CPU result is suppressed. I found no additional approval bypass, kill-to-CPU path or stranded running event.

Untested: Live Colab, actual server behavior during overlapping allocation requests, the full suite and undo checks. The configuration check and `git diff --check` passed. I inspected the CLI source and exercised the guard in memory. The checkout remains clean.

Verdict for COLAB-GUARD-1: REQUEST_CHANGES
