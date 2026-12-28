## Result

`Reference/Setup.md` is the cold-start checklist for a new container, laptop or operator: the four accounts and where each sign-in lives, the environment's setup script row by row and verbatim (copied from the environment settings on Sun 20 Dec 2026), the sign-ins every new container needs, the first-run commands with what each should print, the two scheduled tasks, the weekly drift and sandbox checks with the limits of `agy`'s sandbox here, getting the vault on a laptop and reading the Inbox on the phone, the Windows PC with a new PC's prerequisites and what ccx does in the container, twelve one-time owner actions with their state, the scopes, and how a first project qualifies.

Fix round 1 answers Gemini's review of `c4a348c` (`handoffs/PILOT-B-review.md`, REQUEST_CHANGES, five findings), all five taken:

1. ccx does run in the container under PowerShell 7 since CLOUD-CCX-1. Section 6 now says so, with what stays on the PC; owner action 10 says A-0001 lives in this container's `.git/ccx` and is decided in the chat (L4 accepts a chat approval with the owner's words).
2. `--owns` takes one comma-separated list. The doc says so, and `agy-settings` now refuses a second word instead of dropping it (`aec542a`, with a test).
3. Section 5 starts with getting the vault: clone, the branch until pull request 20 merges, open as a vault. The phone reads the Inbox on GitHub instead, because the Obsidian Git README calls its mobile Git "very unstable" and advises against it.
4. Section 6 gives each PC command in full and lists a new PC's prerequisites from AGENTS.md.
5. Section 2 holds the stored script verbatim. To keep that copy checkable, `check-doc` now reads a path followed by a full stop (`aec542a`, with a test).

The slice was rebased, unpushed, onto `aec542a`; Gemini's review named the old tip `c4a348c`.

Fix round 2 answers Gemini's review of `28e13f6` (REQUEST_CHANGES): it confirmed all five fixes and found that owner action 8 still sent the phone to Obsidian; row 8 now points the phone at the Inbox on GitHub (`be3003e`). That was the second and last review cycle (AGENTS.md, Caps), so the final check of this tip is Codex's read-only review of the whole batch, a different maker from the author.

Fix round 3 answers that review (`handoffs/BATCH-REVIEW-1-review.md` on the integration branch, at `6a7464b`: REQUEST_CHANGES for this slice, BLOCK for the batch). Codex confirmed all six of Gemini's findings fixed and found five sentences that promised more than the code kept: `kill stop` did not end running jobs (the run hook now does, in the batch's code fix), the meta-watch's `meta` does write an alert event inside its own container, `agy-settings` lifted a whole protected folder for one owned file, the full-access check missed several flag forms, and `handoff confirm` was not checked again at run time. Section 2, section 3, section 4 and section 8 now say what the fixed code does and where its limits are (`87f6a57`).

Fix round 4 answers Codex's re-check (`handoffs/BATCH-REVIEW-2-review.md` on the integration branch, at `b44e6d7`: REQUEST_CHANGES for this slice, BLOCK for the batch). Codex found that four of the round 3 sentences still promised more than the code kept: `agy` reads `--sandbox=f` as false and the check let it and `--allowedTools=Bash` through; an owned parent folder next to an owned child lifted the whole protected folder; a run on another branch, or after a run that never started, passed the handoff check, and a new file with an accented name left an empty patch; and `kill stop` signalled only the agent's first process, so a background job outlived it. The batch's code now closes each, with a test that fails when its fix is removed, and section 2, section 4 and section 8 say what it does and where its limits are (`a905d1f`). This round is the batch's third: the second was the last review cycle (AGENTS.md, Caps), so no other maker has reviewed it, and the owner decides whether it gets a third review.

