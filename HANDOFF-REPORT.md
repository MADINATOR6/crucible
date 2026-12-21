# Mon 21 Dec 2026: PRACTICAL-10, closing the gaps from 5.5

Status: written about 04:55 UTC (3:55 pm AEDT) and updated at 14:25 UTC (1:25 am AEDT Tue 22 Dec) by Claude in the cloud session, on `claude/kind-carson-52cd6z`, [pull request 20](https://github.com/MADINATOR6/crucible/pull/20) (draft). The scorecard is [Reference/Quality_Scorecard.md](Reference/Quality_Scorecard.md). The earlier report (2026-11-28) is in git history.

## The honest number

5.5 out of 10 on the ten criteria, the same as before; 5.4 on the nine later ones (was 5.2); 5.5 on all nineteen. It is not 8 or 9. Today's live runs added points, and Codex's sixth check plus today's own findings took the same number away. Twenty-three open defects are in our control and not fixed: seven from Codex's sixth check, the forecast, the Colab login every agent can read, two lines of Setup.md, `guard diff` reading one added line at a time (found by Codex's second review of SCAN-1), and twelve from the three checks run at 07:50Z (six in SCAN-1, four in COLAB-GUARD-1, two in CAPS-1).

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

Until COLAB-GUARD-1 merges, never run `node scripts/team-route.mjs colab run` without `--runtime local`. While Colab is signed in, the code on this branch starts a paid Colab runtime even though the registry marks Colab blocked. The fix is on `claude/colab-guard` (`bab53ce`, 53 of 53 tests). Codex checked it three times, the third on the owner's yes, and each check asked for changes that are now made. A fourth check is past the two-cycle cap, so it waits for the owner.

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
   - Done 11:45Z to 14:22Z on the owner's yes ("Fix and recheck all"): fixes CAPS-1 `b9ee9dc`, COLAB-GUARD-1 `7ba271d`, SCAN-1 `146d482` (the owner's hide-to-end-of-line design), then Codex's checks: CAPS-1 8, COLAB-GUARD-1 5, SCAN-1 4. All three asked for changes again ([SCAN-1](handoffs/SCAN-1-review-4.md), [COLAB-GUARD-1](handoffs/COLAB-GUARD-1-review-5.md), [CAPS-1](handoffs/CAPS-1-review-8.md)). Each confirmed that the previous round's findings are fixed and found new ones: COLAB-GUARD-1 two High (a registry block or full meter set while the driver is written, and a live zero balance, still reach `colab new`) and a scope breach (`scripts/team/route.mjs` is outside the slice's owned files, so the gate would refuse it); SCAN-1 six (a backtick inside a value, the bridge's 10-space limit, a second bridge pass, two false positives, tests that hide mutations); CAPS-1 three, two of which need extra patterns added by hand. Any further round needs a new yes.
   - whether `guard diff` should scan a file's added lines together, not one at a time. It is part of the merge gate, and only Codex or the owner may review a change to `scripts/team/`.

## Not in MEMORY.md

- The checkout's git config named Gemini as author, so the pushed merge commit `bdabefe` shows Gemini although Claude made it. The setting was removed today. Its cause is UNKNOWN: no team-route code sets it. Pushed history is not rewritten.
- PILOT-CPU-1's job spec is a copy of `Reference/tasks/pilot_gpu.yaml` with a new id, kept in the gitignored `media-out/colab/pilot_cpu_1.yaml`, because `colab run` reads its path from the repo root.
- Earlier in the session, `update_environment` was called right after a worker restart without the one-sentence explanation first. The owner approved it anyway.

## Exact next steps

1. Fix the four findings of COLAB-GUARD-1's fourth check (kill check just before allocation first), each with a test. After the owner's yes, run a fifth check. If it approves, run the gate, have the owner commit `team/approvals/COLAB-GUARD-1.json` with the full tip, then merge and run `integrate-check`.
2. Do the same for CAPS-1: fix the two findings of the seventh check (the dispatch id rule only for dispatch rows; stop the redaction loop early), then an eighth check on the owner's yes.
3. Fix check 6's seven findings by kind, each with a test that fails without its fix. Changes to `scripts/team/` can be reviewed only by Codex or the owner.
4. SCAN-1: the third check found six more edge cases. On the owner's decision (pattern fixes or the over-hiding design), fix them with tests, then a fourth check on the owner's yes. If it approves, run the gate; the owner commits `team/approvals/SCAN-1.json` with the full tip, because the slice is risk high; merge and run `integrate-check`. Then on the PC: pull, restart the Codex bridge so it loads the new `redact.js`, and run `scripts\test-ccx.ps1` in Windows PowerShell 5.1, which the cloud cannot run. Separately, on the owner's yes, make `guard diff` scan a file's added lines together (review 2, finding 3), as its own reviewed change.
5. Fix the forecast: set a minimum span between the two readings it uses.
6. Rescore only after another maker has checked those fixes.
