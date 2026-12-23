# Usage and cost

> Rendered from the repository; edits here are overwritten. Data as of 2026-12-23 05:27Z.

One line per billing boundary. Source **api** is read by a poller; **dashboard** and **manual** are typed in from a product page and are never live; **estimate** comes from the dispatcher and stays estimated until a reconciliation; **manual_reconcile** (Dots, Duet, the Gemini Agent) means nobody reads the use live, so the line says unknown and shows the dispatch cap and the jobs handed out in the last 24 hours, and the owner records the official number at least weekly (the Inbox asks). n/a means no reading and no known limit (UNKNOWN), never zero.

## anthropic

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| claude_code_cloud_sessions | `··········` | n/a | 4.802778 session-hours in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| claude_code_usage | `··········` | n/a | 0 tokens in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| claude_duet_usage | – | unknown — capped at 3 dispatches/day (0 in the last 24 h); no official number yet | – | unknown | manual_reconcile | – | – | – | – | – |
| claude_plan_limits | `··········` | n/a | 0 fraction in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| cloud_watcher_runtime | `··········` | n/a | 0.065 minutes in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| anthropic_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## openai

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| shared_chatgpt_codex_allowance | `█████████░` | 92% | 3.008635 fraction in 78 row(s), 78 estimated | warn | api | 2026-12-23 05:13Z | 2026-12-26 22:21Z | 150% | 150% | 198% |
| codex_cloud_tasks | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| codex_delegated_from_dots | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| dots_separate_allowance | – | unknown — capped at 3 dispatches/day (0 in the last 24 h); no official number yet | – | unknown | manual_reconcile | – | – | – | – | – |
| dots_subagent_slots | `░░░░░░░░░░` | 0% est. | – | ok | estimate | – | – | 0% | 0% | 0% |
| dots_internal_vs_delegated (worst of its parts) | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| openai_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## google

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| google_ai_pro_quota (worst of its parts) | `██████████` | 100% | – | stop | api | 2026-12-23 04:54Z | – | n/a | n/a | n/a |
| antigravity_gemini_models | `███████░░░` | 66% | 0.192198 fraction in 22 row(s), 22 estimated | info | api | 2026-12-23 04:54Z | 2026-12-27 05:28Z | 78% | 102% | 36% |
| antigravity_claude_gpt_models | `██████████` | 100% | – | stop | api | 2026-12-23 04:54Z | 2026-12-23 16:14Z | 0% | 0% | 0% |
| antigravity_remote_sessions | `··········` | n/a | 3 sessions in 3 row(s), 3 estimated | unknown | – | – | – | n/a | n/a | n/a |
| antigravity_sandbox_resources | `··········` | n/a | 1.774222 vcpu-hours in 19 row(s), 19 estimated | unknown | – | – | – | n/a | n/a | n/a |
| gemini_cli_usage | `··········` | n/a | 1112307 tokens in 19 row(s), 2 estimated | unknown | – | – | – | n/a | n/a | n/a |
| gemini_a2a_subagent_invocations | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| gemini_app_usage | – | unknown — capped at 3 dispatches/day (0 in the last 24 h); no official number yet | – | unknown | manual_reconcile | – | – | – | – | – |
| colab_compute_units_month | `░░░░░░░░░░` | 1% | 0.0465 compute-units in 1 row(s), 1 estimated | ok | api | 2026-12-23 05:27Z | – | 1% | 1% | 1% |
| colab_gpu_hours | `··········` | n/a | 0.035171 gpu-hours in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| colab_session_minutes | `··········` | n/a | 2.110267 minutes in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| colab_storage | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| flow_credits | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| google_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| colab_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## github

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| github_actions_minutes | `··········` | n/a | – | unknown | api | 2026-12-23 04:54Z | – | n/a | n/a | n/a |
| github_api_calls | `░░░░░░░░░░` | 0% | – | ok | api | 2026-12-23 04:54Z | 2026-12-23 05:30Z | n/a | n/a | n/a |
| github_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## team

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mcp_a2a_messages | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## higgsfield

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| higgsfield_credits | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## kie/fal/wavespeed

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| generate_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## firecrawl

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| firecrawl_credits | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## Estimated against official

