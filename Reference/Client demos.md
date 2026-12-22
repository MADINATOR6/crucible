# Client demos

How to make a demo for a trade (a fencer, a clinic, a bakery) that an owner would put their own name on. Written while twelve of them were built on Tue 22 and Wed 23 Dec 2026; they stand in [projects/demos](../projects/demos). It adds to [Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) (`.claude/skills/showpiece/SKILL.md`), which stays the base: five lines, numbers, checks.

The way: **find the gap, check the facts, draft with Dots, give each its own world, judge blind, show it to one owner.**

## 1. Choose the trade by the gap, not by the idea

1. Open the contact or quote page of ten real businesses in the trade. Write down what the form asks and what the owner still has to ring back for. That missing part is the demo.
2. The gap must be visible on their own page today. Good ones we found: a group booking that ends in a Word file to fill in and email back, a page that promises an instant quote and asks for free text, a clinic that advertises night shifts and never asks about shifts.
3. Look for the tool they already pay for. Where a booking system already does the job, the demo has to do what that system leaves to the phone, or it is the wrong trade.
4. Ask another AI for the owner's first objection before anything is built, and answer it on the page. "People measure wrong and I get tied to a bad quote" changed our fence page more than any design idea.
5. Order by how fast somebody can say yes: owner-run first, clubs, chains, franchises and care providers last.

Real business names, prices for them and messages stay in the user's Drive. This repository is public.

## 2. Check the facts before the look

A tradesperson sees one wrong number and closes the page. Check in this order, because names stand on signs inside the scene:

| What | How | What we found in twelve pages |
| --- | --- | --- |
| The invented name | Search it with the trade and the region, then the business register by hand (it refuses programs) | Four had to go: two belonged to real businesses, one came too close to one, and "Paperbark" is a registered fence colour that every fencer knows |
| Every sentence that states something | True with a source, marked as a sample, or taken out | Bin lids of the wrong colour for the region; "one slope step per 9 m", when steps fall at the panels and steel fences are usually raked |
| Sample numbers | Against what the trade publishes: sizes, minutes, people, weights | A nail set in 51 minutes (salons take 2.5 to 3.5 hours), a 12 kg roast for 20 (sellers say 30 and more), a T-shirt 113 cm long, a "van" of 18 m³ |
| Units and words of the trade | Say them aloud as the owner would | Kilos without "cooked" or "live", "front wing" where Australia says "guard", metres where print shops speak feet |
| Rules that bind the trade | One search per trade: licence, opening hours, safety, food | Wooden tour boats in the Philippines sail from sunrise to sunset only; our day could end after sunset. Fencing jobs over $5,000 in NSW need a licence number in every advertisement, websites included |
| Allergy, privacy, body | Read the finished request text as the stranger who gets it | "Icing: Pistachio" was meant as a colour and reads as a nut. The customer's skin tone and a file name went out with the request |
| Sums | Two or three cases by hand, plus the edges: none, one, the largest, past midnight, and one more than a limit | The adding was right nearly everywhere; the edges were not. 101 guests needed a fire three hours earlier than 100; the longest gap in a week forgot the weekend |
| Pictures | Drawn by code, or a licence on file. No brand, logo, map or photo of others. Then left and right, sun and scale | All drawn by code. The car's left and right side were swapped. For scenes by the sea: on Australia's east coast the sun rises over the water and sets behind the land |
| Other languages | Side by side with the English in `words.md`, checked, then a native speaker | Still needs a person |

**What this taught us:** a fast draft adds up correctly and invents the numbers it adds. So check the sample values and the edges, not the arithmetic. Give the check to somebody who did not write the page, one table per page: item, verdict, source with its link, what to change. Mark what was read on the page itself and what came only from a search extract. Start it together with the rebuild, so that the builder gets the answers while still working.

Invented names keep one place in the code (`SAMPLE.business`), so changing one is a one-line job.

## 3. The draft

- Dots builds the first versions: brief with its standard lines ([Dots](Dots.md), section 4), one folder per page, one commit per file. Twelve pages came back in under half an hour.
- Its sums and its rules were useful. Its look was not: small heading, big headline, a boxed flat drawing, a form below, twelve times the same. Plan the rebuild of the picture from the start, and keep the calculation.
- Write one art direction per page **before** the rebuild: world, light, two typefaces, four colours, what the hand does, the owner's objection. Put all of them in one file, so that each builder sees what the others get and stays different.

## 4. A 3D scene that does not look like boxes

Base: `projects/demos/lib/` (three.js 0.188 in one local file, and `stage.js` for camera, sun, shadows and picking). Plain script tags, no network.

- **Sun to the side.** 50 to 110 degrees away from the camera. A sun behind the camera hides every shadow, and the scene goes flat; it looked like a broken shadow setting and was not.
- **Fill light low** (about .7, surroundings about .25), warm light against cool shade.
- **Long lens,** 26 to 34 degrees, for anything that should look like a model on a table.
- **Edges and seams.** Nothing has a perfect edge: round it by 1 to 3 cm, add the joint, the screw line, the thickness of the board.
- **Not two alike.** Height, angle and tint differ a little for each piece. Grain and dirt come from a small painted canvas.
- **Contact.** Things stand on something: a soft dark patch where they touch the ground.
- **Limits:** under 250 draw calls and 300,000 triangles; repeated things as instances; draw only while something moves.
- **The picture must exist without 3D.** When the browser has none, the numbers, controls and request still work and one line says why the picture is missing.

## 5. Test, look, judge

1. `node scripts/page-check.mjs <page>`: no FAIL.
2. Look at the pictures yourself at desk and phone size, after every step.
3. **The generic test.** It goes back when one answer is yes:
   - Would the first picture still look right with another trade's name on it?
   - Does it have the family face: small line, big headline, text left, picture right, form below?
   - Bare cubes and cylinders, one flat colour per thing, no shadow where things stand?
   - Does a press in the middle do nothing?
   - Does it take reading to see what one can do?
4. A judge who did not build it scores the seven questions of Showpiece, section 7, from pictures only. Lay all pages of a series side by side: sameness shows only there.

## 6. One file for the phone

`node projects/demos/tools/build.mjs <name>` puts scripts and typefaces into one HTML file in `media-out/demos/`. It opens without internet and can be sent or put in a folder. It fails when the page still asks for another file, so a green build means it is complete.

## 7. The first contact

- Go there or ring first. In Australia a single unasked sales email already counts under the Spam Act, and a published address alone is not consent. Check the rules again before you write one.
- Open with their gap in one sentence, from their own page, checked on the same day. Then hand over the phone and be quiet.
- Say that it is an example with an invented business and that nothing is connected.
- Offer one pilot for one problem, with an end date and something to measure. Never bill for the demo nobody asked for.
- The person who sells checks their own permission to work, tax and insurance first.
