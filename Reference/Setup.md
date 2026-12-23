# Setup: bringing the team up from cold

The checklist for a fresh operator, a new cloud container or a new laptop: every account, credential, scope, one-time action and check, with nothing left implicit. Commands marked **PC** run on the owner's Windows PC and come from [AGENTS.md](../AGENTS.md), where they were verified; everything else was run in the cloud container on Sun 20 Dec 2026. Check this file with `node scripts/team-route.mjs check-doc Reference/Setup.md`. What runs where, and why: [Cloud device](Cloud%20device.md).

## 1. Accounts

| Account | Used for | Who signs in | Where the sign-in lives |
| --- | --- | --- | --- |
| GitHub (the owner, MADINATOR6) | The repository MADINATOR6/crucible, pull requests, the approval files | The owner, once | GitHub. The Claude GitHub App on this repository gives a cloud session a token through its git proxy, scoped to this one repository |
| Claude Ultra (claude.ai) | Claude Code cloud sessions, the two scheduled tasks, Claude Duet, the Gmail, Google Docs and Google Drive connectors | The owner | claude.ai |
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

The stored script, copied from the environment settings on Sun 20 Dec 2026. If the environment is lost, make a new one with this script, unrestricted network and this repository, then add the PC's network secret again in its settings. When the script changes, change this copy in the same session.

```bash
npm install -g @openai/codex
if [ ! -x /root/.local/bin/agy ]; then
  curl -fsSL https://antigravity.google/cli/install.sh | bash -s -- --dir /root/.local/bin
fi
# Codex sandbox helper and video downloader for the watch and video skills
command -v bwrap >/dev/null || apt-get install -y -q bubblewrap || (apt-get update -q && apt-get install -y -q bubblewrap)
command -v yt-dlp >/dev/null || python3 -m pip install -q --root-user-action=ignore yt-dlp
# PowerShell 7 for the repo's .ps1 scripts
if [ ! -x /opt/pwsh/pwsh ]; then
  curl -fsSL -o /tmp/pwsh.tgz https://github.com/PowerShell/PowerShell/releases/download/v7.5.4/powershell-7.5.4-linux-x64.tar.gz
  mkdir -p /opt/pwsh && tar -xzf /tmp/pwsh.tgz -C /opt/pwsh && chmod +x /opt/pwsh/pwsh && rm -f /tmp/pwsh.tgz
fi
ln -sf /opt/pwsh/pwsh /usr/local/bin/pwsh
# Codex reads all of AGENTS.md, also if it grows past Codex's default limit of 32 KB
mkdir -p /root/.codex
grep -q project_doc_max_bytes /root/.codex/config.toml 2>/dev/null || echo 'project_doc_max_bytes = 65536' >> /root/.codex/config.toml
# Colab CLI for the team router's compute backend (scripts/team/colab.mjs).
# Optional: a failure does not stop the session.
if [ ! -x /root/.local/colab-cli/bin/colab ]; then
  (python3 -m venv /root/.local/colab-cli && \
    /root/.local/colab-cli/bin/pip install -q --disable-pip-version-check google-colab-cli==0.8.1) \
    || echo "Colab CLI not installed: GPU jobs fall back to the CPU or wait" >&2
fi
```

### Sign-ins in every new container

Sign-ins are not saved between containers.

1. Codex: `codex login --device-auth`. The owner opens the link and types the code shown. Check: `codex login status` prints "Logged in using ChatGPT".
2. Gemini: `agy login --no-browser`. The owner opens the link, signs in and gives Google's code back to the waiting `agy` process. The code works once, for minutes, and only with that process (PKCE). Check: `agy login --status` (it prints the signed-in account, so keep its output out of files) and `agy usage --json`.
3. Colab, only for a GPU job: without a sign-in, `/root/.local/colab-cli/bin/colab usage` prints a Google sign-in address and stops (seen Sun 20 Dec 2026 with its input closed). Whether that sign-in can be finished in a headless container is UNKNOWN; the CLI's other route is `--auth adc` after `gcloud auth application-default login`. Until Colab is signed in, `node scripts/team-route.mjs colab run Reference/tasks/pilot_gpu.yaml` runs on the CPU (that job allows it) and a job with `allowCpuFallback` false waits.