Each row pairs two official readings of one bucket with the runs logged between them. The first pass of a bucket calibrates its estimator; later passes measure drift, and drift over 10% writes correction rows and recalibrates.

| Pass | Meter | Bucket | Runs | k tokens | Official rise | Estimated | Drift | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-20 14:55Z | shared_chatgpt_codex_allowance | primary-300m | 2 | 127.647 | 0.1 | none yet | – | first calibration |
| 2026-12-20 14:55Z | antigravity_gemini_models | gemini-weekly | 1 | 86.809 | 0.001597 | none yet | – | first calibration |
| 2026-12-20 15:06Z | antigravity_gemini_models | gemini-weekly | 1 | 74.438 | 0.003734 | 0.001369 | 63% | drift over 10%: corrected, recalibrated |
| 2026-12-20 15:06Z | antigravity_gemini_models | gemini-5h | 1 | 74.438 | 0.014936 | none yet | – | first calibration |

## Top tasks this week

Cost = the largest share of a quota window each run used (official after a reconciliation, else estimated), summed per task, plus US dollars.

| Task | Cost |
| --- | --- |
| CAPS-1 | 0.22071 |
| DOCS-1 | 0.080802 |
| COLAB-GUARD-1-review10 | 0.067618 |
| BATCH-REVIEW-6 | 0.067434 |
| COLAB-USE-1-review1 | 0.063576 |
| COLAB-GUARD-1-review9 | 0.062618 |
| SCAN-1-review6 | 0.062042 |
| SCAN-1-review11 | 0.06148 |
| GUARD-FIXES-1-review1 | 0.060737 |
| COLAB-GUARD-1-review8 | 0.058265 |

## Top burners per provider this week

| Provider | Meter | Agent / task | Used |
| --- | --- | --- | --- |
| openai | shared_chatgpt_codex_allowance | codex-cli / CAPS-1 | 22% of a window |
| openai | shared_chatgpt_codex_allowance | codex-cli / COLAB-GUARD-1-review10 | 7% of a window |
| openai | shared_chatgpt_codex_allowance | codex-cli / BATCH-REVIEW-6 | 7% of a window |
| google | antigravity_gemini_models | antigravity-cli / DOCS-1 | 8% of a window |
| google | gemini_cli_usage | antigravity-cli / DOCS-1 | 383823 tokens |
| google | antigravity_sandbox_resources | antigravity-cli / DOCS-1 | 0.645444 vcpu-hours |
| google | colab_compute_units_month | colab / captions-20261223-ea9add | 0.0465 compute-units |
| google | colab_gpu_hours | colab / captions-20261223-ea9add | 0.035171 gpu-hours |
| google | colab_session_minutes | colab / captions-20261223-ea9add | 2.110267 minutes |

## Per agent

| Agent | Rows | Tokens | Quota share | USD est. | USD official |
| --- | --- | --- | --- | --- | --- |
| antigravity-cli | 57 | 1112307 | 0.211151 | 0 | 0 |
| antigravity-remote | 6 | 0 | 0 | 0 | 0 |
| dots | 2 | 0 | 0 | 0 | 0 |
| claude-code-cloud | 5 | 0 | 0 | 0 | 0 |
| codex-cli | 78 | 0 | 3.108635 | 0 | 0 |
| colab | 3 | 0 | 0 | 0 | 0 |

## Per day

| Day | Rows | Tokens | Quota share | USD est. |
| --- | --- | --- | --- | --- |
| 2026-12-20 | 70 | 728484 | 0.663253 | 0 |
| 2026-12-21 | 47 | 383823 | 1.29606 | 0 |
| 2026-12-22 | 15 | 0 | 0.756378 | 0 |
| 2026-12-23 | 19 | 0 | 0.604095 | 0 |

Attributed rows (task id and correlation id): 83%. Cost per task: 0.042023; per merged task: 0.126756; per failed task: 0.014937.

## Dots swarm

Slots in use: 0 of 6 (6 per Dot, observed config). Slot claims: 0; slot-hours: 0. Gated Dot branches: 0, passing: 0. Dots' own daily allowance is read from its product page by hand (manual_reconcile: the jobs handed to Dots are capped and counted), never from the shared Codex meter.

Ledger queries: `node scripts/team-route.mjs usage query --meter <id>` · `usage rollup` · `usage forecast` · `usage reconcile`.
