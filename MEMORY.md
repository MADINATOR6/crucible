# MEMORY.md

Operating state for autonomous sessions on this repo. Read first every session. Cap 400 lines; archive old entries to MEMORY-ARCHIVE.md.

## Active task (2026-11-28): DONE
- Closed, merged and pushed: GEMINI-REVIEWER-3 (2dbc37e), GEMINI-REVIEWER-4 (9f51f8a, security-review fixes), CODEX-UPGRADE-1 (3f6edad). Last task commit: 3f6edad. Worktrees for GEMINI-TOOLS, CONTRIBUTORS, GEMINI-GUIDE, GEMINI-REVIEWER(-4) and CODEX-UPGRADE-1 removed with their merged branches. Open items: HANDOFF-REPORT.md.
- Lessons: never edit a checkout while its verify runs (done once more today, run discarded); PowerShell `-match` ignores case, so a test asserting a launcher label must use `-cmatch`; `Assert` needs `[bool]` on strings.

Older tasks, decisions and findings: MEMORY-ARCHIVE.md (moved 2026-12-23). Search them: `node scripts/find-work.mjs <word>`.

## Decisions log
Only what stands in no other file. The rest is in AGENTS.md, ccx/, HANDOFF.md and Reference/Decisions.md.
- 2026-09-26 | OmniRoute rejected | Proxies prompts, code and provider credentials through a third-party gateway to bypass usage limits; conflicts with AGENTS.md Security and likely provider terms. Launcher exit 4 already handles Codex limits | -
- 2026-11-12 | In the CRU-UP run MEMORY.md was owned by one task at a time; later tasks started after the earlier one was done | Decision for that run, a good habit for any run with several tasks | CRU-UP
- 2026-10-04 | The PPS logo in the athlete's workbook image is NOT used anywhere | Recorded with the block generator (LT-9) | LT-9
- 2026-12-23 | This repository is public (GitHub API, `visibility=public`); the note of 2026-09-25 that it is private was out of date. Write nothing personal here | Checked | -

## Open questions
- LT-QUALITY-1 owns more files than its job needs and blocks others (FRICTION.md) | User decision | no

## Research findings
- PS 5.1 `>` redirection of native output writes UTF-16LE captures under -NoProfile; console code page varies 437/65001 | audit | 2026-09-25
