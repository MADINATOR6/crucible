## Result

1. Since the owner signed Colab in (Mon 21 Dec 2026, 03:37Z), `node scripts/team-route.mjs colab run <job>` with runtime `auto`, the default, would start a Colab runtime for a GPU job although the registry's Colab launch route says `blocked`. `runJob` in `scripts/team/colab.mjs` checked the sign-in and the meter but never the registry line that `route()` obeys, so the router said "Colab is blocked" while the job runner would have spent units. `runJob` now asks one check, `colabRefusal` (the preflight, then `route()`, which reads the registry line, the Colab sign-in and the meters), and uses Colab only when the route answers `colab`. A refused job that allows it moves to the CPU with the reason, and a job that asks for Colab outright or allows no CPU fallback waits. `colab run` is the only caller of `runJob`; the watcher and the desk task start no Colab jobs.
2. Codex's review (cycle 1, REQUEST_CHANGES) found that the check ran once, before the attempt loop, so a retry after a failed allocation or a lost runtime opened a new Colab session although the registry, the kill switch or a meter had changed meanwhile. Reproduced on d43805a: in each of the three cases the job asked the CLI for a new session three times (`usage`, `new`, `new`, `new`), twice after the change. Now every Colab retry asks `colabRefusal` again: refused, the job resumes on the CPU from its checkpoint like a job refused at the start, or waits.
3. Codex's review (cycle 2, REQUEST_CHANGES) found that the job read the kill switch before `colabRefusal`, while `route()` reads it again at its top (`route.mjs`, line 55). A kill set between the two reads made the route refuse and the job move to the CPU; a kill set after the route's own read let a second session open. Reproduced on 9f45ef8 with two tests that set the switch at those exact moments: the first job ran on the CPU (`"ok":true`, fallback reason "kill switch (stop): TEAM_KILL is set"), the second opened a second session and stopped only "before attempt 3". Now the kill switch is the last check before every attempt, after `colabRefusal`, drain included because an attempt is a new run; a kill seen by that check queues the job with its checkpoint, whatever the route answered (item 8 covers a kill already set at the start and one set while the driver is written). A kill set after that last check reaches the next attempt; an attempt already running is not interrupted, and a `ponytail:` comment names that limit and the upgrade.
4. The lost-runtime test found that the first Colab attempt to get a session crashed: `colabAttempt` writes its driver into the job's folder (`media-out/colab/<id>/`), which nothing had made (on 9f45ef8: `ENOENT ... media-out/colab/CB-1/driver.py`). No job had reached that line, since none has run on Colab. The folder is now made before `colab new`, so a session never opens for a job that cannot write it.
7. Codex's review (cycle 3, past the cap, which the owner approved; REQUEST_CHANGES) found one more timing: when `route()` saw a kill and the switch cleared before the job's own last read, the refusal moved the job to the CPU (final event `review`, reason null). `route()`'s kill answer now carries `kill: true`, and `colabRefusal` passes it on, so a kill that any check saw queues the job, at a retry and at the start alike, though the switch has cleared since. The same review found that the tests took an inherited `TEAM_EVENTS_DIR` (core.mjs reads it before the fixture's own folder), so their events went to that store: the test file now drops it first. It also found that making the job's folder did not make the driver writable before the session: `colabAttempt` now writes the driver before `colab new`, so a driver it cannot write fails the attempt before any unit is spent.
8. Codex's review (cycle 4, past the cap, which the owner approved; REQUEST_CHANGES) found three gaps and two wrong lines in this report. A kill set while `colabAttempt` wrote its driver still reached `colab new`: `colabAttempt` now reads the kill switch once more after the driver and just before `colab new`, and such a kill queues the job ("before the Colab session of attempt n") with no usage row. A driver that could not be written threw out of `runJob` and left the last job event `running`: the error is now the attempt's reason and the job's final event is `failed` with that reason, before any session. A kill already set when the job starts returned queued with no job event: it now writes a `queued` event with the same reason. The test file also drops an inherited `TEAM_KILL`; with `TEAM_KILL=drain` set, the whole suite passes (55 of 55). This report said "a kill always queues the job" (now only for the checks that see it) and "six tests" while listing seven (now counted below).
5. `usage poll colab` (`pollColab` in `scripts/team/usage.mjs`) asked a bare `colab` on PATH (`COLAB_BIN`), while the jobs use `COLAB_CLI` and the CLI's own folder, so the poll said "not signed in" with the CLI signed in (worked around at 03:37Z by setting `COLAB_BIN` by hand). It now reads `COLAB_CLI` and the same default path. A `ponytail:` comment names the second copy of that path and the upgrade: one constant in `core.mjs` once CAPS-1's edit of `usage.mjs`'s import line has merged. This slice leaves that line and `scripts/team-route.mjs` alone because CAPS-1 changes both.
6. The header of `colab.mjs` said each attempt reads compute units before and after; no attempt does. It now says each attempt logs its runtime, and that `usage poll colab` reads the units.
9. Codex's review (cycle 5, which the owner approved; REQUEST_CHANGES) found that each cycle had closed one gap at a time. This round changes the design instead, on the owner's yes of Tue 22 Dec 2026. `colabRefusal` is now the only place that decides, and `colabAttempt` asks it immediately before every `colab new`; items 1 to 8 above describe the earlier steps, and where they name other checks, this item replaces them.
   - The check reads, in order: the kill switch; the meters in the ledger; the CLI's sign-in and live balance, which it records as a reading, so the meters' own thresholds judge it; then `route()` (kill switch, registry, sign-in, meters); then the kill switch again. A registry block or a full meter set while the driver is written now stops the session (finding 1). A live balance of zero stops it with an empty ledger too, and so does a balance that cannot be read (finding 2). An error inside the check counts as a refusal.
   - The job's folders and driver are made before that check, on Colab and on the CPU; one that cannot be made ends the job `failed` with the reason. An error text is cut to 200 characters for the ledger. Any other error in the attempt loop also ends the job `failed`, never `running` (finding 3).
   - The CPU attempt reads the kill switch after its folders and just before Python starts (finding 4).
   - The integrator adds `scripts/team/route.mjs` to the slice's `owns` in Reference/tasks/practical10.yaml on the integration branch (finding 5). The test count below is this round's (finding 6).
   - Beyond the findings: a `colab new` that failed or timed out may still have started the session, so the job now asks for its stop.
