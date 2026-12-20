# Quality scorecard

Scored Sun 20 Dec 2026 by Claude, the integrator, who also built most of what is scored: a self-assessment. Codex's review of the batch ([BATCH-REVIEW-1](../handoffs/BATCH-REVIEW-1-review.md), verdict BLOCK) found four high gaps (the full-access check, how approvals were read, `agy-settings` over protected folders, the handoff check) and scores above their evidence. The gaps are fixed with tests, and Evidence, Security, Recovery and System self-test are lowered below to what was shown. The rule from the brief stands: "A verified 8/10 with working fallbacks is better than an unverified 10/10."

How a score is earned: 10 means built, run live end to end and checked by another maker; 8 or 9, run live with one gap that only a test covers; 6 or 7, tested with synthetic data only, or live with a known gap; 4 or 5, partly built; 0 to 3, policy text or not built. A provider's hard limit (no API for Dots, no Colab GPU promise) does not lower a score: it is listed under Residual constraints in [Cloud device](Cloud%20device.md). Times are UTC unless marked AEDT.

## The ten criteria

| # | Criterion | Score | Evidence | Gap, and what raises it |
| --- | --- | --- | --- | --- |
| 1 | Autonomy: two or more agents at once | 7 | Gemini built LEARN-PILOT arm A (15:20:46 to 15:23:00) while the compute job TEST-B ran (15:22:12); Gemini reviewed PILOT-B while Claude wrote this file; two scheduled tasks run with nobody at a console (Setup, section 3); Dots started Desk job 5 from an email | The two pilot slices were built at different times, not side by side, and the cloud desk's Desk part waits for its connectors. Raise it: one sprint with two builders on disjoint slices at the same time |
| 2 | Portability: one spec on two backends | 7 | The golden cases in [golden.yaml](tasks/golden.yaml) ran on Codex and on Gemini, 2 of 2 each; TEST-B's job spec ran on the CPU when Colab was not signed in | No build slice has been built by two backends, and the Colab GPU path has not run. Raise it: run [pilot_gpu.yaml](tasks/pilot_gpu.yaml) on Colab after the sign-in |
| 3 | Reliability: automatic fallback | 7 | Tests: a meter at stop reroutes, three failures open the breaker, a drifted worker is skipped; live: TEST-B fell back to the CPU, lost its runtime at step 120 on purpose and resumed from step 100 with an identical result | No live outage of a building agent has been rerouted yet |
| 4 | Isolation: own branch per agent | 8 | PILOT-A on `gemini/pilot-job`, PILOT-B on `claude/pilot-setup`; the gate checks owned paths and fails a slice that writes outside them (test) | PILOT-B's gate result is in the event store once merged; neither branch was pushed, so isolation is local |
| 5 | Governance: no merge without review and verification | 8 | PILOT-A: two REQUEST_CHANGES rounds by Codex, then a decision on evidence at the review cap ([PILOT-A review 2](../handoffs/PILOT-A-review-2.md)), gate `20261220T151111Z-e015a815`, merge `270e7eb`; the merge command refuses `main`; a same-maker review fails the gate (test) | GitHub enforces none of it until the owner turns on [the CI proposal](ci/team-gate.yml); ccx approval A-0001 for the cloud pushes is still pending |
| 6 | Evidence: SHAs, branches, PR links, outputs | 8 | `check-report --slice` refuses a report without status, worker, branch, commit, fenced output or an Untested owner (without `--slice`, branch and commit are optional); review events carry the review file's sha256; [pull request 20](https://github.com/MADINATOR6/crucible/pull/20) | Reports are checked for form, not truth: only the reviewer's rerun checks the content |
| 7 | Security: no secrets | 7 | `node scripts/team-route.mjs guard diff --base origin/main` found no secret or private data in the lines the pull request adds; Dots' address was removed from the tree; prompts carry paths, never keys | The scan matches patterns, so a novel secret format can pass; Dots' address stays in public history (`02042f3`); Codex found four gaps in the sandbox and approval checks around it (fixed, synthetic tests only) |
| 8 | Quota efficiency | 6 | Preflight before every dispatch; 158 ledger rows at 17:00 (73 readings, 60 usage rows, 4 calibrations, 4 reconciliations, 17 corrections); measured: a golden case costs Codex about 2,600 tokens and Gemini about 13,000 input tokens; Gemini's PILOT-B review took 87,488 input tokens | 29 of 35 meters read unknown (Claude, Dots, Duet, Colab and every USD meter have no reading here), so routing by headroom works for two providers |
| 9 | Recovery | 6 | Tests: a silent job is requeued once, then dead-lettered; a corrupt event file is skipped; a job that ran on one worker needs a confirmed checkpoint before another runs it, and a branch moved or a patch edited after the confirmation blocks its first run (exit 7); live: PILOT-A's trainer resumes bit for bit, TEST-B resumed from its checkpoint | Until Codex's review the handoff check let a failed job change workers without a checkpoint and kept a confirmation after the branch moved; the fix has synthetic tests only, and no real container loss in the middle of a job has been recovered |
| 10 | Documentation: add an agent by config | 7 | A worker is one entry in `Reference/Agent_Registry.yaml` plus its meter in `Reference/quotas.yaml`, checked by `node scripts/team-route.mjs check`; [Setup](Setup.md) passes `check-doc`; Gemini's two reviews found six gaps and Codex's found more claims than the code kept, all fixed | No test adds a new agent end to end by config alone |

