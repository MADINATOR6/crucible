# Oblique Folio / Placement study

1. A prospective adult visitor tries a stencil on a phone and leaves with one editable-by-choice consultation enquiry. An owner can see its text before deciding whether to use it.
2. You lay the drawing on the arm, and it bends with it.
3. One transfer state (motif, longitudinal station, position around the cast, centimetres, rotation, and finish) drives its projected lines, readout and the choices the visitor actually includes.
4. A fern is already on a side-lit plaster cast in the first HTML picture. A single scripted example gently moves the plotted mark and rests. A press, key, scroll or reduced-motion preference ends the demonstration.
5. Bone-white plaster, a soft-black registration bed, and vermilion proofing marks; a folio wordmark and the tall italic of an atelier specimen label.

## Three candidate sentences
- You change a rough idea into a line for the studio.
- You turn an archive plate until its drawing faces you.
- **You lay the drawing on the arm, and it bends with it.** This moves the actual object in the brief.

## Sources and scope
- Owner's “Six trades” job 4 brief, tattoo studio section and common quality bar: original artwork choices and sample studio policy (“Adults only. Bring ID. The studio decides.”). This is the invented studio's policy, not a statement of law. No advice on health. No artist or customer is depicted.
- [Fabi Olaya, tattoo consultation](https://www.viveolaya.com/book), read for the categories of a real enquiry: placement, approximate size, idea, reference images, first tattoo and cover-up. No prices, designs, names or policy were borrowed.
- [BIPM, SI prefixes](https://www.bipm.org/en/measurement-units/si-prefixes), read for metric scale. The cast has an illustrative **9 image units per centimetre**, not a measurement of the user's body. Screen size and an arm's curvature affect the apparent size.
- Web search for [“Oblique Folio” tattoo studio](https://www.google.com/search?q=%22Oblique+Folio%22+tattoo+studio) returned generic design and unrelated results; no close same-trade business appeared. Not a trademark clearance.
- Four marks, custom folio monogram and plaster relief are original drawings/modelled surfaces for this sample. No stock imagery, real-person photo, artist portfolio or third-party runtime library.
- Kit.js principles adapted: reduced-motion check and one cancellable demonstration. No storage, downloads, external resources, mail recipient or SMS number. Sharing opens a draft only; the visitor chooses a recipient and sends it in their own app.

## Run and verification
- Open `index.html` directly. `node check.mjs` checks centimetres, curved projection, line/shaded differences and the never-assume message rules. To make one portable document: `node pack.mjs > placement-study.html`.
- Opened the real entry point in Qt WebEngine/Chromium 83 and inspected the eight requested cast views and two message screenshots at their native sizes. In the complete test case the visitor explicitly selected Swallow, forearm, 7 cm, 15°, shaded; confirmed the setup; then answered first tattoo, cover-up, talk day and references. Also checked the untouched and partly answered versions.
- Exercised a native press/drag/release from upper arm to forearm, keyboard movement, all controls used in that case, page/back focus, and the generated mail/SMS bodies. Both URI bodies exactly matched the visible note and specified no recipient. No outside application was opened.
- Tested the one-file version inside an opaque-origin iframe with `sandbox="allow-scripts"`: artwork present, message tests passed, zero captured application errors, and zero animation frames when the reduced-motion preference was emulated. Verified the complete initial plate separately with both author scripts withheld.
- No new Chromium binary was available (system launcher has no payload; Playwright cache empty; shared approved download was refused). The fallback emitted host locale/network-monitor warnings, not page-script errors. No WebGL is required. Physical phone touch, current Chromium, Safari, assistive technology, native mail/SMS handoff and physical dimensional fit were not verified.
- The main visual limitation is the idealised single-pose shoulder/arm; its curved stencil is a studio placement study, not a photoreal prediction.
- After independent phone review, added an explicit note adjacent to the early mobile/short-viewport action: "Only the details you choose go in the message." The lower action likewise states that unchosen details stay out. Re-captured and checked all ten views. The unchanged sample-omission test and complete-enquiry test passed again.
