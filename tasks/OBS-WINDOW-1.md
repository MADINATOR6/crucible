# OBS-WINDOW-1: Obsidian runs start without a window, and Stop still ends them

Owner: claude. Type implement, class normal, risk low. User request, 2026-12-19 ("Fix it").

## Goal

A run launched from Obsidian leaves nothing on the desktop that can be closed by accident, and Stop still ends the AI.

## Why

`launch` starts the run as a scheduled task with `powershell.exe -WindowStyle Hidden`. Windows Terminal is the default terminal on Windows 11, so that still leaves a minimised window, and closing it ends the run. The same start line had the same effect on the connector's task, and a plain `cmd.exe` task window ended the Crucible OS server (task result 0xC000013A), both on 2026-12-19.

## Write allowlist

`scripts/crucible.ps1`, `scripts/test-crucible.ps1`, `FRICTION.md`, this file.

## Change

1. `Invoke-Launch`: the task runs `conhost.exe --headless "<powershell>" -NoProfile -ExecutionPolicy Bypass -File "<crucible.ps1>" run -Id <id>`. The run has a console and no window.
2. The task's own program is now only the console host. Its state says nothing about the run: ending the task leaves the run alive, and the host stays while anything is left on its console. So `Get-RunProcess` finds a run by its command line (only the start line `launch` writes: its own switches, then `crucible.ps1` itself with exactly this id), and two places use it:
   - `Invoke-Stop`, for a run that recorded no pid: ends the run first, then the task, then looks for the run once more in case it was only just starting. It says "not running" only when neither exists. If it cannot end the run it fails and leaves the task alone, so Stop can be pressed again. The ended run's record goes too: without a pid it counts as live for a minute, so the board still showed a run and a relaunch was refused.
   - `Invoke-Launch`: refuses (exit 3, "still finishing its last run") while a run process or a running task of that id exists, before anything changes in ccx. Before this task, Task Scheduler dropped such a start without a word and Obsidian said "Launched".
