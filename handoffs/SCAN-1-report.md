## Result

SCAN-1 of PRACTICAL-10, a change to the secrets policy that the owner approved on Mon 21 Dec 2026: the secret scan and the redaction now catch Google sign-in tokens and secrets under a quoted key.

- `ccx/policy.json`: three patterns appended to `redaction.patterns`, as indices 10 to 12, so the ten existing patterns keep their numbers:
  - 10, `\bya29\.[0-9A-Za-z._-]{20,}`: Google access tokens. The class takes `.` so that a token with a `.c.` part also matches (ASSUMPTION: such tokens, from Compute Engine's metadata server, exist; the wider class costs nothing here).
  - 11, `\b1//0[0-9A-Za-z_-]{20,}`: Google refresh tokens.
  - 12: a key in quotes (`"…"` or `'…'`), then `:` or `=`, then a value of 8 or more characters, quoted or not. These are the JSON, Python and PowerShell forms that pattern 9 misses, because pattern 9 needs the `:` or `=` straight after the key. Its keys are pattern 9's plus `refresh_token` and `id_token`. The value may not start with `[REDACTED`, so a second pass leaves a redacted value alone, and the closing quote goes with the value, so `"access_token": "…"` becomes one marker.
  - The list has two readers, and both now use the new patterns: ccx on the PC (Protect-CcxText and Find-CcxSecrets, so `ccx verify`'s secrets stage and the memory-file check) and team-route in the cloud (redactText for events and the ledger, scanText for `guard diff`, `guard scan`, briefs and the gate).
- `tools/codex-mcp/src/redact.js`: the bridge that carries Codex's answers to Claude keeps its own list. It caught the quoted-key form already, but not the bare tokens, so it gains the two token patterns, with bounded repeats as that file requires.
- Tests, with every test value built at run time:
  - `scripts/test-ccx.ps1`: the case "all secret patterns redact, metadata-only scanning and truncation" gets one sample per new pattern, 13 in all.
  - `scripts/test-team-route.mjs`: a new test, "redaction: Google access and refresh tokens and quoted keys are caught; empty, short and redacted values are not".
  - `tools/codex-mcp/test/bridge.test.js`: a new test, "redact removes Google access and refresh tokens, bare or as a value".

INTENT: text holding a Google access or refresh token, or a secret under a quoted key, is now redacted in ccx state, team-route events and the ledger, and a change that adds one fails `guard diff` and `ccx verify`'s secrets stage. The reason: Reference/Quality_Scorecard.md showed such test values passing `guard scan`. The owner approved this change to the secrets policy on Mon 21 Dec 2026.

TWINS: the pattern list stands in two places, and both are fixed:
- ccx/policy.json, which ccx reads in PowerShell and team-route reads in JavaScript (turning the leading `(?i)` into a flag);
- the Codex bridge's own list in tools/codex-mcp/src/redact.js. Its key pattern already allows a quote after the key, so only the bare tokens were missing there.

There is no third list: `git grep` for the `AIza` pattern outside `archive/` finds only these two.

## Evidence

- `ccx/policy.json`
- `tools/codex-mcp/src/redact.js`
- `scripts/test-ccx.ps1`
- `scripts/test-team-route.mjs`
- `tools/codex-mcp/test/bridge.test.js`
- `handoffs/SCAN-1-report.md`

Whole-tree scan with the new patterns, in JavaScript and in .NET (PowerShell 7.5.4, Find-CcxSecrets):
- It read 990 of the 1,001 tracked files; the other 11 are binary or over 1 MB, which ccx also skips.
- Patterns 10 to 12 match nothing in either engine. So no file in the repository fails the new scan, and no such token was already committed.

.NET, with scripts/ccx-core.ps1 dot-sourced in pwsh:
- The suite case's loop, taken from test-ccx.ps1 unchanged except ConvertTo-Json in place of the Windows-only serializer, passes for all 13 samples.
- Each new sample redacts to exactly `[REDACTED]`, its first hit carries its own index, and a second pass changes nothing.
- Six clean texts give no hit: empty, short and already-redacted values, `ya29.` in prose, an unlisted key and a 7-character value.

Undo checks, one at a time, with the files restored and compared with cmp:
- The JS test fails (`# fail 1`) with HEAD's policy, and with each of these undone: pattern 10, pattern 11, pattern 12, the `.` in 10, 12's lookahead, and 12's closing quote.
- The bridge test fails with HEAD's redact.js.

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check && node --test --test-timeout=60000 tools/codex-mcp/test/bridge.test.js`

```text
# tests 47
# pass 47
# fail 0
ok   registry: 12 workers, 8 steps
ok   quotas: 35 meters, 20 task classes
ok   policy: prefixes and limits name known workers
ok   golden.yaml: 0 slice(s)
ok   pilot.yaml: 2 slice(s)
ok   pilot_c.yaml: 3 slice(s)
ok   pilot_c_gpu.yaml: 0 slice(s)
ok   pilot_gpu.yaml: 0 slice(s)
ok   practical10.yaml: 2 slice(s)
ok   ledger: 287 rows
ok   experience store: 9 entries, 1 verified
# tests 40
# pass 40
# fail 0
```

Lessons: a pattern list can stand in more than one file (here the secrets policy and the Codex bridge); before adding a pattern, `git grep` for one that is already there to find every copy.

Status: done
Worker: claude-code-cloud
Branch: claude/scan-google-tokens
Commit: integrator
Untested: `scripts/test-ccx.ps1` needs Windows PowerShell 5.1 and was not run. Its case loop passed on PowerShell 7.5.4 here (next owner: the owner, `scripts\test-ccx.ps1` on the PC). The bridge runs on the PC, so its new patterns take effect only after a pull and a restart of the bridge there (next owner: the owner). No real Google token was used. That access tokens start `ya29.` and refresh tokens `1//0` comes from public descriptions, not from Google's documentation read today (next owner: Codex, the reviewer). A key with a prefix (`"db_password"`) still passes the ccx list, as before; the bridge catches it (next owner: the integrator, as its own change to the secrets policy, which needs the owner's approval).
