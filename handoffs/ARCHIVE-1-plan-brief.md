# ARCHIVE-1 plan brief (Codex, read-only planner)

Follow HANDOFF.md, Planner instruction. Return a plan report; never edit files. Claude implements.

## Goal

Move the four unused product projects `finance-shorts/`, `instagram/`, `lifting-tracker/` and `social-studio/` into `archive/` (beside the five folders archived in 7a67d59) with `git mv`, and rewire everything in the active tree that names them, so Crucible's own workflow (ccx, dispatch, Obsidian bridge, verify stages, all `scripts/test-*.ps1` suites) keeps working with no product in the active tree.

## Decided by the user (do not re-open)

- All four go to `archive/`; nothing is deleted. Tag `projects-final-2026-11-29` (6e08d18) and a private backup of their untracked files already exist.
- Their open tasks LT-9b, LT-USE-1, SS-1 and SS-2 are abandoned.
- The live GitHub Pages site stays up as last deployed. `.github/workflows/pages.yml` must stop running (it builds paths that will no longer exist): move it to `archive/github-workflows/pages.yml`. No other workflow exists.
- The Paulie voice skills outside the repo depend on `finance-shorts/src` and will stop working; the user accepted that. Do not plan changes outside this repo.

## Live references found (outside each project's own folder, excluding tasks/, handoffs/, prompts/, Reference/, FRICTION.md, MEMORY*.md, HANDOFF-REPORT.md, which are history)

- lifting-tracker: `.claude/agents/design-expert.md`, `.claude/agents/generalist.md`, `.claude/launch.json`, `.claude/skills/fable-judge/SKILL.md`, `.claude/skills/scroll-site/SKILL.md`, `.geminiignore`, `.github/workflows/pages.yml`, `.gitignore`, `.obsidian/app.json`, `AGENTS.md` (9), `BOOTSTRAP.md`, `CLAUDE.md`, `EXTERNAL-TOOLS.md`, `HANDOFF.md` (lines 49, 50, 63 are examples), `ccx/policy.json` (agentProtectedPaths line 138 and checks `lt-unit`, `lt-browser`, `lt-persist` at 143-145), `scripts/crucible.ps1` (line 102 comment, line 172 brief template naming lt-unit/lt-browser), `scripts/gemini-api.ps1:18` (privacy pattern), `scripts/test-ccx-ops.ps1:581` (privacy assertion), `scripts/test-crucible.ps1` (S7 uses owns `lifting-tracker` at 352; K1 uses check `lt-unit` at 358-362).
- social-studio: `.claude/launch.json`, `.github/workflows/pages.yml`.
- finance-shorts and instagram: `.gitignore` entries and `.obsidian/app.json` ignore filters only.

## Plan must decide, with evidence

1. For each reference: delete, retarget to `archive/<project>/...`, or keep unchanged, and why. Privacy first: every `.gitignore` entry protecting private or generated paths (for example `lifting-tracker/private/`, `lifting-tracker/data/private/`, the `.venv`, `assets`, `output` entries) must still match after the move, in the same commit, so nothing ignored becomes trackable. Note that `git mv` of a folder also moves its ignored contents on disk.
2. What replaces `lt-unit` as the sample check in test K1 and as the template example in `crucible.ps1`, and whether S7 still tests what it means to (a folder owns without '/' covering protected files) once `lifting-tracker` is no longer protected. Check what `agentProtectedPaths` in policy.json holds for lifting-tracker and what removing it changes.
3. AGENTS.md and CLAUDE.md change together (symmetry rule); keep the edits minimal: the Project, Stack, Folder Map and Commands paragraphs and the design-expert role line. Say whether `design-expert` should be archived or retargeted.
4. Anything I missed: search the whole active tree yourself, case-insensitively.
5. The exact write allowlist, Done When items, Verify commands (they must include every `scripts/test-*.ps1` suite whose verify stage the change triggers, and `ccx verify -TaskId ARCHIVE-1`), and stop conditions.

Run as risk high (deployment workflow change): name what a verifier should try to break.
