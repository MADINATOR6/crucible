# Quality scorecard

Rescored Mon 21 Dec 2026 about 04:50 UTC (3:50 pm AEDT) by Claude, the integrator, who built most of what is scored: a self-assessment, on evidence only. The previous score, 5.5 (commit `fc4cb12`, 00:13 UTC), was written before Codex's sixth check.

How a score is earned (unchanged): 10 means built, run live end to end and checked by another maker; 8 or 9, live with one gap that only a test covers; 6 or 7, synthetic data only, or live with a known gap; 4 or 5, partly built; 0 to 3, policy text or not built. A score that rested on a claim a review showed false loses a point. It earns the point back only after another maker has checked the fix, and not while the same area keeps failing. This rescore adds 1 where today's live runs raised the level and takes 1 where a claim was shown false and is not yet fixed. Times are UTC unless marked AEDT.

Every remaining item carries one tag: **(a)** a one-time action by the owner; **(b)** a provider wall, named, bridged and monitored; **(c)** unproven, with the test that would prove it; **(d)** an open defect that is in our control and not yet fixed. The brief allowed only (a) to (c). The (d) items are why the number is not 8 or 9.

## The review trail

Codex has checked this batch six times, and every check was BLOCK ([1](../handoffs/BATCH-REVIEW-1-review.md), [2](../handoffs/BATCH-REVIEW-2-review.md), [3](../handoffs/BATCH-REVIEW-3-review.md), [4](../handoffs/BATCH-REVIEW-4-review.md), [5](../handoffs/BATCH-REVIEW-5-review.md), [6](../handoffs/BATCH-REVIEW-6-review.md)). Checks 1 to 5 found 38 problems (4 + 9 + 10 + 8 + 7). Claude reproduced each one, fixed it and added a test that fails when the fix is removed (65 such checks). Checks 3 to 6 ran past the two-cycle cap in AGENTS.md, under the owner's instruction to finish the task. Check 6 (00:35 to 00:39 today) found seven more, three high and four medium. None of the seven is fixed yet; they are listed below as (d).

## What ran live today

- **Three slices merged by the full route.** Each had a different maker's APPROVE, a gate at the same tip, the owner's approval file where the slice was high risk, and verify run again after the join.
  - STALE-1 (built by Claude): Codex asked for changes twice, then approved. Gate `20261221T011029Z-000001-3c8c2617`, owner's approval `f1fd6ce` (03:37, on GitHub), merge `f840639`.
  - AUTH-1 (Claude): Codex approved after three fix rounds. Gate `20261221T035052Z-000001-be74c2c6`, owner's approval `4f846af` (03:37), merge `74e564f`.
  - DOCS-1 (Gemini): Codex approved after three fix rounds. Gate `20261221T025217Z-000001-1ebd6907`; not high risk, so no owner file; merge `22b14fd`.
- **Two builders at the same time on separate slices.** Claude built AUTH-1 (brief `1e0e505` at 01:17, first commit `abcc7bb` at 01:28) while Gemini built DOCS-1 (runs 01:18:43 to 01:20:36 and 01:21:15 to 01:23:21). A builder and a reviewer also ran at once, twice: Gemini 01:27:07 to 01:29:14 with Codex reviewing AUTH-1 01:28:49 to 01:30:30, and Gemini 01:51:14 to 01:52:57 with Codex 01:51:11 to 01:52:06. No maker reviewed its own slice. The owner touched only the two approval files.
- **The stop button, live.** `kill stop` at 01:20:34 ended Gemini's running DOCS-1 build two seconds later (exit 1). `kill clear` came at 01:21:05, and the run that resumed finished the slice, which merged.
- **Compute fallback, live, twice.** PILOT-C's job (`7c5c267`, 03:23) and PILOT-CPU-1 (04:45, for this rescore) ran the TEST-B trainer on the CPU. Each lost its runtime on purpose at step 120, resumed from the step-100 checkpoint and finished 400 steps (PILOT-CPU-1: 6 checkpoints, final loss 0.0096, exit 0). Colab itself was not used, because of the spend gap below.
- **Sign-in check, live (AUTH-1).** An agent that is not signed in gets no work: the job waits and the Inbox says "re-auth needed" (demo in `2cb76b6`).
- **Meters.** Colab was read for the first time after the owner's sign-in (`eaeba58`): 198.4 compute units, 0.8% used.
- **Antigravity's exhausted models.** Antigravity's Claude and GPT models are at 100% until 2026-12-23T16:14:33Z. Preflight for that class says no and names `antigravity_gemini_models` (exit 4). With the clock set to 16:15:00Z it says go, so the class comes back by itself.
- **Lessons loop.** CAPS-1's reflection wrote two candidate lessons, `x-f7cc90f5` and `x-e1a121d7` (`5674754`). The guard refused to promote either: one verify came from the same maker, the other was not held out. The store holds 9 entries, 1 verified. Retrieval serves verified entries only (`scripts/team/learn.mjs`).

