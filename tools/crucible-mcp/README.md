# crucible-mcp

MCP connector that makes ChatGPT Dots and Claude Duet part of the Crucible team. They can read the team's status and briefs, read two Crucible OS workspaces, and **suggest** work. A suggestion is a note in the vault's `Inbox/` (gitignored); nothing runs until the user turns it into a brief. No dependencies; reuses the hardened HTTP front, token checks and redaction from `../codex-mcp`.

| Tool | Returns |
| --- | --- |
| `crucible_status` | Active/blocked tasks, approvals waiting, AI limits (from `.git/ccx/state.json`) and `Status/Board.md` |
| `list_briefs` / `read_brief` | Git-tracked `tasks/*.md` briefs only (already public on GitHub) with their ccx status |
| `suggest_brief` | The only write: one note in `Inbox/` (title single-line, details up to 8,000 characters, 30 a day) |
| `list_workspaces` / `read_memory` | Crucible OS workspace ids and their `data/memory/<id>.md` |
| `list_files` / `read_file` | Files inside `workspaces/<id>/` (text only, 200,000 characters max, secrets redacted) |

Never served: untracked briefs, `.crucible-uploads`, `nursing-a2`, `.git`, `node_modules`, hidden files, `.env`/`auth.json`/key and database files, names containing `secret` or `credential`, `:` in a name, and anything whose real path leaves the workspace. Nothing can launch, approve, verify or edit ccx state.

## On and off (the usual way)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\team-connector.ps1 on      # 12 h, copies the secret address to the clipboard
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\team-connector.ps1 status
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\team-connector.ps1 off
```

`on` starts the server on 127.0.0.1:8790 and adds only the path `/crucible` to Tailscale Funnel on port 443 (other Funnel entries are untouched). The address `https://<pc>.ts.net/crucible/mcp/<token>` carries the token in the path (`--path-token`), because the ChatGPT and claude.ai connector forms offer "no auth" or OAuth but not a fixed Bearer header; a Bearer header still works too. Treat the address like a password. Rotate with `node tools/crucible-mcp/server.js --init --rotate` (a running server switches at once), then paste the new address.

- ChatGPT (Dots): Settings > Apps & Connectors > Create, MCP server URL = the clipboard address, authentication none. Then allow the connector for your dots.
- Claude (Duet): Settings > Connectors > Add custom connector, same address.

This PC usually cannot open its own Funnel address; check `https://<pc>.ts.net/crucible/healthz` from a phone instead.

Tests: `cd tools/crucible-mcp && node --test`. Symlink-escape coverage is skipped on Windows accounts that cannot create symlinks.
