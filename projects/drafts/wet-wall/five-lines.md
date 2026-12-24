# Splayfin Bathrooms 

1. **Who, then what:** A NSW homeowner sketches a bathroom idea on their phone and leaves with one editable enquiry. A renovator receives the fixture changes, known details and gaps together.
2. **Chosen sentence:** You move the shower, toilet and basin, and the pipes under the floor show what has to move with them.
3. **One value:** The place of a fitting along its wall drives the fitting, the pipe to it, the floor blocks that lift out above that pipe, the count, and the line in the message.
4. **Five seconds:** A finished room with a labelled example: the shower stands 0.9 m forward, its new pipe glows, a dashed line marks the old place. Once, it goes home and comes back. The first touch ends it. The example never enters the message.
5. **World:** Glazed pink finger tiles, terrazzo, bright copper. The house is cut open so that the hall floor and the plaster fill the screen.

What changed against the first draft: the floor really opens where a pipe runs; the handles sit on the fittings, so the chooser, the slider and the switch for "keep" are gone; the "largest clear patch" is no longer shown (nobody asks a renovator for it), its arithmetic stays in `data.js` and in the check; the room size is a line in the message and no longer redraws the example room.

## Other sentences considered

- You draw a copper line across the room and see which fixture it reaches.
- You pick up a tile and see a fitting's original connection underneath.
- **Selected:** You move the shower, toilet and basin, and the pipes under the floor show what has to move with them.

## Evidence and limits

- NSW licensing: [NSW Government, Plumbing, draining and gasfitting work](https://www.nsw.gov.au/business-and-economy/licences-and-credentials/building-and-trade-licences-and-registrations/plumbing-draining-and-gasfitting). Use a licensed plumber to assess and carry out plumbing work.
- Shower footprint: [Reece, Posh Bristol square base](https://www.reece.com.au/product/p-1710001), 900 × 900 mm. Used only as a dimension reference.
- Basin footprint: [Reece, Caroma Tribute 500 wall basin](https://www.reece.com.au/product/caroma-tribute-rectangle-500-wall-basin-1-taphole-2320148), 500 × 400 mm.
- Toilet footprint: [Reece, LAUFEN Pro A suite](https://www.reece.com.au/product/p-9504207), pan width 360 mm, projection 650 mm.
- Room size and fixture positions are **invented sketch inputs**, not requirements, survey data, construction drawings or a compliance check. One line per fixture represents a possible changed connection, not a count of actual supply and waste pipes. The clear patch is the largest axis-aligned rectangle avoiding all three bounding footprints, not total available area, circulation clearance or an accessibility claim.
- The wordmark, fitting symbols, room drawing and palette are original. Web name search for “Splayfin Bathrooms”, “Splayfin Bath” and “Splayfin” renovation Australia returned no matches. Not a trade mark clearance.
- `three.min.js` (three.js 0.188.0, MIT, licence at the top of the file); Rubik (SIL Open Font License 1.1, `FONT-LICENCES.txt`, from Fontsource). `kit.js` and `stage.js` are Crucible's own. `poster-*.webp` are pictures of this page's own scene; take them again after a change to `room.js`.
- Check: `node projects/drafts/wet-wall/check.mjs`.
- No storage, tracking, uploads or remote assets. Mail and text open the device's composer without recipients; the visitor chooses a real firm and attaches photos themselves.
