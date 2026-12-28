# SCAN-1 review 5: Codex's check of the SCAN-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/scan-google-tokens at f204fd2 (commit f204fd2dc176d5940f8ffa9dbebddd9d511ef4af), built by Claude (claude-code-cloud). Run through the run hook as job SCAN-1-review5. Review cycle 5, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Push the backups, then fix and recheck all ... DO 1 2 and 3"). Not yet fixed. Codex's text is unedited except test inputs written out in words in square brackets, because they are secret- or address-shaped and guard diff refuses them.

Findings:
1. **High — ccx/policy.json:218, tools/codex-mcp/src/redact.js:39.** Review 4’s backtick examples are fixed, but both lists miss `[a PowerShell hashtable with the quoted key password and the value ab, a backslash, cd123]`. PowerShell treats the backslash literally. I confirmed eight characters, zero .NET findings and unchanged JavaScript output. The original bridge redacted it. A backslash immediately before a backtick-escaped double quote also exposes longer passwords.
2. **Medium — ccx/policy.json:218, tools/codex-mcp/src/redact.js:39.** Empty triple quotes are fixed, but six- and seven-character triple-quoted values still trigger the ordinary quote branch. The strict comparison is fixed in policy only. The bridge still rewrites `[the quoted word password, a strict comparison and fieldName with no space]`.
3. **Low — tools/codex-mcp/src/redact.js:39.** The whitespace and reported second-pass cases are fixed. However, `[password=, then token= and a quoted ten-letter value]` becomes `[the same two keys with the value redacted]`, then `[the first key alone with one marker]`.
4. **Low — scripts/test-team-route.mjs:119, tools/codex-mcp/test/bridge.test.js:407.** Both previously hidden mutations now fail. Moving only the refresh-token rule ahead of pattern 10 still passes. Both new bridge tests also pass with token rules between Bearer and the key rule.
5. **Low — handoffs/SCAN-1-report.md:51,70.** The two targeted edits landed, but TWINS still claims closing-quote termination. The corrected ordering example is stale after marker exemption. A plain token followed by a comma now gives identical results either way.

Untested: Full suites, Windows PowerShell 5.1 and the reported randomized run. Targeted in-memory probes found no new engine discrepancy or pathological slowdown through 240,000 spaces.

Verdict for SCAN-1: REQUEST_CHANGES