## State on Wed 23 Dec 2026 (no score changed)

- GUARD-FIXES-1 is merged (`dc95d9d`, owner's approval `4f5c260`) after Codex's eighth check approved it. The defects marked (d) below from Codex's sixth check, the forecast and the readable Colab login are closed by it.
- SCAN-1 is merged (`88bc341`, owner's approval `c759f7c`): the scan catches Google sign-in tokens and quoted keys.
- COLAB-USE-1 is merged (`4e68938`, owner's approval `7cecf45`). Its first real paid job ran on a Colab T4 (`cor-5234b68dd9a5`, owner's approval `1ae3bc4` with a cap of 1.5 units): exit 0, 127 seconds, 0.05 units, the session closed afterwards. The registry still calls the route untested; that line needs its own reviewed change.
- The scores below are from before these merges. The maker of the fixes does not raise them: a rescore needs another maker's check.

## Found today, which lowered scores or held them down

- Codex's sixth check: seven open findings, (d) below.
- **The desk task never worked.** Its runs start with no repository. No tick has landed since Sun 20 Dec 15:44, and its pushes at 00:02 and 04:02 were refused (403), yet each run showed SUCCEEDED (`0b47b97`).
- **Colab spend gap: closed on Wed 23 Dec.** COLAB-GUARD-1 is merged (`a2dd73e`) after Codex's eleventh check approved it: no Colab session starts without the owner's approval file for that job, and the usage poll asks the jobs' CLI. The scores below are from Mon 21 Dec, before the merge.
- **CAPS-1: merged on Wed 23 Dec** (`0d12d40`) after Codex's tenth check approved it. It caps dispatches to Dots, Duet and the Gemini Agent. The scores below are from before the merge.
- **The secret scan misses Google sign-in tokens.** Random test values shaped like `ya29.…` and `1//0…`, bare or as JSON `"access_token": "…"`, pass `guard scan`; a client secret that follows `client_secret =` is caught. A Colab login of this kind is stored on this machine (a keyring file, mode 600), and every agent here runs as root, so every agent can read it. SCAN-1 (new patterns, a change to the secrets policy that the owner approved today) is built on `claude/scan-google-tokens`; it is not merged (state above).
- **`guard diff` reads one added line at a time.** A quoted key on one added line and its value on the next pass it (Codex, SCAN-1 review 2). The whole-file scans, `guard scan` and ccx's secrets stage, catch it. The fix is in the merge gate, so it waits for the owner.
- **The forecast is fragile.** It draws a straight line through the last two readings, even when they are 27 seconds apart, so one noisy pair gives a wild exhaustion time.
- **A wrong commit author.** The checkout's git config named Gemini as author, so one pushed merge commit, `bdabefe`, shows Gemini although Claude made it. The setting was removed today. Its cause is unknown (no team-route code sets it). Pushed history is not rewritten.
- **Reopening is narrow.** `integrate-check` reopens a slice whose verify fails after the join and raises an alert (`scripts/team-route.mjs`, near line 455). No test covers it, and no other kind of finished work is reopened.

## The ten criteria

| # | Criterion | Was → now | Evidence | Remaining, tagged |
| --- | --- | --- | --- | --- |
| 1 | Autonomy: two or more agents at once | 7 → 7 | +1: two builders and a builder with a reviewer ran at once today, the owner only at the gates. −1: "two scheduled tasks run with nobody at a console" did not hold, because the desk task lost every tick | (a) on the desk task's page, add the repository and the Gmail, Google Docs and Google Drive connectors. (b) Dots, Duet and the Gemini Agent have no API: they are reached by email and the Desk, and capped once CAPS-1 merges |
| 2 | Portability: one spec on two backends | 7 → 7 | Golden cases passed on Codex and on Gemini, 2 of 2 each (20 Dec). One job spec ran on the CPU fallback three times (TEST-B, PILOT-C, PILOT-CPU-1) | (c) the same spec on a Colab GPU: `colab run Reference/tasks/pilot_gpu.yaml --runtime colab` with a unit cap, after COLAB-GUARD-1 merges. It is proven when `result.json` names an accelerator and the ledger's units rise by no more than the cap. (a) the owner's yes and cap for that paid run. (b) Colab promises no GPU; the job tries A100, L4, T4 and high-RAM CPU, then the local CPU |
| 3 | Reliability: automatic fallback | 7 → 7 | Live: preflight routes around Antigravity's exhausted class and lets it back after the reset; the sign-in check holds work for an agent that is not signed in; the CPU fallback resumed from its checkpoint twice. Tests: the breaker and the drifted-worker skip | (d) the forecast's two-point line: fix it with a minimum span between readings, with a test of two readings 27 seconds apart. (c) a live reroute: a build whose agent hits a limit mid-sprint finishes on the fallback |
| 4 | Isolation: own branch per agent | 8 → 8 | Each slice had its own branch and worktree (`claude/stale-records`, `claude/signin-preflight`, `gemini/reauth-docs`, `claude/dispatch-caps`, `claude/colab-guard`). The gate checks owned paths, and it failed AUTH-1's early gate on them (`6c14e6f`) until that was fixed | (c) slice branches stay on this machine: push one, gate it from a fresh clone and compare the result |
| 5 | Governance: no merge without review and verification | 4 → 4 | +1: three slices merged live through review, the gate, the owner's approval file for the high-risk two, and verify after the join. −1: check 6's finding 6, the gate's reader of verify commands | (d) finding 6: `! true && nonexistent; true` and `true \|\|` plus a newline plus `nonexistent` pass as verify commands, while `! false && test -f guide.md` and `exit 0 \| test -f guide.md` are refused. (a) turn on the [CI proposal](ci/team-gate.yml) so GitHub enforces the gate. (a) ccx approval A-0001 on the PC. (a) a third Codex check of COLAB-GUARD-1 and a sixth of CAPS-1, both past the cap |
| 6 | Evidence: SHAs, branches, PR links, outputs | 5 → 5 | +1: every step today has a commit, a gate id, a review file stamped with the full reviewed commit and its sha256, and run records with provenance (`29ee9cd`, `39fb38a`, `536d12a`); [pull request 20](https://github.com/MADINATOR6/crucible/pull/20). −1: check 6's finding 7 | (d) finding 7: "Untested: browser smoke (logged-in user). Next owner:" passes the report check, and "browser smoke - Claude will run it" is refused |
| 7 | Security: no secrets | 4 → 4 | The gate scans every slice's added lines, and every push runs `guard diff`, joined to the push with `&&` since today's slip (FRICTION.md: a made-up address in a saved review was pushed in `39fb38a` and masked in `99045f0`). Dots' address was removed from the tree | (a) SCAN-1 (built, `c984133`): the owner's yes for a third Codex check, then the approval file to merge it. (d) `guard diff` reads one added line at a time, so a secret split over two lines passes it. (a) Dots' address stays in public history (`02042f3`) unless the owner rewrites history (L5). (d) the Colab login can be read by every agent, because all run as root |
| 8 | Quota efficiency | 6 → 6 | Preflight before every dispatch; 287 ledger rows; 8 of 35 meters had a reading at 04:36 (Colab new today); measured costs: a golden case about 2,600 Codex tokens, about 13,000 Gemini input tokens | (b) Claude Ultra, Dots, Duet and the Gemini app and Agent have no usage API: they are bridged by `manual_reconcile` and dispatch caps and monitored by the weekly reconciliation, and the caps wait on CAPS-1. (d) the forecast (criterion 3) |
| 9 | Recovery | 3 → 3 | +1: live, `kill stop` ended a running build in two seconds and the slice resumed and merged; two CPU jobs resumed from their checkpoints. −1: check 6's findings 3 and 4, in the handoff patch | (d) finding 3: two new files whose names both show as `�` (bytes `e9` and `efbfbd`): only the second reaches the patch. (d) finding 4: a `.gitattributes` line `*.txt text eol=lf` changes a file's bytes in the patch. (c) a real container loss mid-job, recovered by another worker from the checkpoint. (c) a kill during a running Colab attempt: today the attempt runs to its end first; the upgrade runs `colab exec` with spawn and watches the switch |
| 10 | Documentation: add an agent by config | 4 → 4 | +1: [Re-auth](Re-auth.md), the per-container re-auth checklist, built by Gemini (DOCS-1) and approved by Codex. −1: check 6 found Setup.md lines 137 and 138 and [Cloud device](Cloud%20device.md) items 12 and 16 claiming more than the code does | (d) correct Setup.md 137 and 138 (a Claude edit there needs another maker's review); Cloud device items 12 and 16 carry a correction from today. (c) add an agent by config alone: a test that adds a registry entry and its meter and routes a golden case to it |

Mean of the ten: (7 + 7 + 7 + 8 + 4 + 5 + 4 + 6 + 3 + 4) / 10 = 55 / 10 = **5.5**, the same as before.

## The later criteria

| Criterion | Was → now | Evidence | Remaining, tagged |
| --- | --- | --- | --- |
| Security, the wider brief | 3 → 2 | Untrusted text is wrapped; full access waits for the owner (exit 6), with the approval read again just before the start; `agy-settings` denies writes to Git, team state and protected paths; the experience log is hash-chained. −1: check 6's findings 1, 2 and 5 | (d) the full-access check misses `bash -c "bash <<< 'agy -p review'"`, a `case` inside `$(...)`, `env -S 'agy\_-p\_review'` and `codex exec $'--yolo\0x' -`, and raises a false alarm on a comment naming `--yolo` and on `$(...)` before `--sandbox`. (a) egress default-deny is the owner's network setting. (d) the Colab login (criterion 7) |
| Operability | 5 → 6 | +1: the kill switch stopped a real build live today, and the sign-in check writes the Inbox item. Tests: drain, clear, timeouts, the 20-minute silence stop | (a) the desk task fix (criterion 1). (c) the meta-watch catching a lost desk tick: proven when its next report names the missing ticks |
| Human UX | 6 → 7 | +1: the owner used it, committing two approvals on GitHub at 03:37 | (a) open the cockpit in Obsidian once |
| Compliance | 5 → 5 | Each route records its terms reading and data residency | (c) residency is "not verified" on every route: proven per route by the provider's own statement |
| System self-test | 7 → 7 | 75 tests on this branch since the merges of Wed 23 Dec; each new test shown to fail on the old code | (a) turn on CI. (a) run the Windows suites on the PC |
| Human cockpit (Obsidian) | 6 → 6 | `Cockpit/` renders from the events, deterministically (tests) | (a) open it once |
| Usage and cost discipline | 6 → 6 | +1: Colab read live. −1: the claim "GPU jobs fall back to the CPU or wait" did not hold on this branch while Colab is signed in | Closed on Wed 23 Dec: COLAB-GUARD-1 is merged; not rescored yet |
| Dots swarm utilization | 3 → 3 | Six slots, claim and release, one Dot at a time (tests); one emailed Desk job (20 Dec) | (c) one swarm job on two or more slots: proven by two claim and release pairs and an evidence report per subagent. (b) Dots has no API |
| Learning from experience | 6 → 7 | LEARN-PILOT-1 (20 Dec): 4 of 6 held-out tests without lessons, 6 of 6 with them. +1: live today, the guard refused to promote two candidates, one checked by its own maker and one not held out | (c) one pair of tasks of one kind is a signal, not proof: it is proven when lessons also raise held-out results on a second kind of task |

Mean of the nine: (2 + 6 + 7 + 5 + 7 + 6 + 6 + 3 + 7) / 9 = 49 / 9 = **5.4** (5.44).

All nineteen: (55 + 49) / 19 = 104 / 19 = **5.5** (5.47).

The earlier estimate of about 8.5 out of 10 came with no evidence. These scores count only what ran.

## Each provider today

| Provider | Meter and source | Reading, Mon 21 Dec 2026 04:36 UTC (3:36 pm AEDT) | Route state |
| --- | --- | --- | --- |
| OpenAI (ChatGPT Plus), Codex | Codex's rollout files | 40% of the week (resets Sat 26 Dec 22:21 UTC, Sun 27 Dec 9:21 am AEDT); 5-hour window 8% (resets 09:11 UTC) | Planner and reviewer |
| Google (AI Pro), Gemini models | `agy usage --json` | 47% of the week (resets Sun 27 Dec 05:28 UTC); 5-hour window 22% (resets 07:00 UTC) | Builder and researcher |
| Google (AI Pro), Claude and GPT models | `agy usage --json` | 100% until Wed 23 Dec 16:14 UTC (Thu 24 Dec 3:14 am AEDT) | Stopped; preflight sends the class to the Gemini models and lets it back after the reset |
| Anthropic (Claude Ultra) | the claude.ai usage page, by hand | unknown | Claude works; no reading here |
| OpenAI Dots | none: no API | unknown | Email only; dispatch caps since CAPS-1 (Wed 23 Dec) |
| Google Colab | the Colab CLI | 198.4 compute units, 0.8% used (read with the jobs' CLI, which the usage poll now asks too) | Blocked in the registry until one real paid job has run; jobs use the CPU fallback |
| GitHub | Actions minutes, API calls | 0 minutes (no workflow is on); API 0% | Fine |

Refresh: `node scripts/team-route.mjs usage poll`, then `node scripts/team-route.mjs usage status`.
