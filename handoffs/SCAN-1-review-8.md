# SCAN-1 review 8: Codex's check of the SCAN-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/scan-google-tokens at b4d7bb2 (commit b4d7bb26325395aaf288227a0ec187f04057d529), built by Claude (claude-code-cloud). Run through the run hook as job SCAN-1-review8. Review cycle 8, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Fix and check again"). Codex's text is unedited. Claude reproduced all three findings in JavaScript. Not yet fixed.

Findings:
1. **Medium — `ccx/policy.json:219–220`, `tools/codex-mcp/src/redact.js:34–35`.** An access token followed immediately by a period and a refresh token leaves the refresh token’s entire body visible. Pattern 11 consumes the `1` in the second prefix. Reproduced in .NET, cloud and bridge. Both scanners detect the original tokens.
2. **Medium — `tools/codex-mcp/src/redact.js:34–37`.** Review 7 finding 1 is partially fixed. Both prefixes followed by `AKIA`, sixteen `B` characters, nine hyphens and a 25-letter tail expose that tail, including after Bearer. The new `{0,8}` limit causes this. The bridge test still passes when that limit is reduced to one.
3. **Medium — `scripts/team/core.mjs:62–64`.** An email address followed immediately by a period and an access token beginning with `0` exposes the token body. EMAIL consumes `ya` from the prefix before the token rule runs. This leaves a promised token unprotected while preserving the old email redaction.

Review 7 findings 2, 3 and 4 are fixed. I confirmed the previous phone and email examples, `:=` handling, and the 19/20-character boundary. No additional engine discrepancy or slowdown emerged in targeted probes.

Untested: Full suites, integrator fuzz campaigns, branch-wide scans and Windows PowerShell 5.1 were not independently rerun. I used read-only Node and PowerShell probes against synthetic inputs and compared the previous implementation.

Verdict for SCAN-1: REQUEST_CHANGES
