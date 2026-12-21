# MODELS-1: the newest models in the workflow, and a check that finds new ones

User request, 22 Dec 2026: "we have the newest opus 5.6 and Sonnet 5.6. research them, learn, and implement in the workflow local and cloud", with the same for Gemini's and ChatGPT's latest models ("discovery").

## Goal

- The routing policy, the docs and the cloud helper name the models that are current and measured on 22 Dec 2026.
- One command compares the makers' official lists and the local programs with what the workflow knows, and names what is new or gone.
- What the new models do differently stands in the team map and the lessons, with sources and our own measurements.

## Write allowlist

`ccx/policy.json`, `ccx/models.json`, `ccx/ARCHITECTURE.md`, `scripts/models.mjs`, `scripts/ccx-core.ps1` (the retry rule), `scripts/ccx-ops.ps1` (health: when the last check is old), `scripts/test-ccx-ops.ps1`, `scripts/test-ccx.ps1`, `scripts/test-codex-dispatch.ps1`, `scripts/test-crucible.ps1`, `cloud/`, `AGENTS.md`, `CLAUDE.md`, `Reference/Team map.md`, `LESSONS.md`, `.claude/skills/showpiece/SKILL.md`, `.claude/agents/`, `tasks/MODELS-1.md`

## Done when

- [ ] `node scripts/models.mjs --test` passes offline; `node scripts/models.mjs` runs against the live pages and reports no difference after `--accept`.
- [ ] `ccx verify -TaskId MODELS-1` passes, with the ccx, dispatch and crucible suites.
- [ ] A headless Claude run and the cloud helper start the models the policy names (shown by a real run).
- [ ] AGENTS.md and CLAUDE.md change together; `node .agents/lessons-hook.mjs --check` passes.
- [ ] Codex reviews the change; the user approves the push (changes to Gemini's routing need the user).

## Stop

No program update, download or new standing schedule without the user's yes. Antigravity's Claude slugs stay at 5.5 until `agy models` lists 5.6.
