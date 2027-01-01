# Shoal Vernier · Board Line

1. A surfer opens a shaping bay on their phone, sets a starting outline, then leaves with one enquiry a shaper can answer. The shop gets dimensions, wave context and a chance to discuss a rough price or a visit.
2. Pull the rail of the blank and the little wave beneath it takes the shape of the water it is sketched for.
3. One of three outline templates drives the rendered blank, nose and tail cut, length, width, approximate litres and wave drawing. The water someone actually surfs is a separate, optional field.
4. The first HTML frame is the finished clean-face example. The rail previews a softer outline once and returns; no preview automatically becomes a customer selection. Any touch, wheel or key stops it. Reduced motion keeps the finished still.
5. Marine-blue wall panels, a narrow strip of white light crossing a foam rail and cork-topped steel shaping racks. One workshop, then a cobalt shop docket, not an order or a booking.

## Sentence choices
- Pull the rail of the blank and the little wave beneath it takes the shape of the water it is sketched for. **Chosen.**
- Draw a longer nose across the lights and see which water profile it suggests.
- Slide a blank along the rack and take its dimensions to a shaper.

## Sources and design assumptions
- [Channel Islands: small-wave boards](https://cisurfboards.com/blogs/blog/surf-small-waves-better-how-to-choose-the-right-summer-board-for-you): broad nose and tail are examples used for soft surf. [7S Double Down](https://us.surfindustries.com/products/7s-double-down-shortboard) also gives real dimensions and a full nose in that context.
- [Rocket Wide Squash](https://cisurfboards.com/products/rocket-wide-squash) and [Channel Islands: tail comparison](https://shop-au.cisurfboards.com/blogs/news/britt-explains-board-tails-squash-vs-round-pin): reference for squash and round-pin terminology. [Goldie](https://cisurfboards.com/products/63-goldie-fcsii) is an example of a round-pin design for steep faces. The three wave studies here are illustrative starting points, not performance predictions or sizing advice.
- [Global Surf Industries](https://nz.surfindustries.com/pages/surfboard-finder-and-volume-calculator): volume is displacement in litres and depends on three dimensions. [NIST SP 811, Appendix B.9](https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9): inch to centimetre factor is 2.54. One litre equals 1,000 cubic centimetres. Real-unit dimensions here are proposed sizes for fictional blanks, not stock claims.
- Rough litres = length × width × nominal thickness (all in cm) × assumed outline/foil coefficient ÷ 1,000, rounded to a whole litre. Coefficients are explicit modelling assumptions, not certified measurements. Each length and width in cm is rounded to a tenth.
- The business name and mark, room, three boards and wave drawings were made for this sample. An exact-name web search for “Shoal Vernier” with surfboard/shaper terms returned no matching builder; this is not trademark clearance.

## Opening and checking this draft
Open `index.html` directly, or run `node check.mjs --pack /tmp/board-line.html` and open the standalone file. The page has no runtime dependency. The six original WebP plates are locally rendered geometric models, not customer photos. Nothing is stored. A recipient-free email or text draft opens only when its link is deliberately pressed; a user must pick the destination and send it.

**Checked:** Node arithmetic and omission rules; the rendered first frame with scripts blocked; drag with a native mouse event and keyboard/tap selection; the complete message flow and encoded draft bodies inside a scripts-only sandbox with an opaque origin; reduced-motion logic with a simulated preference; ten full-resolution viewport captures in `shots/`. The sample presentation has no request loop after the first demonstration.

**Test limits:** The system Chromium launcher was present without its engine; the shared Playwright download was denied. Captures and interaction checks therefore used Qt Chromium 83 with software rendering. No physical phone, assistive-technology session, current Chromium or native email/SMS app was tested. The three rail positions snap to studies, rather than providing free-form CAD, and the litres are modelling estimates.
