# Extra 3 · Vellum Cicada

Start: Wed 23 Dec 2026 at 00:10:25 UTC / 11:10:25 AEDT.

## Five-line brief, before implementation

1. **Who and what:** An adult on their phone wants to ask an Australian tattoo studio for a price. They leave with a readable brief. The artist gets style, body area and side, approximate dimensions, colour and timing without chasing six answers.
2. **The sentence:** You press a flash drawing onto a chosen spot on a paper figure, and the same mark becomes your enquiry. Alternatives considered: enlarge the transfer against a ruler; lift a tracing sheet to compare ink treatments. The first gives the adult a useful decision and the artist a particular placement.
3. **The one value:** A single stencil specification drives the full-size flash, the placement on the figure, the bench label and the text taken away. No pricing or booking state exists.
4. **First five seconds:** A complete, labelled example opens with ink on the figure. A short demonstration uses the real placement control once and returns to rest; first touch/key/wheel cancels it. Reduced motion starts and stays still.
5. **The world:** Prussian-blue carbon transfer paper, an artist’s black registration marks and an inked tracing of insect wings. The flash page and placement sheet lie together on the dark workbench; no unrelated cards or stock photography.

The supplied guide and its kit were read through the source repository before implementation. Exact-phrase web searches for `"Vellum Cicada" tattoo studio Australia` and `"Vellum Cicada" tattoo` surfaced other material, including [an artist working on vellum](https://www.danielleraemiller.net/), but no studio of that name. This is a public-web sanity check, not legal name clearance.

## Delivery

Finished Wed 23 Dec 2026 at 00:16:11 UTC / 11:16:11 AEDT, 5 minutes 46 seconds after the corrected assignment started and inside the original helper window. Files in this folder:

- `index.html`: the complete local page; no build, linked assets or external requests.
- `artwork-review.webp`: explicitly labelled composite of actual SVG artwork in small and large study sizes, plus an edited arrangement. **Not a whole-page browser screenshot.**
- `NOTES.md`: this brief and test record.

## What was exercised

Read the delivered HTML entry point, then ran its embedded JavaScript in Node against the controls extracted from that file, with a minimal DOM and clipboard test double. Checked complete pre-JavaScript example text, the timed placement example and first-input cancellation, no timers under reduced motion, tapping the flash to turn the sheet, tapping a body area and synchronising the equivalent native controls, all three designs, line-weight and ink changes on both impressions, placement side, size, preferred/flexible dates, single-edit undo including a size drag, date formatting, and exact text passed to copy. Forced both clipboard fallbacks and checked the selected text and manual-copy message. Example test: red-and-black wattle, blackwork, right shoulder blade, 11 cm, Wed 3 Feb 2027. Static checks covered labels, focus styles, unique IDs, absence of submission/network code and the absence of remote assets.

The visual check rendered the SVG proof and body-placement artwork for 360 px and 1280 px layouts, then inspected an edited state. One refinement pass added more legible engraved details, made the flash proof itself a control, and removed a garment seam that made shoulder-blade placement ambiguous. The second inspection checked both sizes and the alternate design; see the composite.

## What remains unverified

Tried the actual local-file entry point with installed Chromium; the launcher failed with exit 127 because its browser binary was missing. The managed browser does not allow file URLs, so there is no full-page browser capture. The guide’s Chromium checker and independent judging were not run; do not treat this as a client-presentation pass. Whole-page overflow, physical touch and keyboard operation, screen-reader output, native date pickers and actual operating-system clipboard permissions/paste are unverified. The SVG artwork studies and mocked interaction checks do not substitute for those tests.

The page is a local example only. No booking, enquiry transmission, account, persistent storage, medical guidance, payment, external asset download, deployment or publication.
