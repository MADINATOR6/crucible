# Colab jobs

Heavy work on files you name: free on the cloud computer when it is small, on a rented Google graphics card (Colab) when it is big. The plan gives about 200 compute units a month.

## What it does today

| Job | You give | You get | Take the free run when |
| --- | --- | --- | --- |
| `captions` | One video or sound recording | `captions.srt`, `transcript.txt`, `words.json` (the time of every word) | The speech is clear and the recording is short |
| `upscale` | Up to 50 pictures, or one short video | The same, 2 times larger and sharper (4 times: `--scale 4` in the job's `args`) | A few small pictures. A video needs Colab |
| Blender | A `.blend` | Rendered frames | Its own route: [cloud.md](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/blender/cloud.md) |

`node scripts/team-route.mjs colab jobs` prints this menu. Not for ordinary coding, and not for anything in the table's place that a normal tool does faster.

## How to run one

Any agent runs the commands. The owner says which file, and says yes to a cost.

1. **Make it:** `node scripts/team-route.mjs colab make captions talk.mp4`. It copies the file into `media-out/colab/<id>/` (gitignored) under a neutral name and prints two ways to go on. For captions only the sound goes in, never the picture.
2. **Free:** run the `free.yaml` it names. No Colab, no approval.
3. **Paid:** it prints the most it can cost and an approval link. The owner opens the link and commits the file: that is the yes, for this job and this number of units. `--minutes n` changes the limit (60 minutes unless you say otherwise).
4. **Run:** `node scripts/team-route.mjs colab run media-out/colab/<id>/gpu.yaml`. The results land in the job's `out/`, and the answer shows the units used.

## What it costs

- A T4 card uses 1.32 units an hour, an L4 2.73 (measured on 6 Dec 2026). So one unit is 60 ÷ 1.32 ≈ 45 minutes on a T4, and 198 units are 198 ÷ 1.32 = 150 hours.
- Measured on 23 Dec 2026, the first real run: captions for a 13-second recording on a T4 took 127 seconds from opening the machine to closing it and used 0.05 units (balance 198.40 to 198.37). 22 seconds of it were the job itself; the rest was starting up. How long a long recording or an upscale takes is UNKNOWN until one has run.
- A job stops when it is done, and only the time used is charged.
- The cap counts all runs of the job together. Five minutes of it are kept for the last download and the stop.

## What stops it

- No approval, an approval without a cap, or a job changed after the approval: nothing starts.
- The cap or the balance used up, an accelerator without a measured price, Colab signed out, or the kill switch: nothing starts, and a kill (`node scripts/team-route.mjs kill stop`) also ends a running job.
- A run that ended before it had stopped its session leaves `session.json` in the job's folder. The next run stops that session and counts all the time since it was opened, so run the job again soon; when it cannot be sure of the stop, it opens no other.
- A job goes on from a checkpoint only where it was made. One that ran partly on this computer does not go on with Colab: move its checkpoint folder away to start over there.

## What may go in

The file goes to a Google machine that is deleted afterwards. So: no course files, no patients, no private workbook, and nobody's voice or face without their yes. A file in a private folder is refused, but the tool cannot know what is in the others: that check is yours.

## A new job

A script in `colab/jobs/` that takes `--input`, `--checkpoint-dir`, `--checkpoint-every`, `--out` and `--fail-at-step`, exits 75 when it stops early and writes `result.json`; then an entry in `colab/jobs/catalog.json` with exact package versions. It is reviewed like all code.
