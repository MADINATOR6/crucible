# Usage and cost

> Rendered from the repository; edits here are overwritten. Data as of 2026-12-20 17:34Z.

One line per billing boundary. Source **api** is read by a poller; **dashboard** and **manual** are typed in from a product page and are never live; **estimate** comes from the dispatcher and stays estimated until a reconciliation. n/a means no reading and no known limit (UNKNOWN), never zero.

## anthropic

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| claude_code_cloud_sessions | `··········` | n/a | 4.802778 session-hours in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| claude_code_usage | `··········` | n/a | 0 tokens in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| claude_duet_usage | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| claude_plan_limits | `··········` | n/a | 0 fraction in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| cloud_watcher_runtime | `··········` | n/a | 0.065 minutes in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| anthropic_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## openai

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| shared_chatgpt_codex_allowance | `██░░░░░░░░` | 24% | 0.222135 fraction in 15 row(s), 15 estimated | ok | api | 2026-12-20 17:11Z | 2026-12-26 22:21Z | 49% | 99% | 20% |
| codex_cloud_tasks | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| codex_delegated_from_dots | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| dots_separate_allowance | `··········` | n/a | 0 fraction in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| dots_subagent_slots | `░░░░░░░░░░` | 0% est. | – | ok | estimate | – | – | 0% | 0% | 0% |
| dots_internal_vs_delegated (worst of its parts) | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| openai_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## google

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| google_ai_pro_quota (worst of its parts) | `██████████` | 100% est. | – | stop | api | 2026-12-20 16:30Z | – | n/a | n/a | n/a |
| antigravity_gemini_models | `████░░░░░░` | 39% est. | 0.093785 fraction in 15 row(s), 15 estimated | ok | api | 2026-12-20 16:30Z | 2026-12-27 05:28Z | 150% | 150% | 62% |
| antigravity_claude_gpt_models | `██████████` | 100% | – | stop | api | 2026-12-20 16:30Z | 2026-12-23 16:14Z | 100% | 0% | 0% |
| antigravity_remote_sessions | `··········` | n/a | 3 sessions in 3 row(s), 3 estimated | unknown | – | – | – | n/a | n/a | n/a |
| antigravity_sandbox_resources | `··········` | n/a | 1.013111 vcpu-hours in 12 row(s), 12 estimated | unknown | – | – | – | n/a | n/a | n/a |
| gemini_cli_usage | `··········` | n/a | 621831 tokens in 12 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |
| gemini_a2a_subagent_invocations | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| gemini_app_usage | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| colab_compute_units_month | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| colab_gpu_hours | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| colab_session_minutes | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| colab_storage | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| flow_credits | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| google_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |
| colab_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## github

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| github_actions_minutes | `··········` | n/a | – | unknown | api | 2026-12-20 15:42Z | – | n/a | n/a | n/a |
| github_api_calls | `░░░░░░░░░░` | 0% est. | – | ok | api | 2026-12-20 15:42Z | – | n/a | n/a | n/a |
| github_usd | `··········` | n/a | – | unknown | – | – | – | n/a | n/a | n/a |

## team

| Meter | Gauge | Used | Logged this window | Tier | Source | Official at | Resets | 24h | 72h | 7d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mcp_a2a_messages | `··········` | n/a | 1 messages in 1 row(s), 1 estimated | unknown | – | – | – | n/a | n/a | n/a |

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
| CLOUD-CCX-1 | 0.1 |
| BATCH-REVIEW-1 | 0.089635 |
| PILOT-A | 0.078756 |
| BATCH-REVIEW-2 | 0.067915 |
| PILOT-B-review | 0.020181 |
| LEARN-PILOT-1-b | 0.015775 |
| PILOT-B-review-2 | 0.015231 |
| LEARN-PILOT-1-a | 0.014937 |
| LEARN-PILOT-1-verify | 0.014036 |
| GOLDEN-G2-untrusted-antigravity-cli | 0.005318 |

## Top burners per provider this week

| Provider | Meter | Agent / task | Used |
| --- | --- | --- | --- |
| google | antigravity_gemini_models | antigravity-cli / PILOT-A | 3% of a window |
| google | antigravity_gemini_models | antigravity-cli / PILOT-B-review | 2% of a window |
| google | antigravity_gemini_models | antigravity-cli / LEARN-PILOT-1-b | 2% of a window |
| google | gemini_cli_usage | antigravity-cli / PILOT-A | 239519 tokens |
| google | gemini_cli_usage | antigravity-cli / PILOT-B-review | 100577 tokens |
| google | gemini_cli_usage | antigravity-cli / LEARN-PILOT-1-b | 78621 tokens |
| google | antigravity_sandbox_resources | antigravity-cli / PILOT-A | 0.444444 vcpu-hours |
| google | antigravity_sandbox_resources | antigravity-cli / LEARN-PILOT-1-b | 0.158222 vcpu-hours |
| google | antigravity_sandbox_resources | antigravity-cli / LEARN-PILOT-1-a | 0.148444 vcpu-hours |
| google | antigravity_remote_sessions | antigravity-remote / CLOUD-ROUTES | 3 sessions |
| team | mcp_a2a_messages | claude-code-cloud / DESK-JOB-5 | 1 messages |
| openai | shared_chatgpt_codex_allowance | codex-cli / CLOUD-CCX-1 | 10% of a window |
| openai | shared_chatgpt_codex_allowance | codex-cli / BATCH-REVIEW-1 | 9% of a window |
| openai | shared_chatgpt_codex_allowance | codex-cli / BATCH-REVIEW-2 | 7% of a window |
| anthropic | cloud_watcher_runtime | claude-code-cloud / WATCHER | 0.065 minutes |
| anthropic | claude_code_cloud_sessions | claude-code-cloud / CLOUD-SESSION-1 | 4.802778 session-hours |

## Per agent

| Agent | Rows | Tokens | Quota share | USD est. | USD official |
| --- | --- | --- | --- | --- | --- |
| antigravity-cli | 36 | 621831 | 0.108949 | 0 | 0 |
| antigravity-remote | 6 | 0 | 0 | 0 | 0 |
| dots | 2 | 0 | 0 | 0 | 0 |
| claude-code-cloud | 5 | 0 | 0 | 0 | 0 |
| codex-cli | 15 | 0 | 0.322135 | 0 | 0 |

## Per day

| Day | Rows | Tokens | Quota share | USD est. |
| --- | --- | --- | --- | --- |
| 2026-12-20 | 64 | 621831 | 0.431084 | 0 |

Attributed rows (task id and correlation id): 59%. Cost per task: 0.025358; per merged task: 0.078756; per failed task: 0.014937.

## Dots swarm

Slots in use: 0 of 6 (6 per Dot, observed config). Slot claims: 0; slot-hours: 0. Gated Dot branches: 0, passing: 0. Dots' own daily allowance is read from its product page (manual), never from the shared Codex meter.

Ledger queries: `node scripts/team-route.mjs usage query --meter <id>` · `usage rollup` · `usage forecast` · `usage reconcile`.
