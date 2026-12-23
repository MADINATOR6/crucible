# SPEED-1: faster sessions without losing any of the workflow

User request, 23 Dec 2026: make the session faster without compromising the workflow.

Playbooks: none. This changes a setting and two guides (the row "A bug, a script, a rule file").

## Goal

Find by measuring what makes a Claude session slow, change what this repository can change, and tell the user the rest in three lines.

## Write allowlist

`.claude/settings.json`, `ccx/TEAM-RULES.md`, `Start Here.md`, `tasks/SPEED-1.md`

## What was measured

One long cloud session of 23 December, 203 model calls, from its own record:

| Part | Time |
| --- | --- |
| Thinking and writing | 3,491 s, about 58 minutes |
| Commands and tests | 1,491 s, about 25 minutes |
| Waiting for helpers | 349 s, about 6 minutes |
| Eight summaries of a full session | 131 s, about 2 minutes |

It ran at effort xhigh. A third of what it wrote was thinking (114,863 of 346,865 tokens). Calls with a very full session were not slower for the same amount of text, so the size of a session is not the main brake.

Fresh cloud sessions with the same one-word task, tokens at the start:

| Settings | Tokens |
| --- | --- |
| Before (main at 718ae1f) | 148,363 |
| Superpowers off and eleven connectors blocked (7be45e4) | 145,060 |
| Superpowers off, connectors kept (32638a8) | 146,365 |

## Decisions

- **Superpowers is off in this repository, not on the account.** `Reference/Skills reviewed.md` already says it is a second set of rules beside ours: HANDOFF.md has its planning, tests first and check by another agent. It also orders a skill search before every answer. Saved at the start: 1,998 tokens (1.3%).
- **The connectors stay.** Blocking Asana, bioRxiv, ChEMBL, Clinical Trials, Figma, Health Data Avatar, Higgsfield AI, Linear, Notion, Slack and alphaXiv was tried and taken out again: it saved 1,305 tokens (0.9%), too little to have a request for one of them refused.
- **Effort is the user's choice in the app.** A setting here would not override it, so it stands in Start Here.md.

## Done When

- [x] Measured before and after in fresh cloud sessions.
- [x] `node scripts/check-playbooks.mjs`, `node scripts/find-work.mjs --test` and `node .agents/lessons-hook.mjs --check` pass.
- [ ] Review by Codex or the user: `.claude/settings.json` may not be reviewed by Claude.

Untested: how much faster the same job runs at medium effort. Next: the user, with the next job.
