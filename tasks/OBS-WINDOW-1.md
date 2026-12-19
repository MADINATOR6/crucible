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
2. `Invoke-Launch`: the task queues a second start (`-MultipleInstances Queue`). The console host outlives the run while anything is left on its console, and Task Scheduler's default drops a start made in that time, as it already did while a finished run was still writing its board.
3. `Invoke-Stop`, the path for a run that recorded no pid: the task's own program is now only the console host, so its state says nothing about the run and ending it leaves the run alive. Stop now ends the run first, found by its command line (`Stop-RunProcess`), then the task, then looks for the run once more, because a queued start can begin in between. It says "not running" only when neither exists. If it cannot end the run it fails and leaves the task alone, so Stop can be pressed again. The ordinary path (recorded pid, `taskkill /T`) is unchanged.
4. `CRUCIBLE_STOP_WAIT` shortens Stop's 30 s wait for the pid. Tests only.
5. The suite reports a case that could not check anything as SKIP, as `test-ccx-ops.ps1` and `test-codex-dispatch.ps1` do, never as PASS.

Out of scope: the Obsidian plugin, the dispatcher, ccx, pruning old `\Crucible\Run <id>` tasks.

## Done When

- [x] A launched run shows no new window and its AI really starts.
- [x] Stop ends the run, the AI and its helpers when the pid is recorded.
- [x] Stop ends them when no pid was recorded, also after a Stop that failed halfway or a task ended by hand.
- [x] A finished run still records its result, check and status page, and its task goes back to Ready.
- [x] A relaunch while the last run is still finishing is not lost.
- [x] The suite pins the start line and the second Stop path, except its last look for the run (see Evidence).
- [ ] A Gemini run under the new start can use its sandboxed shell (see Untested).
- [ ] Reviewed by an agent that is not Claude.

## Evidence (2026-12-19, Windows 11, real Task Scheduler, throwaway repositories with their own ccx state)

- Whole flow with a real headless Claude run: launch, no new console window, `claude` running under `conhost.exe`; Stop ended the run, Claude and all its helper processes and the task was Ready; `launch -Again` finished with the file written, dispatch exit 0, `ccx verify` exit 0 and the status page. Run on the first version and again after the rework; the two lines changed since then are on Stop's second path, which this flow does not reach.
- Pid removed from the record while a stand-in ran. New start line with the old Stop: it printed "its scheduled task was stopped" while the run and its child kept running. Final code: both gone.
- First Stop made to fail at the process query, then Stop pressed again. First version of this change: "is not running", exit 0, run and child alive. Final code: both gone.
- Relaunch while the last run wrote its board (made 12 s slower). Default rule: "Launched", but the AI ran once. Queue: it ran twice, one after the other. Parallel ran both at once and was rejected.
- The moment between one run ending and a queued one starting: the task says Queued, and ending it then left the queued run alive while the task said Ready. Forced with a stand-in that starts when its console host ends. Without the last look: Stop said "stopped" with the run alive. Final code: gone. The suite's "second start queued" step does not hit that moment on demand, so it passes without the last look too.
- The two new suite cases on older code: both fail on main; on the first version the stop case fails at "task ended".
- What Windows grants a process under the old and the new start line: same session, window station, desktop, integrity level, groups, privileges and job membership. `codex sandbox cmd /c echo` works under both. Only the console window handle differs (none under the new one).

## Review so far

A fresh Claude reviewer that saw only the diff refuted the first version (828e3a3) on the halfway-failed Stop above. It also found the dropped relaunch, a case that could pass without checking anything, and two claims in this file that went too far. All are fixed here. It is the same model family as the author, so it does not count as the required review.

## For the reviewer

Try to break it: ids that are prefixes of each other (`STOP-1`, `STOP-10`) in `Stop-RunProcess`; a repository path with a space (conhost re-quotes its arguments); Stop pressed within a second of Launch, or while a start is queued; a run still registered with the old start line; anything that reads the task's result code (conhost returns 0 whatever the run returned; nothing in `scripts/`, `tools/` or the plugin reads it).

Known and unchanged: on the ordinary path, success means the run's top process is gone (`taskkill /T` ends its children first). If that process had already died some other way while its AI lived on, Stop says "not running", as before.

INTENT: no existing check was changed to pass. The two new cases pin new behaviour; SKIP replaces a false PASS.
TWINS: the connector (`scripts/team-connector.ps1`) and the Crucible OS server had the same window. Both were changed on the owner's PC on 2026-12-19; the connector's line is not in this branch, because it is still uncommitted in the base checkout with TEAM-CONNECTOR-3. `ccx/ARCHITECTURE.md` documents an optional hourly tick (`schtasks`) that the user would add by hand; it would show a window for a moment each hour and is not changed. No other scheduled task is created in `scripts/`, `tools/`, `ccx/` or the plugin.
Untested: a Gemini run under the new start, because Antigravity is at its limit until about 2026-12-20 16:30. FRICTION.md (2026-11-27) records that its sandboxed shell once failed under a different start method, so this decides the merge. Next owner: Claude, as the first Gemini run after the reset. Also untested: a Codex run (limit until 2026-12-24) and the Obsidian button itself; the plugin calls the same `launch` command.
