# OBS-WINDOW-1: Obsidian runs start without a window, and Stop still ends them

Owner: claude. Type implement, class normal, risk low. User request, 2026-12-19 ("Fix it").

## Goal

A run launched from Obsidian leaves nothing on the desktop that can be closed by accident, and every way of stopping it still ends the AI.

## Why

`launch` starts the run as a scheduled task with `powershell.exe -WindowStyle Hidden`. Windows Terminal is the default terminal on Windows 11, so that still leaves a minimised window, and closing it ends the run. The same start line had the same effect on the connector's task, and a plain `cmd.exe` task window ended the Crucible OS server (task result 0xC000013A), both on 2026-12-19.

## Write allowlist

`scripts/crucible.ps1`, `scripts/test-crucible.ps1`, `FRICTION.md`, this file.

## Change

1. `Invoke-Launch`: the task runs `conhost.exe --headless "<powershell>" -NoProfile -ExecutionPolicy Bypass -File "<crucible.ps1>" run -Id <id>`. The run has a console and no window.
2. `Invoke-Stop`, the path for a run that never recorded its pid: the task's own program is now only the console host, and ending the task leaves the run alive. Stop therefore also ends the run itself, found by its command line (`Get-RunProcess`), and fails if it cannot. The ordinary path (recorded pid, `taskkill /T`) is unchanged.
3. `CRUCIBLE_STOP_WAIT` shortens Stop's 30 s wait for the pid. Tests only.

Out of scope: the Obsidian plugin, the dispatcher, ccx, pruning old `\Crucible\Run <id>` tasks.

## Done When

- [x] A launched run shows no new window and its AI really starts.
- [x] Stop ends the run, the AI and its helpers when the pid is recorded.
- [x] Stop ends them when the pid was never recorded, and does not report success otherwise.
- [x] A finished run still records its result, check and status page, and its task goes back to Ready.
- [x] The suite pins the start line and the second Stop path.
- [ ] A Gemini run under the new start can use its sandboxed shell (see Untested).
- [ ] Reviewed by an agent that is not Claude.

## Evidence (2026-12-19, Windows 11, real Task Scheduler)

- Whole flow with a real headless Claude run in a throwaway repository with its own ccx state: launch, no new console window, `claude` running under `conhost.exe`; Stop ended the run, Claude and all 12 helper processes and the task was Ready; `launch -Again` finished with the file written, dispatch exit 0, `ccx verify` exit 0 and the status page.
- Pid removed from the record while a stand-in ran. New start line without change 2: Stop printed "its scheduled task was stopped" while the run and its child kept running. With change 2: both gone.
- What Windows grants a process under the old and the new start line: same session, window station, desktop, integrity level, groups, privileges and job membership. `codex sandbox cmd /c echo` works under both. Only the console window handle differs (none under the new one).

## For the reviewer

Try to break it: ids that are prefixes of each other (`STOP-1`, `STOP-10`) in `Get-RunProcess`; a repository path with a space (conhost re-quotes its arguments); Stop pressed within a second of Launch; a run still registered with the old start line; anything that reads the task's result code (conhost returns 0 whatever the run returned; nothing in `scripts/` reads it as far as I found).

INTENT: no existing check was changed to pass. The two new cases pin new behaviour.
TWINS: every other scheduled task this repository or the owner's PC creates for Crucible was checked. The connector (`scripts/team-connector.ps1`) and the Crucible OS server had the same fault and are fixed separately; no other `New-ScheduledTaskAction` is left in `scripts/`, `tools/`, `ccx/` or the plugin.
Untested: a Gemini run under the new start, because Antigravity is at its limit until about 2026-12-20 16:30. FRICTION.md (2026-11-27) records that its sandboxed shell once failed under a different start method, so this decides the merge. Next owner: Claude, as the first Gemini run after the reset. Also untested: a Codex run (limit until 2026-12-24) and the Obsidian button itself; the plugin calls the same `launch` command.
