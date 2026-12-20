# Setup: bringing the team up from cold

The checklist for a fresh operator, a new cloud container or a new laptop: every account, credential, scope, one-time action and check, with nothing left implicit. Commands marked **PC** run on the owner's Windows PC and come from [AGENTS.md](../AGENTS.md), where they were verified; everything else was run in the cloud container on Sun 20 Dec 2026. Check this file with `node scripts/team-route.mjs check-doc Reference/Setup.md`. What runs where, and why: [Cloud device](Cloud%20device.md).

## 1. Accounts

| Account | Used for | Who signs in | Where the sign-in lives |
| --- | --- | --- | --- |
| GitHub (the owner, MADINATOR6) | The repository MADINATOR6/crucible, pull requests, the approval files | The owner, once | GitHub. The Claude GitHub App on this repository gives a cloud session a token through its git proxy, scoped to this one repository |
| Claude Ultra (claude.ai) | Claude Code cloud sessions, the scheduled task, Claude Duet, the Gmail, Google Docs and Google Drive connectors | The owner | claude.ai |
| ChatGPT Plus | The Codex CLI, ChatGPT Dots | The owner; Codex again in every new container | Codex: the container's `/root/.codex` after sign-in. Dots: OpenAI's cloud |
| Google AI Pro | `agy` (Gemini and the other Antigravity models), Google Colab, the Gemini Agent | The owner; `agy` again in every new container | `agy`: the container. Colab and the Gemini Agent: Google's cloud |

No credential goes in this repository, a task spec, a ledger row, an event, a prompt or the setup script. The owner finishes every sign-in; Claude starts the command and never asks for a code.

## 2. The cloud container

The environment is "CRUCIBLE LITE" in the environment settings of Claude Code on the web: repository MADINATOR6/crucible, network unrestricted, and one network secret for the owner's PC, which the proxy adds to requests to that host (the `codex` entry in `.mcp.json` uses it; it answers only while the PC serves it). Its setup script runs as root when a container is built fresh:

