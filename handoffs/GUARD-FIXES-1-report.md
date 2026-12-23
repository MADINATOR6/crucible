## Result

GUARD-FIXES-1 of PRACTICAL-10, on the owner's "fix what needs to be fixed" (Wed 23 Dec 2026). It fixes the seven findings of Codex's sixth check (handoffs/BATCH-REVIEW-6-review.md) and three defects found beside them.

1. Full access, hidden commands (`scripts/team/guard.mjs`): what a shell gets on its input is read (`<<<`, `<<`, and `echo` or `printf` before a pipe), `$(...)` ends where sh ends it (a `case` pattern, quotes and comments inside no longer cut it short), `env -S` is split as GNU env splits it, and a NUL in `$'...'` ends that text as bash does.
2. Full access, false alarms: a comment in a script no longer counts as a flag, and `$(...)` before `--sandbox` no longer hides it.
3. File names (`core.mjs` gitNames, used by the handoff and the gate's list of changed files): a name that is not UTF-8 stops them, because two such names can read the same and one file was lost.
4. Handoff (`ops.mjs`): a file git would not give back with the same bytes (CRLF under `text eol=lf`) stops the handoff and is named.
5. Same as 1: `env -S` and NUL.
6. Gate (`gate.mjs`): whether a verify command checks anything follows bash for `!`, pipelines, `exit` in a subshell and a line that ends in `||`.
7. Report contract: "(logged-in user). Next owner:" names nobody; "browser smoke - Claude will run it" does.
8. Redaction and the secret scan stopped hiding and finding anything when `ccx/policy.json` could not be read. Now they stop with an error, and so does what needs them.
9. The forecast drew a line through two readings 27 seconds apart. Readings must now lie an hour or more apart.
10. Every agent could read the Colab sign-in file. The run hook now starts each agent with an empty file in its place.

INTENT: the gate refuses some verify commands it passed (`! true && x`) and passes some it refused (`exit 0 | x`), and accepts "- Claude will run it"; it follows what bash does. A handoff that used to lose a file now stops.

TWINS: `git grep` for `split('\0')` finds the handoff's and the gate's name lists (all through gitNames now), the guard's NUL cut, and gitNames itself. The policy file's patterns are read in one place, `patterns()`. The Colab job runner starts scripts too; it gets the hidden login in the Colab slice that follows.

Known limits, also in Reference/Cloud device.md, items 12 and 17:
- a script that reaches a shell from a file, or through a pipe from any program but `echo` and `printf`, is not read;
- an agent that runs as root without a sandbox can undo the hidden login.

## Evidence

- `scripts/test-team-route.mjs`: seven new tests; on the old code all seven fail, on this one all pass.
- `scripts/team/guard.mjs`, `scripts/team/gate.mjs`, `scripts/team/core.mjs`, `scripts/team/ops.mjs`, `scripts/team/usage.mjs`, `scripts/team-route.mjs`
- `Reference/Cloud device.md`, `Reference/Setup.md`

The gate's reading was compared with bash itself: 33 fixed commands and 2,967 random ones (true, false, exit, `!`, brackets, pipes, bash -c) ran in bash with a stand-in check that leaves a mark, and the gate agreed on every one. Codex's sandbox was tried on the hidden login: it could not read the file, unmount the empty one, or reach the file through /proc.

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

```text
# tests 82
# pass 82
# fail 0
ok   experience store: 9 entries, 1 verified
```

Status: done
Worker: claude-code-cloud
Branch: claude/guard-fixes
Commit: integrator
Untested: the hidden login in a run where Codex really works (next owner: the integrator, at the review of this slice).