### First run in a container

```bash
pwsh -NoProfile -File scripts/ccx.ps1 status -Brief
node scripts/team-route.mjs check
node --test --test-timeout=120000 scripts/test-team-route.mjs
node scripts/team-route.mjs kill status
node scripts/team-route.mjs usage poll
node scripts/team-route.mjs usage status
node scripts/team-route.mjs tick --record
```

Expected: `ccx status -Brief` prints one line of counts and any pending approval; `check` prints only `ok` lines; every test passes; `kill status` shows `"killed": false`; `usage poll` reports each provider it could not read instead of logging 0%; `tick --record` re-renders `Cockpit/` and logs its own runtime. `node scripts/team-route.mjs kill stop --reason <why>` refuses new runs, one about to start after its usage poll included, and within about a second sends each running one's whole process group SIGTERM and 10 seconds later SIGKILL. When an agent's own process ends, for any reason, what is left of its group is ended too, so its children and its shell's background jobs end with it, also when a signal reaches the run hook while it ends them: the hook keeps its signal handlers until the group is gone, and such a signal kills the rest at once (a process that leaves the group, such as a daemon, does not end: [Cloud device](Cloud%20device.md), Residual constraints 13); `kill drain --reason <why>` refuses new runs and lets running ones finish; `kill clear` resumes. Both reach only runs started through the run hook in this checkout.

## 3. The scheduled tasks

Both are Claude Code scheduled tasks at claude.ai/code/routines; each run starts a fresh container on "CRUCIBLE LITE", with no Codex or `agy` sign-in, so they do no Codex or Gemini work.