| Installs | How | Seen on Sun 20 Dec 2026 |
| --- | --- | --- |
| Codex CLI | `npm install -g @openai/codex` (latest, not pinned) | codex-cli 0.179.0 |
| Antigravity CLI `agy` | Google's installer from antigravity.google into `/root/.local/bin` | 1.6.1 |
| bubblewrap (Codex's sandbox) and yt-dlp | apt and pip, only when missing | present |
| PowerShell 7.5.4 | release archive into `/opt/pwsh`, linked as `pwsh` | PowerShell 7.5.4 |
| Codex reads all of AGENTS.md | `project_doc_max_bytes = 65536` in `/root/.codex/config.toml` | set |
| Colab CLI google-colab-cli 0.8.1 | a venv at `/root/.local/colab-cli` (the path `scripts/team/colab.mjs` expects); a failure does not stop the session | added Sun 20 Dec 2026; unproven until a container is built fresh |

The image itself brings git 2.43.0, Node v22.23.5, Python 3.13.18, `gh` and the Google Cloud SDK 570.0.0.

### Sign-ins in every new container

Sign-ins are not saved between containers.

1. Codex: `codex login --device-auth`. The owner opens the link and types the code shown. Check: `codex login status` prints "Logged in using ChatGPT".
2. Gemini: `agy login --no-browser`. The owner opens the link, signs in and gives Google's code back to the waiting `agy` process. The code works once, for minutes, and only with that process (PKCE). Check: `agy login --status` (it prints the signed-in account, so keep its output out of files) and `agy usage --json`.
3. Colab, only for a GPU job: without a sign-in, `/root/.local/colab-cli/bin/colab usage` prints a Google sign-in address and stops (seen Sun 20 Dec 2026 with its input closed). Whether that sign-in can be finished in a headless container is UNKNOWN; the CLI's other route is `--auth adc` after `gcloud auth application-default login`. Until Colab is signed in, `node scripts/team-route.mjs colab run Reference/tasks/pilot_gpu.yaml` runs on the CPU (that job allows it) and a job with `allowCpuFallback` false waits.

### First run in a container

```bash
node scripts/team-route.mjs check
node --test --test-timeout=120000 scripts/test-team-route.mjs
node scripts/team-route.mjs kill status
node scripts/team-route.mjs usage poll
node scripts/team-route.mjs usage status
node scripts/team-route.mjs tick --record
```

Expected: `check` prints only `ok` lines; every test passes; `kill status` shows `"killed": false`; `usage poll` reports each provider it could not read instead of logging 0%; `tick --record` re-renders `Cockpit/` and logs its own runtime. Stop dispatch at once with `node scripts/team-route.mjs kill stop --reason <why>` (or `kill drain` to let running jobs finish); `kill clear` resumes.

## 3. The scheduled tasks

Both are Claude Code scheduled tasks at claude.ai/code/routines; each run starts a fresh container on "CRUCIBLE LITE", with no Codex or `agy` sign-in, so they do no Codex or Gemini work.

- **Crucible cloud desk**, every 4 hours (cron `2 */4 * * *`, UTC). Part A, the watcher: it checks out claude/kind-carson-52cd6z, runs `node scripts/team-route.mjs meta` and `node scripts/team-route.mjs tick --record`, and pushes only the tick's own files (`team/events/`, `Reference/Usage_Ledger.jsonl`, `Reference/Experience_Log.jsonl`, `Cockpit/`) to that branch; on a merge conflict it drops its own unpushed commit and ticks again on the new tip. Part B, the Desk: it reads the Google Doc "AI Team Desk", emails Dots its jobs from the owner's Gmail (standing approval, Sun 20 Dec 2026: only the Dots inbox, only Desk jobs), does Claude's own jobs and reports jobs that wait over 24 hours. Part B needs the Gmail, Google Docs and Google Drive connectors, which only the owner can add on the task's page; until then it says so and does only part A.
- **Crucible meta-watch**, twice a day (cron `47 1,13 * * *`, UTC). It runs `node scripts/team-route.mjs meta` and changes nothing; when the watcher has been silent longer than `metaAlertAfterMinutes` in `Reference/Team_Policy.yaml` (540 minutes, two missed ticks), its push and email notification tells the owner. If both tasks stop, nothing in the cloud notices: the next session start or the PC's `meta` does.

The `.gitattributes` rule `merge=union` on `Reference/Usage_Ledger.jsonl` lets the watcher's and a session's appended rows merge without a conflict. After pull request 20 merges, the owner chooses which branch the watcher writes to; until then both tasks say so if the branch is gone.

## 4. Drift and sandbox checks, weekly

In a session where Codex and `agy` are signed in, run `node scripts/team-route.mjs golden` once a week (`Reference/tasks/golden.yaml`: fixed prompts with one known answer, each run in an empty folder). A failed case marks that worker drifted and routing skips it until a passing run; a worker that is not signed in is reported as not run, never as drift. Sun 20 Dec 2026: Codex 2 of 2 (about 2,600 tokens each), Gemini 2 of 2 after a parser fix (`agy` 1.6.1 puts its reply under `response`).

Before a Gemini run in the cloud, write its sandbox settings with `node scripts/team-route.mjs agy-settings --workspace <checkout> --owns <its paths> --out <file>` (add `--read-only` for a review) and pass the file to `agy --settings`: it denies writes to Git's internals, the team's state and the protected paths of `ccx/policy.json`, and turns the Higgsfield and Rea tools off, as `scripts/codex-dispatch.ps1` does on the PC.

## 5. The laptop and the phone: the Obsidian cockpit

The vault is the repository folder (AGENTS.md: the repo root is the vault). The cockpit pages are in `Cockpit/`: start at `Cockpit/Dashboard.md`, act from `Cockpit/Inbox.md`, and see `Cockpit/Usage.md` for every meter. `node scripts/team-route.mjs cockpit` renders them, and every watcher tick renders them again. Until pull request 20 merges they exist only on the branch claude/kind-carson-52cd6z.

1. Install the community plugins Dataview, Templater and Obsidian Git; Kanban is optional. Nothing else is needed.
2. Obsidian Git: pull every 5 to 10 minutes, with automatic commit and push turned off. The cockpit is a rendered view: an edit there is overwritten, and an approval is never made by editing it.
3. To approve or reject, press the link in the Inbox. It opens GitHub with the approval file filled in under `team/approvals/`; press **Commit changes**. The owner's commit is the approval (an agent's commit of the same file does not count), and a reject's reason goes into the experience store.
4. On the 8 GB laptop keep only these plugins and close other browsers while Obsidian (an Electron app) is open. On the phone, use Obsidian mobile with the same vault and Obsidian Git, pull only; the approval links open GitHub in the phone's browser.

