# BATCH-REVIEW-2: Codex re-check of the BATCH-REVIEW-1 fixes and PILOT-B (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Integration branch at 2918491; slice PILOT-B at b44e6d7 (origin/claude/pilot-setup in the clone). Run through the run hook as job BATCH-REVIEW-2 (correlation id cor-bf0b8f102108, 151.5 s, 86,691 tokens as Codex's one total; the Codex weekly meter went from 77% to 76% headroom). This is review cycle 2 of 2 for the batch (AGENTS.md Caps). Verbatim final message below; line numbers are Codex's, at those commits.

Findings:

1. HIGH scripts/team/guard.mjs:25,31,39–45. fullAccess returned null for `agy --sandbox --sandbox=f -p x`, `claude --allowedTools=Bash -p x` and `claude --settings '{"sandbox":{"network":{},"enabled":false}}' -p x`. agy accepted the repeated boolean flag and rejected an invalid boolean. Claude accepted the equals syntax. These contradict Setup.md:137 and Cloud device.md:70.

2. HIGH scripts/team/usage.mjs:382–385. Git interprets approval filenames as pathspecs. I committed `[a].json` as Claude, then `a.json` as the owner. Normal git log returned the owner, literal-pathspec log returned Claude, and ownerApprovals accepted both jobs. No forged identity required. Cloud device.md:60 is incorrect.

3. HIGH scripts/team/guard.mjs:66–75. `owns: ['Reference/','Reference/tasks/pilot.yaml']` removed every Reference/tasks deny, including golden.yaml and pilot_gpu.yaml. The child alone preserved both. Setup.md:94 promises otherwise.

4. HIGH scripts/team-route.mjs:312–314,328 and scripts/team/ops.mjs:219–221. After confirming gemini/h, I switched to main. The run succeeded and logged `main`. A nonexistent executable also consumed the first-run check, allowing a subsequent run after the branch moved.

5. HIGH scripts/team/ops.mjs:172–183. An untracked docs/café.md appeared in the checkpoint, but `wc -c` reported a zero-byte patch. Confirmation succeeded. Git’s quoted filename was passed back literally. Setup.md:138 overstates recovery.

6. HIGH scripts/team-route.mjs:347–355. A shell’s background child wrote “survived” after seven seconds despite stop. The hook returned 3. Setup.md:79 correctly promises a signal, but PILOT-B-report.md:22 and Quality_Scorecard.md:29 promise termination.

7. MEDIUM scripts/team/guard.mjs:142–143. An added line beginning `++ ` containing a synthetic email passed guard diff. guard scan detected the email.

8. MEDIUM scripts/team/usage.mjs:617. Claim D1, release D1, claim D2, reclaim D1 produced two active sessions against a maximum of one. The new slot test misses this.

9. MEDIUM Reference/Quality_Scorecard.md:14–20,28–32. Governance 8 exceeds evidence. A synthetic gate with `verify: []` returned ok true. Security, recovery and operability overstate the fixes above. HEAD contains 155 ledger rows, not 158. Setup exists only on the slice, where check-doc passed 45 checks.

Untested: Requested suite reported 0 passed, 1 failed file. Without isolation, 34 passed, 1 failed at test-team-route.mjs:437 (spawnSync EPERM, empty stderr). Direct invocation printed the expected error. Claude should rerun unrestricted and verify live sandbox enforcement. Owner should verify scheduled notifications. Clone unchanged.

Batch verdict: BLOCK
PILOT-B verdict: REQUEST_CHANGES