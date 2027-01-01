# Gullwhistle House: five lines, and what was built

1. People: a guest who has just arrived in the dark wants one answer now. The owner wants fewer messages at night.
2. The sentence: touch a thing in the house and it does what it does, with one short instruction beside it.
3. One driving value: the thing you ask for. "Show me the ..." is the search, the heading and the way there.
4. First five seconds: a beach house stands open at night, lamps lit, moon on the sea. The page types "hot water" itself, walks into the bathroom, turns the lever, and comes back.
5. The world: salt-grey boards, zinc roof, warm lamps, green tiles, banksia trees, the sea in the east. Three room keys change the time: arriving in the evening, staying at noon, leaving at sunrise.

## Built

- Five rooms, 16 things, each with one instruction and one movement: door, taps, kettle, router, blind, lamps, cooktop, television, fan, outdoor shower, blankets, dishwasher, towels, bins, window.
- Leaving counts what is done: dishwasher, towels, bins, window, door.
- No code, password or address on the page. The page says that they are sent privately.
- A postcard with the house as you last saw it carries the request to stay again. The guest sends it from their own app; the page sends nothing. Only the dates, number and words the guest set go into it, and they are still there after a reload (name and phone are not kept).

## Files

- `index.html` the page and what it does, `house.js` the model, `light.js` the light worked out beforehand.
- `bake/`: after any change to a shape in `house.js`, run `node bake/bake.mjs` again (needs a C compiler). Without it the page falls back to flat daylight and says so in the console.
- Fonts: Bricolage Grotesque (`bricolage.woff2`) and Instrument Sans (`instrument-sans.woff2`), both SIL Open Font License, from Fontsource.
