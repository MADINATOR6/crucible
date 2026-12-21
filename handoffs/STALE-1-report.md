## Result

The two registry lines the owner named as stale on Mon 21 Dec 2026 are corrected, and the router now reads the first one.

1. The CPU backup (`computeBackends.local_cpu` in `Reference/Agent_Registry.yaml`) was "untested", with the evidence "PILOT Test B (pending)", although TEST-B had run on it. Its launch route is now `verified`, dated 2026-12-20, with TEST-B's three events as evidence: the run on the CPU because Colab was not signed in (`20261220T152212Z-f1397e3e`, correlation `cor-e4266010c6bb`), the lost runtime and the resume from the checkpoint (`20261220T152212Z-c0b27761`, a heartbeat that gives no step numbers), and the job's last event, which records the disconnect at step 120, the resume from step 100, an identical result and the pass (`20261220T154023Z-000001-9c845409`).
2. Dots' blocker said every job Claude sends waits "until the owner replies once with the standing rule". The owner did reply to job 5, and Dots did the job. The line now says what the Gmail thread shows: the owner's one reply (13:32:48Z) approved job 5 and gave no rule for later jobs (it does not say "from now on", as the standing rule in `Reference/Cloud device.md` does), so whether Dots asks the owner again on the next job Claude sends stays unknown until that job. The launch route's evidence now gives the thread's four times.

The compute route in `scripts/team/route.mjs` never read the CPU backup's line: it fell through to `local_cpu` whatever the line said. It now reads it, returns `backendProven`, and names the backup in its reason as "local_cpu verified 2026-12-20", or as "local_cpu unproven (...)" when the line is untested or older than its `verifyEveryDays`. The route still sends the job to the CPU in both cases: only the report changes, not the choice.

While reading that branch Claude found that the route took only `gpu` and `highmem` as Colab classes, while a job spec says `high-memory` (`validateJob` in `scripts/team/colab.mjs`), so a large-memory job was answered as a CPU job. The route now takes `high-memory` too and keeps `highmem` as the older spelling (second commit, with an assertion that fails without it).

Fix round 1 answers Codex's review of `4fa8ca3` (`handoffs/STALE-1-review.md` on the integration branch, REQUEST_CHANGES, two findings), both taken:

1. The CPU backup's evidence credited the 400 steps to the last TEST-B event, which records the disconnect at step 120, the resume from step 100, an identical result and the pass, but not the 400 steps. The line now credits each fact to its source: the event for the pass, the gitignored result file for the 400 steps.
2. The Dots line said the owner's reply "was not the standing rule" without evidence the report gave. The Evidence section below now describes the reply, and the line says only what that shows: it gave no rule for later jobs.

Codex's Untested note also found that the cockpit's table of compute backends showed the raw status without checking its freshness, so a verified backup older than its `verifyEveryDays` would still read as verified. `scripts/team/cockpit.mjs` now adds a Freshness column read by the same `staleness` rule as the workers' table, and the TEST-B test checks both a fresh and an untested backup in the rendered `Cockpit/Registry.md` (the assertion fails without the change).

Fix round 2 answers Codex's second review of `67022ba` (`handoffs/STALE-1-review-2.md`, REQUEST_CHANGES, one finding, taken): the step numbers 120 and 100 were credited to the heartbeat `c0b27761`, which gives none; they are now credited to the last event `9c845409`, which records them, in the registry line and in this report. The third review this needs is past the two-cycle cap in AGENTS.md, Caps: the gate merges nothing without a different maker's APPROVE, and the change is two sentences of evidence.

## Evidence

- Gmail thread "Re: AI Team Desk: job 5", read on Mon 21 Dec 2026: Claude's mail 13:01:32Z, Dots' question 13:02:50Z, the owner's approval 13:32:48Z, Dots' mail 13:34:10Z that it added and checked the Desk line "2026-12-21 00:33:33 AEDT, job 5 started by email". The owner's reply is one line: it approves job 5 and asks Dots to work with the other AIs, and it holds no "from now on" and no rule for later jobs. Dots' address is not written here.
- TEST-B's result file in this container (`media-out/colab/TEST-B/out/result.json`, gitignored): device cpu, steps 400, resumed_from_step 100, checkpoints_written 6.
- The new test in `scripts/test-team-route.mjs` ("registry: TEST-B verified the CPU backup ...") fails with either half of the fix removed: with the old `route.mjs` and the new registry, and with the new `route.mjs` and the old registry (each 0 passed, 1 failed).

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs`

```text
# tests 41
# pass 41
# fail 0
```

Command: `node scripts/team-route.mjs route --kind compute --compute gpu` (the reason line)

```text
"backendProven": true,
"reason": "Colab is blocked (installed in the cloud container 2026-12-20; sign-in needs the owner (OAuth code typed into the CLI); Linux and macOS only); the chain falls through to local_cpu verified 2026-12-20",
```

Command: `node scripts/team-route.mjs check`

```text
exit 0
```

Status: done
Worker: claude-code-cloud
Branch: claude/stale-records
Commit: integrator
Untested: whether Dots asks the owner again on the next job Claude sends, which only that job shows (next owner: the owner, who can send Dots the standing rule in Reference/Cloud device.md).
