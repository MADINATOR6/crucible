# SHOWPIECE-5: the phone while its scripts are still on the way

User request, 22 Dec 2026: a 3D page passed every check and still showed phones the desk layout, cut off at the side and with empty cards, until its last script had loaded. Nobody saw it, because everything loads at once on the test machine.

## Goal

`scripts/page-check.mjs` looks at the small phone once more while the page's script files are held back, and judges what a guest sees 1.5 seconds after the HTML has arrived.

## Write allowlist

`scripts/page-check.mjs`, `.claude/skills/showpiece/SKILL.md`, `AGENTS.md`, `CLAUDE.md`, `tasks/SHOWPIECE-5.md`

## Decisions

- FAIL when the page is wider than the phone's 360 px. Not compared with `innerWidth`, as the request said: on an emulated phone that number grows with the page, up to 1440 px here (1148 against 1148 px on the test page), so an ordinary desk layout would pass.
- The width of `body` counts too. When `html` and `body` both hide their overflow, `documentElement.scrollWidth` says 360 for a layout of 1148 px. The old phone check keeps its own number, so its results stay the same.
- Hidden overflow is a FAIL here, where the phone visit only says LOOK. The exception is what sticks out just as far with its scripts, a picture for example.
- LOOK for words cut off at the side (fixed panels and clipped boxes do not widen the page), for an empty screen, and for fewer letters on the first screen than 40 or than 40% of what the phone shows later.
- Every script file is held back, from whatever host: a page in one file that waits for a library has the same fault. They are held as long as the visit lasts, about two seconds, not for five: a slow PC would let them in before the picture.
- A page without script files gets no visit more.

## Done When

- [x] `node scripts/page-check.mjs --test`: 39 of 39, three times, 20 to 21 seconds. A page whose last script sets the phone layout fails (788 px too wide), its twin with the layout in the HTML passes, a page in one file gets no visit more. Sixteen copies with one rule broken each: the self-test noticed every one.
- [x] Six existing pages (`harbour.html`, `explore.html`, `lifting-tracker`, `archive/social-studio`, `archive/wallpaper` and its `pals.html`): the old checks and the exit codes are the same as before, 23 to 26 seconds instead of 22 to 25.
- [x] AGENTS.md and CLAUDE.md change together, and no line stands in both.
- [ ] Review by Codex or the user: `.claude/skills/` is Claude's and Gemini's own access.

INTENT: no expectation of an old test changed. Two test pages got more to find: the library of the faulty page moved into its `<head>`, and the waiting page got a script and, on a phone, a coloured bar.
TWINS: searched `scrollWidth` - found 2 other sites: the old phone check in the same file, kept so that its results stay the same, and `lifting-tracker/e2e/smoke.spec.js:80`, which compares with `innerWidth` and misses a page that is too wide on its phone (with a block 500 px too wide it measures 0 px on the Pixel 5, 756 px on the desktop); not changed here. Searched "four visits" and "four times" - found 3 sites, all changed.
Untested: the page that started this (not in this repository); a real phone; the installed Chrome and Playwright on the user's PC; `ccx verify` and `scripts/test-external-tools.ps1` - next owner: the user or Codex, on the PC.
