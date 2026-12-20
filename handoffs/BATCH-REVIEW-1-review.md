# BATCH-REVIEW-1: Codex review of the cloud batch and PILOT-B (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Integration branch at 928f2ff; slice PILOT-B at 6a7464b (origin/claude/pilot-setup in the clone, based on aec542a). Run through the run hook as job BATCH-REVIEW-1 (correlation id cor-75252eb2c057, 242 s, 114,416 tokens as Codex's one total; the Codex weekly meter went from 79% to 77% headroom). Verbatim final message below; line numbers are Codex's, at those commits.

Findings:

1. HIGH scripts/team/guard.mjs:11, scripts/team-route.mjs:305. FULL_ACCESS.test returned false for `codex exec -sdanger-full-access`, `agy --sandbox=false`, `agy -dangerously-skip-permissions`, `claude --settings '{"sandbox":{"enabled":false}}'`, and `gemini -y --sandbox=false` or `--approval-mode=yolo --no-sandbox`. Codex and agy accepted the flag syntax. Gemini’s [sandbox configuration](https://github.com/google-gemini/gemini-cli/blob/main/packages/cli/src/config/sandboxConfig.ts) distinguishes sandboxing from approval mode. Ordinary `git grep -- --yolo` returned true. Joining argv also mistakes quoted prompt text for flags.

2. HIGH scripts/team/usage.mjs:382–386, scripts/team-route.mjs:305. Approval checks the last commit’s author but reads the working-tree JSON. An uncommitted edit to an existing owner file can authorize another job. Any decision except `reject` counts. Cloud device.md:60 understates this weakness.

3. HIGH scripts/team/guard.mjs:18–25. agySettings with `owns: ['ccx/notes.md']` removed the entire ccx/ deny, exposing policy.json. `ccx/../notes.md` did likewise. An owned team file exposes all team state. The independent .git deny survives ownership. Read-only correctly adds the whole-workspace write_file deny.

4. HIGH scripts/team/ops.mjs:186–200. handoffBlock returned null for a failed job changing workers without a handoff. Confirmation checks the branch only once. Moving it afterwards leaves the confirmation valid. The run hook checks neither current HEAD nor patch integrity. Lines 177–181 also overwrite earlier patches at the same job and HEAD.

5. MEDIUM Reference/Setup.md:79,86,94,137–138. The sandbox and checkpoint guarantees exceed findings 1–4. `meta` writes alert events when overdue (ops.mjs:155), contradicting “changes nothing.” Stop and drain both block starts, with no running-job stop check in team-route.mjs:322–347. All six Gemini findings are fixed. At 6a7464b, check-doc passed 43 checks, report and guard passed.

6. MEDIUM Reference/ci/team-gate.yml:24–34. Clean Git configuration produced “Committer identity unknown” in mergeSlice. The proposed whole-file scan also flags AGENTS.md and MEMORY.md as private-path, although scanDiff(origin/main,HEAD) returned zero findings.

7. MEDIUM Reference/Quality_Scorecard.md:16–20,28–35. Evidence 9, security 8, recovery 7 and self-test 8 exceed demonstrated coverage. checkReport accepted missing Branch and Commit without --slice. The ledger has 155 rows, four reconciliation records. Setup is absent at HEAD. No slot claim/release tests were found. Cloud device.md:59 claims automatic wrapping and scanning, but injection detection is an explicit CLI operation. The pilot merge, gate, review hashes, overlap, CPU recovery, golden results, quota readings and learning metrics check out.

Untested: Requested suite reported 0 passed, 1 failed file. Diagnostic isolation exposed 5 passed, 27 failed from unavailable Git signing. With temporary fixture identity and clean Git configuration, 31 passed, 1 failed because spawnSync returned EPERM and empty stderr. Direct invocation printed the expected error. Claude should rerun outside this sandbox and verify live sandbox enforcement. Owner should verify scheduled tasks, fresh-device setup and Colab sign-in. Clone unchanged.

Batch verdict: BLOCK
PILOT-B verdict: REQUEST_CHANGES