- **Crucible cloud desk**, every 4 hours (cron `2 */4 * * *`, UTC). Part A, the watcher: it checks out claude/kind-carson-52cd6z, runs `node scripts/team-route.mjs meta` and `node scripts/team-route.mjs tick --record`, and pushes only the tick's own files (`team/events/`, `Reference/Usage_Ledger.jsonl`, `Reference/Experience_Log.jsonl`, `Cockpit/`) to that branch; on a merge conflict it drops its own unpushed commit and ticks again on the new tip. Part B, the Desk: it reads the Google Doc "AI Team Desk", emails Dots its jobs from the owner's Gmail (standing approval, Sun 20 Dec 2026: only the Dots inbox, only Desk jobs), does Claude's own jobs and reports jobs that wait over 24 hours. Part B needs the Gmail, Google Docs and Google Drive connectors, which only the owner can add on the task's page; until then it says so and does only part A.
- **Crucible meta-watch**, twice a day (cron `47 1,13 * * *`, UTC). It runs `node scripts/team-route.mjs meta` and commits, pushes and emails nothing itself (`meta` writes its alert event only inside the task's own fresh container); when the watcher has been silent longer than `metaAlertAfterMinutes` in `Reference/Team_Policy.yaml` (540 minutes, two missed ticks), its push and email notification tells the owner. If both tasks stop, nothing in the cloud notices: the next session start or the PC's `meta` does.

The `.gitattributes` rule `merge=union` on `Reference/Usage_Ledger.jsonl` lets the watcher's and a session's appended rows merge without a conflict. After pull request 20 merges, the owner chooses which branch the watcher writes to; until then both tasks say so if the branch is gone.

## 4. Drift and sandbox checks, weekly

In a session where Codex and `agy` are signed in, run `node scripts/team-route.mjs golden` once a week (`Reference/tasks/golden.yaml`: fixed prompts with one known answer, each run in an empty folder). A failed case marks that worker drifted and routing skips it until a passing run; a worker that is not signed in is reported as not run, never as drift. Sun 20 Dec 2026: Codex 2 of 2 (about 2,600 tokens each), Gemini 2 of 2 after a parser fix (`agy` 1.6.1 puts its reply under `response`).

Before a Gemini run in the cloud, write its sandbox settings with `node scripts/team-route.mjs agy-settings --workspace <checkout> --owns <path>,<path> --out <file>` (add `--read-only` for a review) and pass the file to `agy --settings`: it denies writes to Git's internals, the team's state and the protected paths of `ccx/policy.json`, and turns the Higgsfield and Rea tools off, as `scripts/codex-dispatch.ps1` does on the PC. A protected path becomes writable only when `--owns` names it or a path inside it, and then only along that path: every other file and folder there stays denied, and an owned parent folder (such as `Reference/`) lifts nothing under it, alone or next to an owned path inside the protected folder. A file made new directly in an opened folder is not denied at run time; the gate's owned-paths check refuses it at merge, by the same rule, so an owned parent folder does not make it owned there either. `--owns` takes one comma-separated list of plain relative paths: a second word after it is refused, and so is a path with `..`, `.` or a backslash, or an absolute one.

Two limits of `agy`'s sandbox in this container, seen Sun 20 Dec 2026: it does not contain `/opt/node22`, where `node` lives, so a sandboxed Gemini run cannot run the Node checks; and in a `git worktree` it cannot reach the main checkout's `.git`, so `git` fails there. Give a Gemini review its own `git clone --local` of the checkout, and run the checks yourself: Gemini reads and reports, the integrator runs.

## 5. The laptop and the phone: the Obsidian cockpit

The vault is the repository folder (AGENTS.md: the repo root is the vault). The cockpit pages are in `Cockpit/`: start at `Cockpit/Dashboard.md`, act from `Cockpit/Inbox.md`, and see `Cockpit/Usage.md` for every meter. `node scripts/team-route.mjs cockpit` renders them, and every watcher tick renders them again. Until pull request 20 merges they exist only on the branch claude/kind-carson-52cd6z.

1. Get the vault. The PC already has it (AGENTS.md: the repo root is the vault). On another computer, run `git clone https://github.com/MADINATOR6/crucible.git`, then `git checkout claude/kind-carson-52cd6z` in the new `crucible` folder until pull request 20 merges (afterwards stay on `main`), and in Obsidian open that folder as a vault. The repository is public, so cloning and pulling it need no sign-in.
2. Install the community plugins Dataview, Templater and Obsidian Git; Kanban is optional. Nothing else is needed.
3. Obsidian Git: pull every 5 to 10 minutes, with automatic commit and push turned off. The cockpit is a rendered view: an edit there is overwritten, and an approval is never made by editing it.
4. To approve or reject, press the link in the Inbox. It opens GitHub with the approval file filled in under `team/approvals/`; press **Commit changes**. The owner's commit is the approval (an agent's commit of the same file under its own name does not count; [Cloud device](Cloud%20device.md), Residual constraints, says why that is a rule and not a proof), and a reject's reason goes into the experience store.
5. On the 8 GB laptop keep only these plugins and close other browsers while Obsidian (an Electron app) is open.
6. On the phone, skip Obsidian: the Obsidian Git README says "The Git implementation on mobile is very unstable! I would not recommend using this plugin on mobile" (read Sun 20 Dec 2026). Open the [Inbox on GitHub](https://github.com/MADINATOR6/crucible/blob/claude/kind-carson-52cd6z/Cockpit/Inbox.md) in the phone's browser or the GitHub app instead (after pull request 20 merges, the same file on `main`); its approval links work there the same way. Obsidian's own wiki links show as plain text on GitHub.

## 6. The Windows PC

**PC**, from AGENTS.md, in Windows PowerShell 5.1 from the repo root: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 health` checks the control plane, `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-crucible.ps1` runs the Obsidian bridge's tests, and `& "$env:USERPROFILE\.local\agy\bin\agy.exe" --version` checks Antigravity. A new PC needs what AGENTS.md (Stack, Commands and Windows) and [EXTERNAL-TOOLS.md](../EXTERNAL-TOOLS.md) list first: Git, Node (verified v24.21.0), the Codex CLI (always called as `codex.cmd`), and `agy` in `%USERPROFILE%\.local\agy\bin`, kept on the Windows user PATH.

ccx also runs in the container, under PowerShell 7 (task CLOUD-CCX-1): `pwsh -NoProfile -File scripts/ccx.ps1 status -Brief` above, and its Linux suite `pwsh -NoProfile -File scripts/test-ccx-linux.ps1` (22 of 22 in that task). Its state lives in the clone's `.git/ccx` and is lost with the container, every verify stage that needs Windows fails there on purpose, and `worktree`, `merge-check` and `doctor` refuse. So real tasks are registered, verified and finished on the PC.

## 7. One-time owner actions

| # | Action | Where | State on Mon 21 Dec 2026 | Done looks like | Meanwhile |
| --- | --- | --- | --- | --- | --- |
| 1 | Install the Claude GitHub App on MADINATOR6/crucible | GitHub | Done (cloud sessions push) | a push from a cloud session works | nothing waits |
| 2 | Keep the environment's setup script | Environment settings | Done; Colab lines added Sun 20 Dec 2026 | a new container has `codex` and `agy` installed (`codex --version`, `agy --version`) | install them by hand as section 2 shows |
| 3 | Sign Codex and `agy` in, in each new container | The cloud session | Done in this container | the checks in [Re-auth](Re-auth.md#codex-cli) pass | the fallbacks in [Re-auth](Re-auth.md) |
| 4 | Sign Colab in, before the first GPU job | The cloud session | Not done; see section 2 | `/root/.local/colab-cli/bin/colab usage` prints the compute-unit balance and the hourly rate (whether it also lists GPU types is UNKNOWN until a signed-in run), and a GPU job's events name colab as the worker once it runs there | CPU fallback for jobs that allow it; GPU-only jobs wait |
| 5 | Add the Gmail, Google Docs and Google Drive connectors to the scheduled task Crucible cloud desk | claude.ai/code/routines | Not done | the scheduled task's next run (every 4 hours at minute 2 UTC) reads the Desk and says so, and its watcher event reaches the integration branch | runs do the watcher only |
| 6 | Reply once to Dots' confirmation mail so emailed Desk jobs run | Gmail | Done for job 5 only: the standing rule in [Cloud device](Cloud%20device.md) is not sent yet | Dots starts the next job Claude emails without asking the owner first | UNKNOWN whether Dots asks again; if it does, the owner answers in Gmail |
| 7 | Send Claude Duet and the Gemini Agent their one setup message | Their own apps | The message is in [Cloud device](Cloud%20device.md) | a new Desk job for Duet or the Gemini Agent gets a dated line under Results without anyone opening their app | their jobs wait; browser jobs route to Dots |
| 8 | Install the Obsidian plugins and set Obsidian Git to pull only; on the phone, bookmark the Inbox on GitHub instead (section 5) | Laptop; phone browser | Owner | the Cockpit pages open in Obsidian and Obsidian Git pulls | read Cockpit/ on GitHub |
| 9 | Turn the CI proposal on: copy `Reference/ci/team-gate.yml` into `.github/workflows/` (a workflow file, so the owner makes this change) | GitHub | Not done | a workflow run shows on pull request 20 | the gate runs in the cloud session |
| 10 | Approve or reject ccx approval A-0001 (a push from the cloud) | This cloud session: say yes or no in the chat and Claude records your words with `ccx approve -Id A-0001 -Chat -Quote <your words>` (L4 accepts a chat approval) or `ccx deny -Id A-0001`. It lives in this container's `.git/ccx` and is lost with the container | Pending | `ccx status` shows no pending approval | UNKNOWN |
| 11 | Run the Windows suites on the PC after pulling | **PC** | Pending | the Windows suites pass on the PC | whether the PC side still passes is UNKNOWN |
| 12 | Review and merge pull request 20 | GitHub | Pending | the work is on main | it stays on the integration branch |
| 13 | Approve each high-risk slice | the approve link in Cockpit/Inbox.md, which opens GitHub's new-file page | STALE-1 waits | team/approvals/<job>.json committed by the owner, and the slice merges | that slice waits, and so does a slice built on it (AUTH-1 is built on STALE-1) |

No webhooks are in use. Dots is reached by email, Duet and the Gemini Agent by their own schedules on the Desk, and Colab by its CLI.

## 8. Scopes

- The cloud session's GitHub token reaches MADINATOR6/crucible only, and pushes only to the branch its session names.
- Codex runs with `--sandbox read-only` for plans and reviews, or `--sandbox workspace-write` inside a scratch copy; `agy` runs with `--sandbox` and the `agy-settings` file (section 4). Full access (no sandbox) needs the owner's approval for that one job: the run hook refuses (exit 6) any `-dangerously-…` or `--dangerously-…` flag, `--yolo`, `danger-full-access`, `bypassPermissions`, `--no-sandbox`, a sandbox flag or variable set to false in any spelling the CLIs read (`--sandbox=false`, `--sandbox=f`, which `agy` reads as false, `=0`, `GEMINI_SANDBOX=false`; a later false beats an earlier `--sandbox`), Gemini's `-y` and `--approval-mode yolo`, Claude's `--allowedTools Bash` or a tool list that holds Bash (`--allowedTools=Read Bash`, `--allowedTools "Read Bash"`), a settings JSON that turns the sandbox off or allows all of Bash (parsed, so nesting does not hide it), and `agy` without `--sandbox`; every script a shell is handed is read as sh reads it, three levels deep, and each command in it is checked (a `bash -c` or `sh -c` script wherever the shell stands, `eval`, `env -S`, a shell's input from `<<<`, `<<` or `echo |`, and `$(...)`, with `if`/`then`, `case` patterns, `$'...'` escapes and redirections resolved; a script it cannot read counts as found, and any other word with spaces, such as a prompt, counts for its flags only), until the owner commits `team/approvals/<job>-full-access.json` with `"decision": "approve"` (the Inbox links to it; the file counts as committed, never as edited in a checkout, and in a shallow clone not when its last commit is the one the clone was cut at: [Cloud device](Cloud%20device.md), Residual constraints 2). The run hook reads the approval again just before the start, after its usage poll, so one withdrawn meanwhile stops the run. The check reads the command line only: it cannot see a Codex config file or profile, a settings file, environment set outside the command or text built at run time, a wrapper option that takes a word (`sudo -u root`) hides `gemini -y` or `agy` without `--sandbox` behind it, and a script handed to a program other than a shell (`ssh`, `su -c`) counts for its flags only, so it is a tripwire, not a sandbox ([Cloud device](Cloud%20device.md), Residual constraints 12).
- A job that last ran on one worker moves to another only with a checkpoint (`node scripts/team-route.mjs handoff write`, which saves uncommitted work as a patch of its own and records its hash). The run hook refuses the new worker (exit 7) until it runs `handoff confirm`, which checks the branch is still at the checkpoint and the patch unchanged. Every run of that worker must then be in a checkout of the handed-over branch (the run hook's `--cwd`, by default the current directory). Until its first run whose process really starts, that checkout must be at the checkpoint with the patch unchanged; after it, the branch must still hold the checkpoint. Anything else means a new handoff, and the run hook checks it again just before the start, after its usage poll. The patch keeps new files whatever their names (a file named `-` too) and takes the whole checkout from its top, even when `--worktree` names a folder inside it or the checkout's folder name ends in a space or a carriage return, and it keeps each file's bytes as they are, a file that is not UTF-8 too; `handoff write` fails rather than write a patch that misses a file or changes one (a file name that is not UTF-8, or a CRLF file under a `.gitattributes` rule that stores it with LF), and so does any git read it cannot get in full (over 64 MiB, or a missing object). Commits someone else adds to the branch between the worker's runs are not told apart from the worker's own ([Cloud device](Cloud%20device.md), Residual constraints 14).
- The browser and email AIs (Dots, Duet, the Gemini Agent) run in their own clouds and never receive a repository token, a provider key or a file from this repository; they see only the Desk.
- A change to a workflow file, credentials, permissions or a lockfile needs the owner, whatever the reviews say (`Reference/Team_Policy.yaml`, sensitive paths).

## 9. The first project

The first project is this repository: the pilot in `Reference/tasks/pilot.yaml` (PILOT-A, Gemini's resumable trainer, reviewed by Codex; PILOT-B, this file, reviewed by Gemini) and the compute job in `Reference/tasks/pilot_gpu.yaml`. A later pilot project qualifies when it is small, has tests that run in under ten minutes, holds no private data, splits into slices with disjoint `owns`, and has a reviewer of a different maker for each slice.
