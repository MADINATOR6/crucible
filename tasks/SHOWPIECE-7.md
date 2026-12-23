# SHOWPIECE-7: a phone held sideways

User request, 22 Dec 2026: a 3D page passed every check, and at 844 x 390, a phone held sideways, an open card lay on a sign, so two texts ran into each other. The checker only held the phone upright (360 x 780).

## Goal

`scripts/page-check.mjs` visits the page once more at 844 x 390 with touch: FAIL when it is wider than the screen, LOOK when placed words lie on other placed words, and its picture stands on the sheet as "phone sideways".

## Write allowlist

`scripts/page-check.mjs`, `.claude/skills/showpiece/SKILL.md`, `AGENTS.md`, `CLAUDE.md`, `tasks/SHOWPIECE-7.md`

## Decisions

- Built on commit 3263a01 (pull request 22, now SHOWPIECE-6), because both change the same file. Its visit is used as it is.
- The width verdict is the one of the upright phone, moved into one helper that both visits call. So a page that hides what sticks out gets a LOOK here too, not a FAIL, also when html and body both hide it.
- "Placed" means that the words, or something around them, are `fixed` or `absolute`. Measured are the words, line by line, less a fifth of the height above and below, which is air.
- "Visible" is asked of the browser at the spot where the words meet, not read from the styles. Taken literally, the rule of the request (placed, not hidden, words overlap) gave 23 false alarms on 58 small trial pages made to fool it, this one none: words for screen readers, menus off the screen, cut-off slides, a page behind a waiting screen, a bar over a page that is itself placed, letters on a ring.
- Not reported: a box wholly behind something solid; a page that scrolls away under a bar; a word on its own copy; two single letters (a ring, a headline set letter by letter); what lies past the edge of a page that cannot scroll.
- One line for every two boxes, also further down the page. Always a LOOK: large faint words behind others can be meant that way.
- The clock for the whole check goes from 90 to 105 s, the share of the sixth visit. On a page made slow on purpose the check takes 92 s instead of 81: with the old clock a page that passed would have failed.

Not found: words in the normal flow under a card (every bar covers those), words drawn into a canvas, cards that open only after a press, and a main picture that is too small, the other half of the fault that started this. What stands there when the page opens is on the sheet; a card that opens after a press is not.
Can be a false alarm: words wholly hidden by a picture, a gradient or a card of blurred glass, because only a plain background colour counts as solid.

## Done When

- [x] `node scripts/page-check.mjs --test`: 44 of 44, 22 to 23 seconds (39 of 39 in 20 before). A small page whose card meets the heading only at 844 x 390 gives the LOOK; its twin, where the card lies on the box of the heading but not on its words, does not. 22 short cases, each for one rule. 30 copies with one rule or part broken each: the self-test noticed every one.
- [x] Eight existing pages (`harbour.html`, `explore.html`, the scroll-site template, `lifting-tracker`, `archive/social-studio`, `archive/wallpaper` and its `pals.html`, `tools/crucible-cockpit/public`): the old checks and the exit codes are the same as before, about 5 seconds longer each (27 to 31 instead of 22 to 26). Neither new check found anything on them, and their pictures agree.
- [x] A copy of `harbour.html` with its heading pinned to the top and its card to the bottom, as in the request: the new visit alone reports the card on the words, and the picture shows it.
- [x] The page that started this, in its repaired version: nothing sticks out and no words on each other at 844 x 390, and the picture agrees. The card that opens there after a press is not part of the visit (Not found, above).
- [x] AGENTS.md and CLAUDE.md change together, and no line stands in both.
- [x] Review by Codex, 22 Dec 2026, together with SHOWPIECE-6 (the findings and repairs stand there).

INTENT: no expectation of an old test changed. The helper of SHOWPIECE-6's small test pages now starts each one from an empty tab, so that no page inherits the last one's scroll position.
TWINS: searched "five visits" and "five times" - found 3 sites, all changed. Searched `px wider than the screen` - found 1 other site: SHOWPIECE-6's visit, which measures `body` too and has its own words, left as it is.
Untested: a real phone; the installed Chrome and Playwright on the user's PC; `ccx verify` and the whole of `scripts/test-external-tools.ps1` - next owner: the user or Codex, on the PC.
