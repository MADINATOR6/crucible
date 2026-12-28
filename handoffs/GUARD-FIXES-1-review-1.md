# GUARD-FIXES-1 review 1: Codex's check of the GUARD-FIXES-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/guard-fixes at 820e3b3 (commit 820e3b3b0ae738841298fa95a59792f21ed4aec6), built by Claude (claude-code-cloud). Run through the run hook as job GUARD-FIXES-1-review1, with the Colab login hidden the way this slice hides it. Review cycle 1 of 2. Claude reproduced the findings and fixed all nine in fix round 1. Codex's text is unedited.

Findings:
1. **High — scripts/team/guard.mjs:142–152.** `(( n = 1 << 2 ))` followed on the next line by `agy -p review` passes. The arithmetic shift consumes the remaining script as a heredoc. Confirmed regression from dfdb7cf.
2. **High — scripts/team/guard.mjs:234,270.** `printf '%s\n' 'agy -p review' | bash`, `echo -n 'agy -p review' | bash` and `env -S 'bash -s' <<< 'agy -p review'` all pass. Bash executes the command.
3. **High — scripts/team/guard.mjs:119–121.** `codex exec $'--yolo\400x' -` passes. Bash truncates octal 400 to a NUL, producing `--yolo`.
4. **Medium — scripts/team/gate.mjs:132–138.** `false | exit || nonexistent` passes verification without running `nonexistent`. Conversely, `false | exit && test -f AGENTS.md` is refused despite running the check. `echo true | bash` also passes.
5. **Medium — scripts/team/gate.mjs:43–44.** `Untested: browser smoke (role: user). Next owner: none` passes `checkReport`.
6. **High — scripts/team/ops.mjs:205–210.** With `GIT_EXTERNAL_DIFF=true`, Git returns an empty patch but lists changed filenames. Both checks pass, losing work. Disable external diff and text conversion.
7. **High — scripts/team/ops.mjs:164,214.** An untracked secret-bearing file reaches `git hash-object -w` before privacy scanning. Rejection leaves its contents in Git’s object store.
8. **High — scripts/team/core.mjs:175–178.** Failed mount probes launch unprotected. With `--cwd other -- ./worker`, an executable present only in `other` bypasses wrapping while reporting `hidden`.
9. **Medium — scripts/team-route.mjs:431,459.** A failed mount or executable with a missing interpreter records `spawned: true`, relaxing handoff enforcement. Result events also omit the documented `colabLogin`.

Untested: Live agents, privileged mounts, filesystem round trips and the full suite. Used read-only probes and synthetic inputs.

Verdict for GUARD-FIXES-1: REQUEST_CHANGES
