# SHOWPIECE-4: a picture you walk into, and fixed jobs for the Gemini app

User request, 22 Dec 2026: learn Google's immersive explorations and the Students tab, bring them into the workflow, and use the Gemini app too, not only Antigravity.

## Goal

- `/showpiece` says when and how to build an explorable picture; a working engine without pictures lies in `template/explore.html`.
- `scripts/gemini-image.ps1` can draw several pictures at the same time without mixing them up, and takes an absolute `-Out` and `-Reference`.
- The team map says which jobs go to the Gemini app, how to hand them over, how it runs without its window (added on the user's request the same day), and what the Students tab offers.

## Write allowlist

`.claude/skills/showpiece/`, `scripts/gemini-image.ps1`, `scripts/test-gemini-image.ps1`, `Reference/Team map.md`, `AGENTS.md`, `CLAUDE.md`, `EXTERNAL-TOOLS.md`, `LESSONS.md`, `tasks/SHOWPIECE-4.md`

## Done when

- [x] `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-gemini-image.ps1` passes, and its parallel and absolute-path cases fail against the old script.
- [x] `node scripts/page-check.mjs` on the example (engine plus five pictures) has 0 failed.
- [x] `node .agents/lessons-hook.mjs --check` passes; AGENTS.md and CLAUDE.md change together.
- [ ] Codex reviews the change (Gemini and Claude may not review `.claude/skills/`).

## Stop

No upload of private pictures or course text to the Gemini app; no copy of Google's texts or pictures; nothing published or pushed.