# Mon 21 Dec 2026: PRACTICAL-10, closing the gaps from 5.5

Status: written about 04:55 UTC (3:55 pm AEDT) and updated at 15:05 UTC on Tue 22 Dec 2026 (2:05 am AEDT Wed 23 Dec) by Claude in the cloud session, on `claude/kind-carson-52cd6z`, [pull request 20](https://github.com/MADINATOR6/crucible/pull/20) (draft). The scorecard is [Reference/Quality_Scorecard.md](Reference/Quality_Scorecard.md). The earlier report (2026-11-28) is in git history.

## The honest number

5.5 out of 10 on the ten criteria, the same as before; 5.4 on the nine later ones (was 5.2); 5.5 on all nineteen. It is not 8 or 9. Today's live runs added points, and Codex's sixth check plus today's own findings took the same number away. Twenty open defects are in our control and not fixed (7 + 1 + 1 + 1 + 1 + 4 + 4 + 1): seven from Codex's sixth check, the forecast, the Colab login every agent can read, two lines of Setup.md counted as one, `guard diff` reading one added line at a time (fixed and approved in GUARD-LINES-1, not merged), four each from the latest checks of SCAN-1 and COLAB-GUARD-1, and one found on Tue 22 Dec: `redactText` (scripts/team/core.mjs, `patterns`) hides no secrets, and says nothing, when it cannot read `ccx/policy.json`, as when it runs outside the repository. CAPS-1 is approved. The scores were not recomputed since Mon 21 Dec.

## The brief, item by item

1. **Stale registry records: done.** STALE-1 was built by Claude. Codex asked for changes twice, then approved. It passed gate `20261221T011029Z-000001-3c8c2617`, the owner approved it in `f1fd6ce`, and it merged in `f840639`. The router's run after the merge is recorded in `2cb76b6`.
2. **Stop-hook run records: done,** committed with provenance in `29ee9cd`, `39fb38a` and `536d12a`.
3. **One-time checklist: below.** Per-agent steps are in [Re-auth](Reference/Re-auth.md).
4. **Re-auth checklist and sign-in check: done.** AUTH-1 (Claude) merged in `74e564f` and DOCS-1 (Gemini) in `22b14fd`, both approved by Codex; demo in `2cb76b6`. An agent that is not signed in gets no work, and the Inbox says "re-auth needed".
5. **Caps: built, not merged.** CAPS-1 is on `claude/dispatch-caps` (`f2f4763`, 54 of 54 tests) after six Codex checks; the sixth asked for changes, now made with tests. It caps Dots, Duet and the Gemini Agent at 3 jobs a day and 2 per session each. These numbers are an ASSUMPTION; the owner changes them in a reviewed change. Until it merges, `Usage.md` does not show "capped at N dispatches/day".
6. **Pilot: done, except Colab.**
   - Claude and Gemini built separate slices at the same time (01:17 to 01:28).
   - Codex reviewed each slice; no maker reviewed its own work.
   - Two CPU fallback jobs resumed from their checkpoints after a lost runtime (`7c5c267`, and PILOT-CPU-1 at 04:45).
   - The owner touched only two approval files.
   - The Colab GPU run did not happen, because of the spend gap below.
7. **Safety: partly done.**
   - Done: the stop button ended a running build in two seconds, and the work resumed and merged. The secret scan runs on every gated slice and before every push. Lessons are written as candidates, retrieval serves verified ones only, and the guard refused two promotions today (one checked by its own maker, one not held out).
   - Open: the scan misses Google sign-in tokens until SCAN-1 merges. SCAN-1 is built on `claude/scan-google-tokens` (`c984133`). Codex reviewed it twice, the most the cap allows, and found 13 problems. 12 are fixed, the code ones with tests that fail without the fix; two parts are explained in the report instead of changed (a second pass of the older pattern 9 hides a little more, and `[redacted]` in small letters is left alone, as it holds no secret). The 13th: `guard diff` reads one added line at a time, so a key on one line and its value on the next pass it. The whole-file scans (`guard scan`, ccx's secrets stage) catch it. The fix is in the merge gate, so it waits for the owner. Reopening covers only a slice whose verify fails after the join, and that path has no test.
8. **Scorecard: rewritten on evidence.** Every remaining item is tagged (a), (b), (c) or (d).
9. **This report.**

## Warning: Colab costs money on this branch

Until COLAB-GUARD-1 merges, never run `node scripts/team-route.mjs colab run` without `--runtime local`. While Colab is signed in, the code on this branch starts a paid Colab runtime even though the registry marks Colab blocked. The fix is on `claude/colab-guard` (`909bc0a`, 64 of 64 tests): there, no Colab session starts without the owner's approval file for that job. Codex's eighth check found one High gap left, for a job the owner has approved ([review 8](handoffs/COLAB-GUARD-1-review-8.md)), so it is not merged.

## One-time owner checklist (item 3)

Quickest first. "Done looks like" says how to tell that it worked.

1. **Desk task.** Open the scheduled task "Crucible cloud desk" at `claude.ai/code/routines`. Add the repository `MADINATOR6/crucible` and the Gmail, Google Docs and Google Drive connectors. Done looks like: its next run (every 4 hours; next at 08:02 UTC, 7:02 pm AEDT) pushes its events to `claude/kind-carson-52cd6z`. Claude cannot do this: the scheduled-task tools here have no field for a repository, and a copy of the task made today with the three connectors stored none of them (it was deleted).
2. **Duet and the Gemini Agent.** Paste each one's message once, from [Cloud device, One message each, once](Reference/Cloud%20device.md#one-message-each-once). Done looks like: a new Desk job for either gets a dated line under Results without anyone opening its app.
3. **Dots.** If it asks again before an emailed Desk job, answer it once in Gmail ([Re-auth](Reference/Re-auth.md), dots-duet-gemini-agent).
4. **Colab.** Nothing now. After COLAB-GUARD-1 merges, say yes and give a unit cap for one GPU run of `Reference/tasks/pilot_gpu.yaml`. In each new container, sign in again ([Re-auth](Reference/Re-auth.md), colab).
5. **Antigravity's Claude and GPT models.** Nothing to do. They are at 100% until Wed 23 Dec 16:14:33 UTC (Thu 24 Dec 3:14 am AEDT). Preflight sends that class to the Gemini models until then and lets it back by itself: `preflight --class agy_other_models` gives go false, rerouted to `antigravity_gemini_models` (exit 4); with `TEAM_NOW=2026-12-23T16:15:00Z` it gives go true. The rule is in `Reference/quotas.yaml`.
6. **On the PC.** Approve ccx approval A-0001, run the Windows suites (`scripts\test-crucible.ps1` and the others) and decide on the [CI proposal](Reference/ci/team-gate.yml).
7. **Decisions.** Done on the owner's yes (05:15Z to 06:35Z): Codex's third check of COLAB-GUARD-1 and sixth of CAPS-1 (both REQUEST_CHANGES, both fixed with tests), and SCAN-1 with its two reviews (both REQUEST_CHANGES; fixes in `d7ea5fa` and `c984133`). Each needs a new yes:
   - Done at 07:50Z on the owner's yes ("Run three checks"): Codex's fourth check of COLAB-GUARD-1 at `bab53ce`, seventh of CAPS-1 at `f2f4763` and third of SCAN-1 at `c984133`. All three asked for changes ([SCAN-1](handoffs/SCAN-1-review-3.md), [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-4.md), [CAPS-1](handoffs/CAPS-1-review-7.md)). The most serious: a kill switch set while the Colab driver file is written still starts a paid session. Another check of each needs a new yes;
   - Done 11:45Z to 14:22Z on the owner's yes ("Fix and recheck all"): fixes CAPS-1 `b9ee9dc`, COLAB-GUARD-1 `7ba271d`, SCAN-1 `146d482` (the owner's hide-to-end-of-line design), then Codex's checks: CAPS-1 8, COLAB-GUARD-1 5, SCAN-1 4. All three asked for changes again ([SCAN-1](handoffs/SCAN-1-review-4.md), [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-5.md), [CAPS-1](handoffs/CAPS-1-review-8.md)). Each confirmed that the previous round's findings are fixed and found new ones: COLAB-GUARD-1 two High (a registry block or full meter set while the driver is written, and a live zero balance, still reach `colab new`) and a scope breach that was a false alarm (the live task spec lists `scripts/team/route.mjs`; only the slice's older copy lacks it, and Claude had wrongly confirmed it); SCAN-1 six (a backtick inside a value, the bridge's 10-space limit, a second bridge pass, two false positives, tests that hide mutations); CAPS-1 three, two of which need extra patterns added by hand. Any further round needs a new yes.
   - Done on Tue 22 Dec, 14:00Z to 14:20Z, on the owner's yes ("Push the backups, then fix and recheck all", "DO 1 2 and 3"): the three slice branches are on GitHub as backups; fixes CAPS-1 `77453da`, COLAB-GUARD-1 `2fd451f`, SCAN-1 `f204fd2`; and a new slice, GUARD-LINES-1 `2e2db49`, which makes `guard diff` read neighbouring added lines together. Codex **approved GUARD-LINES-1** ([review](handoffs/GUARD-LINES-1-review-1.md)); it passed its gate (`20261222T141853Z-000001-cbc2548a`) and waits for the owner's approval file. It asked for changes in the other three: [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-6.md) (three High), [SCAN-1](handoffs/SCAN-1-review-5.md) (one High), [CAPS-1](handoffs/CAPS-1-review-9.md) (one Medium). As agreed with the owner, work on those three stopped there;
   - Done on Tue 22 Dec, 14:20Z to 14:40Z, on the owner's yes ("Do all of that"): `claude/guard-joined-lines` is on GitHub; one more fix and Codex check each. [CAPS-1](handoffs/CAPS-1-review-10.md) `0ac4a52`: **approved**, gate `20261222T143739Z-000001-6d1e994e` passed, waits for the owner's approval file. [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-7.md) `8752238`: changes needed (2 High, 3 Medium). [SCAN-1](handoffs/SCAN-1-review-6.md) `8ad6abd`: changes needed (1 High, 1 Medium, 1 Low);
   - Done on Tue 22 Dec, 14:40Z to 15:05Z, on the owner's yes ("Fix and check both"): one more fix and Codex check each. [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-8.md) `909bc0a`: review 7's five findings fixed; changes needed again (1 High, 1 Medium, 2 Low). [SCAN-1](handoffs/SCAN-1-review-7.md) `a49fdc5`: the bridge's old key pattern is back; changes needed again (3 Medium, 1 Low, no High);
   - how to go on with those two (see Exact next steps).

## Not in MEMORY.md

- The checkout's git config named Gemini as author, so the pushed merge commit `bdabefe` shows Gemini although Claude made it. The setting was removed today. Its cause is UNKNOWN: no team-route code sets it. Pushed history is not rewritten.
- PILOT-CPU-1's job spec is a copy of `Reference/tasks/pilot_gpu.yaml` with a new id, kept in the gitignored `media-out/colab/pilot_cpu_1.yaml`, because `colab run` reads its path from the repo root.
- Earlier in the session, `update_environment` was called right after a worker restart without the one-sentence explanation first. The owner approved it anyway.

## Exact next steps

1. GUARD-LINES-1 and CAPS-1: the owner commits `team/approvals/GUARD-LINES-1.json` and `team/approvals/CAPS-1.json` (links in [Cockpit/Inbox.md](Cockpit/Inbox.md)); then gate again if the branch moved, merge each and run `integrate-check`. The two merge together without a conflict (`git merge-tree`). GUARD-LINES-1 is in `practical10.yaml`, CAPS-1 in `pilot_c.yaml`. Known and accepted: an empty `password:` line followed by another field then fails `guard diff`.
2. The other two need the owner's yes for another fix and check. Claude's recommendation:
   - COLAB-GUARD-1: one rule and three small fixes. When `colab new` failed or timed out, only a `stop` that exits 0 counts as certain; a server count of 0 does not, since the session may still be starting (reproduced: the job then opened a second session). Also: refuse a balance that is not a finite number (reproduced), a test for the second download attempt, and no old result file after a CPU run that wrote none. Until it merges, the integration branch has no off switch, so this one matters more.
   - SCAN-1: four small fixes, no High left. Pattern 10 must exempt `==` only, not a colon followed by `=`; the new patterns must not break the phone and e-mail redaction that runs after them (reproduced: three digits of a phone number and part of an address show, which the version before the slice hid); a token whose first characters are an AWS key id keeps its tail; and tests for 19 and 20 characters.
3. Fix check 6's seven findings by kind, each with a test that fails without its fix. Changes to `scripts/team/` can be reviewed only by Codex or the owner.
4. SCAN-1, once approved: gate, the owner's `team/approvals/SCAN-1.json`, merge, `integrate-check`. Then on the PC: pull, restart the Codex bridge so it loads the new `redact.js`, and run `scripts\test-ccx.ps1` in Windows PowerShell 5.1, which the cloud cannot run.
5. Fix the forecast: set a minimum span between the two readings it uses.
6. Rescore only after another maker has checked those fixes.
