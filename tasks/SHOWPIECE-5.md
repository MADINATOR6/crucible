# SHOWPIECE-5: learn from Claude's Explore gallery

Owner: claude. Type: docs. Class: normal. Risk: low (words only; no script, no permission, no route changes).
Reviewer: Codex or the user (`.claude/skills/` may not be reviewed by Claude or Gemini).

User request, 22 Dec 2026, with a screenshot of the Explore tab: learn everything in it, so that our projects and outputs get better.

## Goal

- `/showpiece` knows what the gallery and Anthropic's own page guides teach beyond SHOWPIECE-1 to 4.
- `MODELS.md` says which gallery pages were studied and which were not, with their links where known.
- The team knows how to read a gallery page's code without an automated browser.

## Write allowlist

`.claude/skills/showpiece/SKILL.md`, `.claude/skills/showpiece/MODELS.md`, `Reference/Team map.md`, `LESSONS.md`, `tasks/SHOWPIECE-5.md`

## Decisions

- Made in a cloud session, so `scripts/`, `EXTERNAL-TOOLS.md`, `AGENTS.md` and `CLAUDE.md` stay as they are (`cloud/README.md`). The checker's missing width is written into the skill and offered to the user as its own task.
- Pages nobody opened are listed as "not opened", with the words of the lists and nothing made up.
- The user decided on 22 Dec 2026 to copy a gallery page only when a real job needs it. Searches by title found none of the copies reported that day, so none of those pages was studied.
- Ideas and numbers only; no code, text or picture of another maker was copied.

## Done when

- [x] The route works: "Exploded View (Copy)" in the user's account was read through the connector, 2,331 lines of code.
- [x] The outside list of 43 launch pages is compared with our 27: 22 are in both, 21 are listed as not opened, with 13 links that were not tried.
- [x] The gap at 720 px is shown: a test page 164 px too wide there passed `page-check` with 0 failed and 18 fine; `template/harbour.html` is fine at that width.
- [x] `node .agents/lessons-hook.mjs --check` passes.
- [ ] Codex or the user reviews the change.
- [ ] The plugin copy `crucible-showpiece` in the user's claude.ai account is saved again after the merge (needs the user's yes).

## Verify

`node .agents/lessons-hook.mjs --check`; `scripts/test-external-tools.ps1` (on Windows).

In the cloud (Linux) on 2026-12-22: lessons 49 ok; `page-check --test` 31 of 31; `test-external-tools.ps1` 16 PASS and 10 FAIL, the same names with and without this change, because `node.exe` and `powershell.exe` are missing there. `ccx verify` was not run.

INTENT: no expectation of a test or a script was changed.
Untested: whether the new points make pages better (no trial with and without them; next: Claude on the next client page). The line "Make visuals look better." and the size of the main thing are Anthropic's numbers, not measured here. That guests from outside cannot save on a claude.ai page is Anthropic's documentation, not tried with a second account (next: the user). 3D Builds was not used.