Fix round 5 answers that third review, which the owner asked for (`handoffs/BATCH-REVIEW-3-review.md` on the integration branch, at `dbc8b42`: REQUEST_CHANGES for this slice, BLOCK for the batch). Codex found that sections 2, 4 and 8 still promised more than the code kept: the full-access check let Bash through in a tool list after `=` (`--allowedTools=Read Bash`, `--allowedTools="Bash"` in a `bash -c` script), and the run hook took an agent's approval as the owner's in a shallow clone; the gate counted a new file in a protected folder as owned when an owned parent folder held it; the run hook missed a kill switch or a branch change made during its usage poll; a handoff patch lost a file named `-` and the files outside a subfolder given as `--worktree`; and a background job outlived a run whose agent had ended. Claude reproduced each before fixing it. The batch's code now closes each, with a test that fails when its fix is removed, and sections 2, 4 and 8 say what it does (`7d168b0`). Codex's fourth check found that all ten of its reproductions now pass.

Fix round 6 answers that fourth check (`handoffs/BATCH-REVIEW-4-review.md` on the integration branch: REQUEST_CHANGES for this slice at `6553e45`, BLOCK for the batch at `b1d1c91`), also past the cap, under the owner's instruction to finish the task. Codex found that sections 2 and 8 still promised more than the code kept: the full-access check missed flags inside a `bash -c` script (a tool list holding Bash next to a scoped Bash rule, and a `--settings` JSON that turns the sandbox off), and an approval withdrawn during the usage poll still let the run start; a signal that came while the run hook was ending what was left of the agent's group was lost, so a background job that ignores SIGTERM survived; and a handoff for a checkout whose folder ends in a space saved its sibling's files, a regression from the third round's fix. Claude reproduced each. The batch's code now reads shell text in the command line as a script, reads the approval again just before the start, keeps its signal handlers until the group is gone and keeps git's output untrimmed, each with a test that fails when its fix is removed; sections 2 and 8 say what it does, and section 8 names what the check still cannot see (`545f033`). This round, also past the cap, has not been reviewed by another maker yet.

## Evidence

- `Reference/Setup.md` (commits `ec2e091`, `cb81476`, `be3003e`, `208016b`, `87f6a57`, `a905d1f`, `7d168b0` and `545f033` on `claude/pilot-setup`; `208016b` makes the approval claim in section 5 precise, `87f6a57` answers Codex's review, `a905d1f` its re-check, `7d168b0` its third review, `545f033` its fourth check)
- The behaviour section 2, section 4 and section 8 now describe is in the batch's code fixes on the integration branch, each part with a test that fails when the part is removed (43 such checks after Codex's fourth check): `kill stop` signals the run's whole process group, SIGTERM and then SIGKILL, a signal to the run hook reaches it too, also one that comes while the hook is ending the group, a run about to start after its usage poll is stopped, and when an agent's own process ends what is left of its group is ended; `agy-settings` opens a protected folder only along an owned path, and the gate counts a path there as owned by the same rule; the full-access check, which reads shell text in the command line as a script, the approval read again just before the start, and approvals in a shallow clone; and the handoff check of the checkout each run is in, made again just before the start, with a patch from the right checkout when its folder name ends in a space.
- Checked here on Sun 20 Dec 2026: `codex login --help` lists `--device-auth`; `agy login --help` lists `--no-browser` and `--status`; `pwsh -NoProfile -File scripts/ccx.ps1 status -Brief` exits 0 in the container; `ccx/policy.json` gives L4 the approval routes interactive and chat; the repository's visibility is public; `node` resolves to `/opt/node22/bin/node`.
- `metaAlertAfterMinutes` is 540 in `Reference/Team_Policy.yaml`; the `kill`, `handoff`, `golden`, `agy-settings`, `tick` and `meta` commands are in `node scripts/team-route.mjs help`.

## Checks

Command: `node scripts/team-route.mjs check-doc Reference/Setup.md`

```text
doc ok: Reference/Setup.md (48 links, paths and commands checked)
exit 0
```

Command: `node scripts/team-route.mjs guard scan Reference/Setup.md`

```text
no secrets or private data found
```

Status: done
Worker: claude-code-cloud
Branch: claude/pilot-setup
Commit: integrator
Untested: the setup script's Colab lines in a freshly built container (next owner: the next cloud session, which runs `colab --version` at start); the Colab sign-in in a headless container (next owner: the owner, before the first GPU job); the PC commands in section 6, which come from AGENTS.md and were not run here (next owner: the owner, on the PC after pulling); Obsidian Git's clone on a second computer (next owner: the owner).
