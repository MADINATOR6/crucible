# Golden side — Tilt & Sill (Example)

1. **Who / then what:** A homeowner or listing agent on a phone turns a model to match the front door, then leaves with one editable shoot enquiry. A photographer gets the access and coverage details needed for a rough quote.
2. **Sentence:** You turn the house on the compass, and see at what hour its front is in the sun.
3. **One value:** The front bearing drives the model, its relation to the simulated sun, the front-light window and the order of a sample room list. The date, reference location and local clock set the sky, not the house.
4. **Five seconds:** A finished architectural model and matching light reading are present in HTML. The sample turns once and settles; touch, key, scrolling or reduced motion stops the demonstration. The demonstration never counts as the visitor's choice.
5. **World:** A photographer’s crop marks, a sun-warmed architectural model and the numbered edge of a film frame. Warm amber light, a slate standing-seam roof and dark contact-sheet typography.

## Three sentences considered

- You turn the house on the compass, and see at what hour its front is in the sun. **Chosen.**
- You wind through the day, and the shadow of the roof crosses the doorstep.
- You line up the front door with the light, and the rooms arrange themselves into a shot list.

## Sources and assumptions

- User’s six-page brief: region, customer, trade, required fields, illustrative firm and no-send/no-storage conditions.
- [NOAA General Solar Position Calculations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF): approximate fractional year, declination, equation of time and local solar time. We resolve these into east, north and up vector components. All clock times here are illustrative estimates, not ephemerides, a weather forecast or a booking.
- [Bureau of Meteorology: Sydney Observatory Hill](https://www.bom.gov.au/climate/averages/tables/cw_066062_Info.shtml): reference point 33.86° S, 151.21° E, not a claim to represent all NSW properties.
- [PAGASA: Mactan International Airport, Cebu](https://pubfiles.pagasa.dost.gov.ph/pagasaweb/files/cad/CLIMATOLOGICAL%20NORMALS%20%281991-2020%29/MACTAN.pdf): approximate reference point 10.32° N, 123.98° E, not a property coordinate.
- [NSW Department of Communities and Justice: daylight saving](https://dcj.nsw.gov.au/about-us/daylight-saving.html) and [PAGASA: time convention, 2018 report](https://pubfiles.pagasa.dost.gov.ph/pagasaweb/files/tamss/weather/tcsummary/ARTC2018.pdf): civil time. The example uses the browser’s Australia/Sydney and Asia/Manila time-zone data for the selected date, never the device’s local zone.
- The example design, dimensions, facade, room-window assumptions, materials, colour and label mark are original illustrative choices. Nothing shown describes a specific property. We rank 15-minute samples in a deliberately simple heuristic: prefer a front-directed ray at a lower altitude, then show a one-hour opportunity (or shorter if needed). Sample room windows face the model’s front, right and rear; this is not inferred about the visitor’s home. Trees, relief, neighbouring buildings and clouds are not modelled in the time estimate.
- Name check before design: exact and near searches for “Tilt & Sill” and “Tilt and Sill” with photographer, real estate photography, NSW/Sydney and Cebu. No matching photography firm surfaced. A web search is not a trademark clearance.

## Verification

- Opened the actual relative-file entry point in an isolated offscreen Qt WebEngine / Chromium 83 browser. The required viewport PNGs in `shots/` are raw captures: 360×740, 390×844, 720×900, 1440×900 and 844×390. Also included a JavaScript-disabled first view, a turned model after a pointer drag, and a complete example enquiry. No modern Chrome binary or physical phone was available.
- At all five sizes: no horizontal overflow; tested visible text at least 13 px and links/buttons at least 44 px high. The house, compass, turn controls, clock and enquiry action all fit at 844×390. The enquiry action ends at y728 on the 740 px phone. No page JavaScript errors appeared during these visits; the isolated browser host did report sandbox/hardware warnings.
- Browser checks: automatic sample turn and rest; blank draft with six unsaid fields; actual pointer drag from 090° to 161°; keyboard and button changes; switching between NSW and Cebu; changing date/time, including sun below the horizon; reordered rooms; complete draft, opt-outs, editing and back; mutually exclusive extras; local clipboard matched the displayed text. Email and text URI bodies matched that same draft, with no recipient set. Did not send anything, open native email/text apps or test physical touch, device clipboard integrations or current Safari/Chrome.
- Additionally exercised 192 window estimates and 240 SVG renders across example sites, seasons, leap day, orientations and times in Node. The reduced-motion decision was tested with a media-query stub; the old embedded browser did not expose the operating-system setting. The static first scene matches the generated example.
- Two full-size visual repair rounds: (1) restored the model positioning, outer margins and label spacing on Chromium 83; (2) tightened phone copy/vertical space to bring the enquiry action into view, and improved the 720 px heading fit.
