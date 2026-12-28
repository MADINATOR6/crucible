## Result

COLAB-USE-1 of PRACTICAL-10, on the owner's "find a way for Colab to be useful and can be used; make suggestions and implement them" (Wed 23 Dec 2026). It stands on GUARD-FIXES-1 (`1272362`), which has to merge first.

What is new for the owner: `node scripts/team-route.mjs colab jobs` shows a menu, `colab make captions talk.mp4` prepares a job, and it prints a free command for this computer and, for Colab, the most it can cost with an approval link. Guide: `Reference/Colab jobs.md`.

1. Two jobs (`colab/jobs/captions.py`, `colab/jobs/upscale.py`): captions, transcript and word times from a recording; pictures or one short video made larger. Both write checkpoints and go on from them. Model files are pinned by commit or SHA-256.
2. The runner (`scripts/team/colab.mjs`) carries files to the Colab machine and all results back, in parts checked by SHA-256 (`colab/vm.py`). Before, only `result.json` and one checkpoint file came back, and one call of the CLI had to last as long as the job; that CLI drops a call that prints nothing for 30 seconds. Now the job runs there on its own and is looked at every 20 seconds.
3. The approval: it now holds a unit cap (`maxUnits`) and a hash of the script, helper, settings, files and packages. An approval without them opens nothing. The cap counts all runs of the job, sets how long a session may last, and keeps five minutes for the last download and the stop. The balance must cover the session. A live rate above the table shortens it.
4. An accelerator without a measured price is not used (T4 and L4 have one, measured on 6 Dec 2026).
5. One run of a job at a time, and a run that ended before it had stopped its session leaves a note (`session.json`): the next run stops that session and counts all the time since it was opened, or opens no other.
6. The kill switch in stop mode ends a running attempt, on Colab and here; before, it only stopped the next one.
7. A job here runs with the Colab login hidden and without the other variables of this machine; its packages live in a private environment.
8. The Inbox shows a waiting job with its approval link. File names stay in the gitignored job folder: the copies are called 01, 02 and so on, because events and approvals are public.
9. The registry's Colab line goes from "blocked" (written before the CLI was signed in) to "untested". The off switch stays the owner's approval of each job.

Fix round 1 (Codex's review 1, handoffs/COLAB-USE-1-review-1.md on the integration branch: 10 High, all fixed; the new tests fail on the reviewed code):

1. Only the approved files and the checkpoint the job itself wrote go up. A file laid beside an input stays here; one laid in the checkpoint folder stops the attempt.
2. What goes up is a copy, checked against the approval after copying, so a change in between stops the attempt.
3. When the sound cannot be taken out of a recording, no job is made; before, the recording itself went in.
4. A session left by a dead run is stopped and counted by the next run, so the cap holds. Nobody deletes a note by hand.
5. A job id that the ledger would hide (it reads like a phone number) is refused, since its units could not be counted.
6. A start that failed without a clear no counts its time.
7. After the reserve no call is made, and the kill switch is read before each call. Out of time is final: it is not tried again.
8. A cap changed during the last look stops the session.
9. An archive that holds a link is refused.
10. The checkpoint and result folders must be two folders of their own in the job's folder.

Fix round 2 (Codex's review 2, handoffs/COLAB-USE-1-review-2.md: five High, all fixed; each defect put back makes a test fail):

1. Only a checkpoint this job fetched from Colab goes up again. A run on this computer no longer vouches for what lies in the folder, and neither does another job's list.
2. The helper that packs and unpacks runs from the copy that was checked, not from the file in the repository.
3. A dead run's session is counted from the moment it was asked for until it is certainly gone. A server count of no active sessions settles a start nobody saw answered only an hour later. The machine now ends itself within the time the cap buys.
4. The note of an open session names its job; another job in the same folder neither settles nor removes it.
5. The approval covers every line of the job's file, so also the number of tries.

Fix round 3 (Codex's review 3, handoffs/COLAB-USE-1-review-3.md, on the owner's yes past the cap: 2 Medium, both fixed):

1. The job's time limit and the machine's own release are moments on the clock, so the time spent on uploading and starting counts too; before, both counted from the job's start and could end that much later.
2. A call that gets less than its usual time gets a whole number of milliseconds. Node refused a fraction, so with little left of the cap the session opened and the attempt failed.

Codex approved this at `c32fb7f` (handoffs/COLAB-USE-1-review-4.md). After that only two things changed: GUARD-FIXES-1's approved end state is joined in, and a run record that had slipped into this branch is taken out (a rehearsal of the merge gate refused it).

INTENT: a job that ran partly on this computer stops before it opens a Colab session, until its checkpoint folder is moved away; before, that checkpoint went up. The off-switch test now checks both. An approval in the old form (without `maxUnits` and `spec`) no longer opens Colab. `maxAttempts` 0 is refused; it used to mean 4. High-memory jobs do not run on Colab until somebody has measured their price.

TWINS: `git grep "colab', 'run'"` and `git grep COLAB_CLI` find no other caller that opens a session but `scripts/blender-cloud.ps1`, which has its own cap and is not changed. The hidden login is the one function in `scripts/team/core.mjs`.

Known limits: nobody stops the session of a dead run until the job is run again; whether the machine's own release works on Colab is not tested. A stop that hangs, or a server that charges more than its own `usage` says, can take a job slightly past its cap (the calls after the limit are cut short; two tries to stop may take six minutes, 0.13 units on a T4). The note, the lock and the list of checkpoint files are files of one container, and an agent that means to cheat could edit them. The packages of the packages are not pinned.

## Evidence

- `scripts/test-team-route.mjs`: six new tests; the Colab stand-in now really runs `colab/vm.py`.
- `scripts/team/colab.mjs`, `scripts/team/cockpit.mjs`, `scripts/team-route.mjs`, `colab/vm.py`, `colab/jobs/captions.py`, `colab/jobs/upscale.py`, `colab/jobs/catalog.json`
- `Reference/Colab jobs.md`, `Reference/quotas.yaml`, `Reference/Agent_Registry.yaml`

Real runs in this container, through `colab make` and `colab run` with the free file: a public 13-second recording gave three captions with the right words (9 s); a 200 x 130 picture came back at 2 times its size (20 s). Run by hand: both scripts stopped on purpose (exit 75) and went on from the checkpoint; a 16-frame video came back at 320 x 180 with its 16 frames and its sound. The two graphics-card libraries of the captions job were installed and found by name; there is no graphics card here to use them.

## Checks

Command: `node --test --test-timeout=240000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

After fix round 2 the suite ran in two halves at the same time (`--test-name-pattern "^colab:"` and `--test-skip-pattern "^colab:"`); in one go it passed 88 of 88 after round 1.

```text
# tests 27
# pass 27
# fail 0
# tests 61
# pass 61
# fail 0
ok   experience store: 9 entries, 1 verified
```

Status: done
Worker: claude-code-cloud
Branch: claude/colab-use
Commit: integrator
Untested: a real Colab machine, so also the speed on a T4, the real transfer of files and the release of the machine 15 minutes after a job (next owner: the owner, with a yes to one capped run, then Claude runs it).
