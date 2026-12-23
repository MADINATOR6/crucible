Follow HANDOFF.md, Planner instruction (it replaces the Researcher instruction for this task).

# CLOUD-CCX-1: ccx runs on Linux (PowerShell 7) as well as Windows

## Goal
Make the ccx control plane (`scripts/ccx.ps1`, `scripts/ccx-core.ps1`, `scripts/ccx-ops.ps1`) run under PowerShell 7 on Linux in a Claude Code cloud container, so tasks, routing, verify, reviews and done work there too, while Windows PowerShell 5.1 on the user's PC keeps working exactly as now.

## User requirements (2026-12-20)
- The user's PC is too weak; a headless cloud container is to be a second device for the whole team (Claude, Codex, Gemini via agy).
- "Make no mistakes", "futureproofing": the PC must not regress.
- Plan first (Codex), Claude implements on a claude/ branch with a draft PR.

## Known facts (checked by Claude in this container)
- PowerShell 7.5.4 installed at /usr/local/bin/pwsh. `pwsh -NoProfile -File scripts/ccx.ps1 health` prints only "Invalid CCX policy or unavailable configuration." (scripts/ccx.ps1:46).
- Cause: scripts/ccx-core.ps1:2 `Add-Type -AssemblyName System.Web.Extensions` and :4 `JavaScriptSerializer` exist only in .NET Framework. `$script:CcxJson` is used 16x in ccx-core.ps1, 9x in ccx-ops.ps1, 1x in ccx.ps1. Code relies on its Dictionary semantics (`.ContainsKey`, `DeserializeObject`, `Serialize`).
- 25 scripts in scripts/*.ps1 mention codex.cmd, Register-ScheduledTask, USERPROFILE or LOCALAPPDATA.
- On Linux here: codex CLI 0.179.0 (`codex`, not codex.cmd), agy 1.6.1 at /root/.local/bin/agy, node v22, git, no Windows scheduled tasks, case-sensitive paths, `/` separators.

## Questions for the plan
- Smallest change that gives Linux the commands needed for a task lifecycle (task add/start/show/review/done, route, verify, status, health, gate) and which commands may honestly stay Windows-only (say so per command).
- A JSON replacement that keeps byte-identical state files and policy semantics on 5.1, with a runnable check proving it.
- How dispatch (`scripts/codex-dispatch.ps1`) should pick `codex` vs `codex.cmd` and the agy path per OS, or whether dispatch stays Windows-only in step 1.
- Which existing test suites (`scripts/test-crucible.ps1`, ccx tests, policy verify.stages) prove no Windows regression, and whether any of them can run here.
