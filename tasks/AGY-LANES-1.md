# AGY-LANES-1: Claude backup through Antigravity, and a per-job Gemini model map

Owner: claude. Plan written by Claude (Codex at its usage limit until 21:23; AGENTS.md Roles allows it, Codex reviews the result). Approved by the user in chat ("build both"). Evidence: the 2026-11-28 model trial (`handoffs/TRIAL-AGY-*-report.md`): `claude-opus-5-5-high` and `gemini-pro-orchestrator-neon` both ran headless through the launcher, stayed in their owns and wrote accurate reports. Gemini authored none of this and may not review it.

## Lane 1: Claude backup
- Signal: `state.providerLimits.claude` in the future. The launcher already sets it when a headless Claude run ends on a usage limit (`codex-dispatch.ps1`, providerLimits recording).
- Router (`Invoke-CcxRoute`, agent `claude`): when that limit is active and `models.claude.headless.antigravityModel` is set, route provider `gemini` with that model if the gemini provider is not blocked; otherwise route `defer`. The agent and owner stay `claude`.
- Launcher: a `claude` route on provider `gemini` runs agy (no `claude.exe` needed); a deferred `claude` route exits 4 (usage limit), not 8.
- Independence (unchanged rules): the agy implement run sets the sticky Gemini-implemented mark, so Gemini may not review the task, and `task review` refuses its owner, Claude. The reviewer is Codex or the user.

## Lane 2: per-job model map
- Policy: optional `taskTypes.<type>.geminiModels` = `{ "<class>": "<agy slug>" }`, validated like the class `geminiModel`.
- Router: a Gemini route (Gemini-owned work, or Codex work falling back to Gemini) takes the type's model for the class when set, else the class `geminiModel`. Explicit `-Model` and `-Reviewer gemini` are unchanged (the reviewer stays on the class Gemini model).
- Entries: `source-research` complex/critical/exceptional → `gemini-pro-orchestrator-neon`; `research` (Codex's planning when it falls back) complex/critical/exceptional → `claude-opus-5-5-high`. `verify` and `review` get no entry, so no Claude model ever reviews Claude's work.
- The retry tier step-up only rewrites flash/neon/hydrogen slugs, so mapped Orchestrator and Claude slugs pass through unchanged.

## Write allowlist
`scripts/ccx-core.ps1`, `scripts/codex-dispatch.ps1`, `scripts/test-codex-dispatch.ps1`, `scripts/test-crucible.ps1`, `scripts/test-ccx.ps1`, `ccx/policy.json`, `AGENTS.md`, `CLAUDE.md`, `tasks/AGY-LANES-1.md`. Registered as AGY-LANES-3: AGY-LANES-1 lacked `scripts/test-crucible.ps1` (its class-tier case asserted the old complex source-research model), and AGY-LANES-2 lacked `scripts/test-ccx.ps1` (the regression cases for Codex review 1; Codex review 2 caught that verify's scope stage only sees uncommitted files).

Known, not changed here: a Claude-owned `review` brief fails with exit 2 ("Cross-model review requires AuthoredBy") before any quota check, with or without a Claude limit. It fails closed and no Claude model runs; it predates this task.

INTENT: test-crucible's class-tier case now checks the tiers on `creative` (no per-job model) and checks that complex and critical `source-research` take the Orchestrator, because this task changes that route on purpose.

## Done When
- test-codex-dispatch: with a Claude limit recorded, a claude-owned implement runs fake agy with `claude-opus-5-5-high` (no `claude.exe` on PATH) and the task is marked Gemini-implemented; with Gemini also disabled it exits 4. A complex gemini-owned `source-research` task runs `gemini-pro-orchestrator-neon` with no `--effort`; a complex research dispatch falling back while Codex is out runs `claude-opus-5-5-high`; a normal one keeps the class model.
- Codex review 1 (2026-11-28): any dispatched implement run on a Claude model sets a sticky `claudeImplemented`; Claude may not record a review or verifier row on such a task (even after a handoff), `task done` ignores any and always needs a cross-model review or task-accept; a `verify`/`review` task never takes the backup; model slugs must be strings anchored with `\z`. test-ccx covers each.
- Codex review 2: a task older than the mark is read from its run history (`Test-CcxClaudeImplemented`, used by `task review` and `task done`); test-ccx covers it.
- `ccx verify -TaskId AGY-LANES-3` passes; Codex reviews the diff.
