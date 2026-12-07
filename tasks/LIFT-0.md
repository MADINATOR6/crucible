---
crucible: brief
owner: claude
---
# LIFT-0: revive the lifting tracker

Master prompt: handoffs/LIFTING-REVIVE-prompt.md (step 0).

Goal: move archive/lifting-tracker back to lifting-tracker/ unchanged and record a test baseline. The Pages workflow stays archived for now (restoring it publishes on push; that needs the user's yes first).

Write allowlist: archive/lifting-tracker/, lifting-tracker/, tasks/LIFT-0.md, handoffs/LIFT-0-baseline.md.

Done When
- [ ] `git mv archive/lifting-tracker lifting-tracker`; no content changes.
- [ ] `node --test` run in lifting-tracker/; pass/fail counts and failing test names in handoffs/LIFT-0-baseline.md.
- [ ] Playwright e2e run (or why it could not run) recorded there too.

Out of scope: any code change, Pages workflow, AGENTS.md/CLAUDE.md edits.
Stop: if tests cannot start at all, record the error and stop.