## 6. The Windows PC

**PC**, from AGENTS.md: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 health` checks the control plane, `scripts\test-crucible.ps1` runs the Obsidian bridge's tests, and `& "$env:USERPROFILE\.local\agy\bin\agy.exe" --version` checks Antigravity there. The ccx control plane runs only on Windows .NET (task CLOUD-CCX-1 has the port), so approvals recorded with `ccx gate` happen on the PC.

## 7. One-time owner actions

| # | Action | Where | State on Sun 20 Dec 2026 |
| --- | --- | --- | --- |
| 1 | Install the Claude GitHub App on MADINATOR6/crucible | GitHub | Done (cloud sessions push) |
| 2 | Keep the environment's setup script | Environment settings | Done; Colab lines added Sun 20 Dec 2026 |
| 3 | Sign Codex and `agy` in, in each new container | The cloud session | Done in this container |
| 4 | Sign Colab in, before the first GPU job | The cloud session | Not done; see section 2 |
| 5 | Add the Gmail, Google Docs and Google Drive connectors to the scheduled task Crucible cloud desk | claude.ai/code/routines | Not done |
| 6 | Reply once to Dots' confirmation mail so emailed Desk jobs run | Gmail | Done (job 5) |
| 7 | Send Claude Duet and the Gemini Agent their one setup message | Their own apps | The message is in [Cloud device](Cloud%20device.md) |
| 8 | Install the Obsidian plugins and set Obsidian Git to pull only | Laptop and phone | Owner |
| 9 | Turn the CI proposal on: copy `Reference/ci/team-gate.yml` into `.github/workflows/` (a workflow file, so the owner makes this change) | GitHub | Not done |
| 10 | Approve or reject ccx approval A-0001 (a push from the cloud) | **PC** | Pending |
| 11 | Run the Windows suites on the PC after pulling | **PC** | Pending |
| 12 | Review and merge pull request 20 | GitHub | Pending |

No webhooks are in use. Dots is reached by email, Duet and the Gemini Agent by their own schedules on the Desk, and Colab by its CLI.

## 8. Scopes

- The cloud session's GitHub token reaches MADINATOR6/crucible only, and pushes only to the branch its session names.
- Codex runs with `--sandbox read-only` for plans and reviews, or `--sandbox workspace-write` inside a scratch copy; `agy` runs with `--sandbox` and the `agy-settings` file (section 4). Full access (no sandbox) needs the owner's approval for that one job: the run hook refuses `--dangerously-…` flags, `danger-full-access` and `bypassPermissions` (exit 6) until the owner commits `team/approvals/<job>-full-access.json`, which the Inbox links to.
- A job rerouted to another worker carries a checkpoint (`node scripts/team-route.mjs handoff write`); the run hook refuses the new worker (exit 7) until it runs `handoff confirm`, which checks the branch is still at the checkpoint.
- The browser and email AIs (Dots, Duet, the Gemini Agent) run in their own clouds and never receive a repository token, a provider key or a file from this repository; they see only the Desk.
- A change to a workflow file, credentials, permissions or a lockfile needs the owner, whatever the reviews say (`Reference/Team_Policy.yaml`, sensitive paths).

## 9. The first project

The first project is this repository: the pilot in `Reference/tasks/pilot.yaml` (PILOT-A, Gemini's resumable trainer, reviewed by Codex; PILOT-B, this file, reviewed by Gemini) and the compute job in `Reference/tasks/pilot_gpu.yaml`. A later pilot project qualifies when it is small, has tests that run in under ten minutes, holds no private data, splits into slices with disjoint `owns`, and has a reviewer of a different maker for each slice.
