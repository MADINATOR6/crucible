# Re-auth: signing the team in again

Sign-ins are not kept between cloud containers.

## claude-code-cloud

- **Sign in:** The platform signs the session in when the owner starts it at `claude.ai/code`; nothing to do inside the container. A new session is a new container: run the "First run in a container" steps of [Setup](Setup.md).
- **Check:** UNKNOWN (no sign-in check command inside the container; run the "First run in a container" checks in [Setup](Setup.md)).
- **Done looks like:** The cloud session opens at `claude.ai/code` with this repository checked out.
- **Meanwhile:** `claude-code-pc` runs instead.

## codex-cli

- **Sign in:** Claude starts `codex login --device-auth` in the cloud session and never asks for the code. The owner opens the link and types the code shown.
- **Check:** `codex login status` prints `Logged in using ChatGPT`.
- **Done looks like:** `codex login status` prints `Logged in using ChatGPT`.
- **Meanwhile:** Reviews and plans route to `antigravity-cli`, then `claude-code-cloud`.

## antigravity-cli

- **Sign in:** Claude starts `agy login --no-browser` in the cloud session. The owner opens the link, signs in and gives Google's code back to the waiting `agy` process. The code works once, for minutes, and only with that process.
- **Check:** `agy login --status` (it prints the signed-in account, so keep its output out of files) and `agy usage --json`.
- **Done looks like:** `agy login --status` shows the signed-in account and `agy usage --json` returns the usage data.
- **Meanwhile:** Builds route to `claude-code-cloud` or `claude-code-pc`; research routes to `claude-code-cloud`.

## colab

- **Sign in:** The owner signs in before a GPU job. Without a sign-in, `/root/.local/colab-cli/bin/colab usage` prints a Google sign-in address and stops; whether that sign-in can be finished in a headless container is UNKNOWN. The CLI's other route is `--auth adc` after `gcloud auth application-default login`.
- **Check:** `/root/.local/colab-cli/bin/colab usage` prints the compute-unit balance and the GPU types.
- **Done looks like:** `/root/.local/colab-cli/bin/colab usage` shows the compute-unit balance and the GPU types, and a GPU job's events name `colab` as the worker.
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
- **Meanwhile:** No job is emailed to Dots; the watcher part of the scheduled task still runs.

## claude-code-pc

- **Sign in:** Sign-ins stay on the PC; nothing is needed per container.
- **Check:** `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 health` on the PC (exact passing output is UNKNOWN here).
- **Done looks like:** `scripts\ccx.ps1 health` passes on the PC.
- **Meanwhile:** UNKNOWN.

## dots-duet-gemini-agent

- **Sign in:** No container sign-in; they run in their own apps under the owner's accounts, so nothing is done per container. One-time setup messages are in [Cloud device](Cloud%20device.md#one-message-each-once).
- **Check:** UNKNOWN (no container check command).
- **Done looks like:** Dots starts emailed Desk jobs without asking first, and a new Desk job for Duet or the Gemini Agent gets a dated line under Results without anyone opening their app.
- **Meanwhile:** The owner confirms each emailed job for Dots in Gmail; Duet and Gemini Agent jobs wait, and browser jobs route to Dots.

## scheduled-tasks

- **Sign in:** None. Each run starts a fresh container on "CRUCIBLE LITE" at `claude.ai/code/routines` with no Codex or `agy` sign-in, so they do no Codex or Gemini work by design ([Setup](Setup.md), section 3).
- **Check:** UNKNOWN (no sign-in check command).
- **Done looks like:** The scheduled tasks run on their schedule at `claude.ai/code/routines` and the watcher pushes its events to the integration branch.
- **Meanwhile:** If the scheduled tasks stop, the next session start or `node scripts/team-route.mjs meta` on the PC notices.

## The check before every run

The run hook checks the Codex, Antigravity and Colab sign-ins before it starts them. A missing sign-in puts the job back in the queue instead of failing it, and the Cockpit Inbox shows `re-auth needed: <agent>` with a link to the section above. How routing then avoids that agent is in [Cloud device](Cloud%20device.md#sign-in-check).
