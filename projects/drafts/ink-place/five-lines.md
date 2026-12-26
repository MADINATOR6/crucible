# Oblique Folio: lay a drawing on the arm

1. **Who, and then what.** An adult thinking about a tattoo, mostly on a phone. They try where a drawing could sit and leave with one message to the tattooer. The studio's owner sees at once that nothing is booked, promised or collected.
2. **The sentence.** You lay the drawing on the arm, and it bends with it.
3. **The one value.** The stencil on the arm: which drawing, where along and round the arm, how many centimetres, how far turned, line or shaded. The violet lines, the measure beside the handle, the sentence "Goes in the message: ..." and the message all come from it.
4. **The first five seconds.** 0 s: the finished picture with our fern, marked "Example". 1 s: a gloved hand slides it to the forearm and back, then turns and sizes it by the handle, with a caption headed "Example" that says what the hand does. About 9 s: it rests on the same fern. The first touch, key or wheel ends it for good. With less motion there is no show.
5. **The world.** The flash sheet taped to the bench, the violet stencil that a tattooer lays on before any ink, the plaster cast under one hard lamp. Bone, near-black, and violet as the only colour.

## The rule for the message

Until the visitor changes something, the drawing is our example and never goes in; the page says "Nothing yet: this is our example." From their first own change the whole stencil is theirs, and one button, "Keep this placement", takes it over. Undo back to the example takes it out again. What is missing is named once ("Not said yet: ...").

## Sources and boundaries

- "Adults only. Bring ID. The studio decides." is the invented studio's own rule from the owner's brief, not a statement of law. No health advice, no promised result, no prices.
- The questions (first tattoo, cover-up, day to talk, references) follow what a real consultation form asks: [Fabi Olaya, consultation](https://www.viveolaya.com/book), read for an earlier version of this page. Nothing was copied.
- The arm is an imaginary plaster cast, modelled by script (muscles as blended round cones) and rendered in Blender. Its hand, and the gloved hand of the example, are changed from the MIT licensed `generic-hand` in `@webxr-input-profiles/assets` 1.0.20 (model-licence.txt).
- The centimetres were measured on that cast, every 1.5 cm along it (`arm` in data.js). They are not the visitor's arm, and a screen does not show life size.
- The four drawings are made for this page in flash.js. `node make-drawings.mjs` writes the still pictures from the same data.
- Letters: Shrikhand and Schibsted Grotesk, SIL Open Font Licence (font-licence.txt).
- The name was searched for an earlier version without finding a tattoo studio called that; this is no trademark clearance.
- The page sends and stores nothing. Mail and text drafts carry no recipient.

## Checked on 26 December 2026

- `node check.mjs`: measured arm, centimetres in every place and all four pictures, bending, limits, still pictures equal to the script's, and what may enter the message.
- `node scripts/page-check.mjs projects/drafts/ink-place`: 0 failed, 0 to look at.
- Packed to one file (`node pack.mjs <file outside this folder>`, about 0.7 MB) and opened in Chromium in a scripts-only sandbox with every other host blocked: eight sizes, without scripts, without fonts.
- Played with a real mouse at four sizes, with touch and with keys: drag, handle, undo, sheets, message, answers, drafts, copy, way back, the show and its end, less motion, no frames at rest.
- The handle and its measure at 96 placements in eight sizes: nothing overlaps.

## Limits

- Not tried: a real phone, Safari, Firefox, a screen reader, and whether a mail or text app opens from the drafts.
- One arm in one pose, seen from the outer side only. The inside of the arm cannot be reached.
- Near the elbow the skin folds more than the measure knows, so a drawing laid across it is only a rough idea.
