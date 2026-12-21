# SHOWPIECE-3: what the third trial taught

Goal: put into the guide, the kit and the checker what two flat pages for the same client job showed (one built with the guide, one without; two blind judges).

## Decisions

- The guide asks who pays, not only who opens the page. The brief said "their pitch to an estate agency"; the guided page gave the agency two lines in its footer, and one judge took the other page for that.
- `drag()` in the kit always wrote `touch-action: none`, so a phone could not scroll past a wide scene. It now keeps what the page's CSS says; without such a rule nothing changes.
- The checker swipes twice over the phone page when there is more than 200 px below. If nothing moves, it says LOOK, not FAIL: a page may want it so.
- The points (0 to 14) and their limit stay as they are; the question about the one who pays has no points.

## Done When

- [x] `node scripts/page-check.mjs --test`: the two new tests fail on the old kit and checker and pass now, with all others.
- [ ] `ccx verify`, and a short check by Codex (the skill folder is Claude's and Gemini's own access).

TWINS: every use of `drag(` and of `touch-action` in the skill: `harbour.html` sets its own `none` and does not scroll, so it stays. The four pages built so far scroll under a finger (measured by swipe) or have nothing below.
INTENT: the two test pages became longer, so that there is something to scroll; no expectation was dropped.
Untested: a real phone; other browsers than Chrome.

## Question for the reviewer

1. Is `drag()` right for an element with no CSS rule, with `pan-y`, with `none`, and for one that is not in the document yet?
2. Can the new swipe in `check()` raise a false LOOK, or change a later verdict or picture?
3. Do the new sentences in `SKILL.md`, `Reference/Team map.md` and `cloud/README.md` say only what the trial shows (numbers in this file's Goal and in the Team map line)?
