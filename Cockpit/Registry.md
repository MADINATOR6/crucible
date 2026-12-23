# Registry

> Rendered from the repository; edits here are overwritten. Data as of 2026-12-23 05:27Z.

From Reference/Agent_Registry.yaml. A stale or unverified route counts as untested and routes last.

| Worker | Maker | Automation | Launch route | Verified | Freshness |
| --- | --- | --- | --- | --- | --- |
| claude-code-pc | anthropic | cli_scripted | verified | never | stale: verified, but no date: counts as untested |
| claude-code-cloud | anthropic | cli_scripted | verified | 2026-12-20 | fresh |
| codex-cli | openai | cli_scripted | verified | 2026-12-20 | fresh |
| codex-cloud | openai | human_click_only | untested | never | stale: launch route untested |
| dots | openai | email_triggered | verified | 2026-12-20 | fresh |
| duet | anthropic | desk_polled | untested | never | stale: launch route untested |
| antigravity-cli | google | cli_scripted | verified | 2026-12-20 | fresh |
| antigravity-remote | google | human_click_only | failed | 2026-12-20 | stale: launch route failed |
| gemini-agent | google | desk_polled | untested | never | stale: launch route untested |
| gemini-cli-a2a | google | cli_scripted | blocked | 2026-12-20 | stale: launch route blocked |
| gemini-interactions-api | google | full_api | untested | never | stale: launch route untested |
| openai-agents-api | openai | full_api | untested | never | stale: launch route untested |

## Compute backends

| Backend | Provider | Status | Verified | Freshness |
| --- | --- | --- | --- | --- |
| colab | Google | untested | never | stale: launch route untested |
| local_cpu | – | verified | 2026-12-20 | fresh |
