# TAKEOVER-1: choose the playbooks before a project, and keep the job going when an AI hits its limit

User request, 23 Dec 2026: every AI must know how, when, which, why and what playbooks a project needs, and what to do when another AI hits its usage limit, so that one takes up the work of the other and the job keeps going.

Playbooks: none. This changes rules and scripts (the row "A bug, a script, a rule file").

## Goal

Any AI that starts a project names its main playbook, its helpers and the reason before it plans. Any AI that finds a job stopped at a limit knows whether it may go on, what it reads first and who checks the result.

## Write allowlist

`AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `LESSONS.md`, `FRICTION.md`, `Start Here.md`, `ccx/TEAM-RULES.md`, `ccx/ARCHITECTURE.md`, `Reference/Takeover.md`, `Reference/Playbooks.md`, `Reference/Dots.md`, `Reference/Writing a brief.md`, `scripts/ccx-core.ps1`, `scripts/codex-dispatch.ps1`, `scripts/crucible.ps1`, `scripts/check-playbooks.mjs`, `scripts/find-work.mjs`, `scripts/test-ccx.ps1`, `scripts/test-codex-dispatch.ps1`, `scripts/test-crucible.ps1`, `tasks/TAKEOVER-1.md`

## Decisions

- **The rule "ask the user before switching at a usage limit" is gone.** It was the user's own, and it stopped the job at night. Kept: paid work, risky changes, private files, publishing and merging still wait for the user.
- **One main playbook, at most two helpers.** The table in `Reference/Playbooks.md` also names the guide that looks right and is wrong, because that is the usual mistake.
- **An author never reviews, whoever owns the task now.** Before, `task review` refused only the present owner, so an AI that wrote half and handed the task on could approve it. ccx now compares the task's files at every change of owner. It sees that files changed, not who typed. A wrong hit costs one review by somebody else.
- **No automatic owner switch in the launcher.** It could not be tested without the PC. Codex and headless Claude already have an automatic stand-in; for a task owned by Gemini the leading AI, or the user with one line in the brief, switches.

## Done When

- [x] The same 16 cases, answers fixed beforehand, given to two fresh helpers with the old rules and two with the new ones. The writer of the change marked them, so read the marks as a guide:

  | | Old rules | New rules |
  | --- | --- | --- |
  | Which playbooks (8 cases, two helpers) | 14 of 16 | 16 of 16 |
  | What to do at a limit (8 cases, two helpers) | 7 of 16 | 16 of 16 |

  With the old rules both waited 26 hours for Antigravity, both found no rule for Dots or for handing work back, and one allowed Codex to review a task it had half written.
- [x] `node scripts/check-playbooks.mjs` (now also: every maker stands in the project table), its `--test`, `node scripts/find-work.mjs --test`, `node .agents/lessons-hook.mjs --check` and `node scripts/check-sources.mjs "Reference/Writing a brief.md"` pass.
- [x] AGENTS.md stays under 24,000 bytes: 23,605, and 23,918 when merged with pull request 20.
- [ ] Takeover cases for ccx pass on Linux in a merge with pull request 20, and fail with the old `scripts/ccx-core.ps1`.
- [ ] Trial merges with the running branches: no conflict.
- [ ] Checked by a fresh Claude helper.
- [ ] Review by Codex or the user of `scripts/ccx-core.ps1` and `scripts/codex-dispatch.ps1` (Gemini may not, Claude wrote them).
- [ ] `scripts\test-ccx.ps1`, `scripts\test-codex-dispatch.ps1` and `scripts\test-crucible.ps1` run on the PC.
