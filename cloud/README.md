# Cloud (phone) sessions only

Everything in this folder is for Claude Code sessions that run in the cloud (Linux container, started from the phone or web) while the PC is off. **The PC workflow is unchanged:** `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `ccx` and the PowerShell launchers stay the authority there. Nothing in `cloud/` is read by them, and a cloud session never changes them without the user asking.

## What a cloud session has

- Claude Code (the session itself).
- Codex CLI and Antigravity (`agy`), installed by the environment's setup script (`CRUCIBLE LITE` environment).
- `cloud/cloud-agents.sh <codex|agy> <plan|research|review> "<prompt>" [base-ref]`: read-only runs. Codex uses `-s read-only`; `agy` uses `--mode plan --sandbox`, so treat `agy` output as advisory.

## What it does not have

- No ccx gates, task state, Obsidian board or `Status/`. The user approves the PR instead. "Done" here means a reviewed PR, not a ccx approval; run `ccx verify` on the PC before merging anything that touches the control plane.
- No Windows tools (PowerShell launchers, Blender, Higgsfield, ffmpeg media tasks).
- No saved logins. Each new container starts signed out.

## Start of every phone session (about 3 minutes)

1. Ask Claude: "sign in Codex and Antigravity".
2. Codex: Claude runs `codex login --device-auth`; the user opens the link and enters the code.
3. Antigravity: Claude starts `agy`; the user opens the Google link, approves, and pastes back the code. The code is one-time and tied to that login.
4. Check: `codex login status`, and `agy -p "Reply with exactly: ok" --mode plan`.

After signing in, run `bash cloud/check.sh`: nine OK/FAIL lines (tools, logins, runner argument checks), exit 0 only if all pass, and it never prints tokens or codes.

`agy` installs to `/root/.local/bin`; the script adds it to `PATH`.

`AGENTS.md` is 47 KB, over Codex's 32 KiB default. On the PC, `.codex/config.toml` already raises the limit to 65,536 bytes, but Codex ignores that file until the folder is trusted, which never happens in a fresh container. The script passes `-c project_doc_max_bytes=65536` itself, so `AGENTS.md` does not need trimming.

## Rules for cloud sessions

- Do not edit `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `EXTERNAL-TOOLS.md`, `ccx/` or `scripts/` unless the user asks for that change specifically.
- Keep changes on the session branch and open a draft PR; the user reviews on the phone.
- Never put API keys, tokens or login codes in files, commits or PRs. Keys go through the environment's credential form.
- Codex and Antigravity only read and advise here. Claude makes the edits.
