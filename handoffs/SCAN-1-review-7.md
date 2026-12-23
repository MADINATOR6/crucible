# SCAN-1 review 7: Codex's check of the SCAN-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/scan-google-tokens at a49fdc5 (commit a49fdc5f8be335a1e186148845db17f945bf99fd), built by Claude (claude-code-cloud). Run through the run hook as job SCAN-1-review7. Review cycle 7, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Tue 22 Dec 2026 ("Fix and check both"). Codex's text is unedited except two test inputs written out in words in square brackets, because they are secret- or phone-shaped and guard diff refuses them. Claude reproduced findings 1 to 3 in JavaScript. Not yet fixed.

Findings:
1. **Medium — ccx/policy.json:219–220, tools/codex-mcp/src/redact.js:34–35.** Review 6’s `sk-` example is fixed, but whole-token redaction remains incomplete. For either prefix followed immediately by `AKIA`, 16 `B`s and `-tail`, both engines and the bridge expose `-tail`. The marker rule requires a character before the marker. With `xxxxx-` before `AKIA`, the bridge still exposes `-tail` after Bearer because Bearer consumes the prefix first.
2. **Medium — ccx/policy.json:218–219, scripts/team/core.mjs:58–60.** New privacy regression. For `[a quoted password key, a colon, then an Australian mobile number with a space before its last three digits]`, the baseline masks the entire phone number. HEAD exposes `678`. Likewise, an email containing `name.ya29.` followed by 22 letters exposes `name.` and the domain previously hidden. The new replacements disrupt subsequent privacy matching.
3. **Medium — ccx/policy.json:218.** `[:=](?!=)` also rejects a colon followed by `=`. Both engines leave `[a quoted password key, a colon, =, then ten letters]` visible and both scanners miss it. Adding one space after the colon catches it. Restrict the comparison exemption to `=`.
4. **Low — scripts/test-team-route.mjs:116–139, tools/codex-mcp/test/bridge.test.js:403–415.** Both new tests passed in-memory mutations changing the token minimum from 20 to 8 or 21. Pin 19 and 20 characters.

Review 6’s 11-space regression and missing refresh-token Bearer test are fixed. Moving either token rule before Bearer now fails the test. No new engine discrepancy or significant slowdown reproduced.

Untested: Full suites, Windows PowerShell 5.1, historical scans and the integrator’s random corpus. Targeted synthetic probes ran in Node and PowerShell 7.5.4.

Verdict for SCAN-1: REQUEST_CHANGES