3. Launch and Stop take a run's record one at a time (`Lock-Run`, a lock file that exists only while it is held). Stop, on both of its paths, removes the record only if it is still the stopped run's (`Remove-Run`), so it cannot remove the record of a launch made meanwhile.
4. `Invoke-Stop`, the ordinary path (recorded pid): waits up to 5 s for the process to be gone, looks once more after the last wait, and judges by that, not by `taskkill`'s exit code. The old check, the same on main, raised a false alarm: "it is still running" after everything had ended.
5. `CRUCIBLE_STOP_WAIT` shortens Stop's 30 s wait for the pid. Tests only.
6. The suite reports a case that could not check anything as SKIP, as `test-ccx-ops.ps1` and `test-codex-dispatch.ps1` do, never as PASS. The three cases that need Task Scheduler, process queries or `taskkill` are skipped where those are denied (Codex's sandbox).

Out of scope: the Obsidian plugin, the dispatcher, ccx, pruning old `\Crucible\Run <id>` tasks.

## Done When

- [x] A launched run shows no new window and its AI really starts.
- [x] Stop ends the run, the AI and its helpers when the pid is recorded, and says so correctly.
- [x] Stop ends them when no pid was recorded, also after a Stop that failed halfway or a task ended by hand.
- [x] A finished run still records its result, check and status page, and its task goes back to Ready.
- [x] A relaunch while the last run is still finishing is refused aloud, and works once it is over.
- [x] The suite pins the start line, the refusal and Stop's path without a pid. It does not pin that path's last look for the run, nor the false alarm (see Evidence).
- [ ] A Gemini run under the new start can use its sandboxed shell (see Untested).
- [ ] Passed by an agent that is not Claude (Codex, twice: findings, now fixed; Gemini next).

## Evidence (2026-12-19 and 20, Windows 11, real Task Scheduler, throwaway repositories with their own ccx state)

- Whole flow with a real headless Claude run, repeated on 2026-12-20 after the last fix (e2b5ab1): launch, no new console window, `claude` running under `conhost.exe`; Stop ended the run, Claude and all 10 helper processes and the task was Ready; `launch -Again` finished with the file written by a shell command that really ran, dispatch exit 0, `ccx verify` exit 0 and the status page.
- False alarm on the ordinary path: seen in one of the three real Claude runs that still had the old check (`taskkill` exit 128, everything ended, record kept). An ended process was still visible right after `taskkill` in 14 of 14 tries, for up to 38 ms. With exit 128 forced, the old check said "still running" and the new one "Stopped"; with the kill left out, the new one still reports the failure after 5 s.
- A repository path with a space: start and Stop without a recorded pid both work.
- First Stop made to fail at the process query, then Stop pressed again. First version of this change: "is not running", exit 0, run and child alive. Final code: both gone.
- Relaunch while the last run wrote its board (made 12 s slower). Before: "Launched", but the AI ran once. Final code: refused with the message, then launched once the run was over; the AI ran twice.
- A run that appears only as its task is ended (a stand-in that starts when its console host ends). Without the last look: Stop said "stopped" with the run alive. With it: gone. The suite does not cover this moment.
- The suite's two cases fail when any one part is taken out: the start line, the refusal, the refusal's look for the process, Stop's own look for the run, or its distrust of the task's state.
- Whole flow with a real headless Codex run (2026-12-20, on 07e0148): no new console window; Stop ended the run and its 5 helpers; the second launch finished with dispatch exit 0, its check and the status page, and the shell command Codex ran worked.
- What Windows grants a process under the old and the new start line: same session, window station, desktop, integrity level, groups, privileges and job membership. `codex sandbox cmd /c echo` works under both. Only the console window handle differs (none under the new one).
- Whole flow with a real headless Gemini run (2026-12-20 16:45, agy 1.6.1, on b68311a): no new console window; Stop ended the run and its 4 helpers; the relaunch finished with exit 0, its check and the status page, and the shell command Gemini ran in its sandbox worked. No "Access is denied" as in FRICTION.md 2026-11-27.

## Review so far

A fresh Claude reviewer that saw only the diff refuted the first version (828e3a3) on the halfway-failed Stop. On the second (cb7fe56, which queued a second start) it found that two relaunches could wait in line, so the AI would start again after a Stop; the queue was replaced by the refusal. It is the same model family as the author and has not seen the final version (the refusal and the ordinary path's wait), so the review by another agent is still needed.

Codex (gpt-6.3-astra, high, 2026-12-20) refuted 07e0148 with five findings. All five were right and are fixed:

1. High: `Get-RunProcess` also took `not-crucible.ps1 run -Id X`, or a script that was only given the path of `crucible.ps1`, so Stop could have ended somebody else's process.
2. Medium: Stop without a pid left the run's record behind.
3. Medium: a refused launch had already added the task or changed its owner in ccx.
4. Low: a process that ended during the last 200 ms of Stop's wait was reported as still running.
5. Low: a denied scheduler gave FAIL, and the cleanup could replace the SKIP.

The suite fails when the fix for 1, 2 or 3 is taken out again (each tried on a copy). 4 is a race too short to pin. 5 shows only in a sandbox that denies the scheduler.

Codex's second review (same model, same day, 07e0148..6884451) passed 3, 4 and 5 and found the fixes for 1 and 2 not tight enough. Both were right and are fixed:

1. High: the finder still took `powershell.exe -NoProfile -Command Write-Output -File C:\x\crucible.ps1 run -Id X`, which only prints those words. Now only the launcher's own switches may stand before `-File`.
2. Medium: between Stop's look at the record and its removal, a new launch could write its own, and Stop would remove that one. Now both work under one lock. The ordinary Stop path had the same gap, seconds long, since cb7b162; it uses the same function now.

Each of the four protections taken out again (the strict start line, Stop's lock, Stop's comparison, Launch's lock) makes exactly its own case fail. That is the second and last Codex round (AGENTS.md, Caps); Gemini makes the next check.

Gemini's check (gemini-4-neon-medium, read-only, 2026-12-20 16:48 to 16:55, at b68311a): VERIFIED WITH CAVEATS, no defect. It found all seven Codex findings closed, tried the finder with prefix ids, dots, trailing arguments and a doubled `-File`, and ran the suite: 28 of 31 passed, the 3 scheduler cases said SKIP because its sandbox denies the scheduler. Its caveats are those three cases, the diff against `main` (no git in that sandbox) and the Gemini run, all three done by Claude outside the sandbox. One remark, not a defect: with a record older than 60 s that has no pid and no running task, Stop waits 30 s before it says "is not running".

## For the reviewer

The whole change: `git diff main...HEAD -- scripts/`. Codex refuted it twice; the seven findings above are fixed. Is each one closed, and did a fix open something new: a real run the strict finder no longer sees, a record that stays or goes wrongly, a refusal that comes too early, a lock that is never released? Run `scripts\test-crucible.ps1` once: in a sandbox that denies the scheduler three cases must say SKIP and everything else PASS. Keep the report short.

Try to break it: ids that are prefixes of each other (`STOP-1`, `STOP-10`) in `Get-RunProcess`; Stop pressed within a second of Launch; a run still registered with the old start line; a leftover helper that keeps the console host alive for long (Launch refuses until Stop is pressed); anything that reads the task's result code (conhost returns 0 whatever the run returned; nothing in `scripts/`, `tools/` or the plugin reads it).

Known and unchanged: success means the run's top process is gone (`taskkill /T` ends its children first). If that process had already died some other way while its AI lived on, Stop says "not running", as before. Ending the task by hand in Task Scheduler no longer ends the AI; Stop does.

INTENT: no existing check was changed to pass. The three new cases pin new behaviour; SKIP replaces a false PASS, and in a sandbox without Task Scheduler a FAIL that said nothing about the code. On a normal PC nothing is skipped.
TWINS: the window: the connector (`scripts/team-connector.ps1`) and the Crucible OS server had the same one. Both were changed on the owner's PC on 2026-12-19; the connector's line is not in this branch, because it is still uncommitted in the base checkout with TEAM-CONNECTOR-3. `ccx/ARCHITECTURE.md` documents an optional hourly tick (`schtasks`) that the user would add by hand; it would show a window for a moment each hour and is not changed. No other scheduled task is created in `scripts/`, `tools/`, `ccx/` or the plugin. The record: the other two places that remove one cannot meet a newer launch. A run removes its own while its process still makes Launch refuse, and a failed launch removes the claim that kept every other launch out. The false alarm: `Stop-CodexTree` in `scripts/codex-dispatch.ps1` also fails on `taskkill`'s exit code. A stalled run would still end with exit 5, but everything after the kill would be skipped: the protected-file and no-edit checks, the report and the run's record in ccx. Not changed here, because the launcher is outside this task and needs Codex's review (follow-ups list, block B). The cockpit (`tools/crucible-cockpit/src/runs.js`) would only note a failed stop that did not fail. `ccx-ops.ps1` and `agent-run.ps1` judge by the process.
Untested: the Obsidian button itself; the plugin calls the same `launch` command and shows its message. Next owner: the user, with the first brief started from Obsidian.
