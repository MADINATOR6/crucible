## Result

CAPS-1 of PILOT-C: Dots, Duet and the Gemini Agent, whose use nobody can read live, get a cap on the jobs handed to them, a ledger count of those jobs, and a weekly place for the owner's official number. Built on AUTH-1 (branch claude/signin-preflight at 8245755), because both change the run router's command list, the cockpit, the test file and Reference/Cloud device.md.

- `Reference/quotas.yaml`: `dots_separate_allowance` (was dashboard), `claude_duet_usage` and `gemini_app_usage` (were manual) now have `sourceOfTruth: manual_reconcile` and `dispatchCap: { perDay: 3, perSession: 2 }`. The header comment says what manual_reconcile means and that the cap numbers are the team's ASSUMPTION, not a provider's limit.
- `scripts/team/usage.mjs`: a ledger row kind `dispatch`, valid only on a meter with a dispatchCap and only with `agent_id`, `task_id` and `session_id`; `capMeterOf` (the capped meter of a task class); `dispatchState` (jobs in any 24 hours, in 7 days and in one session; a row stamped after the current time still counts, so a clock that goes back frees no place); `claimDispatch` (the check and the row under one lock, `team/locks/dispatch`; a dry run or a refusal writes nothing); `reconcileDue` (a manual_reconcile meter with no reading from api, dashboard or manual within `defaults.reconcileEveryDays`, 7).
- `scripts/team-route.mjs`:
  - `dispatch --agent dots|duet|gemini-agent --job J --session S [--dry-run]`: exit 0 means hand the job over, and it is counted; 4 means capped, or the quota preflight said no; 3 means the kill switch is on; 2 means an agent without a cap or a missing argument. Every answer but a dry run writes a `dispatch` event, never a job event (these agents send no heartbeats, so the watcher would requeue a "running" job).
  - `usage reading` takes `--units` for a meter counted in its own unit (Duet's minutes, the Gemini Agent's tasks) and `--used` for a fraction meter, and refuses the wrong one or both.
  - `usage status` prints "unknown — capped at 3 dispatches/day (D in the last 24 h)" and the last official number, or "no official number yet", for these meters; its JSON gives `current_estimate: null` and `dispatch_cap: { per_day, per_session, last_24h }`.
  - `check` refuses a manual_reconcile meter without a whole-number cap (perSession at most perDay), a missing `defaults.reconcileEveryDays`, and a task class with two capped meters. Its line now counts the caps.
- `scripts/team/cockpit.mjs`: Usage.md shows these meters as unknown and capped (no gauge, no forecast); the Inbox asks "Reconcile <meter>" with the exact `usage reading` command when no official number is newer than 7 days; the Dashboard's fuel gauges leave them out; the Dots swarm line says manual_reconcile.
- `Reference/Cloud device.md`: a "Dispatch caps" section (the commands, the session, the exit codes, what is and is not counted, the weekly reconcile), and residual constraint 5 now says the jobs are capped and counted, not that the use has no meter.
- A defect the new test found: an estimate reading's time was shown as the last official time. This was in the new `usage status` line, in `usage status --json`'s `last_official_at`, and in the Usage page's "Official at" column. The last two were already wrong for every meter before this slice. All three now show a time only when an official value exists.
- Two concurrency tests: "ten dispatchers released at the same moment hand out exactly three Dots jobs" (new), and the older "ten Dots claiming at once" slot test. The slot test caught a removed lock in only 1 of 3 runs. Each process now loads the code first and waits for one shared moment, so the claims overlap.

