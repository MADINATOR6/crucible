# Re-auth: signing the team in again

Sign-ins are not kept between cloud containers. The candidate lists below are in registry order (primary, then fallbacks, from `Reference/Agent_Registry.yaml`). At run time, `route` (`scripts/team/route.mjs`) skips any candidate that is dead, blocked, drifted, has its provider's breaker open or fails its quota preflight, scores each remaining one as its automation-level rank times 10, plus 50 when its route is stale, 20 when its meter is past warn, 5 when its provider's breaker is half-open, plus its place in the step's list, and runs the lowest score — so a fallback can outrank the primary (for large builds, `claude-code-cloud` and `antigravity-cli` score 11 and 12 against `dots`' 30).

## claude-code-cloud

- **Sign in:** The platform signs the session in when the owner starts it at `claude.ai/code`; nothing to do inside the container. A new session is a new container: run the "First run in a container" steps of [Setup](Setup.md).
- **Check:** UNKNOWN (no sign-in check command inside the container; run the "First run in a container" checks in [Setup](Setup.md)).
- **Done looks like:** The cloud session opens at `claude.ai/code` with this repository checked out.
- **Meanwhile:** Candidate for building (primary: goes to `antigravity-cli`, then `claude-code-pc`) and as a fallback for large builds (`dots`, then `antigravity-cli`), orchestration (`claude-code-pc`), integration (`claude-code-pc`), planning (`codex-cli`, then `antigravity-cli`), review (`codex-cli`, `antigravity-cli` or `claude-code-pc`, always of a maker other than the builder's) and research (`antigravity-cli`, then `gemini-agent`).

## codex-cli

- **Sign in:** Claude starts `codex login --device-auth` in the cloud session and never asks for the code. The owner opens the link and types the code shown.
- **Check:** `codex login status` prints `Logged in using ChatGPT`.
- **Done looks like:** `codex login status` prints `Logged in using ChatGPT`.
- **Meanwhile:** Candidate for planning (primary: goes to `antigravity-cli`, then `claude-code-cloud`) and review (primary: goes to `antigravity-cli`, then `claude-code-cloud`, then `claude-code-pc`, always of a maker other than the builder's).

## antigravity-cli

- **Sign in:** Claude starts `agy login --no-browser` in the cloud session. The owner opens the link, signs in and gives Google's code back to the waiting `agy` process. The code works once, for minutes, and only with that process.
- **Check:** `agy login --status` (it prints the signed-in account, so keep its output out of files) and `agy usage --json`.
- **Done looks like:** `agy login --status` shows the signed-in account and `agy usage --json` returns the usage data.
- **Meanwhile:** Candidate for research (primary: goes to `claude-code-cloud`, then `gemini-agent`), and as a fallback for planning (`codex-cli`, then `claude-code-cloud`), building (`claude-code-cloud`, then `claude-code-pc`), large builds (`dots`, then `claude-code-cloud`) and review (`codex-cli`, `claude-code-cloud` or `claude-code-pc`, always of a maker other than the builder's).

## colab

- **Sign in:** The owner signs in before a GPU job. Without a sign-in, `/root/.local/colab-cli/bin/colab usage` prints a Google sign-in address and stops; whether that sign-in can be finished in a headless container is UNKNOWN. The CLI's other route is `--auth adc` after `gcloud auth application-default login`.
- **Check:** `/root/.local/colab-cli/bin/colab usage` prints the compute-unit balance and the hourly rate (the two values `scripts/team/usage.mjs` reads); whether it also lists GPU types is UNKNOWN until a signed-in run.
- **Done looks like:** `/root/.local/colab-cli/bin/colab usage` prints the compute-unit balance and the hourly rate (whether it also lists GPU types is UNKNOWN until a signed-in run), and a GPU job's events name `colab` as the worker once it runs there.
- **Meanwhile:** A job whose spec has `allowCpuFallback` true runs on the local CPU (TEST-B did on Sun 20 Dec 2026); a GPU-only job waits in the queue.

## github

- **Sign in:** No sign-in inside the container. Pushes go through the session's proxy using the Claude GitHub App installed by the owner on `MADINATOR6/crucible` ([Setup](Setup.md), section 7, row 1).
- **Check:** `git ls-remote origin` lists the branches.
- **Done looks like:** `git ls-remote origin` lists the branches and a push from a cloud session works.
- **Meanwhile:** Work stays committed in the container and nothing is pushed.

## connectors

- **Sign in:** The owner adds the Gmail, Google Docs and Google Drive connectors (for the AI Team Desk and Dots' mail) in `claude.ai`'s connector settings, and for the scheduled task "Crucible cloud desk" at `claude.ai/code/routines`.
- **Check:** The scheduled task's next run reads the AI Team Desk and says so.
- **Done looks like:** The scheduled task's next run reads the Desk and says so.
- **Meanwhile:** The scheduled task does the watcher only and emails no job; an interactive Claude session can still email Dots.

## claude-code-pc

- **Sign in:** Sign-ins stay on the PC; nothing is needed per container.
- **Check:** `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 health` on the PC checks Codex's sign-in (its `codex-login` check runs `codex login status`) and checks only that Claude's CLI is present; how to check Claude's sign-in on the PC is UNKNOWN.
- **Done looks like:** `scripts\ccx.ps1 health` passes its `codex-login` check (`codex login status`) and shows Claude's CLI is present; how to check Claude's sign-in on the PC stays UNKNOWN.
- **Meanwhile:** Candidate for orchestration and integration (primary: both go to `claude-code-cloud`), and as a fallback for building (`claude-code-cloud`, then `antigravity-cli`) and review (`codex-cli`, `antigravity-cli` or `claude-code-cloud`, always of a maker other than the builder's).

## dots-duet-gemini-agent

- **Sign in:** No container sign-in; they run in their own apps under the owner's accounts, so nothing is done per container. One-time setup messages are in [Cloud device](Cloud%20device.md#one-message-each-once).
- **Check:** UNKNOWN (no container check command).
- **Done looks like:** Dots starts emailed Desk jobs without asking first, and a new Desk job for Duet or the Gemini Agent gets a dated line under Results without anyone opening their app.
- **Meanwhile:** Whether Dots asks the owner again on the next emailed job is UNKNOWN until that job ([Cloud device](Cloud%20device.md#one-message-each-once)); if it asks, the owner answers in Gmail. Dots is a candidate for large builds (goes to `claude-code-cloud`, then `antigravity-cli`) and browser fallback; Duet is a candidate for browser tasks (goes to `dots`); the Gemini Agent is a fallback for research (`antigravity-cli`, then `claude-code-cloud`).

## scheduled-tasks

- **Sign in:** None. Each run starts a fresh container on "CRUCIBLE LITE" at `claude.ai/code/routines` with no Codex or `agy` sign-in, so they do no Codex or Gemini work by design ([Setup](Setup.md), section 3).
- **Check:** UNKNOWN (no sign-in check command).
- **Done looks like:** The scheduled tasks run on their schedule at `claude.ai/code/routines` and the watcher pushes its events to the integration branch.
- **Meanwhile:** If the scheduled tasks stop, the next session start or `node scripts/team-route.mjs meta` on the PC notices.

## The check before every run

The run hook (`node scripts/team-route.mjs run`) asks `codex-cli` and `antigravity-cli` for their sign-in before the first start and again before each retry, and only a signed-in answer starts the agent. A missing sign-in, or a check with no usable answer (the CLI is missing, hung, or answers something the check does not know), puts the job back in the queue (exit 4 in both cases: action `reauth` when the check before the first start finds it, outcome `reauth` when the check before a retry finds it) and never fails it. `node scripts/team-route.mjs colab run` asks Colab before a GPU job: a GPU job that allows it runs on the local CPU, and a GPU-only job waits. An `auth` event records the agent, the container (a hash of its host name) and the state (`ok`, `missing` or `error`). The Cockpit Inbox shows `re-auth needed: <agent>`, or `sign-in check failed: <agent>` with the reason, with the jobs that wait in that container and a link to the section above. A sign-in record counts for 24 hours only (a cloud container lives less than a day), so `route` skips that agent only in that container while its record is less than 24 hours old or until a later check finds it signed in, whichever comes first; the run hook asks again before every start anyway, so an agent whose check says it is not signed in never starts (a sign-in that ends between the check and the start still fails that one run). The Inbox line also shows for 24 hours after the check, and the next run's check brings it back while the sign-in is still missing. The `signin` subcommand of `scripts/team-route.mjs` (added by AUTH-1) asks all three at once and exits 4 when one is not signed in, or when Codex's or Antigravity's check gives no usable answer; for Colab, an answer that is not about the sign-in (its CLI is not installed here, or `colab usage` fails for another reason) answers unknown, is not recorded and does not make the subcommand exit 4. See [Cloud device](Cloud%20device.md#sign-in-check).
