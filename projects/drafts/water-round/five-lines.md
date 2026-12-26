# Morning Spoke Refill, water round

1. **Who, then what:** a household in Cebu, on a phone, wants its water bottles refilled and leaves with a written order for the station. The station's owner sees what a rider would know before setting off.
2. **Sentence:** you set your empties outside the gate, and the delivery cycle comes round to your stop.
3. **One value:** the order. Bottles at the kerb, chalk count, the number on the slip in the gate, the cycle's place and the message all read from it.
4. **Five seconds:** a finished street in the early sun. After about a second a hand taps the round empty: it goes out to the kerb, the chalk says "1 round empty", and the cycle rolls up. Everything is marked "Example". The first touch, key or wheel ends it, and none of it enters the visitor's order.
5. **World:** the yellow cargo cycle with ribbed blue bottles; shop lettering painted straight on a coral wall; the green slatted gate, with hibiscus in old tins.

## How it works

- Tap, drag or press Enter on an empty inside the gate (to swap) or on a full bottle on the cycle (new, no empties). Tap or drag a bottle at the kerb to take it back.
- Empties are dull and see-through; full ones are deep blue with a white cap.
- The kerb is 2.70 m long. Bottles stand in three rows and move closer together when it fills. With empties only, every bottle is drawn, up to 12 of each. With new bottles as well, a full kerb draws fewer than ordered; the chalk number is always the true count.
- The limit of 12 is a limit of this page, not a rule of a station.
- Tyres, rims, frame and rider are one picture. Spokes, cranks, thighs and shins are pictures of their own, turned by `pose()` in data.js: wheel angle is distance divided by radius, and the foot stays on the pedal.
- There is no drawing loop at rest.

## Sources and boundaries

- [Cebu Hi-Q, PET bottles](https://cebuhiq.com/pet-bottles.html), a manufacturer's catalogue: round and slim designs both come in 5 gallons. No price, promise or service area is inferred.
- [Cebuano Phrase-Book](https://bohol.ph/article123.html), based on Peace Corps teaching material: "Daghang salamat" means thank you very much. It is the only Cebuano on the page.
- The name was searched before it was chosen ([with Cebu water](https://www.google.com/search?q=%22Morning+Spoke+Refill%22+Cebu+water), [with water refilling](https://www.google.com/search?q=%22Morning+Spoke%22+water+refilling+Cebu)); no water firm of that name appeared. That is not a trademark check.
- Street, cycle, rider and bottles were modelled by script in Blender for this page. No photographs, logos or real addresses.
- Letters: Knewave, Mitr and Gochi Hand, SIL Open Font License, see font-licence.txt.

## Open and check

Open `index.html`. `node check.mjs` checks the sums. `node pack.mjs /path/outside/water-round.html` makes one file.

## Verified on 26 December 2026

- `node check.mjs`: all 28,561 orders (count, volume, swap and new, kerb never overfull), the message, wheel turn, cranks and legs over 4 m of road, and the resting pose in style.css.
- A play test in Chromium, packed into one file inside a scripts-only sandbox, 35 checks: the show and its end, tap, mouse drag there and back, a drop in the wrong place, keyboard, touch, limit of 12, message, missing line, copy, drafts, way back with the state kept, turning the phone, less motion, no drawing loop at rest.
- `scripts/page-check.mjs`: 0 failed, 0 to look at. Eight screen sizes looked at, also without script and without fonts.

## Limits

- Not tried on a real phone, in Safari or Firefox, with a screen reader, or with a real mail or text app.
- The load on the cycle does not shrink when a full bottle is taken from it.
- When 12 of every kind are ordered the kerb draws about half of them; the chalk gives the number.
- The rider has no detailed face; the hat shades it.
- On a phone the cycle rolls only about 40 cm, because it nearly fills the width.
