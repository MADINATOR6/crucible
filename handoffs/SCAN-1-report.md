## Result

SCAN-1 of PRACTICAL-10, a change to the secrets policy that the owner approved on Mon 21 Dec 2026: the secret scan and the redaction now catch Google sign-in tokens and secrets under a quoted key.

- `ccx/policy.json`: three patterns appended to `redaction.patterns`, as indices 10 to 12, so the ten existing patterns keep their numbers. The pattern that reads the context comes before the bare tokens:
  - 10: a key in quotes (`"…"` or `'…'`), then `:` or `=`, then a value of 8 or more characters. This is the JSON, Python and PowerShell form that pattern 9 misses, because pattern 9 needs the `:` or `=` straight after the key. Its keys are pattern 9's plus `refresh_token` and `id_token`.
    - A quoted value is taken up to its closing quote, spaces, apostrophes and escaped quotes included.
    - An unquoted value stops at a space, a quote, `,`, `;` or `}`.
    - A value that is exactly a redaction marker (`[REDACTED]`, or team-route's `[REDACTED:secret]` and the like) is left alone, so saved redacted text is not flagged again.
    - Capital keys match under every culture: the `i` in `api`, `id` and `client` is written `[iI]`, because .NET's case-blind matching follows the culture, and Turkish lowercases `I` to a dotless `ı`.
  - 11, `(?<![0-9A-Za-z_])ya29\.[0-9A-Za-z._-]{20,}`: Google access tokens. The class takes `.` so that a token with a `.c.` part also matches (ASSUMPTION: such tokens, from Compute Engine's metadata server, exist; the wider class costs nothing here).
  - 12, `(?<![0-9A-Za-z_])1//[0-9A-Za-z_-]{20,}`: Google refresh tokens. Google's own example on its page "Using OAuth 2.0 for Web Server Applications", read on Mon 21 Dec 2026, starts `1//x`.
  - 11 and 12 start after a character that is not an ASCII letter, digit or `_`, not after `\b`: .NET's `\b` counts a letter such as `é` as a word character, while JavaScript's does not, so `\b` would make the two engines differ.
  - The list has two readers, and both now use the new patterns:
    - ccx on the PC, through Protect-CcxText and Find-CcxSecrets, so `ccx verify`'s secrets stage and the memory-file check;
    - team-route in the cloud, through redactText for events and the ledger, and scanText for `guard diff`, `guard scan`, briefs and the gate.
- `tools/codex-mcp/src/redact.js`: the bridge that carries Codex's answers to Claude keeps its own list. It caught the quoted-key form already, but not the bare tokens, so it gains the two token patterns. They come last, after Bearer and the key patterns, with bounded repeats as that file requires.
- Tests, with every test value built at run time:
  - `scripts/test-ccx.ps1`: the case "all secret patterns redact, metadata-only scanning and truncation" gets one sample per new pattern, 13 in all.
  - `scripts/test-ccx-linux.ps1`: a new case for the two .NET-only rules, a token after `é` and capital keys under tr-TR.
  - `scripts/test-team-route.mjs`: a new test, "redaction: Google access and refresh tokens and quoted keys are caught; empty, short and redacted values are not".
  - `tools/codex-mcp/test/bridge.test.js`: a new test, "redact removes Google access and refresh tokens, bare or as a value".

Fix round 1 (Codex's review 1, handoffs/SCAN-1-review-1.md on the integration branch). All seven findings were read in the code, reproduced and held:

1. In the bridge, the token patterns ran before Bearer, so `Bearer ya29.…+suffix` left `+suffix` visible. They now come last.
2. Pattern 10 stopped a quoted value at a space or an apostrophe, so a password of three words (four blue birds) was missed and a longer first word was half redacted. A quoted value now runs to its closing quote.
3. An unquoted value took the comma and the next key's opening quote, so in an object holding an unquoted password of eight digits and then a quoted secret, the secret stayed visible. An unquoted value now stops at `,`, `;` and `}`.
4. Requiring `1//0` missed refresh tokens such as Google's own `1//x…` example. Both lists now take `1//`.
5. .NET missed a token glued to a letter such as `é` (its `\b`), and under Turkish culture it missed `"API_KEY"`. Patterns 11 and 12 use the ASCII lookbehind, and pattern 10 writes `[iI]`.
6. The exemption covered any value that started with a marker, so a password value of `[REDACTED]extra` kept `extra`. Now only a value that is exactly a marker is exempt.
   - Codex's second example, `password=` followed by a quoted secret key and its value, still changes on a second pass. Pattern 10 hides the quoted key and value in the first pass, and the second pass folds the `password=` keyword and the marker after it into one marker, because pattern 9 takes a marker after its keyword. That is old behaviour of pattern 9, and the second pass only hides more.
   - Pattern 9 is not changed here, because the same exemption there would change what CAPS-1's settle test stores. Team-route's ledger runs the redaction until a row settles (CAPS-1).
7. The report said no token had been committed, from a scan of the current files. It now says what was scanned: the current tree and the history this shallow clone holds.

INTENT: text holding a Google access or refresh token, or a secret under a quoted key, is now redacted in ccx state, team-route events and the ledger, and a change that adds one fails `guard diff` and `ccx verify`'s secrets stage. The reason: Reference/Quality_Scorecard.md showed such test values passing `guard scan`. Fix round 1: quoted values are taken whole, unquoted ones stop at a separator, `1//` replaces `1//0`, only an exact marker is exempt, and the bridge redacts Bearer first, because Codex's review 1 showed secrets left visible in each case. The owner approved this change to the secrets policy on Mon 21 Dec 2026.

TWINS: the pattern list stands in two places, and both are fixed:
- ccx/policy.json, which ccx reads in PowerShell and team-route reads in JavaScript (turning the leading `(?i)` into a flag);
- the Codex bridge's own list in tools/codex-mcp/src/redact.js. Its key pattern already took quoted values whole, so only the bare tokens, and their place after Bearer, were missing there.

There is no third list: `git grep` for the `AIza` pattern outside `archive/` finds only these two. The two .NET differences of finding 5 stand in older patterns too, and are not fixed here:
- `\b` in patterns 1 to 9;
- the culture in pattern 9's `(?i)` with `api` and `client`.

Next owner for both: the integrator, as their own change to the secrets policy, which needs the owner's approval. Codex also noted that the e-mail pattern in scripts/team/guard.mjs (and its twin in scripts/team/core.mjs) slows down quadratically on long text; that is outside this slice (next owner: the integrator).

## Evidence

- `ccx/policy.json`
- `tools/codex-mcp/src/redact.js`
- `scripts/test-ccx.ps1`
- `scripts/test-ccx-linux.ps1`
- `scripts/test-team-route.mjs`
- `tools/codex-mcp/test/bridge.test.js`
- `handoffs/SCAN-1-report.md`

What was scanned for patterns 10 to 12:
- The current tree: 991 of the 1,002 tracked files, in JavaScript and in .NET (PowerShell 7.5.4, Find-CcxSecrets). The other 11 are binary or over 1 MB, which ccx also skips. No file matches.
- The history this shallow clone holds: 200 commits, Sun 6 Dec to Mon 21 Dec 2026, with 100,163 added lines. No line matches.
- Older history was not checked.

.NET, with scripts/ccx-core.ps1 dot-sourced in pwsh:
- The test-ccx.ps1 case's loop, taken from the file unchanged except ConvertTo-Json in place of the Windows-only serializer, passes for all 13 samples.
- 14 caught texts and 8 clean ones give the same results as in JavaScript, under en-AU and tr-TR. Each caught text redacts to its marker, and a second pass changes nothing.

Undo checks, one at a time, with the files restored and compared with cmp:
- The JS test fails (`# fail 1`) with each of these: HEAD's policy, review 1's policy (ce27d70), `1//0`, a quoted value that stops at a space, an unquoted value that takes the comma, the prefix-only exemption, and no exemption.
- The ASCII lookbehind and `[iI]` change nothing in JavaScript. Undone, each fails on .NET: the new Linux case fails with each.
- The bridge test fails with review 1's redact.js (Bearer `+suffix`) and with `1//0`.

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check && node --test --test-timeout=60000 tools/codex-mcp/test/bridge.test.js && pwsh -NoProfile -File scripts/test-ccx-linux.ps1`

```text
node --test --test-timeout=120000 scripts/test-team-route.mjs
# tests 47
# pass 47
# fail 0
node scripts/team-route.mjs check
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
node --test --test-timeout=60000 tools/codex-mcp/test/bridge.test.js
# tests 40
# pass 40
# fail 0
pwsh -NoProfile -File scripts/test-ccx-linux.ps1
PASS SCAN-1: Google tokens and quoted keys redact after a letter and under Turkish culture
23/23 passed
```

Lessons: a pattern list can stand in more than one file (here the secrets policy and the Codex bridge); before adding a pattern, `git grep` for one that is already there to find every copy. A pattern shared by .NET and JavaScript must not use `\b` or `(?i)` with an `i` in it: `\b` differs on non-ASCII letters, and .NET's case-blind matching follows the culture.

Status: done
Worker: claude-code-cloud
Branch: claude/scan-google-tokens
Commit: integrator
Untested: `scripts/test-ccx.ps1` needs Windows PowerShell 5.1 and was not run; its case loop passed on PowerShell 7.5.4 here, and whether .NET Framework 4.8 behaves as .NET 9 did under tr-TR is UNKNOWN (next owner: the owner, `scripts\test-ccx.ps1` on the PC). The bridge runs on the PC, so its new patterns take effect only after a pull and a restart of the bridge there (next owner: the owner). No real Google token was used: the `ya29.` prefix is from public descriptions, not from Google's documentation, and `1//` is from Google's documented example (next owner: Codex, the reviewer). History older than this shallow clone was not scanned (next owner: the owner, a scan of a full clone on the PC). A key with a prefix (`"db_password"`) still passes the ccx list, as before; the bridge catches it (next owner: the integrator, as its own change to the secrets policy, which needs the owner's approval).
