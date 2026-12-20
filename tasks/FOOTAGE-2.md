# FOOTAGE-2: the notes about the editing tool for every AI

Goal: Claude, Codex and Gemini find the recorded-footage tool (FOOTAGE-1, merged 2026-12-20) in the shared notes, with its limits and lessons. Text only.

Owner: claude. Type docs, class routine, risk low.

Owned files: `EXTERNAL-TOOLS.md` (section Footage), `LESSONS.md` (seven lines), `Reference/Skills reviewed.md` (HyperFrames row), `Reference/Team map.md` (one measured line), `FRICTION.md` (one row), this file.

Out of scope: code, the skill, AGENTS.md, CLAUDE.md, other lines of these files.

## Done When

- [x] The Footage section says what `scripts/footage.ps1`, `scripts/footage.py` and `.claude/skills/edit-video/SKILL.md` really do (commands, exit codes, limits).
- [x] `node .agents/lessons-hook.mjs --check` passes, and no line of another task was changed or lost.
- [x] Gemini reviewed the change on 2026-12-20: pass. Git was closed to its sandbox, so Claude compared the change with main: one line replaced (HyperFrames), everything else added.
- [x] The ten-minute film with 300 cuts was made again with the merged version: picture and sound 489.97 s each, 153 s of work by the processor because the graphics card was busy.

## For the reviewer

Read `git diff main...HEAD` and compare every claim of the Footage section with the two scripts. Point out a wrong or unproven claim with file and line. Give the verdict pass or changes. The measurements come from Claude's runs on real files (tasks/FOOTAGE-1.md, Done When); do not repeat them.

Verify: `node .agents/lessons-hook.mjs --check`, `git diff --check main...HEAD`, `scripts/ccx.ps1 verify -TaskId FOOTAGE-2`.