10. Codex's review (cycle 6, which the owner approved; REQUEST_CHANGES) found three ways the guard could still cost money. On the owner's yes of Tue 22 Dec 2026 ("Do all of that") this round adds an off switch in front of the check and fixes the findings; where item 9 differs, this item replaces it.
   - The off switch: `colabRefusal` first asks for the owner's approval of this one job, a file `team/approvals/<job>-colab.json` (`"action": "colab"`, `"decision": "approve"`) that the owner committed. Without it nothing else is asked, not even the CLI: the job runs on the CPU or waits, with the file it needs as the reason. It is read again before every `colab new`, so an approval taken back stops the next session. It uses `ownerApprovals`, as the gate and the full-access rule do, so an agent's commit, an uncommitted file or a file for another job or action does not count.
   - Finding 1: the ledger's meters are read after the slow CLI call and before the new reading is written, so a full meter recorded meanwhile stops the session. The live balance is also judged alone, so a row with a later time cannot hide it; at 95% used (10 of 200 units left) or more it refuses, whatever approval the meter has.
   - Finding 2: `parseColabUsage` takes only the CLI's own two lines, `Current balance: <number> compute units` and `Usage rate: <number>/hr`, read in the installed CLI's code (colab_cli/consumption.py). Anything else is no balance and refuses the job.
   - Finding 3: `closeSession` tries the stop twice and says whether it is certain: `stop` exited 0 (the CLI does so only after the server let the session go), or the server counts no active assignment. If it is not certain, no further session opens and the job ends `failed` with the session's name and what to do by hand, also when the job itself finished; its result is kept. A session of the owner's own, open in a browser, counts too, so a failed stop beside one is reported although ours may be gone.
   - Finding 4: a job id is 1 to 64 letters, digits, `.`, `_` or `-`.
   - Finding 5: the live task spec on the integration branch lists `scripts/team/route.mjs` under this slice; only this branch's older copy lacks it.
   - Limits: an approval holds until the owner removes it, so a second run of the same job is covered by it, and it names the job, not its script or arguments. There is no unit cap per job in the code; an attempt ends after 30 minutes and a job has at most `maxAttempts` attempts.

