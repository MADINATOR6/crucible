## Result

AUTH-1 of PILOT-C: a sign-in check before every run, so a missing sign-in queues the work instead of failing it.

- `scripts/team/signin.mjs` (new): one probe per CLI agent (`codex login status`, `agy login --status`, Colab's `colab usage` through `colabAvailable()`), each answering ok, missing or unknown. Only an answer that changes this container's record becomes an `auth` event (worker, container as a 12-character hash of the host name, state, the steps' anchor). A record older than 24 hours no longer counts. The CLIs' output is never stored.
- Run hook (`scripts/team-route.mjs run`): after the quota preflight and before the usage poll, it asks the agent's probe. Missing: a `queued` job event with `needs: reauth`, `{ started: false, action: 'reauth' }`, exit 4 (the existing "queued" code, so the AGENTS.md exit-code list holds). The agent's command never starts.
- `signin [--worker w]`: asks every probe, records changes, exits 4 when one is missing.
- `route`: a step candidate whose record in this container says missing is skipped with the reason, so the step's next candidate takes the work; the compute route sends a GPU job to the CPU backup when Colab's record says missing (after the registry's own block check).
- `colab run`: records Colab's answer before the fallback, so a GPU job that runs on the CPU because Colab is not signed in leaves "re-auth needed: colab" in the Inbox.
- Cockpit Inbox: one line per agent and container whose newest record says missing, with the jobs that wait and a link to `Reference/Re-auth.md#<agent>` (the DOCS-1 slice writes that file).
- `Reference/Cloud device.md`: a "Sign-in check" section that describes the above.

The real CLIs' answers when signed out were read once by hand before writing the probes, in throwaway homes: `codex login status` printed "Not logged in" with exit 1, and `agy login --status` printed "Error: not signed in; run 'agy login' to sign in" with exit 1. Both match the probe's not-signed-in pattern.

TWINS: none (a new check, not a defect fix).

## Evidence

- `scripts/team/signin.mjs`
- `scripts/team-route.mjs`
- `scripts/team/route.mjs`
- `scripts/team/cockpit.mjs`
- `scripts/team/colab.mjs`
- `scripts/test-team-route.mjs`: two new tests, and a stand-in `codex` (signed in) for the whole suite through `CODEX_BIN`, so the hook tests never ask the machine's own Codex.
- `Reference/Cloud device.md`
- `handoffs/AUTH-1-report.md`

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

```text
# tests 43
# pass 43
# fail 0
ok   registry: 12 workers, 8 steps
ok   quotas: 35 meters, 20 task classes
ok   policy: prefixes and limits name known workers
ok   golden.yaml: 0 slice(s)
ok   pilot.yaml: 2 slice(s)
ok   pilot_gpu.yaml: 0 slice(s)
ok   ledger: 183 rows
ok   experience store: 7 entries, 1 verified
```

The new tests: "sign-in: a missing sign-in queues the run without failing it, shows once in the Inbox, and route skips the agent here until it is back" (the agent's command never starts; one record for two runs; the reviewer route moves off codex-cli; the Inbox line with both waiting jobs; another container's record changes nothing here; signing in again clears it and the next run starts and adds no record; a record past 24 hours counts as unknown) and "sign-in: a GPU job runs on the CPU while Colab is not signed in, and the Inbox and the compute route say re-auth needed: colab" (through `colab run` with a stand-in Colab CLI that prints a Google sign-in address).

Status: done
Worker: claude-code-cloud
Branch: claude/signin-preflight
Commit: integrator
Untested: a sign-in that expires during a run (the run then fails, as before), the PC side (ccx's launcher, not this hook, starts agents there), and a real signed-out Codex or agy inside a run (tests use stand-ins; the real outputs were read once by hand) (next owner: Codex, the reviewer)
