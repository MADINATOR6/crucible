# TRIAGE-1: suggest a brief's type, class and risk

User request 2026-12-06: one cheap Codex call reads a brief and suggests its ccx type, class and risk; the user accepts or changes it. Owner claude, normal class, low risk (Routing: normal and clear, Claude writes this spec).

## Goal
`scripts\crucible.ps1 triage -Note tasks/<ID>.md [-Apply]`:
- Sends the brief's text, the types a brief may launch (Test-BriefType), the policy classes and risk levels to `codex.cmd exec` read-only on the routine class's Codex model at low effort, prompt on stdin.
- Validates the reply (JSON with type, class, risk, reason; each value must be in policy) and prints it. Never launches or registers anything.
- `-Apply` writes the three values into the brief's frontmatter, keeping the line comments.

## Write allowlist
`scripts/crucible.ps1`, `scripts/test-crucible.ps1`, `AGENTS.md`, `CLAUDE.md` (Commands line only, symmetric), `tasks/TRIAGE-1.md`.

## Done When
- [x] triage prints a valid suggestion from a fake Codex and changes no file without `-Apply`.
- [x] `-Apply` updates type, class and risk and keeps the comments.
- [x] A reply with an unknown type, or no JSON, fails nonzero and changes nothing.
- [ ] `scripts\test-crucible.ps1` (26/26 PASS, 2026-12-06) and `ccx verify -TaskId TRIAGE-1` pass.

## State (2026-12-06)
- AGENTS.md and CLAUDE.md left untouched: CLAUDE.md holds another, uncommitted learned-rules edit. `triage` is documented in crucible.ps1's help.
- Live Codex smoke run hit its usage limit (reset 2026-12-07 02:05); triage now exits 4 on that.
- `ccx verify` fails only on files outside this task: symmetry and tests-external-tools (the uncommitted CLAUDE.md edit), scope (`tasks/WORKTREE-MATCH-1.md`, created after task add).
- Review: Codex after its reset, or the user's task-accept. Gemini may not review crucible.ps1 (its routing files).

2026-12-07: live Codex smoke run passed (suggest exit 0, -Apply exit 0, comments kept). Two calls on the same brief answered debug, then implement: -Apply re-asks rather than reusing the shown suggestion. Reviewer: judge whether that needs fixing now.

Codex review 1 (2026-12-07), all five fixed with a test each: private briefs refused before reading (shared Assert-NotPrivate, launch uses it too); -Apply writes the cached preview for an unchanged brief (Status/.runs/<id>.triage.json) instead of asking again; a brief changed during the call is not overwritten (compare-then-write, ponytail-marked); types filtered by the brief's owner; reply must carry a reason. test-crucible 26/26; live preview then -Apply reused the preview.

Codex review 2 (2026-12-07, cycle cap reached), both fixed with a test each: `type: # placeholder` kept its space before the comment; the preview cache is gone (it broke "changes no file"), so the preview now writes nothing and prints `triage -Apply -Type -Class -Risk`, which writes those values with no Codex call (bad or partial values exit 2). test-crucible 26/26. ccx verify fails only on others' files: scope (handoffs/LIFT*), symmetry and tests-external-tools (uncommitted CLAUDE.md learned rule). User accepted in chat ("accept and commit", approval A-0196) and the three task files were committed. `ccx task done` refuses (exit 8) until `ccx verify` passes, which needs the other work above settled; then rerun verify and `task done -Id TRIAGE-1`.

2026-12-07 update: symmetry fixed (d74a30d mirrors the learned rule into AGENTS.md). The only verify failure left is scope, from other tasks' untracked files (handoffs/LIFT-R1-singles-research.md, handoffs/LIFTING-REVIVE-prompt.md, tasks/WORKTREE-MATCH-1.md), left for their owners to commit. A clean-worktree verify is refused: TRIAGE-1's owns include AGENTS.md and CLAUDE.md, which active CANDOUR-1 also owns, and ccx cannot narrow owns. tests-crucible's "stop waits for a starting run" case failed once under load (timing) and passed on rerun; friction to log when FRICTION.md is free. Next: once those files are committed, `ccx verify -TaskId TRIAGE-1`, then `ccx task done -Id TRIAGE-1`.

Untested (superseded 2026-12-07): a real Codex reply (blocked by usage limit; next owner Claude after the reset).

## Stop conditions
Codex CLI cannot take the prompt on stdin, or the change needs ccx routing or policy edits: stop and ask.

## Privacy
The brief goes to OpenAI, as a launch already sends it; the brief template's Inputs line says to keep only shareable material there.
