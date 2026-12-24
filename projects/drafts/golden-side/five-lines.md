# Golden side — Tilt & Sill (Example)

1. **Who / then what:** A homeowner or listing agent on a phone turns a compass to match the front door, sees when the sun is on it, and leaves with one message for a photographer.
2. **Sentence:** You turn the compass in front of the house, and see at what hour the sun is on its front.
3. **One value:** The way the front faces drives the sun, the shadows, the best hour, the photographs on the contact strip and the first line of the message. Date and place set the sky.
4. **Five seconds:** A finished house in morning light with a labelled example. Once, the compass swings to the other side of the day and back. The first touch, key or wheel ends it. The show never counts as the visitor's choice.
5. **World:** A contact strip, a red grease pencil and a brass compass from the camera bag. Full-screen like a magazine cover, set in Bodoni.

What changed against the first draft: the front of the house now always faces the viewer and the world turns under it, because a photographer cares about the front and it used to turn out of sight. The "sample room order" is gone: it rested on invented windows.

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
- The house, garden and camera are original and show no real property. The best hour is a deliberately simple rule: prefer sun that falls square on the front from low in the sky, sampled every 15 minutes, then show about an hour around it. Trees, hills, neighbours and clouds are not in the times, and the page says so.
- Name check before design: exact and near searches for “Tilt & Sill” and “Tilt and Sill” with photographer, real estate photography, NSW/Sydney and Cebu. No matching photography firm surfaced. A web search is not a trademark clearance.

## Parts and checks

- `three.min.js` (three.js 0.188.0, MIT, licence at the top of the file); Bodoni Moda and Jost (SIL Open Font License 1.1, `FONT-LICENCES.txt`, from Fontsource). `kit.js` and `stage.js` are Crucible's own. No storage, no sound, no outside host.
- `poster-*.webp` and `strip-desk.webp` are pictures of this page's own scene, shown until the scene is drawn and when a browser has no WebGL. After a change to `house.js` they must be taken again.
- Arithmetic: `node projects/drafts/golden-side/check.mjs`.
