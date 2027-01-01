# SHOWPIECE-9: the page guide learns to make a tool

Owner: claude. Type: docs. Class: normal. Risk: low (words of a guide; no permission, no route changes).
Reviewer: Codex or the user (`.claude/skills/` may not be reviewed by Claude or Gemini).

User request, 23 Dec 2026: "Let us continue doing more projects and keep improving the workflow until we hit usage limits for the week."

## Goal

`/showpiece` was made for pages people remember. On a tool that has to answer in a hurry it made the page worse. It now asks first which of the two a page is, and a tool follows eight lines of its own.

## Write allowlist

`.claude/skills/showpiece/SKILL.md`, `plugins/crucible-showpiece/` (only through `plugins/sync.mjs`), `Reference/Team map.md`, `tasks/SHOWPIECE-9.md`

## Done when

- [x] A second job, two pages with the new part and two without, judged without names in both orders: with it 8, without it 0 (before the change, on the first job: 0 to 6).
- [x] The counting of all pages passes a hidden test the builders did not know.
- [x] The part replaces the old "Tool" row instead of standing beside it.
- [x] `node plugins/sync.mjs --check`, `node scripts/check-playbooks.mjs` and `node scripts/page-check.mjs --test` pass.
- [x] In main since 29 December 2026 with pull request 46, whose description names Codex, Gemini and Claude as checkers of the guides. This branch changes no guide any more.

INTENT: none; no check was changed.
TWINS: searched video-ad, nursing-notes, scroll-site and animate-2d for what stands first: `video-ad` opens with the problem and `nursing-notes` with what is wrong in the sources, so the answer already comes before the look; the other two make films.
Untested: two sentences added after the test (the reason for the person who likes the answer least; where to type one's own numbers); builders other than Claude (Dots builds with and without the guide next); real people on real phones.
