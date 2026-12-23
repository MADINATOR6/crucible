# Mon 21 Dec 2026: PRACTICAL-10, closing the gaps from 5.5

Status: written about 04:55 UTC (3:55 pm AEDT) and updated at 05:25 UTC on Wed 23 Dec 2026 (4:25 pm AEDT) by Claude in the cloud session, on `claude/kind-carson-52cd6z`, [pull request 20](https://github.com/MADINATOR6/crucible/pull/20) (draft). The scorecard is [Reference/Quality_Scorecard.md](Reference/Quality_Scorecard.md). The earlier report (2026-11-28) is in git history.

## The honest number

5.5 out of 10 on the ten criteria, the same as before; 5.4 on the nine later ones (was 5.2); 5.5 on all nineteen. It is not 8 or 9. Today's live runs added points, and Codex's sixth check plus today's own findings took the same number away. Fourteen open defects are in our control and not fixed (7 + 1 + 1 + 1 + 3 + 1): seven from Codex's sixth check, the forecast, the Colab login every agent can read, two lines of Setup.md counted as one, three from the latest check of SCAN-1 (1 Medium, 2 Low), and one found on Tue 22 Dec: `redactText` (scripts/team/core.mjs, `patterns`) hides no secrets, and says nothing, when it cannot read `ccx/policy.json`, as when it runs outside the repository. CAPS-1, COLAB-GUARD-1 and GUARD-LINES-1 merged on Wed 23 Dec. The scores were not recomputed since Mon 21 Dec.

## The brief, item by item

1. **Stale registry records: done.** STALE-1 was built by Claude. Codex asked for changes twice, then approved. It passed gate `20261221T011029Z-000001-3c8c2617`, the owner approved it in `f1fd6ce`, and it merged in `f840639`. The router's run after the merge is recorded in `2cb76b6`.
2. **Stop-hook run records: done,** committed with provenance in `29ee9cd`, `39fb38a` and `536d12a`.
3. **One-time checklist: below.** Per-agent steps are in [Re-auth](Reference/Re-auth.md).
4. **Re-auth checklist and sign-in check: done.** AUTH-1 (Claude) merged in `74e564f` and DOCS-1 (Gemini) in `22b14fd`, both approved by Codex; demo in `2cb76b6`. An agent that is not signed in gets no work, and the Inbox says "re-auth needed".
5. **Caps: merged** on Wed 23 Dec (`0d12d40`, owner's approval `f9d2e8d`). CAPS-1 caps Dots, Duet and the Gemini Agent at 3 jobs a day and 2 per session each. These numbers are an ASSUMPTION; the owner changes them in a reviewed change.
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

## Colab: the off switch is in

COLAB-GUARD-1 is merged (`a2dd73e`, owner's approval `d266f54`). No Colab session starts without the owner's committed `team/approvals/<job>-colab.json` for that job. Checked live on Wed 23 Dec with a stand-in for the Colab program: on `auto` the job ran on the local CPU, with `--runtime colab` it was refused, and the stand-in got no call. A checkout or branch from before `a2dd73e` still has the old code: there, use `--runtime local`.

## Wed 23 Dec, after 03:12 UTC: "fix what needs to be fixed and find a way for Colab to be useful"

State at 05:25 UTC. The owner then said "do what needs to be done to finish it and make it work", which covered more Codex checks past the cap of two. **Codex has approved all three slices. None is merged; each waits for the owner's approval file.** No Colab unit was spent.

- **SCAN-1** `382d205`: the secret scan catches Google tokens and quoted keys. Codex approved it ([review 13](handoffs/SCAN-1-review-13.md)); gate `20261223T045115Z-000001-1724c9d4` passed.
- **GUARD-FIXES-1** `2116296`: the open defects of BATCH-REVIEW-6 and the later finds. Codex checked it eight times; the last found nothing ([review 8](handoffs/GUARD-FIXES-1-review-8.md)). Gate `20261223T051159Z-000001-8c001aee` passed. From round 4 on, the gate's reading and the full-access guard were compared with bash and dash on tens of thousands of random commands.
- **COLAB-USE-1** `8cd1d06`: a menu of two jobs, captions and upscaling, free on this computer or on Colab within an approved unit cap. Codex approved the code ([review 4](handoffs/COLAB-USE-1-review-4.md)) and the final commit ([review 5](handoffs/COLAB-USE-1-review-5.md)). It stands on GUARD-FIXES-1, so its real gate runs after that merge. Both jobs ran for real here on the CPU. Nothing has run on a real Colab machine.
- **Next, the owner:** three approval files. Each link opens a filled-in page on GitHub; "Commit changes" is the approval.
  1. [Approve SCAN-1](https://github.com/MADINATOR6/crucible/new/claude%2Fkind-carson-52cd6z?filename=team%2Fapprovals%2FSCAN-1.json&value=%7B%0A++%22job%22%3A+%22SCAN-1%22%2C%0A++%22tip%22%3A+%22382d205eb21846a15e81ebb72434d995159467b3%22%2C%0A++%22decision%22%3A+%22approve%22%0A%7D%0A)
  2. [Approve GUARD-FIXES-1](https://github.com/MADINATOR6/crucible/new/claude%2Fkind-carson-52cd6z?filename=team%2Fapprovals%2FGUARD-FIXES-1.json&value=%7B%0A++%22job%22%3A+%22GUARD-FIXES-1%22%2C%0A++%22tip%22%3A+%22211629629c54b7fafc09053201499803a69ba5bb%22%2C%0A++%22decision%22%3A+%22approve%22%0A%7D%0A)
  3. [Approve COLAB-USE-1](https://github.com/MADINATOR6/crucible/new/claude%2Fkind-carson-52cd6z?filename=team%2Fapprovals%2FCOLAB-USE-1.json&value=%7B%0A++%22job%22%3A+%22COLAB-USE-1%22%2C%0A++%22tip%22%3A+%228cd1d062307d6d2b404cd19ffbfae5cf5d6268db%22%2C%0A++%22decision%22%3A+%22approve%22%0A%7D%0A)
- **Then Claude:** merge SCAN-1, merge GUARD-FIXES-1, gate and merge COLAB-USE-1, `integrate-check`. Then one capped Colab run, after the owner's own approval file for that job.
- **On the PC afterwards:** pull, restart the Codex bridge, run `scripts\test-ccx.ps1` in Windows PowerShell 5.1.

## One-time owner checklist (item 3)

Quickest first. "Done looks like" says how to tell that it worked.

1. **Desk task.** Open the scheduled task "Crucible cloud desk" at `claude.ai/code/routines`. Add the repository `MADINATOR6/crucible` and the Gmail, Google Docs and Google Drive connectors. Done looks like: its next run (every 4 hours; next at 08:02 UTC, 7:02 pm AEDT) pushes its events to `claude/kind-carson-52cd6z`. Claude cannot do this: the scheduled-task tools here have no field for a repository, and a copy of the task made today with the three connectors stored none of them (it was deleted).
2. **Duet and the Gemini Agent.** Paste each one's message once, from [Cloud device, One message each, once](Reference/Cloud%20device.md#one-message-each-once). Done looks like: a new Desk job for either gets a dated line under Results without anyone opening its app.
3. **Dots.** If it asks again before an emailed Desk job, answer it once in Gmail ([Re-auth](Reference/Re-auth.md), dots-duet-gemini-agent).
4. **Colab.** Nothing now. For one paid GPU run: say yes, give a unit cap, and commit that job's `-colab.json` approval file. The job is `Reference/tasks/pilot_gpu.yaml`. In each new container, sign in again ([Re-auth](Reference/Re-auth.md), colab).
5. **Antigravity's Claude and GPT models.** Nothing to do. They are at 100% until Wed 23 Dec 16:14:33 UTC (Thu 24 Dec 3:14 am AEDT). Preflight sends that class to the Gemini models until then and lets it back by itself: `preflight --class agy_other_models` gives go false, rerouted to `antigravity_gemini_models` (exit 4); with `TEAM_NOW=2026-12-23T16:15:00Z` it gives go true. The rule is in `Reference/quotas.yaml`.
6. **On the PC.** Approve ccx approval A-0001, run the Windows suites (`scripts\test-crucible.ps1` and the others) and decide on the [CI proposal](Reference/ci/team-gate.yml).
7. **Decisions.** Done on the owner's yes (05:15Z to 06:35Z): Codex's third check of COLAB-GUARD-1 and sixth of CAPS-1 (both REQUEST_CHANGES, both fixed with tests), and SCAN-1 with its two reviews (both REQUEST_CHANGES; fixes in `d7ea5fa` and `c984133`). Each needs a new yes:
   - Done at 07:50Z on the owner's yes ("Run three checks"): Codex's fourth check of COLAB-GUARD-1 at `bab53ce`, seventh of CAPS-1 at `f2f4763` and third of SCAN-1 at `c984133`. All three asked for changes ([SCAN-1](handoffs/SCAN-1-review-3.md), [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-4.md), [CAPS-1](handoffs/CAPS-1-review-7.md)). The most serious: a kill switch set while the Colab driver file is written still starts a paid session. Another check of each needs a new yes;
   - Done 11:45Z to 14:22Z on the owner's yes ("Fix and recheck all"): fixes CAPS-1 `b9ee9dc`, COLAB-GUARD-1 `7ba271d`, SCAN-1 `146d482` (the owner's hide-to-end-of-line design), then Codex's checks: CAPS-1 8, COLAB-GUARD-1 5, SCAN-1 4. All three asked for changes again ([SCAN-1](handoffs/SCAN-1-review-4.md), [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-5.md), [CAPS-1](handoffs/CAPS-1-review-8.md)). Each confirmed that the previous round's findings are fixed and found new ones: COLAB-GUARD-1 two High (a registry block or full meter set while the driver is written, and a live zero balance, still reach `colab new`) and a scope breach that was a false alarm (the live task spec lists `scripts/team/route.mjs`; only the slice's older copy lacks it, and Claude had wrongly confirmed it); SCAN-1 six (a backtick inside a value, the bridge's 10-space limit, a second bridge pass, two false positives, tests that hide mutations); CAPS-1 three, two of which need extra patterns added by hand. Any further round needs a new yes.
   - Done on Tue 22 Dec, 14:00Z to 14:20Z, on the owner's yes ("Push the backups, then fix and recheck all", "DO 1 2 and 3"): the three slice branches are on GitHub as backups; fixes CAPS-1 `77453da`, COLAB-GUARD-1 `2fd451f`, SCAN-1 `f204fd2`; and a new slice, GUARD-LINES-1 `2e2db49`, which makes `guard diff` read neighbouring added lines together. Codex **approved GUARD-LINES-1** ([review](handoffs/GUARD-LINES-1-review-1.md)); it passed its gate (`20261222T141853Z-000001-cbc2548a`) and waits for the owner's approval file. It asked for changes in the other three: [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-6.md) (three High), [SCAN-1](handoffs/SCAN-1-review-5.md) (one High), [CAPS-1](handoffs/CAPS-1-review-9.md) (one Medium). As agreed with the owner, work on those three stopped there;
   - Done on Tue 22 Dec, 14:20Z to 14:40Z, on the owner's yes ("Do all of that"): `claude/guard-joined-lines` is on GitHub; one more fix and Codex check each. [CAPS-1](handoffs/CAPS-1-review-10.md) `0ac4a52`: **approved**, gate `20261222T143739Z-000001-6d1e994e` passed, waits for the owner's approval file. [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-7.md) `8752238`: changes needed (2 High, 3 Medium). [SCAN-1](handoffs/SCAN-1-review-6.md) `8ad6abd`: changes needed (1 High, 1 Medium, 1 Low);
   - Done on Tue 22 Dec, 14:40Z to 15:05Z, on the owner's yes ("Fix and check both"): one more fix and Codex check each. [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-8.md) `909bc0a`: review 7's five findings fixed; changes needed again (1 High, 1 Medium, 2 Low). [SCAN-1](handoffs/SCAN-1-review-7.md) `a49fdc5`: the bridge's old key pattern is back; changes needed again (3 Medium, 1 Low, no High);
   - Done on Tue 22 Dec, up to 15:26Z, on the owner's yes ("Fix and check again"): one more fix and Codex check each. [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-9.md) `ca6dd44`: review 8's four findings fixed; changes needed again (1 High, 2 Low in the report). [SCAN-1](handoffs/SCAN-1-review-8.md) `b4d7bb2`: three of review 7's four findings fixed, one in part; changes needed again (3 Medium). `main` (pull request 21) is merged into this branch;
   - Done on Tue 22 Dec, up to 23:15Z, on the owner's yes ("Do both as proposed"): [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-10.md) `5b98622` turns the CLI's own retries off; review 9's High is fixed, changes needed again (2 Low, report text). [SCAN-1](handoffs/SCAN-1-review-9.md) `8039723` names glued tokens as a known limit, no code changed; changes needed again (1 Medium, 1 Low), because the promise written beside the limit was still too strong. `main` (pull request 34) is merged into this branch;
   - Done on Tue 22 Dec, up to 23:24Z, on the owner's yes ("Correct both reports and check again"): [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-11.md) `7d37512` APPROVED by Codex, gate passed (3 Low notes, none blocking). [SCAN-1](handoffs/SCAN-1-review-10.md) `c5c580f`: the best-effort wording holds; changes needed again (1 High, 2 Low) for a case under a quoted key that no earlier review had;
   - Done on Wed 23 Dec, up to 03:00Z, on the owner's yes ("Fix and check SCAN-1"): [SCAN-1](handoffs/SCAN-1-review-11.md) `d8c7855`: review 10's three findings are fixed, and packed data in a demo file on main no longer reads as a token; changes needed again (1 Medium, 2 Low). Main (7194240) merged into the integration branch;
   - Done on Wed 23 Dec, up to 03:12Z: the owner committed the approval files of COLAB-GUARD-1, GUARD-LINES-1 and CAPS-1; each merged through `team-route merge`; then 75 of 75 tests, check exit 0, Linux ccx 22 of 22, and `integrate-check` ok for both job files;
   - how to go on with SCAN-1 (see Exact next steps).

## Not in MEMORY.md

- The checkout's git config named Gemini as author, so the pushed merge commit `bdabefe` shows Gemini although Claude made it. The setting was removed today. Its cause is UNKNOWN: no team-route code sets it. Pushed history is not rewritten.
- PILOT-CPU-1's job spec is a copy of `Reference/tasks/pilot_gpu.yaml` with a new id, kept in the gitignored `media-out/colab/pilot_cpu_1.yaml`, because `colab run` reads its path from the repo root.
- Earlier in the session, `update_environment` was called right after a worker restart without the one-sentence explanation first. The owner approved it anyway.

## Exact next steps

1. Done: COLAB-GUARD-1 (`a2dd73e`), GUARD-LINES-1 (`e6243a4`) and CAPS-1 (`0d12d40`) are merged. Known and accepted: an empty `password:` line followed by another field now fails `guard diff`. Codex's three Low notes on COLAB-GUARD-1, for a later change: `maxAttempts: 0` in a job file means four attempts (colab.mjs, older than the slice), a result is told apart by its file time only, and the usage poll does not set the retry switch (no effect on starts).
2. The three approval files: see the section "Wed 23 Dec, after 03:12 UTC" above. SCAN-1's older notes are superseded by review 13 (approved).
3. The forecast's minimum span is in GUARD-FIXES-1.
4. Rescore only after these three merge.
