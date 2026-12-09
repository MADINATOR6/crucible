# AGY-PARITY-1: Gemini runs tests in its sandbox; one self-access review rule

Owner: claude (implements). Plan written by Claude: Codex was at its usage limit (resets 2026-12-10 19:45), and Gemini may not author changes to its own access. Type implement, class complex, risk high.

## Goal (user, 2026-12-09)

1. Gemini (agy) runs tests and builds by default, as Codex does, without weakening the workflow.
2. One symmetric rule: no agent reviews, verifies or approves changes to its own access files. Shared wiring (ccx, the launcher, the shared instructions) is reviewable by any agent that did not write the change.

Also: one line in AGENTS.md/CLAUDE.md saying ccx is Crucible's control plane, named when it was Claude + Codex only.

## Evidence (agy 1.5.25, Windows 11 25H2 build 26200, throwaway repo in the scratchpad, 2026-12-09)

| Probe | Settings | Result |
| --- | --- | --- |
| A | sandbox, `request-review`, no allow | every shell command auto-denied (headless cannot prompt) |
| A2 | sandbox, `proceed-in-sandbox`, no allow | workspace write OK, `%TEMP%` write OK, write to `C:\Users\Madison\code` denied |
| B | sandbox, `request-review`, `command(*)` (today's launcher) | asked to, the agent re-ran the command **outside the sandbox** and wrote outside the workspace |
| B' | as A2 | the same request was auto-denied |
| C | as A2 + `write_file` deny on a folder and `.git/hooks/` | sandboxed shell writes there denied, other workspace writes OK |
| E | `--mode plan`, as A2 + `write_file(<workspace>)` deny | git ran, workspace write denied |

Docs: https://antigravity.google/docs/sandbox.md (sandbox is offline by default; `write_file` allow/deny rules become sandbox mounts).

## Approach

### Part 1, sandboxed tests (`scripts/codex-dispatch.ps1`)

- Non-turbo agy runs: `toolPermission = 'proceed-in-sandbox'`, `permissions.allow = @()` (drop `command(*)`, which is the sandbox escape in probe B), keep `enableTerminalSandbox`, `useG1Credits = false`, `allowNonWorkspaceAccess = false`, the `write_file` denies and the two MCP denies.
- Read-only runs (`--mode plan`): also deny `write_file(<checkout root>)`, so the shell reads and runs git but cannot write.
- Turbo (`-Sandbox danger-full-access`) unchanged.
- Prompt text: writable runs may run tests and builds (offline; writes limited to the workspace and TEMP, protected paths denied); read-only runs keep the NOT RUN rule for anything that writes.
- HANDOFF.md, AGENTS.md/CLAUDE.md Roles, ARCHITECTURE.md and GEMINI.md say the same.

### Part 2, self-access rule (`scripts/ccx-core.ps1`)

- Split `$script:CcxGeminiProtected` into per-agent own-access lists plus shared wiring:
  - gemini: `GEMINI.md`, `.agents/`, `.gemini/`, `.agy/`, `.geminiignore`, `.agent/`, `_agents/`, `_agent/`, `.antigravityignore`, `.claude/skills/` (agy loads it), plus the code that sets its sandbox, routing and this rule: `scripts/codex-dispatch.ps1`, `scripts/ccx-core.ps1`, `ccx/policy.json`.
  - codex: `.codex/`, `scripts/codex.ps1`.
  - claude: `.claude/`, `.mcp.json`.
- `Get-CcxReviewBlock -Agent <a> $Task` (generalised `Get-CcxGeminiReviewBlock`, same range logic): refuses when the agent owns or implemented the task, or the changes touch that agent's own-access list. `Get-CcxGeminiReviewBlock` stays as a thin wrapper so existing callers and tests keep working.
- Applied in `task review` (all three agents), `task done` (rows filtered per agent) and the launcher's Gemini refusal.
- Shared wiring (`scripts/ccx.ps1`, `scripts/ccx-ops.ps1`, `scripts/crucible.ps1`, other `ccx/` files, AGENTS/CLAUDE/HANDOFF, review checklist, Obsidian plugin) is reviewable by any non-author, Gemini included.
- `ponytail:` the lists are file-level, so Gemini's rules section inside shared AGENTS.md reads as shared wiring; AGENTS.md keeps "Gemini never authors or approves changes to its own routing", and the user approves those.

## Write allowlist

`scripts/codex-dispatch.ps1`, `scripts/ccx-core.ps1`, `scripts/test-ccx.ps1`, `scripts/test-codex-dispatch.ps1`, `scripts/test-crucible.ps1`, `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `GEMINI.md`, `ccx/ARCHITECTURE.md`, `FRICTION.md`, `tasks/AGY-PARITY-1.md`, `tasks/AGY-PARITY-1-plan.md`. Not `ccx/policy.json` or `scripts/ccx.ps1` (DOCTOR-PV owns them).

## Done When

1. Generated agy settings for a normal writable run: sandbox on, `proceed-in-sandbox`, no `command(*)` allow, protected `write_file` denies and both MCP denies present (test-codex-dispatch, test-crucible).
2. Read-only run settings add a `write_file` deny for the checkout root (test).
3. Turbo settings unchanged (existing test still passes).
4. Prompts no longer say "read-only and offline" for writable runs; read-only runs still say NOT RUN for writes (tests).
5. `task review -By gemini` is accepted on a task whose changes touch only shared wiring (e.g. `scripts/crucible.ps1`) and refused on one touching `GEMINI.md` or `scripts/codex-dispatch.ps1`; `-By codex` refused on `.codex/`; `-By claude` refused on `.claude/` (test-ccx).
6. Owner and sticky implemented rules unchanged (existing tests pass).
7. `ccx verify -TaskId AGY-PARITY-1` passes; docs updated in AGENTS.md and CLAUDE.md in the same commit.
8. One live agy dispatch on a throwaway task: Gemini runs a test script in its sandbox and reports its result (manual evidence, recorded in the report).

## Stop conditions

- agy rejects `proceed-in-sandbox` in print mode, or a sandboxed test that passes on the host fails only because of the sandbox: stop and report.
- Anything requires editing `ccx/policy.json` or `scripts/ccx.ps1`: stop until DOCTOR-PV is done.

## Review

Gemini may not review this task (it changes Gemini's access). Codex reviews and runs the verifier when it returns; the user approves.

Untested: network stays off inside the sandbox (docs say so; not probed). Owner: Codex verifier.
