## Result

1. Since the owner signed Colab in (Mon 21 Dec 2026, 03:37Z), `node scripts/team-route.mjs colab run <job>` with runtime `auto`, the default, would start a Colab runtime for a GPU job although the registry's Colab launch route says `blocked`. `runJob` in `scripts/team/colab.mjs` checked the sign-in and the meter but never the registry line that `route()` obeys, so the router said "Colab is blocked" while the job runner would have spent units. `runJob` now asks one check, `colabRefusal` (the preflight, then `route()`, which reads the registry line, the Colab sign-in and the meters), and uses Colab only when the route answers `colab`. A refused job that allows it moves to the CPU with the reason, and a job that asks for Colab outright or allows no CPU fallback waits. `colab run` is the only caller of `runJob`; the watcher and the desk task start no Colab jobs.
2. Codex's review (cycle 1, REQUEST_CHANGES) found that the check ran once, before the attempt loop, so a retry after a failed allocation or a lost runtime opened a new Colab session although the registry, the kill switch or a meter had changed meanwhile. Reproduced on d43805a: in each of the three cases the job asked the CLI for three sessions (`usage`, `new`, `new`, `new`). Now every Colab retry asks `colabRefusal` again: refused, the job resumes on the CPU from its checkpoint like a job refused at the start, or waits. The kill switch is checked before every attempt, drain included, because an attempt is a new run; a kill makes the job wait with its checkpoint and never moves it to the CPU. An attempt already running is not interrupted: a `ponytail:` comment names that limit and the upgrade.
3. `usage poll colab` (`pollColab` in `scripts/team/usage.mjs`) asked a bare `colab` on PATH (`COLAB_BIN`), while the jobs use `COLAB_CLI` and the CLI's own folder, so the poll said "not signed in" with the CLI signed in (worked around at 03:37Z by setting `COLAB_BIN` by hand). It now reads `COLAB_CLI` and the same default path. A `ponytail:` comment names the second copy of that path and the upgrade: one constant in `core.mjs` once CAPS-1's edit of `usage.mjs`'s import line has merged. This slice leaves that line and `scripts/team-route.mjs` alone because CAPS-1 changes both.
4. The header of `colab.mjs` said each attempt reads compute units before and after; no attempt does. It now says each attempt logs its runtime, and that `usage poll colab` reads the units.

INTENT: a signed-in Colab CLI no longer spends units while the registry blocks Colab, and a block, a full meter or the kill switch set while a job runs stops its next Colab session. This changes behaviour on purpose: before, `auto` used Colab whenever the CLI was signed in and the meter had room at the start, and retries never asked again; the kill switch was read once, at the start of a job.

TWINS: the compute decision has one source, `route()`, for routing and for the job runner, asked through `colabRefusal` at the start and before every Colab retry (the runner still checks the live sign-in itself at the start, as before). The kill switch has two readers for jobs: `runJob` at its start (unchanged) and before every attempt (new); agent runs read it in the run hook, unchanged. The Colab CLI's default path stands in `colab.mjs` (`COLAB`) and in `usage.mjs` (`pollColab`), kept equal by hand until it moves to `core.mjs`.

## Evidence

- `scripts/team/colab.mjs`: `colabRefusal`; `runJob` asks it at the start and before every Colab retry, and reads the kill switch before every attempt; the return value carries `reason` for a job that did not finish.
- `scripts/team/usage.mjs`: `pollColab` reads `COLAB_CLI` and the jobs' default path.
- `scripts/test-team-route.mjs`: a helper `colabStage` (a job folder and a stand-in Colab CLI that is signed in, logs every command, and fails `new` as a busy accelerator does) and four tests:
  - "colab: a signed-in CLI never starts a runtime while the registry blocks Colab, and the usage poll asks the jobs' CLI": a GPU job that allows the CPU runs locally with a reason that starts "Colab is blocked"; a job that asks for Colab waits although it allows the CPU; only `usage` reaches the CLI; the poll asks the stand-in exactly once and never a decoy `colab` on PATH or in `COLAB_BIN`, and records 0.8% used (the decoy's balance would give 97.5%).
  - "colab: the registry blocking Colab while a job runs stops its next session; the job resumes on the CPU".
  - "colab: the kill switch set while a job runs stops its next attempt, in drain mode too; the job waits instead of moving to the CPU".
  - "colab: the Colab meter reaching its stop while a job runs stops its next session; a job that asked for Colab waits".
- `handoffs/COLAB-GUARD-1-report.md`

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

```text
# tests 50
# pass 50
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

The four Colab tests on the previous slice commit d43805a (that commit's code with this test file): 4 tests, 1 pass, 3 fail; the three retry tests each logged `["usage","new","new","new"]`, three Colab sessions after the change. With the poll's old lookup (`COLAB_BIN || 'colab'`) put back on top of that copy, the first test fails at "the poll asked the stand-in once". On the integration branch at ce01eea all four fail (4 tests, 0 pass); the first fails at its first `colab run`, which exited 1 because the job tried Colab.

Status: done
Worker: claude-code-cloud
Branch: claude/colab-guard
Commit: integrator
Untested: a real Colab runtime, since no job has run on Colab yet and a GPU job is a paid action that waits for the owner's yes and a unit cap (next owner: the owner, then Claude); the kill switch during an attempt that is already running, which this slice does not interrupt (next owner: Claude, in the upgrade the `ponytail:` comment names); the default CLI path in a fresh container, since the suite always sets `COLAB_CLI` (next owner: Claude, at the next fresh container); opening Colab, which needs a reviewed registry change the owner approves and is not part of this slice (next owner: the owner).
