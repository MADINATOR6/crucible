## Result

`Reference/Setup.md` is the cold-start checklist for a new container, laptop or operator: the four accounts and where each sign-in lives, the environment's setup script row by row (checked against the stored script on Sun 20 Dec 2026), the sign-ins every new container needs, the first-run commands with what each should print, the two scheduled tasks, the weekly drift and sandbox checks, the Obsidian cockpit on the laptop and phone, the Windows PC commands, twelve one-time owner actions with their state, the scopes, and how a first project qualifies.

The doc check (`check-doc`) now also accepts folders that are made on first use (`team/approvals`, `team/handoffs`), with a test that fails when they are dropped (commit `172924b` on the integration branch).

## Evidence

- `Reference/Setup.md` (commit `fe13dbe` on `claude/pilot-setup`)
- Flags checked against the installed CLIs: `codex login --help` lists `--device-auth`; `agy login --help` lists `--no-browser` and `--status`.
- `metaAlertAfterMinutes` is 540 in `Reference/Team_Policy.yaml`; the `kill`, `handoff`, `golden`, `agy-settings`, `tick` and `meta` commands are in `node scripts/team-route.mjs help`.

## Checks

Command: `node scripts/team-route.mjs check-doc Reference/Setup.md`

```text
doc ok: Reference/Setup.md (37 links, paths and commands checked)
exit 0
```

Status: done
Worker: claude-code-cloud
Branch: claude/pilot-setup
Commit: integrator
Untested: the setup script's Colab lines in a freshly built container (next owner: the next cloud session, which runs `colab --version` at start); the Colab sign-in in a headless container (next owner: the owner, before the first GPU job); the PC commands in section 6, which come from AGENTS.md and were not run here (next owner: the owner, on the PC after pulling).
