# SCAN-1 review 6: Codex's check of the SCAN-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/scan-google-tokens at 8ad6abd (commit 8ad6abd33b46534f0f59891a2b1a2b8f3b39639e), built by Claude (claude-code-cloud). Run through the run hook as job SCAN-1-review6. Review cycle 6, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Do all of that"). Codex's text is unedited except one test input written out in words in square brackets, because it is secret-shaped and guard diff refuses it. Not yet fixed.

Findings:
1. **High — tools/codex-mcp/src/redact.js:39.** A valid Python chained assignment, `[password, 11 spaces, =, then client_secret = and a quoted ten-letter value]`, exposes the entire value after both passes. The baseline bridge hid it. Removing the whitespace cap lets the outer match consume the inner key. Both policy readers also expose it. Review 5 finding 3’s explanation holds for `token=` specifically, but longer keys defeat it.
2. **Medium — ccx/policy.json:213,219–220 and tools/codex-mcp/src/redact.js:16,42–43.** Both engines expose a Google-shaped token’s prefix when its body contains 18 `a` characters followed by `-sk-` and 24 `b` characters. The earlier `sk-` rule consumes the suffix before the Google rule runs. Scanning detects it, but redaction leaves 18 credential characters visible.
3. **Low — tools/codex-mcp/test/bridge.test.js:407.** Moving only the refresh rule before Bearer passes the targeted tests while exposing `+suffix`. Review 5 finding 4 is fixed in the policy tests. The bridge needs the equivalent refresh assertion.

Review 5 finding 1 is fixed. Finding 2’s accepted over-redaction rationale holds. Finding 5’s cited report lines were corrected, although the order claim at handoffs/SCAN-1-report.md:69 remains too broad for unquoted tokens with glued suffixes.

Untested: Full suites, Windows PowerShell 5.1, historical scans and independent second review. Seven targeted bridge tests, the policy cases, Linux culture assertions and all 13 PowerShell samples passed. No new engine discrepancy or matching slowdown observed.

Verdict for SCAN-1: REQUEST_CHANGES
