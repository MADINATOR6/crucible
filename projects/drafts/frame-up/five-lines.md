# Finch Notch, picture framer

1. **Who, and then what:** Somebody with a print, canvas, jersey or medal to frame, mostly on a phone at home. They leave with one short message a framer can answer. The framer gets piece, sizes, moulding, mount, glass and date, and reads what is still open instead of a guess.
2. **The sentence:** You slide the corner of the frame around your picture, and the wall shows what it becomes.
3. **The one value:** The framed piece in centimetres (piece, moulding, mount). From it follow the mitred sides, the mount's window, the rules along the edges, the hanging height above a sofa two metres wide, the small wall label and the message.
4. **First five seconds:** 0 s: a finished room wall in late sun with a walnut frame around the finch, without any script. 1 s: the mount opens to 9 cm and closes again, marked "Example". Then it rests on the true example, 58.6 × 43.6 cm. The first touch, key or wheel ends the show for good. With reduced motion there is no show.
5. **The world:** The corner samples that hang on a framer's wall, the mount board with its white cut edge, the small label beside a hung picture. Oxblood plaster, a flax sofa, one low sun through a barred window from the upper left. All words stand on wall labels in one roman text face.

## Sources and limits
- Trade, materials, kinds of piece and the visitor's way through the page: the owner's Six Trades brief, Frame-up. The firm, the example and the four moulding sizes are invented. No prices, reviews, stock or credentials.
- [Frame It Easy, How to Measure a Picture Frame](https://www.frameiteasy.com/learn/how-to-measure-a-picture-frame/): artwork is measured width by height, and mount and moulding add to both sides. The page adds them flat. Rebate, overlap of the mount, clearance and depth are not in the sum, so the sizes are for a first talk, not for cutting.
- Name check of 25 December 2026 ("Finch Notch" with frames, framing, picture framer, Australia and worldwide): no framing business of that name surfaced. That is not a trademark clearance.
- The room, the mouldings and the samples were modelled by script for this page and rendered in Blender; nothing was downloaded. The finch is this project's own drawing. The room picture is to scale on the plane of the wall; the sofa stands in front of it and looks a few per cent larger.
- The wall takes pieces up to 200 × 150 cm; the page says so when a larger size is typed.
- Letters: Libre Caslon Text, SIL Open Font License, text in font-licence.txt.
- Sizes, limits and all arithmetic: data.js. The page names no other host and stores nothing. A chosen photo is read by the page on the device only; raster files only, checked by their first bytes.

## Verification
- `node check.mjs`: passes (sizes, hanging height, four corners, photo proportions, the still page against data.js, the message).
- The packed single file in a scripts-only sandbox with every host blocked: eight sizes from 1920 × 940 to 360 × 740 and 844 × 390, without scripts, without the font and with reduced motion. No error, no foreign request, no text under 13 px, no control under 44 px, nothing cut.
- A play test in Chromium, 48 checks: the show and its end, all four corners by mouse, a finger drag, arrow keys, undo, glass, samples, step back by button, wheel and pinch, own photo, a disguised file refused, message with some and with all choices, copy, way back with everything kept, reduced motion, no drawing loop at rest.
- `scripts/page-check.mjs`: 0 failed, 0 to look at.

## Not tested
- A real phone, Safari and Firefox, a screen reader, and handing a draft to a real mail or text app.
- Browsers without registered custom properties: the step back then jumps instead of gliding.
