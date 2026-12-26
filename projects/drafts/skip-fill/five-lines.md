# Wattle Lug / skip-fill

1. A NSW householder, mostly on a phone, builds a rough load and leaves with a list a skip operator can answer. The operator gets the materials, the place and the day, not a fake booking.
2. You throw your old things into the skip, and it grows to the size your pile suggests.
3. The one value is the load. What lies in the skip, the skip's size, the stencil on its wall, the dashed line inside, the note about heavy waste and the message all follow it.
4. At 0 s a full 2 m³ skip stands on the driveway, labelled as an example. After about 1 s the boxes fly in and it grows to a 4 m³ skip. The first touch, key or wheel ends the show. The first thing a visitor throws in starts their own empty load.
5. The world: a worn yellow skip with lifting lugs, a suburban driveway in afternoon sun, and a pink carbon-copy docket on a wire. The docket is the way to the message.

## Three sentences considered
- You throw your old things into the skip, and it grows to the size your pile suggests. **Chosen.**
- You weigh up loose piles against a steel bin and leave with its load docket.
- You peel back a skip wall to see where the weight is hiding.

## How the pieces pack
`data.js` packs whole boxes, in metres. No two share space, all stay within the walls, none floats. Heavy things go in first. The order in which things were thrown is kept while the pile stays low; otherwise other orders are tried. The size rule goes by volume alone, so a load can fit by volume and still stand above the rim. The dashed line shows the volume as if it lay level.

The renders and the arithmetic use one camera without perspective, so a piece looks right wherever it lies. Sun or shade on a piece is worked out from the walls and the other pieces. Pieces do not cast drawn shadows on the skip's walls.

## Sources and boundaries
These pages were read for the first draft and not opened again for the rebuild.
- [7 Skip Bins' size and waste guide](https://www.7skipbins.com.au/skip-bin-guide/): length × width × height gives rough volume; an operator tells mixed, heavy and soil loads apart; driveway, street and access are useful details.
- [Ezi-Bin's range and FAQ](https://www.ezibin.com.au/): example NSW capacities of 2, 4, 6 and 8 cubic metres; heavy loads may reach a weight limit before the space is full.
- [NSW EPA on household problem waste](https://www.epa.nsw.gov.au/Your-environment/Recycling-and-reuse/household-recycling-overview/find-crcs-or-hcco): batteries, paint and gas bottles do not belong in a mixed skip. The page gives no handling or legal advice.
- The size of each piece is an invented box for the picture, not a measurement. The four skips hold their named volume to the low loading edge; their shape is illustrative, not a maker's drawing.
- Wattle Lug is invented. The first draft's search found no skip firm of that name; it was not a trademark search.
- Every picture was modelled and rendered by script in Blender for this page. Letters: Barlow Condensed, Libre Franklin and Saira Stencil One (`font-licence.txt`).

## Verification
Run on 26 December 2026 with Chromium through Playwright:
- `node check.mjs`: volumes, size limits, message wording, the four skips, 305 packed loads (no shared space, inside the walls, nothing floating, same load packed the same way), and the first picture against the arithmetic.
- The page packed into one file by `pack.mjs` (1.9 MB) and opened in a scripts-only sandbox with every host blocked: eight sizes, without scripts, without fonts.
- A play test with a real mouse, touch and keyboard: the show and its end, drag in, drop beside, fast taps, take out, undo to empty, message with two choices, copy, way back, reduced motion, over 8 m³, the 10 m³ stop, no drawing at rest.
- `scripts/page-check.mjs`.
- Contrast of the words measured against the darkest 5% of the picture behind them at all eight sizes: 4.7 or more, except "Armchair" at 720x900 (4.3, one letter crosses a shadow). The slanted size on the steel could not be measured this way.
- `shots/`: eight sizes of the first screen after the show, and the message at two sizes.

## Limits
- Chromium only. Not tried: the "message is selected" fallback (the older copy command always worked), a real phone, a screen reader, real mail and message apps, a real operator.
- The page stops at 10 m³ and says so. Above 8 m³ it points to a second skip.
- Pieces that cover each other in a ring can be painted in the wrong order; `check.mjs` keeps this under 0.2% of pairs.
- Only five kinds of things, one size each.
