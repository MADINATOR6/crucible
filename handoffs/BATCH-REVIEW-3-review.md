# BATCH-REVIEW-3: Codex's third check of the batch fixes and PILOT-B (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Integration branch at aa7c0a3 (fixes in f01f45c); slice PILOT-B at dbc8b42 (origin/claude/pilot-setup in the clone). Run through the run hook as job BATCH-REVIEW-3 (correlation id cor-175ca61e92c0, 183.8 s, 96,318 tokens as Codex's one total; the Codex weekly meter went from 76% to 74% headroom). This is a third review cycle, past the two-cycle cap in AGENTS.md Caps, at the owner's request on Sun 20 Dec 2026 ("CODEX THIRD REVIEW ON PILOT-B!"). Verbatim final message below; line numbers are Codex's, at those commits.

Findings:
1. High — scripts/team/guard.mjs:47–57. `fullAccess(['claude','--allowedTools=Read Bash','-p','x'])` returned null. Claude’s help explicitly accepts space-separated tools. `bash -c 'claude --allowedTools="Bash" --help'` also passed the hook with exit 0 instead of 6. Setup.md:137 overstates coverage.

2. High — scripts/team/usage.mjs:380–386. Commit an approval as Claude, then an unrelated empty commit as the owner. `git clone --depth=1 file://<repo> <clone>` made ownerApprovals accept the agent’s approval, which the full repository rejected. The hook ran `echo --yolo` with exit 0 instead of 6. Cloud device.md:60 needs a shallow-history qualification.

3. High — scripts/team/guard.mjs:83–96 and scripts/team/gate.mjs:82. With owns `['Reference/','Reference/tasks/pilot.yaml','handoffs/']`, a new `Reference/tasks/new.md` had no deny. The synthetic slice passed the entire gate without owner approval. Setup.md:94 promises rejection. Isolation 8 exceeds this evidence.

4. High — scripts/team-route.mjs:305–332. Confirm gemini/h, delay the synthetic AGY_BIN usage poll one second, then switch to work during polling. The worker logged work and exited 0 instead of 7. In a separate run, issuing `kill stop` during polling let the worker start after the stop and exit 0. Setup.md:79,138 and Cloud device.md:72 overpromise.

5. High — scripts/team/ops.mjs:173–182. `echo hello > ./-` produced a confirmed patch that restored zero bytes instead of six. With `--worktree "$PWD/docs"`, untracked docs/a and outside were recorded, but the patch contained only root-level a. Setup.md:138 and Quality_Scorecard.md:19 are incorrect.

6. High — scripts/team-route.mjs:364–375. Run `(sleep 7; echo survived > flag) >/dev/null 2>&1 & echo "mode: stop" >team/KILL; sleep 1` through the hook. It exited 0 and flag appeared. The background process stayed in the group. Setup.md:79 and PILOT-B-report.md:24 overstate termination.

7. Medium — scripts/team/guard.mjs:157. Add `a.txt -diff` to .gitattributes and a synthetic email to a.txt. `guard diff` reported clean while `guard scan` detected the email.

8. Medium — scripts/team/usage.mjs:616–623. Ten concurrent swarm claims with distinct session IDs produced two active sessions against a maximum of one.

9. Medium — scripts/team/gate.mjs:194–198. An otherwise valid documentation slice passed with `verify: ["# TODO"]` and separately `[true]`. Neither performed verification.

10. Medium — Reference/Quality_Scorecard.md:16 and scripts/team/gate.mjs:40. Evidence 8 overstates enforcement. `Untested: file ownership checks` passed checkReport with no next owner.

Untested: Requested suite reported 0 passed, 1 failed file. Without isolation, 35 passed, 1 BLOCKED at test-team-route.mjs:458. Confirmed spawnSync EPERM. Direct invocation returned the expected diagnostic. Claude should rerun unrestricted and verify live sandbox enforcement. Owner should verify scheduled notifications. Clone unchanged.

Batch verdict: BLOCK
PILOT-B verdict: REQUEST_CHANGES
