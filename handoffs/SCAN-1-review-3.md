# SCAN-1 review 3: Codex's check of the SCAN-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/scan-google-tokens at c984133 (commit c98413313a3cd34d9383d5ce4cced30395d452fc), built by Claude (claude-code-cloud). Run through the run hook as job SCAN-1-review3. Review cycle 3, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Mon 21 Dec 2026. All six new findings were reproduced in JavaScript (finding 7 is the line-by-line gap of review 2, left to the owner). Not yet fixed. Codex's text is unedited. Reworded on Tue 22 Dec 2026: the examples in square brackets stood as code; they are written in words because SCAN-1's own pattern would refuse this file once it merges. The review event holds the hash of the text as first saved, in commit 4883b70 (review 3) or 371ca2a (review 4).

Findings:
1. `ccx/policy.json:218`, `tools/codex-mcp/src/redact.js:32` — A JSON password ending in a backtick makes the policy consume the next field’s opening quote, exposing its secret. The bridge leaves a standalone password ending in a backtick entirely visible.
2. `tools/codex-mcp/src/redact.js:32` — Regression from d7ea5fa. A quoted password of 1,025 characters or an unterminated quoted password now remains entirely visible. Previously the bridge redacted up to its cap.
3. `ccx/policy.json:218`, `tools/codex-mcp/src/redact.js:32` — Both miss Python [an object with the quoted key password and a triple-quoted value: abc, a double quote, tail1234]. An embedded double quote terminates the match prematurely.
4. `ccx/policy.json:218` — [the quoted key password with a value of the marker, a doubled apostrophe and tail1234] passes unchanged despite containing more than the marker. Under en-AU, .NET also exempts `[REDACTED:emaİl]` while JavaScript catches it.
5. `ccx/policy.json:218` — Ordinary Python [an if line that compares field with the quoted word password, then a colon and continue] triggers the guard. Nested [an object under the quoted key password that holds the quoted key secret with a ten-letter value] changes again on a second redaction pass.
6. `tools/codex-mcp/test/bridge.test.js:421`, `handoffs/SCAN-1-report.md:87` — Moving both token patterns immediately before the key pattern, while retaining Bearer precedence, still passes all eight targeted bridge tests. The claimed ordering check does not isolate that change.
7. `scripts/team/guard.mjs:334` — The acknowledged multiline diff gap remains.

Untested: Windows PowerShell 5.1, real credentials, full suites and historical scans. Targeted redaction tests passed. No slowdown appeared in the new patterns on 60 KB hostile inputs.

Verdict for SCAN-1: REQUEST_CHANGES