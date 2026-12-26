# Nightjoist / Torch round

1. **Who, and then what.** Somebody in NSW who found something odd at home, mostly on a phone. They leave with a short list of what they saw, ready to send to a pest inspector. The inspector gets observations and visit details, not guesses.
2. **The sentence.** You shine a torch through a cutaway house, and keep the signs you recognise in a message for an inspector.
3. **The one value.** Where the beam is. It decides what is lit, how the torch and its cone turn, and which close-up opens. Only the button "I have seen this" changes the list.
4. **The first five seconds.** A finished night picture with the beam on the kitchen floor, the close-up open and stamped "Example". After a second the beam visits the nest under the eave and comes back. The first touch, key or wheel ends it and removes the example; a line in words says "Example", then "Your turn". With reduced motion nothing moves.
5. **The world.** A torch beam in the dark; a timber house on brick piers with a corrugated roof, open like a doll's house; the manila tags an inspector ties to a find. Typewriter letters stand on the tags only.

## Sources and boundaries

- The brief supplies the fields and NSW. The house, the places and the materials are invented illustrations, not a plan of a real building. Signs are drawn larger than life in the whole-house picture.
- [Australian Museum, Paper wasps](https://australian.museum/learn/animals/insects/paper-wasps/): papery, clustered cells may sit beneath eaves.
- [City of Boroondara, Rats and mice](https://www.boroondara.vic.gov.au/services/environment-and-sustainability-and-climate-action/pests-and-weeds/rats-and-mice): droppings and gnawed wood are possible observations.
- [Building and Plumbing Commission, Termites](https://www.bpc.vic.gov.au/resource-hub/safety-guides/termites): a mud-like tube on a footing or brickwork is an observable sign.
- The page itself names no pest and no cause, and says so at all times: "These are only signs. An inspector finds out what made them."
- Name check from the first draft: an exact search for "Nightjoist" with pest control or inspections and NSW returned no results. Not trade mark clearance.
- Pictures: our own Blender models and lights, sky and moon from our own arithmetic, nothing downloaded. Letters: Alegreya Sans (SIL OFL 1.1) and Special Elite (Apache 2.0), see `font-licence.txt`.
- No contact details are asked for. Nothing is sent or stored by the page.

## How it is made

- One camera per composition, two lights: `house-night.webp` and `house-torch.webp` (wide), `house-tall-*.webp` (upright, a narrower and steeper house). The torch picture shows through a round mask at the beam.
- The five places were projected from the 3D points with the render camera. They stand in `data.js` and, for the picture before any script, in `style.css`; `check.mjs` fails when they differ.
- `node pack.mjs <file outside this folder>` writes the page as one file.

## Verification

- `node check.mjs`: both pictures at eight sizes, 40 sign hits with points just inside and outside the reach, style and data agree, 32 combinations of signs, taking back, no example in the message, every field asked for, no cause named.
- `node scripts/page-check.mjs projects/drafts/torch-round`: 0 failed, 0 to look at, 26 fine.
- Packed file in a scripts-only sandbox with every host blocked: eight sizes, without scripts, without fonts.
- Played there in Chromium: mouse without pressing, mouse drag, touch tap and finger drag (390x844, 360x740, 844x390), keyboard only, tag and take off, message after choices, answers taken back, copy and refused copy, email and text drafts, way back with everything kept, reduced motion, no drawing at rest.
- Pictures of ten states: `shots/`, taken with reduced motion, so they show the first state.

## Limits

- Not tried: a real phone, Safari, Firefox, a screen reader, a real mail or message app.
- Places, cone and torch are placed with CSS `atan2` and `hypot`; browsers from before 2023 would show the torch wrongly.
- On phones the close-up covers a good part of the house while it is open; a tap elsewhere closes it.
- On a phone held sideways the message needs scrolling, and the label of the kitchen sign covers the torch.
