# SCAN-1 review 4: Codex's check of the SCAN-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/scan-google-tokens at 146d482 (commit 146d482987dd158637ea8862e94f34f5bf48343f), built by Claude (claude-code-cloud). Run through the run hook as job SCAN-1-review4. Review cycle 4, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Mon 21 Dec 2026 ("Fix and recheck all"). Not yet fixed. Codex's text is unedited. Reworded on Tue 22 Dec 2026: the examples in square brackets stood as code; they are written in words because SCAN-1's own pattern would refuse this file once it merges. The review event holds the hash of the text as first saved, in commit 4883b70 (review 3) or 371ca2a (review 4).

Findings:
1. **ccx/policy.json:218, tools/codex-mcp/src/redact.js:37** — Both engines miss valid JSON [an object with the quoted key password and the value abc, a backtick, defg]. The literal backtick consumes the next character as an escape, reducing eight characters to seven. A backtick before an escaped double quote also exposes arbitrarily long passwords. Reproduced in Node and PowerShell.
2. **tools/codex-mcp/src/redact.js:37** — Eleven spaces after the colon leave a quoted password visible. The bridge caps whitespace at ten, while pattern 10 accepts unlimited whitespace. The bridge also misses U+0085.
3. **tools/codex-mcp/src/redact.js:37** — Redacting [an object with the quoted key password and the bare number 12345678, then a second field x that is true] twice removes the remaining field on the second pass. The replacement marker is interpreted as an array opener.
4. **ccx/policy.json:218** — Ordinary JavaScript `const a = "password" ===fieldName;` triggers the scan. An empty Python triple-quoted password followed by another field also triggers it.
5. **scripts/test-team-route.mjs:114** — Appending ` after` masks marker-exemption mistakes. In-memory mutations accepting arbitrary marker labels or moving token patterns before pattern 10 both passed the test.
6. **handoffs/SCAN-1-report.md:17,51,59** — The closing-quote description is stale. Reversing bridge token/key order changes output for an unquoted token followed by a comma and ordinary text.

Untested: Windows PowerShell 5.1, real credentials and historical scans. Linux passed 23/23. Both tree scans found zero matches across 991 files. Team-route passed 39/47 and bridge 33/41 amid sandbox process and localhost restrictions. All targeted redaction tests passed. No new slowdown observed.

Verdict for SCAN-1: REQUEST_CHANGES
