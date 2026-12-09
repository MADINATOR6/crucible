Follow HANDOFF.md, Planner instruction (it replaces the Researcher instruction for this task).

# AGY-PARITY-1 plan brief: Antigravity runs tests like Claude and Codex; one self-access review rule for all three agents

## Goal
Make Gemini (agy) a full peer of Claude and Codex without weakening the workflow:
1. A normal (non-turbo) dispatched agy run can run the task's checks and tests by default, limited to an allowlist, the way headless Claude is limited today. Turbo stays the only unrestricted mode and keeps its `codex-full-access` approval.
2. Replace Gemini's broad review ban with one symmetric rule: no agent may review, verify or approve a change to the files that set its own access. Shared wiring (`ccx/`, the launcher, `crucible.ps1`, AGENTS.md, CLAUDE.md, HANDOFF.md, skills) may be reviewed by any agent that did not write the change.

## User requirements (chat, 2026-12-07)
- "I want AGY to run tests by default just like claude and codex."
- Asked whether Gemini should be able to review its own wiring like Claude and Codex; then "I want to do number 1 and 2", where Claude proposed: (1) tests through an allowlist, not default turbo; (2) the self-access rule applied to all three agents equally, narrower than today's list.
- "Without compromising the workflow": no agent gains unrestricted shell by default, and no agent can approve a widening of its own access.

## Facts Claude checked (verify, do not trust)
- Headless Claude: `scripts/codex-dispatch.ps1:466` builds `$agentShell` from `checks.<name>.run` entries with `agentSafe: true` (lines 460-465) plus `policy.agentShell` (`ccx/policy.json:137`, currently `[]`); line 545 passes them as `--allowedTools Bash(<prefix>:*)`.
- agy: lines 496-539. Non-turbo runs use `--sandbox` and a settings file with `enableTerminalSandbox = -not $turbo`, `toolPermission = 'request-review'` and `permissions.allow = @('command(*)')` (lines 526-527). The terminal sandbox is read-only and offline on Windows, so tests fail (prompt text lines 506-512). Deny rules use `write_file(<abs path>)` and `mcp(...)`.
- agy 1.5.25 `--help` has no per-command allowlist flag; the settings file's `permissions.allow` with `command(...)` patterns may be the mechanism. UNKNOWN: whether agy honours a prefix pattern such as `command(powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-ccx.ps1*)` with the terminal sandbox off, and whether a command outside `allow` is refused (not prompted, not run) in a headless `-p` run under `toolPermission = 'request-review'`. The plan must include a cheap, safe probe that settles both before any code change depends on them, and a fallback if agy cannot enforce it (for example: the launcher runs the allowlisted checks itself after the run and feeds failures back for one bounded fix round).
- Gemini review ban: `scripts/ccx-core.ps1:376-420` (`$script:CcxGeminiProtected`, `Get-CcxGeminiReviewBlock`), enforced by the launcher refusal, `ccx task review -By gemini` and `ccx task done`. Tests in `scripts/test-ccx.ps1` (around line 399) and `scripts/test-codex-dispatch.ps1`.
- Codex and Claude have no equivalent restriction today. Codex's access lives in `.codex/` and its `ccx/policy.json` entries; Claude's in `.claude/settings.json` (and `.claude/agents/`?) and its policy entries; Gemini's in `.agents/`, `.gemini/`, `.agy/`, `.geminiignore`, `GEMINI.md`, `.agent/`, `_agents/`, `_agent/`, `.antigravityignore` and its policy entries. The plan must decide how "its own entries in ccx/policy.json" is checked (a file-level rule would block every agent from every policy change; a key-level diff check may be needed, or policy changes may need the user's task-accept).
- AGY-LANES-1 already bars Claude from reviewing Claude-implemented tasks; keep that.

## Constraints
- Risky change (permissions, security-sensitive): Claude implements, a Codex verifier tries to break it, the user approves. Gemini may not author or review this task (it changes its own access).
- Keep: turbo approval, deny rules, after-run hash check (exit 9), MCP denies, "no agent reviews its own work", ccx alone approves done.
- PowerShell 5.1, no new dependencies. Edit AGENTS.md and CLAUDE.md in the same commit (symmetry stage).
- Offline tests with fake CLIs, as the existing suites do; no real agy call inside a test.

## Relevant paths
`scripts/codex-dispatch.ps1`, `scripts/ccx-core.ps1`, `scripts/ccx-ops.ps1`, `scripts/ccx.ps1`, `ccx/policy.json`, `ccx/ARCHITECTURE.md`, `scripts/test-ccx.ps1`, `scripts/test-codex-dispatch.ps1`, `scripts/test-crucible.ps1`, `scripts/crucible.ps1` (launch path for gemini briefs), `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `GEMINI.md`, `FRICTION.md`.

## Questions to answer in the plan
1. Exact agy settings for an allowlisted, non-turbo writable run, and the probe that proves a non-listed command is refused.
2. Which commands go on the allowlist (the `agentSafe` checks and `scripts/test-*.ps1` suites) and whether any of them can be abused to run arbitrary code (a test script the task itself edited, for example), and how that is handled for headless Claude today.
3. The protected-file sets per agent, and the policy.json key-level question.
4. Which existing tests change and which new ones pin the rule both ways (Gemini allowed on shared wiring, refused on its own access; Codex and Claude refused on theirs).
