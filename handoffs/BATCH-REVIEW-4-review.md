# BATCH-REVIEW-4: Codex's fourth check of the batch fixes and PILOT-B (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Integration branch at b1d1c91 (the fixes of BATCH-REVIEW-3); slice PILOT-B at 6553e45 (origin/claude/pilot-setup in the clone). Run through the run hook as job BATCH-REVIEW-4 (correlation id cor-7c67230297b2, 209.3 s, 96,246 tokens as Codex's one total; the Codex weekly meter went from 74% to 73% headroom). This is a fourth review cycle, past the two-cycle cap in AGENTS.md Caps, run under the owner's instruction on Sun 20 Dec 2026 to finish the task. Codex's answer follows unchanged.

Findings:
1. High — scripts/team/guard.mjs:45–59. The hook ran `bash -c 'claude --allowedTools="Bash(git status --short),Bash" --help'` and `bash -c 'claude --settings "{\"sandbox\":{\"enabled\":false}}" --help'` with exit 0 instead of 6. Setup.md:137 and Cloud device.md:72 overstate coverage.

2. High — scripts/team-route.mjs:307–339. Commit an owner approval, then have the synthetic AGY_BIN poll commit its deletion. The hook ran `echo --yolo` with exit 0. The next identical invocation correctly returned 6. Approval is checked only before polling.

3. High — scripts/team/ops.mjs:170. Regression. Create sibling checkouts named `work` and `work `, containing different untracked files. With `--worktree 'work '`, HEAD saved the sibling’s file instead of the requested checkout’s. aa7c0a3 saved the correct file. The path’s trailing space is trimmed. Setup.md:138 overpromises.

4. High — scripts/team-route.mjs:390–394. Start a redirected background shell ignoring TERM that writes a flag after five seconds. Let its parent exit, then signal the hook with SIGTERM after 0.5 seconds. Expected cleanup. The hook exited 143 and the flag appeared. Both processes had PGID 37. Signal handlers are removed before reaping finishes. Setup.md:79, PILOT-B-report.md:26 and Cloud device.md:73 contradict this. Operability 6 exceeds the evidence.

5. High — scripts/team/guard.mjs:174. Regression. Commit a 65 MiB zero-filled a.bin followed by z.txt containing a synthetic private email. aa7c0a3 detected the email. HEAD returned no findings. Forced text output exceeded the 64 MiB buffer and the failed diff was silently accepted.

6. Medium — scripts/team/gate.mjs:94. A documentation slice passed the entire gate with `verify: ["# TODO; run tests"]`. Bash executes nothing. Governance 6 exceeds the evidence.

7. Medium — scripts/team/gate.mjs:34–37. `Untested: browser smoke. Next owner:` passed checkReport without an owner. Evidence 7 remains overstated.

8. Low — Reference/Quality_Scorecard.md:18. HEAD has 167 ledger rows, including 77 readings and 65 usage rows, versus the claimed 164, 75 and 64.

Untested: All ten original reproductions now pass independently. Requested suite reported 0 passed, 1 failed file. Without isolation, 35 passed, 4 BLOCKED by sandbox process/output restrictions, with EPERM confirmed. Claude should rerun unrestricted and verify live sandbox enforcement. Checkout unchanged.

Batch verdict: BLOCK
PILOT-B verdict: REQUEST_CHANGES