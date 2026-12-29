# When an AI hits its limit

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Takeover
- Type: check
- Makes: A job that goes on when one AI runs out, and comes back without being done twice.
- Pick it when: An AI stops at its usage limit in the middle of a job, or is close to it.
- Not for: An AI that failed, hangs or has a provider error: that is repaired, not handed over.
- Cost: Free. Each change of hands costs the next AI a full read-in.

1. Any AI: Save after every finished point, because at the limit nobody can write any more
2. Another AI: Make sure it is a limit and that nobody else works on the job
3. Another AI: Read the task, the last report and the files, and run the checks again
4. Another AI: Change the owner, tell you in one line, go on at the first open point
5. You (approve): Paid steps, risky changes and private files
6. Any AI: Check the whole, but never one that wrote a part of it

User request, 23 Dec 2026: when one AI hits its limit another takes up the work, and the other way round, so that the job keeps going. So nobody asks first, except for section 5.

**An AI at its limit stops in the middle of a sentence.** What is not on disk by then is lost, so section 1 matters most.

## 1. Before the limit: save as you go

For the AI that leads the job. A run started by the launcher is covered: its edits, its report and its last message are kept.

1. **One item finished and checked:** tick it in the task file, with the command and its result.
2. **One line `Next:`** at the end of the task file: the next step and the file you are in. Replace it, do not add to it.
3. **Commit on the task branch,** never on `main`. In the cloud push that branch too, because the computer there disappears; the user's yes to the cloud job covers its own branch and no other.
4. **Before a large part, look at what is left** (Team map, Where to read what is left). From 85% used, start no new large part: finish, save, hand over while you can still write. (85% is our own line, not a measured one.)

## 2. Who goes on

The first one in the list that is not at its own limit and may do the job (section 5).

| Who stopped | At which job | Goes on | How |
| --- | --- | --- | --- |
| Codex | A plan, or work started through ccx | Antigravity, then Ollama's free model if Antigravity is out too | ccx does it: give the same dispatch command again, without `-Model` or `-Effort`. A plan needs `ccx task start -Id <id>` first. **Risky task: ask the user first, ccx does not stop you.** Where Gemini may not see the task (its own access) Claude goes on |
| Codex | A review or a check | Antigravity, then Claude, then the user. Only one that wrote none of it | `scripts\codex-dispatch.ps1 -TaskId <id> -Role verify -Reviewer gemini`; Claude's helper `ccx-reviewer`, never on Claude's own work; the user's `task-accept` |
| Codex, in a chat or started by hand | Any other job | Antigravity, then Claude | The user pastes the sentence in section 4; a run that Claude started by hand, Claude hands on itself |
| Claude, started by a script | Its own task | Claude Opus inside Antigravity | ccx does it: launch again. A review or check waits |
| Claude, in a chat | Leading, building, joining | Antigravity, then Codex. A large build: Dots | The user pastes the sentence in section 4 |
| Antigravity | Code, documents | Claude, then Codex | `ccx task update -Id <id> -Owner claude`, or `owner:` in the brief and launch |
| Antigravity | Research or a first plan, from public sources | Gemini app, then Claude | Team map, Handing a job to the Gemini app |
| Antigravity | Judging pictures or a film | A fresh Claude helper that built nothing of it | For a film `video-expert` |
| Gemini app | Its job | Antigravity, then Claude | The same text |
| Dots | Parts of a large build | Claude | Takes the `dot/` branch, tests the finished parts, builds the open ones. Dots gets none of them back meanwhile |
| All of them | | Nobody | Save, write down the next step and every reset time, stop |

## 3. Taking over, in this order

`ccx` stands for `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1`; other scripts run the same way.

1. **Is it a limit?** Exit 4 with a limit message, or the app says so. `TRANSIENT PROVIDER FAILURE` is no limit: look at what the run left and start the same AI again. Exit 5 is a run that hung or ran past its time limit.
2. **Is the job free?** `ccx task show -Id <id>`: when `lastDispatch` has no `endedAt`, a run is still working or was killed (`ccx status` does not show this): look whether its process lives and whether its files still change before you take over. No other session writes in that folder. Two AIs never work on the same files.
3. **Read four things:** the task file with its ticks, the last report or handoff note, `git status` with the log and the diff of the task's files, and the playbook the task names.
4. **Run the checks of the ticked items again.** A tick is a claim. Keep what holds. Never start over, never reset or clean.
5. **Change the owner** (`ccx task update -Id <id> -Owner <agent>`; not where section 2 says "ccx does it"), in the folder where the work lies: ccx compares the files there. Was the task never started, then also `ccx task start -Id <id>`, or Antigravity may not review it. Where ccx does not run, write the change into the task file.
6. **Tell the user in one line:** who stopped and until when, who goes on, who will check it.
7. **Go on at the first open item:** same task file, same branch, same playbook, no second plan. The report says who wrote which part. A stand-in started by the launcher commits nothing, as always; one that leads the job in a chat commits on the task branch, never on `main`. Codex's sandbox cannot commit: it names its files, and Claude or the user commits.

## 4. When only the user can switch

A chat that stops cannot start another AI. The user opens the next one from section 2 in the same folder and pastes this, with the two names filled in:

```text
Take over <task> from <AI>, it is at its limit. Read Reference/Takeover.md and tasks/<task>.md. Check what is already done, go on at the first open item, commit only on the task branch (Codex: name the files instead), and tell me who may check it.
```

Without a task file, name the branch or the folder instead. Dots cannot see the PC: it gets its usual brief ([Dots](Dots.md), section 4) and a pushed branch. The Gemini app never gets our files.

## 5. What does not move with the job

- **Money and credits.** A yes and its cap were given for one AI and one tool. The rest of a cap does not move: ask again, and go on with the free parts meanwhile.
- **Risky changes** (list in AGENTS.md). The stand-in may read, plan and test. Changing something waits for the user's yes.
- **Publishing, sending, merging to `main`, full access.** Each keeps its own yes. Merging stays with Claude or the user.
- **Private files.** They never go to an AI that was not allowed to see them. The training workbook never goes to Codex, course text stays with the AI the user gave it to.
- **The check.** Whoever wrote a part does not review it, whoever owns the task now. If Codex and Claude both wrote, Antigravity reviews, but nothing under its own access (AGENTS.md, Self-access rule; `.claude/skills/` is part of it); if nobody is left, the user. ccx refuses a review or a verifier row by an earlier owner when the task's files changed while it was the owner. It sees changed files, not who typed: if it is wrong, somebody else reviews.

## 6. When the first one is back

1. The stand-in finishes the item it is in and saves. No change in the middle of an item.
2. **Little left:** the stand-in finishes the task. The one who is back takes the next task, or the reviews that waited for it.
3. **Much left, and it is the first one's kind of job** (Team map, Which AI first): give it back once, by section 3. Not a second time.
4. Did the stand-in do better or worse than the one it replaced? One line under Measured in the Team map, so that the order in section 2 gets better.
