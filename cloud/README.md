# Cloud (phone) sessions only

Everything in this folder is for Claude Code sessions that run in the cloud (Linux container, started from the phone or web) while the PC is off. **The PC workflow is unchanged:** `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `ccx` and the PowerShell launchers stay the authority there. Nothing in `cloud/` is read by them, and a cloud session never changes them without the user asking.

## This vault in a session

The repo root is the Obsidian vault. A new session has only the repos picked when it starts, so pick this one (`MADINATOR6/crucible`) too, or ask Claude to add it (about a minute). Only what is committed and pushed is here. A cloud edit reaches Obsidian on the PC once its PR is merged and the PC's checkout pulls `main`; the OneDrive phone copy follows when `scripts\sync-mirror.ps1` runs there.

## What a cloud session has

- Claude Code (the session itself).
- Codex CLI and Antigravity (`agy`), installed by the environment's setup script: the account's default environment (named `Default`; network access Full, checked 2026-12-20; the account has more environments of that name, and the others have no setup script, so `codex --version` shows at once whether a session got the right one) or `CRUCIBLE LITE` (also unrestricted; a session cannot see its setup script, so its installs are not checked here).
- `Default` also installs Gemini CLI (no personal sign-in, see below) and Blender 5 as a Python module. `bpy-python <script.py>` runs a script that imports `bpy`; Cycles renders on the CPU. There is no `blender` command.
- From the container image (checked 2026-12-21): git, `gh`, Node 22, Python 3.13, `uv`, ffmpeg, ImageMagick, and Playwright 1.63 with a matching Chrome. Never install a second Playwright: it would not find that browser.
- Pages that impress: the method and kit in `.claude/skills/showpiece/`, and the checker `node scripts/page-check.mjs <page>`, which runs here without any setup (2026-12-21: all 26 tests passed in 18 seconds). Its sheet `look.jpg` lies in gitignored `media-out/look/`, so ask Claude to send it.
- Start a session on this repository and its skills are there. In the kept session, which was started on `crucible-os`, `/showpiece` and the other skills here did not show up in the list, although this folder is registered there (2026-12-21): tell Claude to read `.claude/skills/<name>/SKILL.md` in this repository. The files are the same. The page guide is also the plugin `crucible-showpiece` in the user's claude.ai account: a fresh session on the PC lists it, a new cloud session has not been tried. After a change to the skill or to `scripts/page-check.mjs` run `node plugins/sync.mjs` and commit what it writes in `plugins/`; `page-check.mjs --test` fails until then. Once the user has added this repository as a marketplace on claude.ai with **Sync automatically** on, the account follows `main` by itself (SHOWPIECE-8).
- `cloud/cloud-agents.sh <codex|agy> <plan|research|review> "<prompt>" [base-ref]`: read-only runs that stop after 30 minutes (exit 124, or 137 if the agent had to be killed). Codex uses `-s read-only`; `agy` uses `--mode plan --sandbox`, so treat `agy` output as advisory. At a usage limit, either agent prints its limit message instead of an answer; Claude carries on without it and tells the user when it resets, or that the reset time is unknown.
- Codex plans and reviews with Astra 6.3 at high effort and researches with Sol 6.2 at medium. These are the PC's two Codex models, but the PC picks by ccx class (Astra from normal up) and the cloud by role. `CODEX_MODEL=<name>` changes the model, not the effort. Antigravity plans and reviews with Gemini Neon (high) and researches with Gemini Helium (medium); `AGY_MODEL=<name>` changes it, and an older `agy` that does not list the name runs its own default and says so. Astra 6.3 needs Codex CLI 0.177.4 or later (`codex --version`). The cloud and the PC share one Codex allowance.
- Dots (AGENTS.md, Roles) fits this session: it builds on `dot/` branches on GitHub, so Claude can write its brief and check the result here while the PC is off.
- The Crucible connector (`tools/crucible-mcp`), if the session has it and the PC is on: it reads status and briefs, and `suggest_brief` leaves a note in the PC's `Inbox/` for the user to review.

## What it does not have

- No ccx gates, task state, Obsidian board or `Status/`. The user approves the PR instead. "Done" here means a reviewed PR, not a ccx approval; run `ccx verify` on the PC before merging anything that touches the control plane.
- No Windows tools: no PowerShell, so none of the `scripts/*.ps1` launchers. Without `blender.ps1 audit`, open downloaded `.blend` files on the PC, not here. No Higgsfield CLI, no `yt-dlp` and no GPU.
- No gitignored PC files: `Inbox/`, `nursing-a2/`, `media-out/`, spreadsheets and `.env` files stay on the PC.
- No Gemini CLI sign-in: on 2026-12-19 Google refused the personal Google AI Pro sign-in ("This client is no longer supported for Gemini Code Assist for individuals"). Use `agy` for Gemini models.
- No saved logins. Each new container starts signed out. So keep one session, the one where Codex and Antigravity are signed in, and archive the others. In the kept session, the sign-ins from 2026-12-19 still worked on 2026-12-21, but the platform reclaims a container after a period of inactivity, and then both sign-ins are needed again.
- No Skydive. It runs only in the ChatGPT app on the user's PC or Mac, and only the user can start it. For a step that needs that screen, end the report with `Say to Skydive: "..."` (EXTERNAL-TOOLS.md, Skydive). Skydive can also type a job into this session: `Reference/Skydive.md`.
- Only what is pushed outlives the container. Files in the cloud `media-out/` are gitignored, so ask Claude to send finished renders as soon as they are done.

## Start of every phone session (about 3 minutes)

First bring this repository up to date, or a kept session works with old rules (on 2026-12-21 it was 72 commits behind): with a clean working tree, `git fetch origin main`, then `git merge --ff-only origin/main`. If Git refuses, the branch has work of its own: tell the user and change nothing.

1. Ask Claude: "sign in Codex and Antigravity". Claude starts one sign-in at a time, once the user is ready: the Codex code expires after 15 minutes, and `agy` waits about 5 minutes for its code.
2. Codex: Claude runs `codex login --device-auth`; the user opens the link and enters the code.
3. Antigravity: Claude runs `agy login --no-browser`; the user opens the Google link, approves, and pastes the code into this chat. There is no other way in: `agy login` has no device sign-in (only `--no-browser`), and a cloud container has no private input. Claude types the code into the waiting sign-in and puts it nowhere else. The code works once, for that sign-in. AGENTS.md (Security) keeps codes out of prompts; this step is the one exception (user decision 2026-12-20). Only the user pastes the code, and Claude does not repeat it.
4. Check: `codex login status` and `agy login --status` (they show the sign-in without running a model), then `agy -p "Reply with exactly: ok" --mode plan`.

After signing in, run `bash cloud/check.sh`: nine OK/FAIL lines (tools, logins, runner argument checks), exit 0 only if all pass, and it never prints tokens or codes.

`agy` installs to `/root/.local/bin`; the script adds it to `PATH`.

`AGENTS.md` stays under 24,000 bytes (`scripts/test-external-tools.ps1` checks), so it fits Codex's 32 KiB default too. The script still passes `-c project_doc_max_bytes=65536`, as `.codex/config.toml` does on the PC. The details are in `ccx/TOOL-RULES.md` and `ccx/TEAM-RULES.md`; neither Codex nor Antigravity opens them by itself, so name the section a question needs in the prompt.

## Rules for cloud sessions

- Do not edit `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `EXTERNAL-TOOLS.md`, `ccx/` or `scripts/` unless the user asks for that change specifically.
- Keep changes on the session branch and open a draft PR; the user reviews on the phone.
- Never put API keys, tokens or login codes in files, commits, PRs or another AI's prompt. Keys go through the environment's credential form.
- Codex and Antigravity only read and advise here. Claude makes the edits.
