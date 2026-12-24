# Drip Line / Foldfin Roofworks

1. **Who, then what:** A NSW resident looking at a ceiling mark on a phone leaves with a single factual message for a roofer, not a diagnosis. The roofer can decide what to ask next or whether to visit.
2. **Sentence:** You press the stain on the ceiling, and the roof above it lifts off to show where the water may come from.
3. **One value:** An illustrated stain position controls the highlighted roof detail, the water path, and a suggestion for a photo from the ground. Only an intentional choice enters the enquiry, as a ceiling location, never as the cause.
4. **Five seconds:** An already open sectional model shows a sample stain; once, the example changes position, lifting the corrugated skin farther. It rests. The first pointer, key or scroll stops the demonstration; reduced motion skips it.
5. **World:** Folded zinc on the roof, the sawn ends of rafters, a brown tide mark on plaster. A storm-blue inspection bench, a cold blue water trace and one orange enamel mark.

## Three candidate sentences
- You press the stain on the ceiling, and the roof above it lifts off to show where the water may come from. **Selected:** the customer's observation drives the roofer's object.
- You peel up a strip of roof and see the ceiling hidden below it.
- You pick up a camera and line up a ground-level view of the roof.

## Evidence and boundaries
- [Australian Government NEMA: Reduce the rain driven by wind entering your house](https://www.nema.gov.au/our-work/resilience/national-resilience-action-library/reduce-rain-driven-wind-entering-your-house), sections on flashing and eaves gutters: these are possible routes into a building, not a way to diagnose a leak by its stain.
- [Queensland Building and Construction Commission: Roof flashings](https://www.qbcc.qld.gov.au/news/roof-flashings), “Examples of roof flashings”: flashings can be involved at pipe penetrations and capping. The drawing is not an inspection or a repair detail.
- [NSW SES: Electricity, gas and water safety](https://www.ses.nsw.gov.au/plan-and-prepare/electricity-gas-and-water-safety) and [NSW SES Recovery Guide, storm quick reference, p. 4](https://www.ses.nsw.gov.au/sites/default/files/2024-02/210328nsw-ses-recovery-guide.pdf#page=4): keep clear of wet electrical items, isolate mains only if safe, and contact a licensed electrician.
- [NSW Government: What to do immediately after a flood or storm](https://www.nsw.gov.au/emergency/floods/recover/immediately-after): photograph damage when safe; do not enter damaged buildings. [NSW Government: Renewable energy sources and Cyclone Alfred, p. 1](https://www.energy.nsw.gov.au/sites/default/files/2025-03/Factsheet_Renewable-Energy-Sources_Cyclone-Alfred.pdf#page=1) expressly advises inspection from a distance, not from the rooftop. This exercise allows ground photos only; a photo is optional.
- Photo framing, stain positions, illustration geometry, section labels and sample path-to-stain pairings are editorial examples, not measurements or roof design rules. The six enquiry fields are specified by the owner. No result, price or licence is promised.
- Invented identity: “Foldfin Roofworks”. Exact-phrase web search and “Foldfin roofers roofing roofworks NSW Australia” returned no same-trade name match on 24 Dec 2026 (UTC). Not a business-register or trade-mark clearance.
- Showpiece kit: adapted the first-interaction stop and reduced-motion ideas only. No storage, sound, external runtime assets, backend, uploads or automatic sending.

## Verification
- Opened the actual relative file URL in installed Qt WebEngine (Chromium 83, offscreen). Captured and inspected 360 × 740, 390 × 844, 720 × 900, 1440 × 900 and 844 × 390. The five JPEGs in `shots/` are original-dimension viewport captures, encoded at quality 95 with no chroma subsampling; no elements were composited or substituted.
- At all five viewports: the roof, the complete primary action and all three stain controls were within the first screen. DOM measurements found no horizontal overflow, no measured visible text below 13 px, no visible button/link shorter than 44 px, and zero external resource requests. The offscreen host printed system locale/device warnings, but the page emitted no JavaScript console errors during these runs.
- Inspected the actual sectional SVG twice, raising the roof and exposing the central mark and end truss. Corrected the browser's missing arrow glyph and flex spacing and recaptured all five viewports. With both application scripts withheld, the finished scene and camera prompt were still present and correctly laid out at 360 × 740.
- Passed 25 actual browser interaction assertions at 844 × 390: blank sample not claimed, clickable stain targets, all three roof/trace/photo states, optional fields and the last-line missing list, removal, preserved edits on return, and exact email and SMS body encoding. No external app was launched.
- Also checked the scripts with a local DOM harness for reduced motion, the first-key demo stop, clipboard success/manual-selection fallback and the iOS SMS URI. Inspected parsed HTML/SVG, syntax, asset references and absence of network/storage APIs. Runtime payload is 50,710 bytes. No full desktop Chrome, physical phone, real clipboard/mail/SMS application or actual roof inspection was tested.
