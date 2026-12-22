# SHOWPIECE-6: the phone while its scripts are still on the way, and half a window

User request, 22 Dec 2026: a 3D page passed every check and still showed phones the desk layout, cut off at the side and with empty cards, until its last script had loaded. Nobody saw it, because everything loads at once on the test machine.

## Goal

`scripts/page-check.mjs` looks at the small phone once more while the page's script files are held back, and judges what a guest sees 1.5 seconds after the HTML has arrived.

Added the same day: it also looks at the page in a window of 720 x 900. A test page that stuck out by 164 px there passed every check, because only 1440 and 360 px were measured, and 720 px is about what a page gets beside a chat.

## Write allowlist

`scripts/page-check.mjs`, `.claude/skills/showpiece/SKILL.md`, `AGENTS.md`, `CLAUDE.md`, `tasks/SHOWPIECE-6.md`

## Decisions

- The number is 6: pull request 24 has its own SHOWPIECE-5.
- FAIL when the page is wider than the phone's 360 px. Not compared with `innerWidth`, as the request said: on an emulated phone that number grows with the page, up to 1440 px here (1148 against 1148 px on the test page), so an ordinary desk layout would pass.
- The width of `body` counts too. When `html` and `body` both hide their overflow, `documentElement.scrollWidth` says 360 for a layout of 1148 px. The old phone check keeps its own number, so its results stay the same.
- Hidden overflow is a FAIL here, where the phone visit only says LOOK. The exception is what sticks out just as far with its scripts, a picture for example; what stands outside only before them, beside such a picture, is a LOOK.
- LOOK for words cut off at the side (fixed panels and clipped boxes do not widen the page), for an empty screen, and for fewer letters on the first screen than 40 or than 40% of what the phone shows later.
- Every script file is held back, from whatever host: a page in one file that waits for a library has the same fault. They are held as long as the visit lasts, about two seconds, not for five: a slow PC would let them in before the picture.
- A page without script files gets no visit more.
- Half a window is no visit of its own: the guest who asked for less motion makes the window smaller, because nothing was pressed there and nothing is still sliding in. That costs under a second. Judged like the phone: wider is a FAIL, out of reach or cut words are a LOOK.

## Done When

- [x] `node scripts/page-check.mjs --test`: 39 of 39, three times, 20 to 21 seconds. A page whose last script sets the phone layout fails (788 px too wide), its twin with the layout in the HTML passes, a page in one file gets no visit more. Sixteen copies with one rule broken each: the self-test noticed every one.
- [x] Six existing pages (`harbour.html`, `explore.html`, `lifting-tracker`, `archive/social-studio`, `archive/wallpaper` and its `pals.html`): the old checks and the exit codes are the same as before, 23 to 26 seconds instead of 22 to 25.
- [x] Half a window, together with SHOWPIECE-7: self-test 46 of 46, and 49 of 49 after the review below. A page that fits a desk and a phone, upright and sideways, but not 720 px fails, and nothing else on it does. A copy that leaves the window wide is noticed (5 tests fail).
- [x] The page that started this, in its repaired version, with every visit: 0 failed, 22 fine, 81 of the 105 seconds in a container without a graphics card.
- [x] AGENTS.md and CLAUDE.md change together, and no line stands in both.
- [x] Review by Codex, 22 Dec 2026, of this task and SHOWPIECE-7 together: CHANGES, six findings, all repaired, each with a test that a copy without the repair fails. A page where html and body both hide what sticks out now gets its LOOK; what stands outside is compared one for one, so a strip that always sticks out excuses nothing else; a script error that only comes sideways or in half a window is a FAIL; the two window sizes are pinned by tests; 40,000 placed lines take 0.2 s instead of 7.6; the texts say "up to six visits" and name the LOOK. Second round: the repairs hold, two small leftovers (that comparison stopped after 60 and took two things with one name for one; a sentence in CLAUDE.md), repaired the same way after it. Two rounds are the limit, so Codex has not seen those last two.
- [x] Found while testing the repairs on a real page: a panel that scrolls inside and itself stands half outside the screen hid its cut words from every visit. Repaired and tested the same way; no new report on six pages of this repository and the page that started this.

INTENT: no expectation of an old test changed. Two test pages got more to find: the library of the faulty page moved into its `<head>`, and the waiting page got a script and, on a phone, a coloured bar.
TWINS: searched `scrollWidth` - found 2 other sites: the old phone check in the same file, kept so that its results stay the same, and `lifting-tracker/e2e/smoke.spec.js:80`, which compared with `innerWidth` and missed a page that is too wide on its phone (with a block 500 px too wide it measured 0 px on the Pixel 5, 756 px on the desktop); repaired in pull request 23. Searched "four visits" and "four times" - found 3 sites, all changed.
Untested: a real phone; the installed Chrome and Playwright on the user's PC; `ccx verify` and `scripts/test-external-tools.ps1` - next owner: the user or Codex, on the PC.
