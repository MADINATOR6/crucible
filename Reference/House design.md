# House design

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: House design
- Type: image
- Makes: A concept for a house on a real lot: plans as PDF and CAD file, a 3D file for SketchUp, pictures, a page you can walk through, a code table and an honest cost range.
- Pick it when: Somebody has a lot, a wish list and a budget, and wants something to show an architect or builder.
- Not for: Permit or construction plans. Those need a licensed architect and engineers.
- Cost: Free with Blender and Python. Allow about half an hour for the final pictures.

1. You: Give the lot plan, the town, the road side, the wishes, how many people, and the budget
2. Any AI: Check in the first hour that it fits the money and the lot, and list what is assumed
3. Any AI: Build one measured model with the house kit, test it with a script, and ask for the engineer's worries at once
4. Another AI: Check it as a building, with small test pictures and the numbers
5. Any AI: Repair, then make the drawings, the CAD file and the 3D file from that model
6. Another AI: Test the files, the code table and every price
7. Any AI: Render the final pictures last and write the open questions
8. You: Take it to a licensed architect and the building office

Made from one job, two small tropical houses in the Philippines (29 December 2026). No architect, builder or building office has judged the result yet, and nobody has opened the files in AutoCAD or SketchUp: what those two programs do is taken from their manuals and from checks with other software. A court, bridge or loft is named below because that house had one.

## 1. Before you draw

1. **Do the sum in the first hour.** Floor area x price per square metre, low and high, beside the budget. In our job the wish list cost about 1.5 to 2 times the budget. Say so first and offer ways out: smaller, simpler, or built in stages. The first stage still pays for the foundations, frame and roof that serve the later part.
   What they can afford = (budget - 10% held back - everything the price per square metre leaves out: fees, permits, septic tank, connections, fence) / price per square metre. Area counts to the outside of the walls; a porch and a loft stand on their own lines.
2. **Does it fit the lot?** Lot minus the setbacks on each side = the box you may build in. 10 x 16 m with 4.50 in front and 2.00 on the other three sides leaves 6.00 x 9.50 = 57 square metres. Then the limit for built and paved area. Our guide missed this until a helper tried it on an invented lot.
3. **Prices:** two sources from the region, with dates. A website's planning range is no "official average" and no quote. Open the page and write down place, date and what is included; where the page will not open, say so. "Rough finish" means nothing until windows, wiring, plumbing and paint are named. List what is left out: fees, permits, septic tank, fence, connections, contingency.
4. **Wishes that fight each other** ("bungalow" and "loft", three bedrooms and then two): the newest words win, and the answer says so.
5. **Read the lot plan as numbers.** Turn bearings and distances into corners and test that the outline closes and the area matches the printed one. Look for a missing approval date, rights of way, and how each lot reaches a public road. Which lot, which zone, which road width: not stated means ASSUMED, on the drawing too. No survey plan, only "10 by 16": a rectangle, ASSUMED.
6. **The plan carries names and ID numbers of other people.** They go into no drawing, no prompt to another AI and nothing in this repository; give the others the outline only.

7. **Price a second time by quantities,** as soon as there is a model: one row per part, amount x rate, the amounts taken from the solids by script. Ours came out at about 1.8 times a budget that the wish list took for granted. Then add the builder's overhead, fees, tax and 10% held back, each on its own row, and let a script add up. A second AI looks for what is missing: ours had forgotten the window hood and the downpipes.
8. **An open question that changes the shape becomes two versions,** not a long debate. A switch in the model (`loft` or `none`) gave both houses, both prices and both sets of sheets. The user chooses with their eyes and the difference in money.

## 2. The code table

One row per rule: item, required, this design, result. Four results only: OK, NOT OK, ASK (the office decides), CONFIRM (a fact is missing). The limits come from the cited rule, the design's numbers from the model by script, never typed in.

