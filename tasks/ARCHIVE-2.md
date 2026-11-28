# ARCHIVE-2: archive the four unused product projects and rewire Crucible

Plan by Codex (gpt-6.2-astra, read-only, capture `codex-5dc4bb9a`), critiqued by Claude. Re-registered from ARCHIVE-1 so the allowlist can add the two `Reference/` files Codex found. Brief: `handoffs/ARCHIVE-1-plan-brief.md`. Risk high (removes the Pages deploy workflow): Codex review plus a Codex verifier run.

Decided by the user: archive all four, no deletes; tag `projects-final-2026-11-29` (6e08d18) and the private backup exist; LT-9b, LT-USE-1, SS-1, SS-2 abandoned; the live Pages site stays as last deployed; the Paulie voice outside the repo stops working.

## Steps

1. Ignore rules first, before any move. `.gitignore`: add `archive/`-prefixed rules for both tracker private folders, `test-results/`, `playwright-report/`, finance `.venv/`, `assets/`, `output/`, instagram `.venv/`, `output/`; keep the old rules; retarget the exception to `!archive/finance-shorts/.env.example`. `.geminiignore`: add both archived tracker private folders. `.obsidian/app.json`: retarget the product filters. Nine synthetic `git check-ignore --no-index` probes must pass before moving.
2. In the base checkout (so ignored contents move too), `git mv` the four projects to `archive/<name>/`, `.github/workflows/pages.yml` to `archive/github-workflows/pages.yml`, `.claude/agents/design-expert.md` to `archive/claude-agents/design-expert.md`, `.claude/launch.json` to `archive/claude-launch.json`.
3. `ccx/policy.json`: remove checks `lt-unit`, `lt-browser`, `lt-persist` and the three `lifting-tracker/*` entries in `agentProtectedPaths`. `scripts/crucible.ps1`: template example names `sources`; drop the tracker name from the owns comment. `scripts/test-crucible.ps1`: scratch policy gains check `fixture-code` (not agentSafe) for K1 and protected `fixture-app/package.json` for S7 (owns `fixture-app`), same assertions.
4. Docs, minimal: `AGENTS.md` and `CLAUDE.md` together (Project, Stack, Folder Map, Commands, design-expert role, Pages release paragraph; keep the athlete-data prohibition), `.claude/agents/generalist.md`, `.claude/skills/fable-judge/SKILL.md`, `.claude/skills/scroll-site/SKILL.md`, `BOOTSTRAP.md`, `HANDOFF.md` (examples at 49-50, 63), `EXTERNAL-TOOLS.md`, `Start Here.md`, `Reference/Writing a brief.md` (with its quoted source), `Reference/Review checklist.md` (vendor example).
5. Keep unchanged: `scripts/gemini-api.ps1:18`, `scripts/test-ccx-ops.ps1:581`, `tools/codex-mcp` `LT_REAL_WORKBOOK` test, generic Instagram mentions, all history files.

## Done When

- All 208 product entries plus the three moved files match the tag by mode and blob at their `archive/` paths; the old roots are gone; no unexpected staged file.
- The nine probes pass, a synthetic `archive/finance-shorts/.env` is ignored, `archive/finance-shorts/.env.example` is not; `.github/workflows/` has no tracked workflow.
- K1 records `NOT RUN` for `fixture-code`; S7 rejects `fixture-app`; `node scripts/check-sources.mjs "Reference/Writing a brief.md"` passes; an active-tree rescan finds no runnable tracker command, launch config or check ID.
- `ccx verify -TaskId ARCHIVE-2` passes (tests-ccx, tests-ccx-ops, tests-dispatch, tests-crucible, tests-external-tools); `test-sync-mirror`, `test-higgsfield`, `test-gemini-api`, `test-claw-credentials` pass when run directly.

## Stop

An occupied destination, an ownership conflict, a failed probe, a changed blob, an unexpected staged file, a workflow still able to deploy, or a `git mv` that fails on the two locked `finance-shorts/output` folders.
