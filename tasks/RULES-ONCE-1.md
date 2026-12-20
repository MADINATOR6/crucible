# RULES-ONCE-1: the External Tools rules stand once

Goal: Claude loads the tool rules once instead of twice in every session. User request 2026-12-20 ("Shorten the rules").

Owner: claude. Type refactor, class normal, risk low.

Why: `# External Tools` (21 KB) stands word for word in AGENTS.md and CLAUDE.md, and CLAUDE.md imports AGENTS.md (`@AGENTS.md`), so Claude reads it twice: about a quarter of the 88.8 KB both files have together. Two checks demanded the copy.

Owned files: `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `EXTERNAL-TOOLS.md`, `BOOTSTRAP.md`, `scripts/test-external-tools.ps1`, `scripts/test-rea.mjs`, this file.

Out of scope: the wording of any rule, shortening AGENTS.md itself, `prompts/` (old briefs), routing, permissions, `ccx` code. The symmetry rule (both files change in one commit) stays.

## Done When

- [x] No rule is lost: every line of the section removed from CLAUDE.md is still in AGENTS.md (compared line by line; one line only got a new first sentence).
- [x] CLAUDE.md still imports AGENTS.md: a fresh Claude (haiku-5.5, no tools) named the Generate budget and the Blender audit exit code, and counted the section once instead of twice. Instructions loaded: 80,235 tokens on main, 72,228 here.
- [x] `scripts/test-external-tools.ps1` (25 of 25) checks the one copy. Broken on purpose in eight ways, it refused each: one rule or one table row copied back, a copy with a new line break, the whole old CLAUDE.md, its own section again, a missing import, an import inside a code block, a tool gone from the section.
- [x] `node scripts/test-rea.mjs` passes.
- [x] HANDOFF.md, EXTERNAL-TOOLS.md and BOOTSTRAP.md no longer speak of two copies.
- [x] `ccx verify -TaskId RULES-ONCE-1` passes; Codex looked twice (three findings, all repaired) and Gemini gave the final pass.

INTENT: the check "External sections differ" is replaced on purpose. It kept two copies equal; there is now one copy, so the check keeps it at one and makes sure Claude still receives it.

## For the reviewer

Read `git diff main...HEAD`. Try to find a rule Claude, Codex or Gemini no longer receives, a check that became weaker than its purpose, and a sentence elsewhere that still expects the copy. Verdict: pass or changes, with file and line.

## Review

- Codex, first look (2026-12-20, gpt-6.2-sol): no rule lost, but changes wanted. The checks accepted an import inside a code block and a copied rule with a new line break. Both repaired in the two test files; `CLAUDE.md` and `AGENTS.md` unchanged since that look.
- Codex, second look on b8073f1: both repairs hold, no false alarm on the present files; one low finding, a heading with up to three spaces in front was accepted. Repaired in `scripts/test-external-tools.ps1` (one expression).
- Gemini, final look on 58f4349 (gemini-4-neon-medium, read-only): pass, no findings. It read the eight files and broke the check in memory itself; the Git comparison was closed to its sandbox.
