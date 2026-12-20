# BATCH-REVIEW-5: Codex's fifth check of the batch fixes (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Integration branch at edc8fa7 (the fixes of BATCH-REVIEW-4). The slice PILOT-B was left out: Gemini reviewed it in the same round (handoffs/PILOT-B-review-3.md). Run through the run hook as job BATCH-REVIEW-5 (correlation id cor-6979399508e3, 173.2 s, 76,476 tokens as Codex's one total; the Codex weekly meter went from 73% to 72% headroom). This is a fifth review cycle, past the two-cycle cap in AGENTS.md Caps, and the last review round this session, run under the owner's instruction on Sun 20 Dec 2026 to finish the task. Codex's answer follows unchanged.

Findings:
1. High — scripts/team/guard.mjs:78–79,95–103,131. With synthetic CLIs, `bash -c 'if true; then agy -p review; fi'` and `bash -c 'if true; then gemini -y -p review; fi'` returned 0 instead of 6. Both returned 6 at b1d1c91. Leading redirection `2>/dev/null agy -p review` regressed identically.

2. High — scripts/team/guard.mjs:65,79,131. `bash -c 'case x in x) claude --allowedTools="Bash(git status --short),Bash" --help;; esac'` returned 0 instead of 6. Wrapping the original escaped settings reproduction in the same case statement also returned 0. `codex exec $'--yo\u006co' -` reached the synthetic CLI as `exec --yolo -`. Cloud device.md:72 and Quality_Scorecard.md:28 overstate coverage.

3. High — scripts/team/core.mjs:9, scripts/team/ops.mjs:172. Create sibling checkouts `work` and `$'work\r'` with different untracked files. Handoff from the latter saved the former’s file. Git appends LF on Linux, and gitLine removes the directory’s CR too.

4. Medium — scripts/team/core.mjs:151, scripts/team/ops.mjs:195–204. An untracked notes.txt containing hex `636166e90a` became `636166efbfbd0a` after handoff and git apply. Expected identical bytes. UTF-8 decoding silently corrupted the patch. Quality_Scorecard.md:19 overstates preservation.

5. Medium — scripts/team/guard.mjs:125–135. `codex exec --sandbox read-only 'Review the integration; agy should remain sandboxed.'` returned 6, previously 0. The prose contains no flag.

6. Medium — scripts/team/gate.mjs:96. Documentation slices passed the entire gate with `verify: ["exit 0; false"]` and `verify: ["> /dev/null true"]`. Neither checks anything. Quality_Scorecard.md:15 overclaims.

7. Medium — scripts/team/gate.mjs:37. `Untested: browser smoke (user interface). Next owner:` passed checkReport. Evidence 6 remains overstated.

Untested: All eight original reproductions pass. Requested suite reported 0 passed, 1 failed file. Without isolation, 36 passed and 4 BLOCKED by sandbox process restrictions, EPERM confirmed. Claude should rerun unrestricted and verify live CLI enforcement. Checkout unchanged.

Batch verdict: BLOCK