Fix round 1 (Codex's review 1, handoffs/CAPS-1-review.md on the integration branch; all eight findings read in the code first and held):

1. `run` accepted the three capped agents and any task class: it now refuses an agent whose own class has a capped meter, and any given class that does, so `dispatch` is the only way the router hands them work and no run counts against their meters.
2. Ids were compared as given but stored redacted, so an e-mail-shaped session never matched its own rows: job and session ids must be 1 to 80 letters, digits, `.`, `_`, `:` or `-` and come back unchanged from the redaction (an Australian mobile number written as ten digits passes the pattern and is refused by that second check).
3. A retry took another place, and a job id too long for an event failed after the ledger row was written: the same job in the same session is counted once (the answer is `already-counted` with the first correlation id), and ids are checked before anything is written.
4. The kill switch was read only before the lock: `claimDispatch` reads it again under the lock, and the command exits 3 with a `killed` dispatch event.
5. A newer estimate hid an older official reading (in every meter's last official value), `reconcileDue` took a dashboard row marked estimated as official, and the reconcile came due only after more than 7 days: the official value and its time now come from the newest official reading, whatever estimate came after; the reconcile needs an official reading and is due at 7 days.
6. The Inbox showed a capped meter "at 90%" with a forecast: its line now says "(the last reading, an estimate|official, at T; nobody reads it live)" and it gets no forecast. The same holds in `usageAlerts` (the Alerts log).
7. `check` let a capped meter stand in a second task class (Codex's example: Gemini's meter in codex_cli would let Codex dispatch against it): a capped meter may stand in one class only. `usage reading` refused no fractional task count: tasks, calls, messages, requests, sessions and slots must be whole numbers, and `--used` must be a number from 0 to 1.
8. The doc said every answer is an event, but a dry run and a kill-switch stop wrote none: a kill-switch stop now writes one, and the doc says "every answer but a dry run". The code comment said the same and is fixed.

Fix round 2 (Codex's review 2, handoffs/CAPS-1-review-2.md on the integration branch; all five findings read in the code and held):

1. The retry rule searched the whole ledger, so a retry of yesterday's job got through after three new ones today: a retry is free only while its place still counts (24 hours); after that it competes for a place like a new job.
2. `--correlation` was not checked, so a very long one wrote a ledger row and then failed on the event, and a retry reused it: the correlation id passes the same check as the job and session ids, in the command and in `claimDispatch`.
3. Staleness, the preflight's stale reason and the stale alert used the newest reading, so a row typed as dashboard but marked estimated was called the last official reading, and a fresh estimate kept an old official number from going stale: all three now follow the newest official reading. A manual_reconcile meter, read by hand once a week, is stale only once its reconcile is due.
4. `--used` allowed up to 1.5, but a reading above 1 fails the ledger's headroom check: `--used` is now 0 to 1.
5. This report still said "each answer writes a dispatch event": it now says every answer but a dry run.

Fix round 3 (Codex's review 3, handoffs/CAPS-1-review-3.md on the integration branch, a third cycle past the cap of two, disclosed there; all three findings read in the code and held):

1. `usage reconcile` still called a meter stale from its newest reading of any kind after 24 hours, so it called Dots' two-day-old weekly number stale and let a fresh estimate hide an eight-day-old official number. This is the twin that round 2's TWINS line missed: reconcile now asks the same rule as the status.
2. At exactly 7 days the Inbox asked for the number (`>=`) while the status did not yet say STALE (`>`): one function, `officialIsOld`, now decides for meterStatus, reconcile and reconcileDue, so all three turn at the same moment.
3. A retry answered with the correlation id its first claim stored, unchecked, so an id set later by `usage fix` that no event can hold (9,000 characters) made the retry fail: `usage fix` now refuses such an id, and a retry answers without a stored id that is not valid (still counted once, exit 0).

Fix round 4 (Codex's review 4, handoffs/CAPS-1-review-4.md on the integration branch, a fourth cycle past the cap of two, disclosed there; its one finding read in the code and held):

1. `usage fix` checked a correlation id's form but not the redaction, which the ledger applies after a row's check: a phone-shaped id was stored as `[REDACTED:phone]`, and `check` then refused the ledger. `usage fix` now applies the whole dispatch id rule, as `dispatch` does. The same gap stood in the fix's own note in the same function: a reason within 300 characters that holds an e-mail address grew past 300 once redacted. The reason is now redacted before it is cut to 300.

Fix round 5 (Codex's review 5, handoffs/CAPS-1-review-5.md on the integration branch, a fifth cycle past the cap of two, disclosed there; its one finding read in the code and held):

1. Cutting the redacted reason could make a new phone-shaped match (11 digits, cut to 10), which the ledger's own redaction then lengthened past 300. Codex's suggestion, the root fix: `record`, which every ledger writer goes through, now checks the row as it will be stored, after the redaction has run until nothing changes (four passes at most). A row whose stored form would fail `check` is refused at write time instead of stored. This also fixes the twin round 4 left open in `usage reading --note`. A second pass is real with the current patterns: in `password: ` before a short e-mail address, the first pass hides the address and the second hides the whole as a secret.

Fix round 6 (Codex's review 6, handoffs/CAPS-1-review-6.md on the integration branch, a sixth cycle past the cap of two, disclosed there; both findings read in the code and held):

1. `usage fix --task-id ''` was accepted, and `--task-id` given no value stored `true`, so a corrected dispatch row failed `check`. Every fixed field (timestamp, task id, phase, correlation id) now needs a value, and a fixed task id passes the same id rule as a correlation id.
2. The four-pass limit on the redaction was too few: Codex's note of 279 letters, a space, four `pwd: ` keywords and a short e-mail address takes one keyword off per pass, so it was 302 characters after four passes (refused) and 297 as stored. `record` now runs the redaction until the row stops changing; every pass after the first folds a keyword into a marker and so shortens the row, which bounds the passes by the row's length, and a row still changing after that (a pattern that matches its own marker and grows it) is refused with "its redaction does not settle" instead of being stored unchecked.

Fix round 7 (Codex's review 7, handoffs/CAPS-1-review-7.md on the integration branch, a seventh cycle past the cap of two, approved by the owner; both findings read in the code and held):

1. Round 6's dispatch id rule bound every fixed task id, so an ordinary usage row's `team/job-1` could not be corrected to `team/job-2` (a `/` the dispatch rule refuses). The rule now binds a fixed task id only when the corrected row is a dispatch row; a fixed correlation id keeps it on every row, because a dispatch retry answers with it. Test: the usage row's correction succeeds; the dispatch row's `a b` is still refused.
2. The settle loop's bound let a growing redaction rescan the row once per character (Codex: 4.2 seconds to refuse 80 synthetic addresses). A pass after the first that makes the row longer is now refused at once; shrinking chains such as the four `pwd: ` keywords still settle. Test: 80 addresses with the self-matching pattern are refused in under 2 seconds.

Both tests fail on f2f4763.

Fix round 8 (Codex's review 8, handoffs/CAPS-1-review-8.md on the integration branch, an extra check the owner approved; its three open findings read in the code and held). The settle rule of rounds 5 to 7 tried to tell a chain that settles from one that does not, and each review found a chain it misjudged. On the owner's yes of Tue 22 Dec 2026 it no longer guesses:

1. `record` redacts a row once and then at most 12 more times. It refuses a row that the last of these still changes, or that grew past 20,000 characters (a pattern that matches its own marker can multiply it). A chain that grows once and then settles is stored (finding 2), and a shrinking part can no longer hide a growing one, because the work is bounded whatever the row does (finding 3).
2. The test counts passes instead of time (finding 4): 11 stacked keywords settle and are stored; 12 are refused with "still changing after pass 13". Codex's two shapes and a multiplying pattern are in it.
3. This report's INTENT paragraph had lost its beginning in round 7; it is restored below from f2f4763.

The cost, accepted: a note with 12 or more keywords stacked before one e-mail address is refused with that reason, where round 7 stored it.

Fix round 9 (Codex's review 9, handoffs/CAPS-1-review-9.md on the integration branch; on the owner's yes of Tue 22 Dec 2026, "Do all of that"). Both findings held:

1. The size limit was asked only about a row that a pass still changed, so a row that grew past it in the first pass and then stood still was stored (reproduced: 20,400 characters in one field). The limit is now asked after every pass, the first included, so no stored row is longer than 20,000 characters.
2. The test accepted any five-digit size. It now stores a row of exactly 20,000 characters and refuses one of 20,001, and refuses Codex's row of 1,200 addresses after pass 1. With the limit at 30,000, or asked only from the second pass on, the test fails.

INTENT: an estimate's time is no longer shown as the last official time (`usage status`, its JSON `last_official_at`, the Usage page's Official at column), because the new dispatch-cap test showed `usage status` calling an estimate official. Fix round 3: `usage reconcile`'s stale flag now follows the newest official reading on every meter, not only the capped ones, because Codex's review 3 showed a fresh estimate hiding an old official number there; it is the rule the status has used since fix round 2. Fix round 4: `usage fix` refuses a correlation id that the redaction would change and cuts its note after the redaction, because Codex's review 4 showed a phone-shaped id leaving a ledger that `check` refuses. Fix round 5: every ledger write is checked as it will be stored, so a row the redaction would make invalid is refused when it is written (before, it was stored and `check` refused the ledger later), and a note the redaction shortens below 300 characters is accepted; all 274 rows of the live ledger pass the new check. Fix round 6: `usage fix` refuses an empty or missing value for any field and a task id that fails the id rule, because Codex's review 6 showed an empty task id stored; the redaction runs until the row settles instead of four passes, because Codex's review 6 showed a note refused that is valid as stored. Fix round 8: the redaction runs a fixed number of times at most, because Codex's review 8 showed two chains the growth rule misjudged.

TWINS: the official time on an estimate reading stood in three places (usage status's text, its JSON, the Usage page's column), and all three are fixed. The lock tests had the same timing gap in two places (the new dispatch test and the older slot test), and both now use the shared start moment. Fix round 1: "official" means the same in meterStatus and reconcileDue (one isOfficial test); the "at N%" wording and the forecast for a capped meter were fixed in both the Inbox and usageAlerts; `usage reading --used` now refuses a number that is not a share, as `--units` does. Fix round 2: the time of the newest official reading now drives the display, staleness, the preflight's stale reason and the stale alert alike; every id the dispatcher stores is checked the same way. Fix round 3: the twin in `usage reconcile`, which round 2's search missed; every stale and due decision now goes through one function, `officialIsOld`, and the one place that reuses a stored correlation id checks it, as `usage fix`, the one place that changes one, now does. Fix round 4: a value checked before the ledger's redaction and stored after it stood in two places in `usage fix` (the correlation id and the note), and both are fixed. It also stood in `usage reading --note`, which predates CAPS-1. Fix round 5: the check moved to `record`, which every ledger writer goes through (usage fix, usage reading, the run hook, the watcher, Colab jobs, reconcile, slots and dispatch), so every place is fixed at once. The same pattern stands in the experience log, outside this slice's files and not fixed here: `append` in `scripts/team/learn.mjs` hashes an entry and checks its text length before `appendJsonl` redacts it, and its chain check rehashes the stored entry, so an entry whose text holds an e-mail address or a phone number would read as "hash chain broken" (read in the code, not run; next owner: the integrator, as its own slice that hashes and checks the entry as it will be stored). Fix round 6: the value check covered the correlation id only; it now covers the four fields `usage fix` can change, in fixRow, which the command and every other caller go through. The pass limit stood in one place, `record`.

## Evidence

- `Reference/quotas.yaml`
- `scripts/team/usage.mjs`
- `scripts/team-route.mjs`
- `scripts/team/cockpit.mjs`
- `scripts/test-team-route.mjs`: seven new tests (caps, rolling window, dry run, kill switch, unknown agent; Usage.md, Dashboard, Inbox reconcile, reading kinds, status text and JSON; check and ledger validation; ten dispatchers at once; run refusals, ids, retries and the kill switch under the lock; official readings, estimated rows, the 7-day boundary, the Inbox wording and whole numbers; the status, the Inbox list and reconcile turning stale at the same moment, and a retry whose stored id no event can hold), and the start barrier in the slot test.
- `Reference/Cloud device.md`
- `handoffs/CAPS-1-report.md`

Mutation checks, run by hand and then reverted (the code was restored and checked with grep):
- Without the Dashboard filter, the Usage/Dashboard test fails.
- Counting only rows stamped up to the current time fails the cap test (the clock-goes-back step).
- Without the dispatch lock, the ten-dispatchers test failed 3 runs of 3 (it passed 3 of 3 with the lock).
- Without the slot lock, the slot test failed 5 runs of 5 after the change (1 of 3 before it).
- Fix round 1: each of ten fixes undone one at a time (run refusal, redaction check, retry dedupe, kill switch under the lock, official reading, the 7-day boundary, estimated rows, the Inbox forecast, the class count, whole task counts) made the dispatch-cap tests fail (`# fail 1` each); the files were restored and compared byte for byte.
- Fix round 2: the same for seven undone fixes (the retry window, the correlation check in the command and in claimDispatch, staleness from the official reading, the stale reason's time, weekly staleness, the 0 to 1 share). The staleness one at first passed, because the test checked only the reason's text; the test now adds a fresh estimate after an old official reading, and the undone fix fails it.
- Fix round 3: the same for seven undone fixes (the old reconcile line; the status's boundary back to `>`; no check in `usage fix`; no check on reuse; reconcile with the official reading but the 24-hour rule; reconcile with the weekly rule but any reading; reconcileDue back to `>`): each made the new test fail (`# fail 1`), and the files were restored and compared with cmp.
- Fix round 4: the same for three undone fixes (no id rule in `usage fix`; the note cut before the redaction; no fix check in the ledger's row check, which the test now reaches through `check` on a stored fix): `# fail 1` each, files restored and compared with cmp.
- Fix round 5: checking the row before the redaction, and checking it after one pass only, each made the test fail (`# fail 1`; the one-pass undo at first passed until the test gained the two-pass note), and the three round-4 undos still fail it; files restored and compared with cmp.
- Fix round 6: four undos, one at a time: the old four-pass loop; no value rule; no id rule for the task id; a row that does not settle stored instead of refused. Each made the test fail (`# fail 1`), the test passes with the fixes, and it fails on c18e237's `usage.mjs`; files restored and compared with cmp.

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

```text
# tests 54
# pass 54
# fail 0
ok   registry: 12 workers, 8 steps
ok   quotas: 35 meters, 20 task classes, 3 dispatch caps
ok   policy: prefixes and limits name known workers
ok   golden.yaml: 0 slice(s)
ok   pilot.yaml: 2 slice(s)
ok   pilot_gpu.yaml: 0 slice(s)
ok   ledger: 183 rows
ok   experience store: 7 entries, 1 verified
```

`node scripts/team-route.mjs check-doc "Reference/Cloud device.md"` fails only on the two links to Reference/Re-auth.md, which DOCS-1 adds; the new section's links and commands pass.

Lessons: a test that starts several processes to race a lock can pass without the lock, because the processes start too far apart; have each load its code and then wait for one shared moment, and run the test once with the lock removed.

Status: done
Worker: claude-code-cloud
Branch: claude/dispatch-caps
Commit: integrator
Untested: the kill switch set while a dispatcher waits for the lock is tested with a 2-second wait, so a slow start would take the first check instead (the direct call to claimDispatch tests the second check every time) (next owner: Codex, the reviewer). The lock holds within one checkout: two containers each with their own clone count separately until their ledgers are joined (next owner: the integrator). The cloud desk task does not run `dispatch` yet; its prompt gets the step once this slice is joined (next owner: the integrator). Whether 3 jobs a day and 2 a session suit the owner, and what Dots, Duet and the Gemini Agent really allow, are ASSUMPTIONS until the owner's first weekly readings (next owner: the owner). Jobs the owner hands over directly, and Duet's and the Gemini Agent's own Desk checks, are not counted, by design (next owner: Codex, the reviewer).
