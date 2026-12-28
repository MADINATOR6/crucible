## Result

GUARD-FIXES-1 of PRACTICAL-10, on the owner's "fix what needs to be fixed" (Wed 23 Dec 2026). It fixes the seven findings of Codex's sixth check (handoffs/BATCH-REVIEW-6-review.md) and three defects found beside them.

1. Full access, hidden commands (`scripts/team/guard.mjs`): what a shell gets on its input is read (`<<<`, `<<`, and `echo`, `printf` or a bare `cat <<E` right before a pipe), `$(...)` ends where sh ends it (a `case` pattern, quotes and comments inside no longer cut it short), `env -S` is split as GNU env splits it, and a NUL in `$'...'` ends that text as bash does.
2. Full access, false alarms: a comment in a script no longer counts as a flag, and `$(...)` before `--sandbox` no longer hides it.
3. File names (`core.mjs` gitNames, used by the handoff and the gate's list of changed files): a name that is not UTF-8 stops them, because two such names can read the same and one file was lost.
4. Handoff (`ops.mjs`): a file git would not give back with the same bytes (CRLF under `text eol=lf`) stops the handoff and is named.
5. Same as 1: `env -S` and NUL.
6. Gate (`gate.mjs`): whether a verify command checks anything follows bash for `!`, pipelines, `exit` in a subshell and a line that ends in `||`.
7. Report contract: "(logged-in user). Next owner:" names nobody; "browser smoke - Claude will run it" does.
8. Redaction and the secret scan stopped hiding and finding anything when `ccx/policy.json` could not be read. Now they stop with an error, and so does what needs them.
9. The forecast drew a line through two readings 27 seconds apart. Readings must now lie an hour or more apart.
10. Every agent could read the Colab sign-in file. The run hook now starts each agent with an empty file in its place, and does not start it when that fails.

Fix round 1 (Codex's review 1, handoffs/GUARD-FIXES-1-review-1.md on the integration branch: 6 High, 3 Medium, all reproduced and fixed):

1. A sum, `(( n = 1 << 2 ))` or `a[1<<2]=3`, is no here-document, so the lines after it are read.
2. The words `printf` prints are worked out from its format, `echo`'s options are left out, `env -S` passes its input on, and so does a script to a shell inside it.
3. An octal code above 377 is cut to one byte, as bash does.
4. A bare `exit` in a pipeline gives the status from before that pipeline; `echo true | bash` checks nothing.
5. "Next owner: none" names nobody, whatever stands before it, and so does "(role: user)".
6. git makes every diff itself (`--no-ext-diff --no-textconv` in one place, `git()` in core.mjs).
7. The byte comparison of a handoff runs after the secret scan and writes to a throwaway object store.
8. An agent whose Colab login cannot be hidden is not started; before, it ran with the login readable and said so.
9. The result event says `spawned: false` when the agent itself did not start (missing program or interpreter), and holds `colabLogin`.

Fix round 2 (Codex's review 2, handoffs/GUARD-FIXES-1-review-2.md: 4 High, 1 Medium, all fixed):

1. `((agy -p review))` is two subshells in dash, so the text in it is also read as commands.
2. `a[1 << 2]=3` with spaces is a subscript too. A here-document whose end word never comes is also read as commands.
3. `printf`'s precision, width, `*`, `%b` and `%c` are worked out. On 381 random `printf` commands the text is the same as bash's, NUL bytes left out.
4. The status of `(( ))` counts as not known: neither what follows `&&` nor what follows `||` counts as run.
5. An agent that was not started because the login could not be hidden says "could not be hidden", no longer "hidden".

Fix round 3 (Codex's review 3, handoffs/GUARD-FIXES-1-review-3.md, on the owner's yes past the cap: 3 High, 1 Medium, all fixed):

1. `((1)) && exit 0; REAL`: a command behind a status that is not known may end the list, so nothing after such an exit counts as a check. The same kind, found by the random comparison: `exec true` and `eval 'exit 0'` end the list, and a `{ ...; }` group is read as a group, skipped whole behind a failed command.
2. `a[1+($(agy -p review))]=3`: what a subscript substitutes is read, also when its text is no command.
3. `\c` in a `%b` word or in `echo -e` ends the output there, as in bash; dash's `echo` does it without `-e`, so both readings are checked.
4. `echo 'agy -p review' | dash -c '((sh))'`: the two subshells of dash read the same input.

Fix round 4 (Codex's review 4, handoffs/GUARD-FIXES-1-review-4.md: 3 High, all fixed; this time by kind, against real shells):

1. `((0)) && x=1 && REAL || true`: the reading of commands that "may run" is gone. Behind a status that is not known, `&&` and `||` end the reading, so nothing from there on counts as a check.
2. `(false; eval 'exit'; false) && REAL`: an `eval` and a `$(...)` start with the status before them. The same kind, found on the way: `eval ''`, `x=$(false)`, `exit 256`, `exit $x`, and scripts nested deeper than the gate reads, which now count as no check.
3. `a[1+($(agy -p "see --sandbox later"))]=3`: what a sum or a here-document substitutes is taken as it stands, quotes too. The same kind: scripts nested more than three deep in dash's `((` were passed unread; the guard now reads eight levels and flags what is deeper.

Fix round 5 (Codex's review 5, handoffs/GUARD-FIXES-1-review-5.md: 1 High, 1 Medium, 1 Low, all fixed):

1. Backticks in a here-document or a sum: bash keeps the backslash of an escaped quote there, dash drops it. Both readings are taken.
2. `false; x=$(true)$(exit) || REAL`: once a substitution has changed the status, a bare `exit` after it counts as not known.
3. `eval eval eval eval exit 0; REAL`: an `eval` nested deeper than the gate reads may end the list, so nothing after it counts.

Fix round 6 (Codex's review 6, handoffs/GUARD-FIXES-1-review-6.md: 1 Medium, fixed): where bash and dash read a backtick in a here-document or a sum differently, the guard still checks both readings, and the gate counts neither as a check. The new case fails without the fix. 8,000 more random verify commands with this form: none counted that did not run; 2,500 more nestings: none missed.

Fix round 7 (Codex's review 7, handoffs/GUARD-FIXES-1-review-7.md: 1 Medium, fixed): at a text that shells read differently the gate stops reading, before it looks at anything in it, and nothing from there on counts. This replaces round 6's handling of the status. The new case fails without the fix. 12,000 more random verify commands with such texts and ordinary substitutions mixed: none counted that did not run.

INTENT: the gate refuses some verify commands it passed (`! true && x`) and passes some it refused (`exit 0 | x`), and accepts "- Claude will run it"; it follows what bash does. A handoff that used to lose a file now stops.

TWINS: `git grep` for `split('\0')` finds the handoff's and the gate's name lists (all through gitNames now), the guard's NUL cut, and gitNames itself. The policy file's patterns are read in one place, `patterns()`. The Colab job runner starts scripts too; it gets the hidden login in the Colab slice that follows.

Known limits, the first two also in Reference/Cloud device.md, items 12 and 17:
- a script that reaches a shell from a file or a process substitution, that another command makes, or that comes through a pipe from anything but `echo`, `printf` or a bare `cat <<E` is not read;
- an agent that runs as root without a sandbox can undo the hidden login;
- the gate reads if, while, case and function bodies as their commands in order.

## Evidence

- `scripts/test-team-route.mjs`: seven new tests; on the old code all seven fail, on this one all pass.
- `scripts/team/guard.mjs`, `scripts/team/gate.mjs`, `scripts/team/core.mjs`, `scripts/team/ops.mjs`, `scripts/team/usage.mjs`, `scripts/team-route.mjs`
- `Reference/Cloud device.md`, `Reference/Setup.md`

After fix round 4: 12,000 more random commands with sums, `eval`, `exec`, substitutions and `{ }` groups; the gate never counted a check that did not run, and refused one that did run only when a sum stood in it (178, on purpose). The full-access guard was compared with bash and dash in the same way: 7,500 random nestings of 22 forms around a stand-in `agy`, 4,214 of which started it without `--sandbox`; the guard flagged every one. It also flagged 42 that did not start it, because the shell stopped on an error first; those looked at all hold an `agy` without `--sandbox`. After fix round 5 both comparisons ran again with these forms and backticks added: 8,000 verify commands, none counted that did not run (27 more refused where shells differ); 5,000 nestings, 2,769 unsandboxed starts, every one flagged. 858 random `printf` commands with `\c` read as bash prints them.

The gate's reading was compared with bash itself: 33 fixed commands and 3,000 random ones (true, false, exit with and without a number, `!`, brackets, pipes, bash -c) ran in bash with a stand-in check that leaves a mark, and the gate agreed on every one. Codex's sandbox was tried on the hidden login: it could not read the file, unmount the empty one, or reach the file through /proc.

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
Untested: fix round 7 by another maker (next owner: Codex). Codex itself worked seven times with its login file hidden this way (its reviews).
