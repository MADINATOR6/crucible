## Result

SCAN-1 of PRACTICAL-10, a change to the secrets policy that the owner approved on Mon 21 Dec 2026: the secret scan and the redaction now catch Google sign-in tokens and secrets under a quoted key, within the Known limits below.

- `ccx/policy.json`: three patterns appended to `redaction.patterns`, as indices 10 to 12, so the ten existing patterns keep their numbers. The pattern that reads the context comes before the bare tokens:
  - 10: a key in quotes (`"…"` or `'…'`), then `:` or `=`, then a value of 8 or more characters. This is the JSON, Python and PowerShell form that pattern 9 misses, because pattern 9 needs the `:` or `=` straight after the key. Its keys are pattern 9's plus `refresh_token` and `id_token`.
    - A quoted value is hidden to the end of its line (fix round 3; rounds 1 and 2 took it to the quote that opened it). When that line ends in `:` or `=`, or in a quote with `:` or `=` next on a later line, the line with that value goes too (fix round 8).
    - An unquoted value stops at white space, a quote, `,`, `;` or `}`.
    - Fix round 3 replaced the two rules that stood here (markers in any letter case exempt; `[iI]` for capital keys): see Fix round 3 below.
    - The two engines give the same result. White space around the `:` or `=` is spelled out as the union of what .NET's and JavaScript's `\s` take, since they differ at U+0085 and U+FEFF. An escape is a backslash and any character but a line break, not `\\.`: the two engines read `.` differently at U+2028.
  - 11 and 12, Google access tokens (after `ya29.`) and refresh tokens (after `1//`): 20 or more characters of the token's class, or fewer when an earlier pattern has put its marker at the token's start or inside it (fix rounds 6 and 7). The access token's class takes `.` so that a token with a `.c.` part also matches (ASSUMPTION: such tokens, from Compute Engine's metadata server, exist; the wider class costs nothing here).
  - Google's own example of a refresh token on its page "Using OAuth 2.0 for Web Server Applications", read on Mon 21 Dec 2026, starts `1//x`.
  - 11 and 12 start after a character that is not an ASCII letter, digit or `_`, not after `\b`: .NET's `\b` counts a letter such as `é` as a word character, while JavaScript's does not, so `\b` would make the two engines differ.
  - 12 also does not start behind `+` or `/` with 64 or more characters of `0-9A-Za-z+/` before it, which is packed data (base64) and no token (fix round 8).
  - The list has two readers, and both now use the new patterns:
    - ccx on the PC, through Protect-CcxText and Find-CcxSecrets, so `ccx verify`'s secrets stage and the memory-file check;
    - team-route in the cloud, through redactText for events and the ledger, and scanText for `guard diff`, `guard scan`, briefs and the gate.
- `tools/codex-mcp/src/redact.js`: the bridge that carries Codex's answers to Claude keeps its own list. It gains the two token patterns and, since fix round 7, one for what is glued to a hidden piece after Bearer or Basic. Since fix round 6 its key pattern is the one it had before this slice, so the bridge parts of fix rounds 1 to 5 below, apart from the tokens and their place, are history. The new patterns come last, with bounded repeats as that file requires.
- `scripts/team/core.mjs`: `redactText` runs the three new patterns after the addresses and phone numbers (fix round 7).
- Tests, with every test value built at run time:
  - `scripts/test-ccx.ps1`: the case "all secret patterns redact, metadata-only scanning and truncation" gets one sample per new pattern, 13 in all.
  - `scripts/test-ccx-linux.ps1`: a new case for the two .NET-only rules, a token after `é` and capital keys under tr-TR.
  - `scripts/test-team-route.mjs`: a new test, "redaction: Google access and refresh tokens and quoted keys are caught; empty, short and redacted values are not".
  - `tools/codex-mcp/test/bridge.test.js`: one new test, "redact removes Google access and refresh tokens, bare or as a value".