INTENT: a signed-in Colab CLI no longer spends units while the registry blocks Colab, and a block, a full meter, an empty or unreadable live balance or the kill switch set before a session is asked for stops that session. Since cycle 6's round no Colab session starts at all without the owner's approval of that one job. A short gap remains between the check's last read and `colab new`. This changes behaviour on purpose: before, `auto` used Colab whenever the CLI was signed in and the meter had room at the start, and retries never asked again; the kill switch was read once, at the start of a job.

TWINS: the compute decision has one source, `route()`, for routing and for the job runner, asked through `colabRefusal` at the start and immediately before every `colab new`. The kill switch is read by `runJob` at its start (with a job event), by `colabRefusal` first and last, by `route()` inside it, and by `localAttempt` just before Python starts; agent runs read it in the run hook, unchanged. The Colab CLI's default path stands in `colab.mjs` (`COLAB`) and in `usage.mjs` (`pollColab`), kept equal by hand until it moves to `core.mjs`.

## Evidence

- `scripts/team/colab.mjs`: `colabRefusal`, which answers null or `{ reason, kill }`; `runJob` asks it at the start and `colabAttempt` immediately before `colab new`, after the folders and the driver; a kill queues the job on either backend; the return value carries `reason` for a job that did not finish.
- `scripts/team/route.mjs`: the kill switch's refusal carries `kill: true`.
- `scripts/team/usage.mjs`: `pollColab` reads `COLAB_CLI` and the jobs' default path.
- `scripts/test-team-route.mjs`: helpers `colabStage` (a job that checkpoints its steps, and a stand-in Colab CLI that is signed in, logs every command, and either fails `new` as a busy accelerator does or, with `lost`, loses the runtime after step 2 and hands back that checkpoint), `colabMidJob`, `colabRace` (a fresh copy of `colab.mjs` in this process, with `TEAM_KILL` read through a proxy that turns the switch on at `route()`'s own kill check), and seventeen tests:
  - "colab: a signed-in CLI never starts a runtime while the registry blocks Colab, and the usage poll asks the jobs' CLI": a GPU job that allows the CPU runs locally with a reason that starts "Colab is blocked"; a job that asks for Colab waits although it allows the CPU; only `usage` reaches the CLI; the poll asks the stand-in exactly once and never a decoy `colab` on PATH or in `COLAB_BIN`, and records 0.8% used (the decoy's balance would give 97.5%).
  - "colab: the registry blocking Colab while a job runs stops its next session; the job resumes on the CPU from the checkpoint": a lost runtime, then the CPU resumes from step 2; final job event `review`.
  - "colab: the kill switch set while a job runs stops its next attempt, in drain mode too; the job waits instead of moving to the CPU": final job event `queued` with the returned reason.
  - "colab: the Colab meter reaching its stop while a job runs stops its next session; a job that asked for Colab waits": final job event `queued` with the returned reason.
  - "colab: a kill that route() sees at a retry queues the job; it never moves it to the CPU".
  - "colab: a kill set after route() checked, while it reads the meters, still stops the next session".
  - "colab: a kill that route() saw still queues the job when the switch has cleared before the next read": at a retry (one session, no CPU attempt) and at the start (no session); each final job event `queued` with the returned reason. The race tests now also compare the final event's reason with the returned one.
  - "colab: a kill set while the driver is written stops the session; a driver that cannot be written fails the job before any session": no `colab new` in either case; final job events `queued` and `failed`, each with the returned reason.
  - "colab: a kill switch already set when the job starts queues it with a job event".
  - "colab: a registry block or a full meter set while the driver is written stops the session; the job runs on the CPU".
  - "colab: a drain set while the CPU attempt makes its folders stops Python; the job waits".
  - "colab: the live balance decides, also with an empty ledger: at zero, or unreadable, no session starts".
  - "colab: a folder that cannot be made, a very long CLI error and a ledger that cannot be written end the job; it never stays running".
  - "colab: the off switch: without the owner's approval of that one job the CLI is not even asked, and an approval taken back stops the next session".
  - "colab: a session whose stop is not certain ends the job and is named; no further session opens, and a finished job is not called done".
  - "colab: a job id is short and plain, so the job's last event always fits".
  - "colab: a full meter recorded while the CLI answers, and a live zero balance under a healthy reading with a later time, both stop the session".
  - The test file drops an inherited `TEAM_EVENTS_DIR` and `TEAM_KILL` before any test runs.
- `handoffs/COLAB-GUARD-1-report.md`

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

```text
# tests 63
# pass 63
# fail 0
ok   registry: 12 workers, 8 steps
ok   quotas: 35 meters, 20 task classes
ok   policy: prefixes and limits name known workers
ok   golden.yaml: 0 slice(s)
ok   pilot.yaml: 2 slice(s)
ok   pilot_c.yaml: 3 slice(s)
ok   pilot_c_gpu.yaml: 0 slice(s)
ok   pilot_gpu.yaml: 0 slice(s)
ok   practical10.yaml: 2 slice(s)
ok   ledger: 275 rows
ok   experience store: 9 entries, 1 verified
```

Each review cycle's tests on the commit before its fix (that commit's code with the test file of the time):

- d43805a, the four tests of cycle 1: 1 pass, 3 fail; the three retry tests each logged `["usage","new","new","new"]`, a new session asked for three times, twice after the change. With the poll's old lookup (`COLAB_BIN || 'colab'`) put back on top of that copy, the first test fails at "the poll asked the stand-in once".
- 9f45ef8, the six tests of cycle 2: 3 pass, 3 fail. The registry test crashed (`ENOENT ... media-out/colab/CB-1/driver.py`, so the CLI printed no JSON); "a kill that route() sees" ran the job on the CPU (`"ok":true`, fallback reason "kill switch (stop): TEAM_KILL is set"); "a kill set after route() checked" got the reason "kill switch (stop) before attempt 3", a second session.
- 7498058, the eight `colab:` tests of cycle 3: 7 pass, 1 fail ("a kill that route() saw still queues the job"); with only the start's new check taken out, that test still fails. With `TEAM_EVENTS_DIR` set to an outside folder, the cycle-2 test file wrote 3 events there from one test, and this one writes none.
- bab53ce, the eleven `colab:` tests of cycle 4: 9 pass, 2 fail (the two new tests above); with `TEAM_KILL=drain` inherited, the cycle-3 test file failed at its drain test (Codex, review 4).
- 7ba271d's rules put back one at a time in this round's code, with this round's tests: only the kill switch read before `colab new`, 6 tests fail; the live balance not read, 1; no kill check on the CPU, 1; a 301-character error, 6; an error that escapes, 1; and no stop after a failed `new`, 1.
- 2fd451f's rules put back one at a time in this round's code, nine undo checks, each failing a test: no approval asked, an approval for any action, the meters read before the CLI call, the live balance not judged alone, the loose balance pattern, a further session after an uncertain stop, an uncertain stop not reported, the server's count not asked, and an id of any length.
- ce01eea, the integration branch, the four tests of cycle 1: 0 pass, 4 fail; the first fails at its first `colab run`, which exited 1 because the job tried Colab.

Status: done
Worker: claude-code-cloud
Branch: claude/colab-guard
Commit: integrator
Untested: a real Colab runtime, since no job has run on Colab yet and a GPU job is a paid action that waits for the owner's yes and a unit cap (next owner: the owner, then Claude); the kill switch during an attempt that is already running, which this slice does not interrupt (next owner: Claude, in the upgrade the `ponytail:` comment names); the default CLI path in a fresh container, since the suite always sets `COLAB_CLI` (next owner: Claude, at the next fresh container); opening Colab, which needs a reviewed registry change the owner approves and is not part of this slice (next owner: the owner).