Mean of the ten: (7 + 7 + 7 + 8 + 8 + 8 + 7 + 6 + 6 + 7) / 10 = 71 / 10 = 7.1.

## The later criteria

| Criterion | Score | Evidence | Gap |
| --- | --- | --- | --- |
| Security, the wider brief | 6 | Untrusted text can be wrapped, and a forged end marker cannot close the wrapper (test); full access waits for the owner (exit 6, a check of the command line that catches every flag form Codex found, test); `agy-settings` denies writes to Git, team state and protected paths, and opens a protected folder only along a path the job owns (test); typosquat and licence checks; the experience log is hash-chained, and an edited line drops out of retrieval (test) | Egress default-deny is a proposal only (the environment's network is unrestricted); the chain is hashes, not signatures, so anyone with write access can rebuild it; no token rotation is automated |
| Operability | 7 | Kill switch: stop refuses new runs and ends running ones within about 5 seconds, drain refuses new runs and lets running ones finish, clear resumes (test); idempotent events; heartbeats; per-run timeouts and the 20-minute silence stop (exit 5); a correlation id on every dispatch; the meta-watch task twice a day | Alerts reach the owner only through the scheduled tasks' own push and email, and the watcher and the meta-watch run on the same platform |
| Human UX | 6 | One Inbox with one link per decision; an approval is the owner's own commit on GitHub (an agent's commit under its own name does not count, test; one under a false name would, Residual constraints 2) | Not yet used by the owner; the Obsidian plugins are not installed |
| Compliance | 5 | Every route records its terms reading and data residency; golden checks ran live; a route with no verified date counts as untested (claude-code-pc today) | Terms and residency are recorded, not enforced; the terms labels are Claude's reading, not legal advice; residency is "not verified" on every route |
| System self-test | 7 | 35 Node tests, each new guard shown to fail its test when removed; the suite no longer depends on the machine's git signing or identity (it failed 27 of 32 in Codex's sandbox before); golden prompts live; `check`, `check-doc` and `check-reports` | CI is not on; the Windows suites have not run since these changes |
| Human cockpit (Obsidian) | 6 | `Cockpit/` renders deterministically, approval links point at `team/approvals`, no private address leaks (tests); the phone reads the Inbox on GitHub | The owner has not opened it yet |
| Usage and cost discipline | 6 | An append-only ledger that merges by union; reconciliation writes correction rows over 10% drift (test); tiers at 60, 85, 95 and 100% (test); live Codex 21%, Gemini models 39% | Most meters unknown (criterion 8); the weekly reconciliation has run once |
| Dots swarm utilization | 3 | The six slots, claim and release (tested since Codex found no test), the coupling rule and the evidence gate per subagent are built | 0 of 6 slots used: no swarm job has run. Dots has run one emailed Desk job |
| Learning from experience | 6 | [LEARN-PILOT-1](../handoffs/LEARN-PILOT-1-report.md): without retrieved lessons 4 of 6 held-out tests, with them 6 of 6; Codex verified the lesson; 7 entries, 1 verified, 1 adoption, 0 rollbacks | One pair of tasks of one kind: a signal, not proof. No base-model fine-tuning is possible |

Mean of the nine: (6 + 7 + 6 + 5 + 7 + 6 + 6 + 3 + 6) / 9 = 52 / 9 = 5.8 (rounded from 5.78).

The earlier estimate of about 8.5 out of 10 came with no evidence. These scores are lower because they count only what ran.

## Each provider today

| Provider | Meter and source | Reading, Sun 20 Dec 2026 about 16:30 | Route state |
| --- | --- | --- | --- |
| OpenAI (ChatGPT Plus) | Codex allowance, from Codex's own rollout files | 21% of the weekly window | Primary planner and reviewer |
| Google (AI Pro), Gemini models | `agy usage --json` | 39% | Primary researcher, first fallback builder |
| Google (AI Pro), Claude and GPT models | `agy usage --json` | 100% until Wed 23 Dec 2026 16:14 (Thu 24 Dec 03:14 AEDT) | Stopped: no Claude or GPT model through `agy` until then |
| Anthropic (Claude Ultra) | the claude.ai usage page, entered by hand | unknown | Claude works; no reading exists here |
| OpenAI Dots | none: no API | unknown | Reached by email only |
| Google Colab | the Colab CLI | unknown: not signed in | GPU jobs fall back to the CPU or wait |
| GitHub | Actions minutes, API calls | 0 minutes: no workflow is on | Fine |

Refresh: `node scripts/team-route.mjs usage poll`, then `node scripts/team-route.mjs usage status`.