Fix round 1 (Codex's review 1, handoffs/SCAN-1-review-1.md on the integration branch). All seven findings were read in the code, reproduced and held:

1. In the bridge, the token patterns ran before Bearer, so `Bearer ya29.…+suffix` left `+suffix` visible. They now come last.
2. Pattern 10 stopped a quoted value at a space or an apostrophe, so a password of three words (four blue birds) was missed and a longer first word was half redacted. A quoted value now runs to its closing quote.
3. An unquoted value took the comma and the next key's opening quote, so in an object holding an unquoted password of eight digits and then a quoted secret, the secret stayed visible. An unquoted value now stops at `,`, `;` and `}`.
4. Requiring `1//0` missed refresh tokens such as Google's own `1//x…` example. Both lists now take `1//`.
5. .NET missed a token glued to a letter such as `é` (its `\b`), and under Turkish culture it missed `"API_KEY"`. Patterns 11 and 12 use the ASCII lookbehind, and pattern 10 writes `[iI]`.
6. The exemption covered any value that started with a marker, so a password value of `[REDACTED]extra` kept `extra`. Now only a value that is exactly a marker is exempt.
   - Codex's second example, `password=` followed by a quoted secret key and its value, still changes on a second pass. Pattern 10 hides the quoted key and value in the first pass, and the second pass folds the `password=` keyword and the marker after it into one marker, because pattern 9 takes a marker after its keyword. That is old behaviour of pattern 9, and the second pass only hides more.
   - Pattern 9 is not changed here, because the same exemption there would change what CAPS-1's settle test stores. CAPS-1, not merged yet, makes team-route's ledger run the redaction until a row settles; on this branch the ledger redacts once (scripts/team/core.mjs:113).
7. The report said no token had been committed, from a scan of the current files. It now says what was scanned: the current tree and the history this shallow clone holds.

Fix round 2 (Codex's review 2, handoffs/SCAN-1-review-2.md on the integration branch, the last review the two-cycle cap allows). All six findings were reproduced in JavaScript and in .NET. Five are fixed with tests; the third is in the merge gate and is left to the owner:

1. A doubled apostrophe in a PowerShell or YAML single-quoted value ended the value, so such a value was missed or kept its tail. Python's prefixed (`r'…'`) and triple-quoted strings were missed. Both lists now take doubled quotes, PowerShell's backtick escape and an `r`, `b`, `u` or `f` prefix. Triple quotes need no rule of their own: the undo check showed that a rule for them changed nothing, so it was taken out.
2. In the bridge, a value opened by one kind of quote could run to the next quote of the other kind, across fields. An empty password followed by a secret holding an apostrophe showed the secret's tail after one pass. Each branch now starts only after its own opening quote.
3. Not fixed here: `guard diff` scans each added line on its own, so a key and its value on two added lines pass it. Whole-text scans catch them: `guard scan`, and ccx's secrets stage, which reads whole files. The INTENT line now says so. The fix is a change to scripts/team/guard.mjs, which is part of the merge gate and outside this slice (next owner: the integrator, on the owner's yes).
4. Any marker label, such as `[REDACTED:fiction]`, was exempt; now only the labels the code writes are. The white space around the separator differed between the engines (U+0085 only in .NET, U+FEFF only in JavaScript); both now take both. Lower-case `[redacted]` stays exempt, as above.
5. No test pinned the order of pattern 10 and the token patterns. A token under a quoted key now pins it in both engines: with the order reversed, the key stays visible and the test fails.
6. The report said the ledger runs the redaction until a row settles. That is CAPS-1's change, which is not merged; on this branch the ledger redacts once. The text now says so.

Fix round 3 (Codex's review 3, handoffs/SCAN-1-review-3.md on the integration branch, a third cycle past the cap of two, approved by the owner together with a change of design). All six code findings were reproduced in JavaScript, and the en-AU one in .NET. Rounds 1 and 2 patched where a quoted value ends, and each review found new ways for that reading to fail. So the owner chose to hide too much rather than too little:

- Pattern 10 and the bridge's key pattern now hide a value that opens with a quote, `{` or `[` to the end of its line, with whatever follows it there. That covers findings 1 to 3 (a backtick before the closing quote, a value over 1,024 characters or with no closing quote, an inner quote in Python's triple quotes) and the nested object of finding 5, which now settles in one pass. An unquoted value still stops at a separator. The end of the line is a line break, so the next line is untouched.
- A quoted value still needs 8 characters before its quote ends (an escape or a doubled quote counts as one, and triple quotes need 8 characters after them). So an empty value, a short value and a placeholder in prose such as `"…"` are left alone, as before. Without this rule, two lines in this repository's own notes (Reference/Quality_Scorecard.md and MEMORY.md, each with `"access_token": "…"` in a sentence) would have failed the scan.
- Finding 4: a marker is exempt only when nothing but closing punctuation follows it on its line, so `'[REDACTED]''tail1234'` and a marker followed by another field are hidden. Pattern 10 no longer uses `(?i)`. Its keys are spelled letter by letter (`[pP][aA]…`), so .NET's culture cannot fold anything. Only the exact, lower-case markers the code writes are exempt, and `[REDACTED:emaİl]` under en-AU is now hidden, as in JavaScript. A marker in other letter case, such as `[redacted]`, is no longer exempt.
- Finding 5's first case is the accepted cost: a line of code that compares a field with the quoted word password and then has a colon and a word of 8 letters (Codex's Python example) still reads as a secret, and a test pins that it does. The current tree has no such line; this report's first draft quoted the example and failed `guard diff` for it.
- Finding 6, on the order of the bridge's patterns, is replaced by fix round 6, item 3.
- Finding 7, `guard diff` reading one added line at a time, is unchanged and still waits for the owner (fix round 2, item 3).
- Speed, on 61 kB hostile texts: 1 ms or less in JavaScript and 14 ms or less in .NET.

