# Shoal Vernier: pull your board to shape

1. A surfer in New South Wales opens the page on a phone or a desk computer, pulls a foam blank into the board they have in mind and leaves with an order card a shaper can answer. The workshop gets length, width, nose, tail, tail shape and the waves, instead of "something around six foot".
2. Pull the rail of the blank and the board becomes the one for your waves.
3. The one value is the outline. Foam, pencil numbers, centimetres, litres, the words for the waves, the mark on the tape and the card all come from the same rounded measures.
4. At once: a finished blank on its racks, marked "example". After a second the rail widens and returns by itself. The first touch, key or wheel ends that for good. With reduced motion nothing moves by itself and every change is immediate.
5. A shaping bay seen from above: sea-blue paint and one long tube at rack height, raking across the foam; the shaper's pencil along the stringer; ply tail templates, masking tape and foam crumbs.

## Playbook
Showpiece, no helper. It asks for a page where the client's own thing moves, which is this job.

## How it works
- `data.js` holds the facts and the arithmetic. Each side of the widest point is one smooth curve that passes exactly through the width given 12 inches in from its end. Length, width, nose and tail are pulled; thickness comes from the starting outline and is the shaper's to set.
- Rough litres = area of the outline × thickness × 0.7488. That one share, for foil and round rails, is an assumption, chosen so that the three starting outlines keep 36, 33 and 33 litres. Their lengths and widths are unchanged; their nose and tail widths were set for this sample.
- `foam.js` paints the blank pixel by pixel from a height field, with one strong and one weak lamp. `bay.js` is the hand, the weight, the pencil and the card.
- The room, its racks and the tail templates were modelled and rendered for this page in Blender. The blank shown before any script runs was painted by `foam.js` itself.

## Sources, carried over from the first draft and not opened again
- [Channel Islands: small-wave boards](https://cisurfboards.com/blogs/blog/surf-small-waves-better-how-to-choose-the-right-summer-board-for-you) and [7S Double Down](https://us.surfindustries.com/products/7s-double-down-shortboard): fuller nose and tail for soft surf.
- [Rocket Wide Squash](https://cisurfboards.com/products/rocket-wide-squash), [tail comparison](https://shop-au.cisurfboards.com/blogs/news/britt-explains-board-tails-squash-vs-round-pin), [Goldie](https://cisurfboards.com/products/63-goldie-fcsii): names of tails, round pin for steep faces.
- [Global Surf Industries](https://nz.surfindustries.com/pages/surfboard-finder-and-volume-calculator): litres depend on three dimensions. [NIST SP 811, B.9](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9): one inch is 2.54 cm.

## Boundaries
- The workshop, its name and the three outlines are invented. The first draft reported a web search for the name without a match; that is not trademark clearance.
- The words for the waves are a rule of thumb made for this page (width, nose, tail, length to width), a start for a talk. They are neither sizing advice nor a promise.
- No prices, no recipient. The page sends and stores nothing; closing it clears everything.
- Fonts: Cabin and Covered By Your Grace, SIL Open Font License, see `font-licence.txt`.

## Opening it
Open `index.html`, or `node pack.mjs /some/other/folder/board-line.html` for one file. `node check.mjs` tests arithmetic, message rules and files.

## Checked on 26 December 2026, in headless Chromium
- `node check.mjs`: units; the three outlines at 36, 33 and 33 litres; 1,500 outlines through their measures; litres always rise with length, width, nose, tail and thickness, without a jump; numbers in the message equal those on the board; omissions; the painter.
- `scripts/page-check.mjs`: 0 failed, 0 to look at.
- The packed page in a scripts-only sandbox at the eight sizes in `shots/`, without scripts, and without fonts. The largest outline at four sizes: nothing off the screen.
- Played there with a real mouse drag on the rail at four places, touch taps and a touch drag, and the keyboard: undo, start again, the show and its end, limits, the card with and without a choice, copying allowed and refused, the way back, reduced motion, turning the phone. No picture is requested at rest.

## Limits
- No physical phone, no Safari or Firefox, no screen reader session, no real mail or text app.
- Thickness cannot be pulled. The outline is a drawing aid, not a cutting file; rocker and rails are left to the shaper.
- Windows wider than about 2.4 to 1 were not looked at.
