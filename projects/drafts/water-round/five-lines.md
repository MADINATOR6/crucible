# Morning Spoke Refill · Water round

1. **Who, then what:** a Cebu household on a phone asks a refilling station about one delivery. The example shows the station owner exactly what the rider would learn, without collecting any customer data.
2. **Sentence:** you set your empties outside the gate, and the delivery cycle comes round to your stop.
3. **One value:** a stop manifest. Container shape, swap/new counts, the landing outside the gate, requested schedule, and the final message all read from it.
4. **Five seconds:** an already lit, finished morning street. A marked demonstration sets one round empty by the gate, then rests. The first input ends the demonstration. Sample quantities never become the visitor's quantities.
5. **World:** the rib of a blue PET jug catching a low sun, a yellow cargo tricycle below a painted steel gate, and hibiscus growing in reused tin cans. The dispatch slip borrows the same gate slats and wheel mark.

Other sentences considered: “Choose a jug and start a shopping list” (no place or object memory); “Pick a weekday and send the cycle down the street” (day matters less than the water). Chosen sentence appears above.

## Sources and design boundaries

- [Cebu Hi-Q, PET bottles](https://cebuhiq.com/pet-bottles.html), manufacturer catalogue: both the round and slim designs come in 5-gallon sizes. No local promise, price, specific polymer certification or service area is inferred.
- [Cebuano Phrase-Book, section I.1 and III.17](https://bohol.ph/article123.html), based on Peace Corps teaching materials: “Maayong buntag” means good morning and “Daghang salamat” means thank you very much. These are the only Cebuano expressions used in the interface.
- Invented name searched before construction: [“Morning Spoke Refill” + Cebu water](https://www.google.com/search?q=%22Morning+Spoke+Refill%22+Cebu+water) and [“Morning Spoke” + water refilling](https://www.google.com/search?q=%22Morning+Spoke%22+water+refilling+Cebu). Neither search surfaced a near-named water firm; this is not trademark clearance.
- Street, cycle, containers, plants, brand, mark and route are original illustrative examples prompted by the brief. No photographs, logos, client addresses or real delivery routes were used. Time, recurrence, address, recipient and placement are supplied solely by the visitor, not defaults or service claims.

## Open and check

Open `index.html` directly. `node check.mjs` checks all 28,561 combinations of the four bounded quantities, totals in gallons, limits and message omissions. To make a single file, run `node pack.mjs /path/to/water-round.html` and open that output. No package install, server, remote assets or outside library is needed.

The initial street, load controls and sample example exist before scripting. The example bottle is not in the visitor’s order. New and swap loads are independent: one matching empty for each chosen swap, none for a new container. The 12-per-shape/per-method limit is a demo input bound, not a station policy. Beyond three visible bottles of a shape the scene labels the entire stack. The street stays put at rest; there is no animation loop.

## Evidence and limits

- File-open checks and ten full-size viewport captures in `shots/` (eight scene sizes; readable message at 390 × 844 and 1440 × 900). Two visual fixes: old-browser spacing and planted shadows, then composition for the small phone, shallow laptop and portrait tablet. No horizontal overflow, visible text under 14 px, or active controls under 44 px high in the eight scene audits.
- Tested mouse drag-to-street and actual keyboard Space in the embedded browser; a single drag added exactly one round, then Space added exactly one slim. Verified Copy against the local test clipboard. No message was sent.
- Tested an untouched message, mixed shapes and methods, field omissions, bounds, safe literal customer text, returning to edit, frequency, and the content of recipient-free email/SMS draft links. The same 18 assertions passed in an opaque-origin, scripts-only sandbox containing the packed HTML. The page initiated no remote resource requests.
- A JavaScript-disabled phone render retains the complete first picture. The reduced-motion code path stayed still with an emulated preference; this Qt build did not report a native OS preference. No app JavaScript errors observed. Qt itself logged offscreen environment/locale warnings.
- Qt WebEngine / Chromium 83 software rendering. The installed Chromium launcher lacked its executable, Playwright had no installed browser, and the team's current-browser download returned HTTP 403. Current Chromium, physical phones, screen readers and actual OS email/SMS composer apps were not tested. The cycle's small arrival glide doesn't animate individual spokes.