- Read the law's own text, note the section, and have a second AI read it again. For the Philippines that is the revised rules (IRR) of PD 1096, above all Rule VII and VIII, plus the Fire Code (RA 9514) with its rules and the town's zoning ordinance. Each row names which of them it comes from. On the escape window two AIs named two different laws, and both had read a real text: look for it in both.
- **Rows we forgot at first:** paved area, building height (it can depend on the road's width), air volume for each person in a room, height of an escape window's opening above the floor, distance of the eaves to every boundary, corner cuts and width of an access road.
- **Measure the clear opening, not the hole in the wall.** A frame of 5 cm lifted a sill of 0.80 to 0.85 where 0.82 was the limit. Gutters narrow a court.
- **Leave 3 to 5 cm above every minimum,** more if the finishes need it: plaster and tiles eat it, and builders are not exact. Exactly 2.00 drawn for 2.00 required can fall short on site.
- A table full of OK proves neither strength nor price. Write that under it.

## 3. One model, everything from it

**Start with the kit:** [house-kit](house-kit/example.py). `python Reference/house-kit/example.py` builds an invented sample, tests it and writes `media-out/house-kit/walk.html`. Copy `example.py` to `media-out/<job>/`, set `HOUSE_KIT` to the kit's folder, and change it there. It gives walls with openings, sloping roofs, a stair, railings, the general tests and the walk-through (section 7). Drawings, code table, SketchUp file and door swings you still write yourself. It needs only Python; `test_kit.py` proves the tests. An AI that had never seen it built an invented cottage with it in under three minutes and found two tests that let a fault through; both are repaired.

One script holds every wall, opening, roof, stair, gutter and column as measured solids in metres. Drawings, areas, code table, 3D file and pictures all read it, so a correction appears everywhere. Furniture is in the model too: it finds the faults.

Model from the start what sketches leave out: columns, floor and roof thickness, gutters, downpipes, drains, window frames, the way each door and window opens.

**Test by script before anybody looks.** Our list, each line a real fault of ours:

- A column stands in no door, window or sliding panel.
- Every roof area ends in a gutter, every gutter has a downpipe, no downpipe crosses a window. After you cut back an eave, test again: ours left a strip with no gutter.
- An open court has a drain **and** a second pipe as overflow, with a route and a fall to the outside, never through the neighbour's wall.
- No gap between a wall's foot and the sloping roof under it.
- An escape window can be reached (no bed in front of the leaf that opens), is large enough, and has a way down to the ground.
- Headroom over the whole stair; a free landing at its foot as long as the stair is wide.
- A door's **clear** width. A slider with two panels in one door frame opens less than half its width: our 1.00 m door left 0.43 m between the frames.
- Chairs pushed back, sofa, fridge and a 0.60 m walkway fit together; a shower is at least 0.80 m; gaps in a railing are under 10 cm. These are our working figures: where the code says more, the code wins.
- A moved table is a new layout: walk from every door to every counter again. Ours cleared one door and then blocked the outdoor kitchen.
- A pipe is drawn to its end, with its levels: ours ran into the septic tank and would have come out below the ground.
- Parking has its full length along its shorter side and does not overlap steps. No window or eave faces a boundary closer than the rule.

- **Two parts never share a place:** kitchen, shower, stair, handrail and washing machine against every column, ladder against the escape window, pipe against hood, beam and window (`apart`, `windows_free`). Columns stand a few centimetres proud of the wall, and nobody sees it in the plan.
- Every stair tread lies on something at both ends. Every handrail, screen and gutter touches what holds it.
- **When a floor goes down, the walls on it go down too.** We lowered the porch by 5 cm against rain and left an open slit under the firewall. A checker saw it, our tests did not.
- **A person walks through every room** in the script (`walk`): 0.40 m wide, 4 cm a step, in at the front door, up the stair and out again. Ours made 54 stops in two versions, and finds a blocked door in a second.

Every fault a checker finds becomes one line in the test script **before** it is repaired. Then test the test: put the fault back in and see that it complains.

Then the `building-checker` helper, in rounds until it finds no more than small things. In our job: first round 12 faults, second round 10 more, third round 5 again, almost all in repairs that were only half done. The second house: 8 more faults after a repair round that had passed every script. **A repair needs its own check:** give the checker the list of repairs and ask for right, half or wrong on each.

## 4. What an AI cannot decide

Structure, foundations, soil, wind, earthquake, septic tank, wiring and pipes. Draw columns as "indicative" and give the engineer a list of worries. Ours, from Codex as structural reader: a wall standing on open space, a frame broken by the court, one stiff side and one open side (twisting in an earthquake), light roofs that lift in a typhoon, a bridge and a stair with no bearing. **Ask for this list on the first rough plan:** ours came after the drawings, and it changes shape and price.

On every sheet: "Concept design. Not for permit or construction."

## 5. Drawings and CAD

Our sheets, A3, as the house needs them: site, each floor, roof and air flow, elevations, two sections, schedules with the code table. `ezdxf` writes the DXF; AutoCAD opens it. We cannot make a real `.dwg` or `.skp`: say so.

- **Dimensions measure themselves.** Never type the number. A rounding setting in the style (`dimrnd`) turned 2.95 into 3.00: compare every dimension's text with the geometry by script.
- **One dimension style per scale** (`D50`, `D100`), one of them current when the file opens. The library's own default style multiplies lengths by 100 (`DIMLFAC`): 6.40 m would read 640 in the owner's next dimension. The same for the text style. Lock the viewports.
- **Paper:** measure the PDF (A3 is 1190.55 x 841.89 points) and one known wall on it. Ours was 497 x 346 points at first, because the plotting library had shrunk the page.
- **Dashes** look solid when the line scale counts paper instead of metres.
- **Section cuts from the real outline,** never a convex hull: it drew our open court as roofed over.
- **Schedules** group by mark, size and sill. One mark for two sills printed a wrong height.
- Every sheet has its scale and every plan a north arrow. A stair's arrow points the way its word says. One zero level in all sheets.
- Look at every sheet at full size: labels on lines, on doors, outside the frame.

## 6. The SketchUp file

COLLADA (`.dae`), in metres, Z up, one named layer per kind of part.

- Importing it needs a paid SketchUp plan. On a paid plan the web version takes the `.dae` in a zip; the free one takes only `.skp` and pictures. Tell the client in the first answer ([formats](https://help.sketchup.com/en/sketchup-web/file-management), read 29 December 2026).
- Trim the ground to the lot, or the house is a dot when the file opens.
- Floors and lawns face up, solids face outward: the back of a face shows in another colour.
- Six decimals. Rounding to 0.1 mm bent the roof faces by more than SketchUp's tolerance.
- Two walls never fill the same corner: it flickers.
- Load the finished file again with another program and compare every opening with the model. The test prints how many faces it looked at: ours once reported "no faults" after looking at none.
- Export after the last change, from the same script as the pictures. We nearly handed over an older version from a copied script.

## 7. Pictures, last of all

- **Final renders only after every review.** We started early twice and threw away four pictures of 3 to 7 minutes each. Test at 720 x 450 with 16 samples, about half a minute, and look at each view first.
- Views that answer questions, as the house has them: street, front, outdoor kitchen, living room, loft, the plan from above without its roof, the air's way, the back.
- White walls turn blue under an open sky: set the white balance warmer (8,000 K for ours), and judge the finished picture.
- The model as built, nothing nicer: no bigger windows, no wider lawn, no neighbour's trees that are not there. What is invented (planting, neighbours) is named.
- Craft: [Blender](../.claude/skills/blender/SKILL.md). For a home that is for sale, [Property pages](Property%20pages.md) first.

**The walk-through** is worth more to a family than ten pictures: one HTML file, works on a phone without a network. `page()` in the kit makes it from the model, so it cannot show another house than the drawings. It has rooms to jump to, a tape measure, the time of day, the roof off, and a switch between versions. Look at it at 390 x 844, 844 x 390 and on a laptop, and let `page-customer` use it before the client does.

## 8. Who checks what

**Several AIs on one design, in this order:** each writes its own answer alone, without seeing the others; then all read all answers and say what they would take over; one AI builds; then checkers who built nothing get the finished files. They need fresh pictures: one reported fault was only an old picture. Name one owner for the model file; the others only advise. Weigh every proposal against the limits: a steeper roof was good advice against rain and would have broken the height limit.


A different question for each, at the same time (29 December 2026, one house). The AI that built it does not approve it: a helper of the same maker finds faults, the last word before the handover comes from another maker.

| Checker | Question | Found |
| --- | --- | --- |
| `building-checker` (Claude) | Can one live in it, do sheets and model agree? | 12, then 10, then 5 faults, all real |
| `fact-checker` (Claude) | Is every rule and price what its source says? | 11 to correct, among them a price that belonged to another region |
| General helper with a CAD library | Do the files pass a second program? (Not AutoCAD or SketchUp themselves) | 7 in two files that had passed the audit with 0 errors |
| Codex | Would a structural engineer and an estimator agree? | 8 load problems, 5 savings; one of its area sums used another way of measuring |
| Antigravity | Would the family like and understand it? | What living there lacks: a second toilet, a covered laundry, a tank, security; and stair arrow, north and scale missing on sheets. The first try stopped half way; the second, with every picture named in the order, took about 5 minutes |

Claude's helpers took 3 to 4 minutes each. Nobody's finding goes in unread: look it up in the model first. Some were about older pictures, one was wrong.

## 9. The handover

One folder: PDF, DXF, DAE, pictures, one page of text. The answer comes first and is not the pictures: **does it fit the money, may it stand there, what is assumed.** Then the questions to settle before anybody pays for permit plans, in order: which lot, is the subdivision approved, is the access wide enough, which zone, how wide is the road, how does the office count a loft and its sleepers if there is one, where exactly is the boundary.

Lot number, names, address and the files stay in the gitignored `media-out/`, never in this repository.
