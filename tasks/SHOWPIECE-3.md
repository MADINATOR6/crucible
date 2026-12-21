# SHOWPIECE-3: what the third trial taught

Goal: put into the guide, the kit and the checker what two flat pages for the same client job showed (one built with the guide, one without; two blind judges).

## Decisions

- The guide asks who pays, not only who opens the page. The brief said "their pitch to an estate agency"; the guided page gave the agency two lines in its footer, and one judge took the other page for that.
- `drag()` in the kit always wrote `touch-action: none`, so a phone could not scroll past a wide scene. Now a rule without weight (`:where([data-drag])`) says it, so every rule of the page wins, also for a scene that is put into the page later; without such a rule nothing changes.
- The checker swipes twice over the phone page when there is more than 200 px below. If nothing moves, it says LOOK, not FAIL: a page may want it so.
- The points (0 to 14) and their limit stay as they are; the question about the one who pays has no points.

## Done When

- [x] `node scripts/page-check.mjs --test`: the two new tests fail on the old kit and checker and pass now, with all others.
- [ ] `ccx verify`, and a short check by Codex (the skill folder is Claude's and Gemini's own access).

TWINS: every use of `drag(` and of `touch-action` in the skill: `harbour.html` sets its own `none` and does not scroll, so it stays. The four pages built so far scroll under a finger (measured by swipe) or have nothing below.
INTENT: the two test pages became longer, so that there is something to scroll; no expectation was dropped.
Untested: a real phone; other browsers than Chrome.

## Reviews

First look, Codex, on 5d5d76b: one finding, repaired: `drag()` on an element that is not in the page yet still wrote `none` over a later rule. The kit test now covers an element without a rule, one with a rule in the stylesheet, and one that comes later. Its remark on attribution is repaired in the two texts. Kept: both swipes start in the middle of the screen, where a thumb starts; a page that scrolls only at its edges gets a LOOK, not a FAIL. The plugin sentences in `cloud/README.md` rest on Claude's own runs of the same day (skill list of two fresh sessions).

## Question for the reviewer (second and last look)

Only what changed since 5d5d76b: is `drag()` right now for all four cases (no rule, `pan-y`, `none`, put into the page later), and is anything else in the diff wrong?
