# CANDOUR-1: candour rules for all three agents

User decision 2026-11-29: instead of Heretic (it edits open-weight model weights and cannot change hosted Claude, Codex or Gemini), get its useful presets (no sycophancy, no slop, terse) as instruction rules.

## Change

- `AGENTS.md`, `# Scope`: one `Candour` bullet after Ponytail and Caveman. Scope is read by Claude (CLAUDE.md imports AGENTS.md), by Codex directly, and by Gemini (GEMINI.md sends it to read `# Scope` in full), so GEMINI.md needs no edit.
- `CLAUDE.md`: one dated pointer line (symmetry rule).

## Done When

- The bullet covers: say when something is wrong with the evidence, hold a correct position against pushback with no new evidence, no praise or filler, plain words over hype, and say when a request will not help before building it. It must not conflict with the Codex-partner rule (disagree with evidence, no arguing).
- `ccx verify -TaskId CANDOUR-1` passes (symmetry, tests-external-tools).
- Codex review approves.

## Stop

Any wording that would weaken a failure report, the `Untested:`/`INTENT:`/`TWINS:` lines, or Token Efficiency.
