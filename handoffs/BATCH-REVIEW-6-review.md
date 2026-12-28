# BATCH-REVIEW-6: Codex's sixth check of the batch fixes (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Integration branch at fc4cb12 (the fixes of BATCH-REVIEW-5), read in a scratch clone at 92497d1. Run through the run hook as job BATCH-REVIEW-6 (correlation id cor-5feaa5d982ba, 242.4 s, 86,078 tokens as Codex's one total). Codex's meter readings before and after: the weekly bucket went from 28% to 30% used, and the 5-hour bucket from 26% to 36% (it resets at 03:29:35 UTC on Mon 21 Dec 2026); the meter's headroom, which follows the fuller bucket, went from 72% to 64%. This is a sixth review cycle, past the two-cycle cap in AGENTS.md Caps, run because the owner said on Mon 21 Dec 2026 to run it. Codex's answer follows unchanged.

Findings:
1. High — scripts/team/guard.mjs:94–97,199–203. With synthetic CLIs, bash -c "bash <<< 'agy -p review'" and the equivalent gemini -y command returned 0 instead of 6. Both were detected at edc8fa7. The here-string is discarded as a redirection target. Cloud device.md item 12 and Quality_Scorecard.md:28 overclaim.

2. High — scripts/team/guard.mjs:63,74,161–162. Three further synthetic runs returned 0 instead of 6. The script echo "$(case x in x) agy -p review;; esac)" executed agy. GNU env -S 'agy\_-p\_review' executed agy -p review. Bash passed codex exec $'--yolo\0x' - to Codex as exec --yolo -.

3. High — scripts/team/core.mjs:153, scripts/team/ops.mjs:188–199. Create two untracked Linux filenames consisting respectively of bytes e9 and efbfbd. handoffWrite reported both as � and successfully saved only the second. Expected both files or refusal. Quality_Scorecard.md:19 overclaims.

4. Medium — scripts/team/ops.mjs:195. With committed .gitattributes containing "*.txt text eol=lf", untracked notes.txt containing 636166e90d0a applied back as 636166e90a. Git normalized the bytes before buffering. Cloud device.md item 16 overclaims.

5. Medium — scripts/team/guard.mjs:99,198–210. Sandboxed agy --sandbox -p review # never use --yolo here returned 6, previously allowed. The comment became a flag. agy -p $(echo review) --sandbox also returned 6.

6. Medium — scripts/team/gate.mjs:114–130. Documentation slices passed the entire gate with "! true && nonexistent; true" and "true ||\n nonexistent". Bash executed only true. Conversely, "! false && test -f guide.md" and "exit 0 | test -f guide.md" were refused despite running real checks and passing at edc8fa7. Governance 4 overstates enforcement.

7. Medium — scripts/team/gate.mjs:40–42. “Untested: browser smoke (logged-in user). Next owner:” passed checkReport, previously refused. “browser smoke - Claude will run it” regressed to refusal. Evidence 5 overstates owner validation.

Setup.md 137-138: Disagree with both lines, for findings 1–5.

Untested: All seven original reproductions now pass. Isolated suite reported 0 passed, 1 failed file. Without isolation, 36 passed, 4 BLOCKED by sandbox process/output restrictions. Claude should rerun unrestricted and verify live CLI enforcement. Checkout unchanged.

Batch verdict: BLOCK