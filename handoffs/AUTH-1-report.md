## Result

AUTH-1 of PILOT-C: a sign-in check before every run, so a missing sign-in queues the work instead of failing it.

- `scripts/team/signin.mjs` (new): one probe per CLI agent (`codex login status`, `agy login --status`, Colab's `colab usage` through `colabAvailable()`), each answering ok, missing or error (Colab: ok, missing or unknown, where unknown is a reason other than the sign-in and is not recorded). Only an answer that changes this container's record becomes an `auth` event (worker, container as a 12-character hash of the host name, state, the steps' anchor). A record older than 24 hours no longer counts. The CLIs' output is never stored.
- Run hook (`scripts/team-route.mjs run`): after the quota preflight and before the usage poll, and again before each retry, it asks the agent's probe; only ok starts the agent. Missing or error: a `queued` job event with `needs: reauth`, the worker and the container, `{ started: false, action: 'reauth' }` (outcome `reauth` before a retry), exit 4 (the existing "queued" code, so the AGENTS.md exit-code list holds). The agent's command never starts, and the job is never marked failed for it.
- `signin [--worker w]`: asks every probe, records changes, exits 4 when one is not signed in or Codex's or Antigravity's check gives no usable answer (Colab's answers that are not about the sign-in are unknown: not recorded, and no exit 4).
- `route`: a step candidate whose record in this container says missing or error is skipped with the reason, so the step's next candidate takes the work; the compute route sends a GPU job to the CPU backup when Colab's record says missing (after the registry's own block check).
- `colab run`: records Colab's answer before the fallback, so a GPU job that runs on the CPU because Colab is not signed in leaves "re-auth needed: colab" in the Inbox; a job that waits instead (GPU-only, or Colab asked for) is queued with `needs: reauth`, worker colab and the container, so the Inbox lists it as waiting.
- Cockpit Inbox: one line per agent and container whose newest record (by time) says missing ("re-auth needed") or error ("sign-in check failed", with the reason), with the jobs that wait in that container and a link to `Reference/Re-auth.md#<agent>` (the DOCS-1 slice writes that file).
- `Reference/Cloud device.md`: a "Sign-in check" section that describes the above.

The real CLIs' answers when signed out were read once by hand before writing the probes, in throwaway homes: `codex login status` printed "Not logged in" with exit 1, and `agy login --status` printed "Error: not signed in; run 'agy login' to sign in" with exit 1. Both match the probe's not-signed-in pattern.

Fix round 1 (Codex's review 1, handoffs/AUTH-1-review.md on the integration branch; all six findings reproduced or read in the code first):

1. An unclear answer let the run start: probes now answer ok, missing or error, and only ok starts the agent; error queues the job like missing and shows "sign-in check failed" in the Inbox, and route skips it.
2. No check before a retry: the run hook asks again before every retry; a sign-in lost during the wait queues the job (outcome `reauth`, exit 4), and no failed event is written.
3. Waiting jobs matched by worker alone: the queued event carries the container, and the Inbox matches worker and container.
4. Colab's waiting jobs had no worker or `needs`: both queue sites now carry `needs: reauth`, worker colab and the container.
5. The test froze the clock, so two records from separate processes had the same time and their random ids decided the order: the test moves the clock before signing in again, and the sign-in tests run with an empty home so no machine's Codex records are read. (Round 1 also added a time comparison to signinState and the Inbox; round 2 removed it, because readEvents already orders events by time.)
6. Exit 0 beat a sign-out message: the sign-out pattern is checked first, Codex's signed-in pattern is anchored at a line start, and both CLIs' answers are tested (the real signed-out texts, and exit 0 with them).

Fix round 2 (Codex's review 2, handoffs/AUTH-1-review-2.md on the integration branch; all three findings held):

1. Antigravity had no signed-in pattern, so exit 0 with an empty or unrelated answer read as signed in: it now needs `Signed in as` (its real answer, read once by hand with the account hidden), and "signed out" counts as a sign-out for both CLIs.
2. The retry's sign-in check ran after the kill switch, approval and handoff checks, so a change during its 30 seconds could go unseen: those checks now run again after it, as the last checks before the start.
3. The time comparison was untested because it was redundant (readEvents sorts events by time): it is removed, and a test pins the time order for signinState and the Inbox; that test fails when readEvents' sort is removed.

Fix round 3 (the same wrong claims Codex's review 3 of DOCS-1 found in Reference/Re-auth.md, handoffs/DOCS-1-review-3.md on the integration branch; help text, comments and docs only, no change in behaviour):

1. `signin` does not exit 4 for Colab's answers that are not about the sign-in (they are unknown, scripts/team/signin.mjs colabAnswer): the help line, Reference/Cloud device.md and this report now say so.
2. Route skips an agent only while its record is less than 24 hours old (signinState): the comments at the top of scripts/team/signin.mjs and in the run hook now say so; Reference/Cloud device.md already did.

INTENT: only a signed-in answer starts an agent: a check with no usable answer now queues the run instead of letting it start (Codex review 1, finding 1).

TWINS: a missing signed-in pattern for both CLIs (Codex had one, Antigravity now too); the guards before a first start and before a retry (both now run after the sign-in check); matching by worker alone in the Inbox's waiting list and in the queued event (both now carry and match the container); the two Colab queue sites (both now carry needs reauth); one probe function for Codex and Antigravity (the order fixed once, in ask()). The time order is one rule, in readEvents, which signinState, the Inbox and route all read through. Fix round 3's two wrong claims stood in DOCS-1's Reference/Re-auth.md (Gemini's fix round 3) and here: the help line, two comments, Reference/Cloud device.md and this report.

## Evidence

- `scripts/team/signin.mjs`
- `scripts/team-route.mjs`
- `scripts/team/route.mjs`
- `scripts/team/cockpit.mjs`
- `scripts/team/colab.mjs`
- `scripts/test-team-route.mjs`: five sign-in tests; stand-ins for the whole suite, a signed-in `codex` through `CODEX_BIN` and a signed-in `agy` with an empty usage answer through `AGY_BIN`, so no test asks the machine's own CLIs; the slow agy stand-in answers its sign-in check at once, so its shell line still runs during the usage poll; an empty home for the sign-in runs; stand-in CLIs that print any text.
- `Reference/Cloud device.md`
- `handoffs/AUTH-1-report.md`

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

```text
# tests 46
# pass 46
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

The new tests: "sign-in: a missing sign-in queues the run without failing it, shows once in the Inbox, and route skips the agent here until it is back" (the agent's command never starts; one record for two runs; the reviewer route moves off codex-cli; the Inbox line with both waiting jobs; another container's record changes nothing here; signing in again clears it and the next run starts and adds no record; a record past 24 hours counts as unknown) and "sign-in: a GPU job runs on the CPU while Colab is not signed in, and the Inbox and the compute route say re-auth needed: colab" (through `colab run` with a stand-in Colab CLI that prints a Google sign-in address; a GPU-only job waits and is listed). Fix round 1 added "sign-in: a sign-out message wins over exit 0, and a check with no usable answer queues the run instead of starting it" (both CLIs' real signed-out texts with exit 1 and exit 0, a signed-in answer, an unknown answer, a missing CLI; a run with the CLI missing waits, shows "sign-in check failed" in the Inbox and moves the route) and "sign-in: a retry asks again, and a sign-in lost during the wait queues the job instead of failing it" (a 503 earns a retry, the second attempt never starts, no failed event). Against the code before fix round 1, all four sign-in tests fail. Fix round 2 added agy's answers (empty, "Signed out", an unrelated notice, all with exit 0) to the third test, the kill switch set during a retry's sign-in check to the fourth (the retry never starts), and "sign-in: the newest record by its time wins, whatever order the files sort in" (two records in one second whose file names sort the other way; it fails when readEvents' time sort is removed). Against the code before fix round 2, the third and fourth fail.

Status: done
Worker: claude-code-cloud
Branch: claude/signin-preflight
Commit: integrator
Untested: a sign-in that expires during a run (the run then fails, as before), a CLI that hangs for the 30-second limit (only a missing CLI is tested; the hang takes the same path), the PC side (ccx's launcher, not this hook, starts agents there; on Windows the probe looks for `codex` without `.cmd` and so answers error, which queues the run), and a real signed-out Codex or agy inside a run (tests use stand-ins; the real outputs were read once by hand) (next owner: Codex, the reviewer). Reference/Cloud device.md links to Reference/Re-auth.md, which the DOCS-1 slice adds, so check-doc of that file passes only once both are joined (next owner: the integrator, who joins DOCS-1 first)