Fix round 4 (Codex's review 4, handoffs/SCAN-1-review-4.md on the integration branch, an extra check the owner approved; this round on the owner's yes of Tue 22 Dec 2026). All six findings were reproduced and are fixed the same way in both lists where both have them:

1. A backtick took the next character as an escape, so a value of 8 characters with a backtick was missed, and one before a backslash-escaped quote exposed the rest. A backtick is now an ordinary character unless a double quote follows it (PowerShell's escape).
2. The bridge allowed 10 white-space characters around the separator and missed U+0085. It now takes any number, and U+0085. That stays linear, since no value starts with white space: a 60,000-space text takes 2 ms.
3. A second bridge pass read the marker of an unquoted value as an array and hid the next field. A marker with nothing glued to it is now no value there.
4. `"…" ===fieldName` and an empty triple-quoted value before another field read as secrets. A separator followed by `=` is no separator in pattern 10, and an empty triple-quoted value is left alone in both lists (fix round 5, item 2, says from which length one is hidden).
5. The test put " after" behind every case, which ends the marker exemption and hid two mutations. Each case now also runs as the last thing on its line; any marker label, and the tokens before pattern 10, each fail the test.
6. This report's closing-quote text and its claim about the order are corrected above.

Fix round 5 (Codex's review 5, handoffs/SCAN-1-review-5.md on the integration branch; on the owner's yes of Tue 22 Dec 2026, "Do all of that"):

1. Both lists took a backslash only as an escape, but PowerShell reads it as an ordinary character, so a hashtable value of 8 characters with one backslash was missed (this slice's bridge had made that worse), and a backslash before PowerShell's escaped quote exposed the rest. A backslash is now tried both ways, and the reading that hides more wins. The cost: a value whose last character is an escaped backslash or that is only an escaped quote can count characters after its end, so a shorter value can be hidden with its line.
2. Not changed, by the owner's rule to hide too much: a triple-quoted value of 6 or 7 characters is hidden too, because its closing quotes can be read as a doubled quote. Up to 5 characters it is left alone, and a test pins 3 and 0. The strict comparison is exempt in pattern 10 only; the bridge has always read `==` after a key as a separator, and leaving it could show a value.
3. Not changed: an unquoted key directly behind another (`password=`, then `token=` and a quoted value) hides the value in the first pass, and a second pass hides the word `token` too. No secret shows after either.
4. The test now has a refresh token as the whole value under a quoted key, so moving either token pattern before pattern 10 fails it.
5. The TWINS line and the order text are corrected.

Checked again for this round: 20,000 random strings gave no difference between JavaScript and .NET, and a second bridge pass changed none; seven hostile texts of 54,000 to 60,000 characters took at most 2.1 ms; and pattern 10 finds nothing in the integration branch (1,070 files) or in this slice, COLAB-GUARD-1 and CAPS-1. GUARD-LINES-1's branch still holds the two saved reviews in their old wording, which the integration branch has reworded. Undo checks, each failing a test: round 4's policy, round 4's bridge, and the refresh-token pattern moved before pattern 10.

Fix round 6 (Codex's review 6, handoffs/SCAN-1-review-6.md on the integration branch; on the owner's yes of Tue 22 Dec 2026, "Fix and check both", to Claude's proposal to make the slice smaller):

1. The bridge's rewritten key pattern is taken out, and the old one is back unchanged. The rewrite had made a case worse: a password key, 11 spaces, then `=` and another key with a quoted value showed the value that the old bridge hid. The bridge is now its old list followed by the two token patterns, so it cannot show a secret that it hid before; 20,000 random strings confirm it. The cost: what the rewrite caught beyond the old pattern is not caught by the bridge (see Known limits).
2. A token that holds a piece an earlier pattern takes (an `sk-` text or an AWS key id inside it) kept its other pieces. Both lists now take what stands on both sides of such a marker, also with several markers and with 20 or more characters before the first.
3. The bridge's test now has a refresh token with a glued suffix after Bearer, so moving either token pattern before Bearer fails it.

Checked for this round: 20,000 random strings, no difference between JavaScript and .NET, and no string where the bridge shows more than before this slice or needs a second pass that the old one did not; six hostile texts of 60,000 characters took at most 3.0 ms; pattern 10 to 12 find nothing in the integration branch (1,086 files), this slice, COLAB-GUARD-1 or CAPS-1, and only the two known old reviews in GUARD-LINES-1. Undo checks, each failing a test: the marker rule of pattern 11 and of pattern 12, the bridge's marker rule, one marker only, and the refresh token before Bearer.

Fix round 7 (Codex's review 7, handoffs/SCAN-1-review-7.md on the integration branch; on the owner's yes of Tue 22 Dec 2026, "Fix and check again"). All four findings were reproduced and are fixed:

1. A token whose first characters are a piece that an earlier pattern takes (an AWS key id straight after the prefix) kept its tail; so did the bridge after Bearer, whose pattern stops at the marker. Both lists now take a token that starts with a marker, also with several pieces, and the bridge takes what is glued to a marker after Bearer or Basic. A prefix with a marker and nothing glued to it stays, as before.
2. In the cloud, a new pattern could take part of a phone number or an address and leave the rest unknown to the pattern behind it, so digits and names showed that were hidden before this slice. `redactText` now runs the patterns that know the markers last, over what everything else left. So for the cloud, as for the bridge, the output is the old output with more hidden, never less. The slice therefore owns `scripts/team/core.mjs` too; the integrator adds it to the live task spec. `ccx` has no patterns for addresses or phone numbers, and `scanText` reads the raw text, so neither changes.
3. Pattern 10 exempted `:` before `=` along with `==`. Now only `==` is exempt.
4. The tests pin 19 and 20 characters in both lists and both engines.

Checked for this round:
- 20,000 random strings that also hold phone numbers and addresses: neither the bridge nor the cloud shows a piece that the version before this slice hid.
- 18,129 random tokens built around pieces of seven other secret shapes, in five contexts: no letter or digit of a token's body stays in the bridge, the cloud or the policy list alone.
- JavaScript and .NET differ on 113 of the 20,000 strings, each with an accented letter: an older pattern's `\b` (TWINS, below). None differs without one.
- In 17 strings a second cloud pass hides a little more than the first; in the six that were printed, a quoted key stands before a short value and a second quoted key, and the second pass hides the first key too.
- 48 hostile texts of 60,000 characters took at most 5.2 ms in both lists.
- Patterns 10 to 12 find nothing in the integration branch (1,103 files), this slice, COLAB-GUARD-1 or CAPS-1, and only the two known old reviews in GUARD-LINES-1.
- Eleven undo checks, each failing a test: the `:=` exemption, the new patterns before the addresses, a piece at the start (each pattern of the policy, and the bridge), only the secret marker known, no Bearer rule, and 19 or 21 characters (policy and bridge).

After Codex's reviews 8 and 9 (3 Medium; then 1 Medium and 1 Low, all reproduced) no code changed in those rounds. What they found is the first of the Known limits below, by the owner's decision, and where the rounds above say that a token is hidden whole, that limit applies. The first wording of the limit, which review 9 read, still promised that a token between two separators is always hidden whole; that was wrong and is withdrawn. What the design and the runs back:
- The new patterns run after all the older ones, in the bridge, in ccx and in the cloud (there after the addresses and phone numbers too), so what the older ones hide stays hidden.
- 5,544 texts: each kind of token behind seven neighbours (nothing, a word, an address, a phone number, an AWS key id, each kind of token), with nothing or one of 35 characters between them and 11 endings. None shows more of the token than before this slice, in the cloud or the bridge. `guard scan`'s check stays silent only in the first case of the limit. .NET and JavaScript report the same texts.
- 12,750 random tokens alone between spaces, built from hidden pieces, letters and runs of separators: the cloud hides every letter and digit of all of them, the bridge of all but 31, each with more than 8 separators after a hidden piece. `guard scan`'s check reports all of them.

Fix round 8 (Codex's review 10, handoffs/SCAN-1-review-10.md on the integration branch; on the owner's yes of Wed 23 Dec 2026 AEDT, "Fix and check SCAN-1"):

1. High: pattern 10 took the rest of the line, and with it a second quoted key at the line's end, so that key's value on the next line stayed visible in ccx and the cloud. The same happened with the `:` on the next line, and with `{` or a quote before a short inner field. The rest of the line now runs on to the line that holds the value, as often as needed. A text that was reported before still is, and no other. Inside a file ccx may name fewer lines: two matches on two lines are now one, reported at the first line.
2. Low: a configuration line that reads a password from an environment variable, under a quoted key, fails the scan. It is now a Known limit.
3. Low: the line on separators in the Known limits is corrected.
4. Found by the integrator, not by Codex: pattern 12 matched projects/demos/dent-map/car.js, which came to main on Tue 22 Dec 2026. Its 801,660 characters of base64 hold `+1//` by chance, so `ccx verify`'s secrets stage would have failed on it. Pattern 12 now skips such data. The bridge's pattern is unchanged: it scans no files, and hiding more there does no harm.

Checked for this round:
- 150,000 random texts of one to five fields, with line breaks and other white space around the separators. 312,682 values are hidden when their field stands alone, and all of them are hidden inside the texts; before this round 78,202 of them stayed visible there. None shows that 31de57e or c5c580f hid. The scan's answer is the same as at c5c580f for each text.
- On 8,000 of these texts .NET and JavaScript hide the same. A second cloud pass hides more in 10,422 of the 150,000, the same number as at c5c580f: a secret key before the first marker goes too.
- 16 hostile texts of 60,000 characters took at most 1.2 ms in JavaScript, and 7 at most 4 ms in .NET.
- The 5,544 and the 12,750 texts of the round before give the same results.
- Patterns 10 to 12 find nothing in main (7194240, 766 files), the integration branch (25a8fff, 1,204), COLAB-GUARD-1 or CAPS-1, and only the two known old reviews in GUARD-LINES-1. This replaces the older counts in this report.
- Main, GUARD-LINES-1, CAPS-1, COLAB-GUARD-1 and this slice merged together in a scratch clone: no conflict, 76 of 76 tests, check exit 0.
- Five undo checks of finding 1, each failing the JavaScript test: no line that ends in a separator, no separator on the next line, one further line only, and 8 characters taken before the search in the `{` branch and in the apostrophe branch. The JavaScript and Linux tests both fail on the pattern of c5c580f; the packed-data test fails without the rule in finding 4.

Fix round 9 (Codex's review 11, handoffs/SCAN-1-review-11.md on the integration branch; on the owner's yes of Wed 23 Dec 2026 AEDT, "Fix what needs to be fixed"):

1. Medium: a text of 3 million or more characters, in which one field's line runs on to the next about 1.5 million times, stopped JavaScript's regex engine with a RangeError, so `redactText` and `guard scan` failed on it instead of answering. The line now runs on at most 1,000 times. The new test of 4 million characters fails without the limit.
2. Low: this report said that both scans report the same as before. For ccx that holds for a file, not for each line; corrected under fix round 8.
3. Low: INTENT said that `ccx verify` rejects such a file, which no run had shown. The Linux suite now runs the secrets stage's file scan on three such files and one clean one, and INTENT says exactly that.

Checked for this round: the 150,000 random texts of fix round 8 give the same numbers (312,682 values, none visible; .NET and JavaScript the same on 8,000); texts of 4, 6 and 56 million characters take at most 0.1 s; route suite 47 of 47, bridge 40 of 40, Linux ccx 23 of 23, check exit 0.

Fix round 10 (Codex's review 12, handoffs/SCAN-1-review-12.md on the integration branch; same yes of the owner):

1. Medium: the limit of 1,000 counts ordinary fields too, so 1,000 of them between two secrets left the second one visible. The limit is now 100,000, still far below the 1.5 million at which the error of review 11 began. The new test puts 20,000 ordinary fields between two secrets and fails at 1,000.
2. Low: the sentence on what stays visible after every 1,001 fields had no run behind it. The Known limit now says what was run: 99,999 ordinary fields between two secrets hide both, 100,000 show the second.

Checked for this round: texts of 0.2 to 56 million characters take at most 0.12 s in JavaScript, and two of 0.75 and 1 million at most 41 ms in .NET, with the same result; the 150,000 random texts give the same numbers as before; route suite 47 of 47, bridge 40 of 40, Linux ccx 23 of 23, check exit 0.

Beyond the findings of fix round 4: 20,000 random strings of quotes, escapes, markers and keys gave the same result in JavaScript and .NET, and a second bridge pass changed none of them. The two saved reviews on the integration branch that quoted Codex's synthetic examples (SCAN-1-review-3.md and -4.md) matched pattern 10; those examples are now written out in words there.

INTENT: text holding a Google access or refresh token (best effort: see Known limits), or a secret under a quoted key, is now redacted in ccx state, team-route events and the ledger, and a file holding one fails `guard scan` and is reported by the file scan of `ccx verify`'s secrets stage (`Test-CcxSecretsInPaths`, run on such files in scripts/test-ccx-linux.ps1; a whole `ccx verify` was not run on one). Both read whole files. `guard diff` fails a change that adds one with the key and its value on one line. The reason: Reference/Quality_Scorecard.md showed such test values passing `guard scan`. Fix round 1: quoted values are taken whole, unquoted ones stop at a separator, `1//` replaces `1//0`, only an exact marker is exempt, and the bridge redacts Bearer first, because Codex's review 1 showed secrets left visible in each case. Fix round 2: doubled quotes, PowerShell's backtick escape and Python's prefixes are part of a quoted value; the bridge's quoted value stops at its own quote; only the markers the code writes are exempt; and white space and escapes read the same in .NET and JavaScript, because Codex's review 2 showed a secret, or part of one, left visible in each case. Fix round 3: a quoted value is hidden to the end of its line, a marker is exempt only at the end of its line and in its exact letters, and pattern 10 has no case-blind flag, because Codex's review 3 showed six more ways for the old reading to leave a secret, or part of one, visible; the owner chose this design on Mon 21 Dec 2026. The owner approved this change to the secrets policy on Mon 21 Dec 2026. Fix round 6: the bridge's key pattern is the old one again, and what stands beside a piece that another pattern took out of a token is hidden too (see Known limits), because Codex's review 6 showed a value that only the rewritten bridge exposed; where the rounds above speak of the bridge's quoted values, this replaces them. Fix round 7: the cloud runs the new patterns last, because Codex's review 7 showed part of a phone number and of an address that the version before this slice hid. Fix round 8: the rest of the line runs on to a following field's value, because Codex's review 10 showed that value visible; and packed data is no refresh token, because a file on main failed the scan. Fix rounds 9 and 10: it runs on at most 100,000 times, because Codex's review 11 showed that a longer text stops the scan with an error, and review 12 that 1,000 was too few.

TWINS: the pattern list stands in two places, and both are fixed:
- ccx/policy.json, which ccx reads in PowerShell and team-route reads in JavaScript (turning the leading `(?i)` into a flag);
- the Codex bridge's own list in tools/codex-mcp/src/redact.js, which lacked the bare tokens. Its key pattern is unchanged by this slice (fix round 6); it already hides the values of fix round 8, finding 1.

There is no third list: `git grep` for the `AIza` pattern outside `archive/` finds only these two. The two .NET differences of finding 5 stand in older patterns too, and are not fixed here:
- `\b` in patterns 1 to 9;
- the culture in pattern 9's `(?i)` with `api` and `client`.

Known limits, not fixed here (the second and third come from pattern 10's design in fix round 3):
- Hiding a Google token is best effort, not a promise. The owner decided this on Wed 23 Dec 2026 (AEDT; "Do both as proposed", then "Correct both reports and check again") after Codex's reviews 8 and 9 (handoffs/SCAN-1-review-8.md and -9.md on the integration branch). The cases found where part of a token, or all of it, stays visible:
  - Straight after an ASCII letter, a digit or `_`: the patterns see no token there, so it is neither hidden nor reported by `guard scan` or ccx's scan. This is the start rule of patterns 11 and 12.
  - Behind another Google token with nothing or `_` between them. For a refresh token also with `-` between them, or with a full stop when the first one is an access token. (An access token right behind another access token is hidden with it.)
  - In the cloud, where an address pattern takes an access token's first characters: behind an address and `.` or `-`, or behind an `@` that follows a word, a phone number or another access token.
  - In the bridge, a token that starts with a hidden piece and then has more than 8 separators in a row, more than 1,024 characters in a row, or more than 20 hidden pieces.
  - A hidden piece at the token's start with only separators after it: the prefix and the separators stay, and no letter or digit of the token's body does.
  - Fewer than 20 characters after the prefix, for example because a line break cuts the token, unless another pattern hid a piece of it: neither hidden nor reported.
  - A refresh token straight behind `+` or `/` and 64 or more characters of packed data: neither hidden nor reported by ccx and the cloud (fix round 8).
  - There may be more such cases; the runs under "After Codex's reviews 8 and 9" say what was tried.
- Text after a quoted secret value on the same line is hidden with it, by design, and so is the next line when that one ends inside another field.
- After a quoted secret, a text with 100,000 or more fields in a row whose values stand on the line after the key, ordinary fields included, before a second secret of that kind: the second secret's value stays visible in ccx and the cloud (fix round 10).
- A configuration line that reads a password from an environment variable under a quoted key (`process.env` in JavaScript, `os.environ` in Python) fails the scan: an unquoted value of 8 or more characters counts as a secret.
- Code that compares a value with a quoted key and then has a colon and a long word (finding 5) reads as a secret.
- A quoted key inside an escaped JSON string, as in a log line that holds JSON (`{\"key\": \"value\"}`), is not caught, by either list: the quote after the key follows a backslash.
- `guard diff` reads one added line at a time (fix round 2, item 3); the owner approved the change on Tue 22 Dec 2026, and it is its own slice, GUARD-LINES-1.
- A triple-quoted value that starts on the line after its opening quotes is not read, nor is a value after PHP's or Ruby's `=>`.
- Two keys in a row before one quoted value (a password key, `=`, a client secret key, `=`, the value) show the value, in the ccx list with any white space and in the bridge with up to 10 spaces. Both did so before this slice.
- The bridge's key pattern reads a quoted value up to its closing quote, so it can miss or half hide a value with doubled quotes, a PowerShell escape, a Python prefix, more than 1,024 characters or no closing quote, and it can run from one field's quote to the next. All of this is as before this slice.

Next owner for both: the integrator, as their own change to the secrets policy, which needs the owner's approval. Codex also noted that the e-mail pattern in scripts/team/guard.mjs (and its twin in scripts/team/core.mjs) slows down quadratically on long text; that is outside this slice (next owner: the integrator).

## Evidence

- `ccx/policy.json`
- `tools/codex-mcp/src/redact.js`
- `scripts/team/core.mjs`
- `scripts/test-ccx.ps1`
- `scripts/test-ccx-linux.ps1`
- `scripts/test-team-route.mjs`
- `tools/codex-mcp/test/bridge.test.js`
- `handoffs/SCAN-1-report.md`

What was scanned for patterns 10 to 12:
- The current tree: 991 of the 1,002 tracked files, in JavaScript and in .NET (PowerShell 7.5.4, Find-CcxSecrets). The other 11 are binary or over 1 MB, which ccx also skips. No file matches.
- The other branches, in JavaScript: the integration branch at 576de4d (1,005 files), COLAB-GUARD-1 at bab53ce (978) and CAPS-1 at f2f4763 (851). No file matches, so merging this slice first blocks no other slice.
- The history this shallow clone holds: 202 commits, Sun 6 Dec to Mon 21 Dec 2026, with 100,305 added lines. No line matches.
- Older history was not checked.

.NET, with scripts/ccx-core.ps1 dot-sourced in pwsh:
- The test-ccx.ps1 case's loop, taken from the file unchanged except ConvertTo-Json in place of the Windows-only serializer, passes for all 13 samples.
- 28 caught texts and 11 clean ones (the JavaScript test's cases, written in PowerShell) give the same results as in JavaScript, under en-AU and tr-TR. Each caught text redacts to its marker and is found by Find-CcxSecrets, and a second pass changes nothing; each clean text is unchanged and not found.

Undo checks, one at a time, with the files restored and compared with cmp:
- The JS test fails (`# fail 1`) with each of these: HEAD's policy, review 1's policy (ce27d70), `1//0`, a quoted value that stops at a space, an unquoted value that takes the comma, the prefix-only exemption, and no exemption.
- The ASCII lookbehind and `[iI]` change nothing in JavaScript. Undone, each fails on .NET: the new Linux case fails with each.
- The bridge test fails with review 1's redact.js (Bearer `+suffix`) and with `1//0`.
- Fix round 3, three undo checks, each failing a test: no marker exemption (JavaScript and the Linux case), no 8-character minimum (JavaScript: the placeholders), and `(?i)` put back (the Linux case under en-AU). HEAD's policy and redact.js (c984133) fail the JavaScript test, the bridge test (2 tests) and the Linux case.
- Fix round 2, 17 undo checks, each failing a test: in the policy, no doubled apostrophe, no Python prefix, no doubled quote, no backtick escape, any marker label, `\s` again (fails in JavaScript at U+0085, and the Linux case at U+FEFF), `.` for an escape, and pattern 10 after the tokens (fails in JavaScript and in the Linux case); in the bridge, either branch not tied to its own quote, no doubled apostrophe, no Python prefix, no doubled quote, no backtick escape, and the token patterns before the key pattern (caught by the Bearer test).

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

Lessons: when each review finds a new way for a careful parser of secret values to fail, change the design or take the rewrite out instead of patching again; a list that only adds patterns after the old ones cannot show what it hid before. A pattern list can stand in more than one file (here the secrets policy and the Codex bridge); before adding a pattern, `git grep` for one that is already there to find every copy. A pattern shared by .NET and JavaScript must not use `\b` or `(?i)` with an `i` in it: `\b` differs on non-ASCII letters, and .NET's case-blind matching follows the culture. An undo check that still passes means the rule is redundant or pinned by another test: find out which before keeping it.

Status: done
Worker: claude-code-cloud
Branch: claude/scan-google-tokens
Commit: integrator
Untested: `scripts/test-ccx.ps1` needs Windows PowerShell 5.1 and was not run; its case loop passed on PowerShell 7.5.4 here, and whether .NET Framework 4.8 behaves as .NET 9 did under tr-TR is UNKNOWN (next owner: the owner, `scripts\test-ccx.ps1` on the PC). The bridge runs on the PC, so its new patterns take effect only after a pull and a restart of the bridge there (next owner: the owner). No real Google token was used: the `ya29.` prefix is from public descriptions, not from Google's documentation, and `1//` is from Google's documented example (next owner: Codex, the reviewer). History older than this shallow clone was not scanned (next owner: the owner, a scan of a full clone on the PC). A key with a prefix (`"db_password"`) still passes the ccx list, as before; the bridge catches it (next owner: the integrator, as its own change to the secrets policy, which needs the owner's approval).
