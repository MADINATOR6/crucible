## Result

1. Since the owner signed Colab in (Mon 21 Dec 2026, 03:37Z), `node scripts/team-route.mjs colab run <job>` with runtime `auto`, the default, would start a Colab runtime for a GPU job although the registry's Colab launch route says `blocked`. `runJob` in `scripts/team/colab.mjs` checked the sign-in and the meter but never the registry line that `route()` obeys, so the router said "Colab is blocked" while the job runner would have spent units. `runJob` now asks `route()` for the compute decision after its sign-in check and uses Colab only when the route answers `colab`. A blocked line (or a recorded sign-out, or a meter at its stop) sends a job that allows it to the CPU with the route's reason, and a job that asks for Colab or allows no CPU fallback waits. `colab run` is the only caller of `runJob`; the watcher and the desk task start no Colab jobs.
2. `usage poll colab` (`pollColab` in `scripts/team/usage.mjs`) asked a bare `colab` on PATH (`COLAB_BIN`), while the jobs use `COLAB_CLI` and the CLI's own folder, so the poll said "not signed in" with the CLI signed in (worked around at 03:37Z by setting `COLAB_BIN` by hand). It now reads `COLAB_CLI` and the same default path. A `ponytail:` comment names the second copy of that path and the upgrade: one constant in `core.mjs` once CAPS-1's edit of `usage.mjs`'s import line has merged. This slice leaves that line and `scripts/team-route.mjs` alone because CAPS-1 changes both.

INTENT: a signed-in Colab CLI no longer spends units while the registry blocks Colab. This changes behaviour on purpose: before, `auto` used Colab whenever the CLI was signed in and the meter had room.

TWINS: the compute decision now has one source, `route()`, for both routing and the job runner (the runner still checks the live sign-in and the meter itself, as before); the Colab CLI's default path stands in `colab.mjs` (`COLAB`) and in `usage.mjs` (`pollColab`), kept equal by hand until it moves to `core.mjs`.

## Evidence

- `scripts/team/colab.mjs`: `runJob` asks `route()` before it uses Colab.
- `scripts/team/usage.mjs`: `pollColab` reads `COLAB_CLI` and the jobs' default path.
- `scripts/test-team-route.mjs`: one new test, "colab: a signed-in CLI never starts a runtime while the registry blocks Colab, and the usage poll asks the jobs' CLI". A stand-in Colab CLI is signed in and logs every command. A GPU job that allows the CPU runs locally with a reason that starts "Colab is blocked", a job that asks for Colab waits, only `usage` reaches the CLI (never `new`, which starts a runtime), and the usage poll reads the stand-in.
- `handoffs/COLAB-GUARD-1-report.md`

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

```text
# tests 47
# pass 47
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

The new test alone on the old code (the integration branch at ce01eea with this test file): 1 test, 0 pass, 1 fail. The first `colab run` exited 1 because the job tried Colab.

Status: done
Worker: claude-code-cloud
Branch: claude/colab-guard
Commit: integrator
Untested: a real Colab runtime, since no job has run on Colab yet and a GPU job is a paid action that waits for the owner's yes and a unit cap (next owner: the owner, then Claude); the default CLI path in a fresh container, since the suite always sets `COLAB_CLI` (next owner: Claude, at the next fresh container); opening Colab, which needs a reviewed registry change the owner approves and is not part of this slice (next owner: the owner).
