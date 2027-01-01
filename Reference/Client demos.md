# Client demos

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Client demo
- Type: site
- Makes: An example page for one trade that an owner would put their own name on.
- Pick it when: You want to show a business what you could build for them.
- Not for: A trade whose booking tool already does the job.
- Cost: Free. Dots builds the first version on its own daily limit.

1. Any AI: Read ten real pages of the trade and find what they still ring back for
2. You (approve): The trade and the idea
3. Any AI: Check the invented name, the sample numbers and the rules of the trade
4. You: Hand the brief for the first version to Dots
5. Any AI: Give it its own world and rebuild the picture
6. Any AI: Run the page check, then look at desk and phone
7. Another AI: Use the page like a customer and judge its pictures
8. You (approve): Show it to one owner, by visit or call, not by mail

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
| Other languages | Side by side with the English in a file `words.md` in the page's folder, checked, then a native speaker | Still needs a person |

**What this taught us:** a fast draft adds up correctly and invents the numbers it adds. So check the sample values and the edges, not the arithmetic. Give the check to somebody who did not write the page, one table per page: item, verdict, source with its link, what to change. Mark what was read on the page itself and what came only from a search extract. Start it together with the rebuild, so that the builder gets the answers while still working.

Invented names keep one place in the code (`SAMPLE.business`), so changing one is a one-line job.

## 3. The draft

- Dots builds the first versions: brief with its standard lines ([Dots](Dots.md), section 4), one folder per page, one commit per file. Twelve pages came back in under half an hour.
- Its sums and its rules were useful. Its look was not: small heading, big headline, a boxed flat drawing, a form below, twelve times the same. Plan the rebuild of the picture from the start, and keep the calculation.
- Write one art direction per page **before** the rebuild: world, light, two typefaces, four colours, what the hand does, the owner's objection. Put all of them in one file, so that each builder sees what the others get and stays different.

## 4. A 3D scene that does not look like boxes

Base: plain script tags, no network, in this order: `kit.js` (copy it from `.claude/skills/showpiece/template/` into the page's folder), then `three.min.js` (three.js 0.188) and `stage.js` (camera, sun, shadows, picking) from `projects/demos/lib/`.

- **Sun to the side.** 50 to 110 degrees away from the camera. A sun behind the camera hides every shadow, and the scene goes flat; it looked like a broken shadow setting and was not.
- **Fill light low** (about .7, surroundings about .25), warm light against cool shade. **Inside a room** that is wrong: cool daylight only through the windows, warm pools under the lamps, dark corners where things meet, and steel that mirrors the room, not a white studio (`stage.js` is made for a thing on a table).
- **Long lens,** 26 to 34 degrees, for anything that should look like a model on a table. **From inside a room** 58 to 62 degrees, eyes at 1.6 m, nearest distance .05 m (`near`).
- **Materials differ in shine,** or all of it looks like plastic: plaster dull, wood satin, tiles glossy, steel mirrors, glass only at its edge.
- **Edges and seams.** Nothing has a perfect edge: round it by 1 to 3 cm, add the joint, the screw line, the thickness of the board.
- **Not two alike.** Height, angle and tint differ a little for each piece. Grain and dirt come from a small painted canvas.
- **Contact.** Things stand on something: a soft dark patch where they touch the ground.
- **Limits:** under 250 draw calls and 300,000 triangles; repeated things as instances; draw only while something moves.
- **The first picture comes late on Windows:** ten finished demos froze for 2.4 to 5.4 s while the graphics card prepared its programs (shaders). Let three.js prepare them all together before the first draw (`renderer.compileAsync`), with a sharp still picture in front meanwhile. `stage.js` here does not do it yet; the finished repair (2.4 to 5.4 s became 0.8 to 1.6 s on ten of eleven pages) is commit d40d519 on the PC's branch `claude/money-walks`.
- **The picture must exist without 3D.** When the browser has none, the numbers, controls and request still work and one line says why the picture is missing.

**If the visitor walks through it** (six houses, gyms and a cafe, 25 December 2026: 9 to 10 points before these repairs, 11 to 13 after):

- First picture: low sun from the side, taken from the live room, weak objects in shade. After every change of light photograph **all** stops again: once the first one was nearly black and every test was green.
- Baked light: each grid point stores which neighbours it can see past walls, floor and roof (never furniture), or light leaks through corners. Exposure follows the average of the room, not the spot at the eye.
- Something on every wall one can turn to. The first touch starts the walk; a tap on furniture walks to the nearest free spot. On stairs, steps and rail stay in the picture.
- A room has thick walls, window sills, skirting, a kick board under the counter, and a street or sky outside the glass. Four to six stops lead those who never play games; dragging looks round.
- For a real place ask first for a sketch with measures and 8 to 12 phone photos: corners, counter, menu, front. What you did not see is left out or marked as a guess.
- "Read my message" first, copy and send only when it is in sight.
- No furniture in front of a door ([how it was found](Dots%20draft,%20team%20polish.md#mistakes-to-avoid)). Test a laptop of 1366 x 700 too.

Learned while building the twelve:

| It went wrong | Do this |
| --- | --- |
| The page kept drawing at rest and a slow computer could not follow | A spring's `set()` wakes the loop, so never call it each frame with the same value. An own loop asks for the next frame only if none is waiting, or two run at once. Count the frames at rest: the answer must be none, or one slow movement |
| Fine with a fast graphics card, sticky without | Draw at .5 to .6 of the resolution while something moves and sharp once it rests |
| 351 draw calls after "everything is merged" | Merge by material after building, not by object: 351 became 155 |
| Picture, sign and headline showed three different numbers during a movement | Draw everything from the spring's present value, never from its target. One example, one final number, the same on every screen |
| A message on the page vanished with the next redraw | Every word on the page comes from the state; nothing is written in once by hand |
| The opening show went on for people with a screen reader | End it on `click` and `keydown` too; a screen reader sends no pointer event |
| A drag broke off half way | Putting the dragged element into the page again ends its hold on the pointer. Move it, do not re-insert it |
| Pulling felt nervous as the scene grew | When the camera backs away while a thing grows, give each step at least 5 px of hand travel |
| The picture went blank under a scrolling panel on a small phone | Make the panel fit instead of scrolling over a 3D picture |
| On a slow computer the opening show still counted when somebody looked, so the picture said 14.2 and the request 14.7 | Run the show by the clock, not by the drawn picture: after the same seconds every machine is at the end |
| A dark house with fifteen lamps took .8 s for one picture | Bake lamp and sky light once into the corner points, keep one real light for the thing just touched, no mirrors on matt surfaces: .5 s, and it looked warmer |
| A close-up lost its paper while the camera was still flying back | Labels and papers of a close-up go when the camera has left, not at the click |
| Chopped meat looked like firewood | Food needs irregular pieces in two or three layers (skin, fat, meat), a wet shine on one of them, daylight and something fresh beside it. Ask "would I eat it?" before anything else |

## 5. Test, look, judge

1. Pack the page into one file (section 6), then `node scripts/page-check.mjs media-out/demos/<name>.html`: no FAIL, and look at every LOOK.
2. Look at the pictures yourself at desk and phone size, after every step.
3. **The generic test.** It goes back when one answer is yes:
   - Would the first picture still look right with another trade's name on it?
   - Does it have the family face: small line, big headline, text left, picture right, form below?
   - Bare cubes and cylinders, one flat colour per thing, no shadow where things stand?
   - Does a press in the middle do nothing?
   - Does it take reading to see what one can do?
4. Fresh eyes: Claude has ready helpers in `.claude/agents/` (`page-customer` uses it on a phone, `trade-boss` judges as the owner, `fact-checker`, `building-checker` for walks); another AI gets that file as its order. A judge who did not build it scores the seven questions of Showpiece, section 7, from pictures only. Lay all pages of a series side by side: sameness shows only there.
5. Take the judge's pictures when the page itself says it is ready (landed, door open), not after a number of seconds: software drawing runs about four times slower, and a Chrome window in the background draws one picture a second. Three more: after use, further down, and the finished request. Without the last one the judge cannot give the point for what the visitor takes away.
6. `node projects/demos/tools/truth.mjs <name>` uses the page like a customer and reads what it sends. Its few lines of data stand in the demo's `truth.json`. `--case="words"` runs only the cases whose name holds these words, for the minutes while you repair. `--today=2027-03-17` runs it as if it were that day: a page is shown for months, and an example works out its own date. It knows only the faults we already had.
7. Then let an AI use it that did not build it. Any AI with a browser will do; Dots had none that worked on 23 December 2026. This order is enough, no role text needed:

   > Test this page by using it: <link>. A customer puts together a request there and sends it to the business as a message. Find the faults that would really hurt the customer or the business when real people use it. At most 10, worst first. For each one: the exact steps from a fresh page, what the page did in its own words, who is hurt and how, one picture.

   On 23 December 2026 one tester per page, on three pages that had passed every check, found 17 of the 18 serious faults we know of, and invented none. The same evening four fresh testers used the twelve repaired pages, three each, after the automatic test had passed them all, and still found 17 different serious faults on nine of them, none invented. New testers on the repaired pages found 5 more, then 4, then 5, then 6 on three pages, at least two of them made by the repairs of the same day, then 1, then none. Two testers who knew nothing of each other found the same one: the first press on Send was lost. So the order is: checks, repair, a tester who has not seen the page before, and again, until a new tester finds nothing serious on that page. Only then may a client see it. Repeat its steps before you repair, and look for the same fault on every other page: most of them had twins.

What the judge saw and the builders and their coordinator had not, on ten pages that had passed every check:

- **The picture broke the promise.** A clinic sells short waits; the scene showed eighty people in one line while the text sent them in groups of fifteen. Ask of every picture: is this what the owner promises, or what the owner fears?
- **An open panel covered the thing being changed,** or the button for the next step, mostly on the phone and only after the first touch. Look at every state, not only the first.
- **A part of a car, a table or a hand was named wrongly at the edge** (a mark on the gap between two doors). Put example marks in the middle of a part.
- **No person is better than a poor person.** Hands without fingers and hair like helmets cost more than an empty place. A shirt on a table does the job of a shirt on a mannequin.
- **Switches looked like choices, and two questions stood in one row** ("Plain" beside "Gloss"). One row, one question, with a short name in front.
- **Two pages in one series had the same place and the same people,** although each looked right alone. Give places, figures and handles to one page each when you write the art directions.
- **The lower half fell back to a form on flat colour.** Carry one object from the scene down to the request.
- **Held sideways, a phone gets the desk layout on 390 px of height.** On three of fourteen finished pages words then lay on each other: the sun on the headline, a hint on a label, five slider names in one heap. The newer checker found them. One rule for `(min-width: 701px) and (max-height: 480px)` repaired each demo.
- **A total did not match its parts.** 12.0 + 10.2 + 7.7 + 5.8 stood beside 35.6, because the page had added the unrounded sides. Add what is shown. A judge who works the sums out again finds this; an automatic check does not.

Measured on 22 December 2026, twelve pages, 14 points at most: 11 to 13 in the first round, 11 to 14 in the second (the lowest was a page the judge saw for the first time), and 13 to 14 for the three pages judged a third time. The judge gave each fault with picture, place in pixels and one change; the builder repaired only those. Two such rounds were enough. Then look at every page once more: a repair can cover something new.

## 6. One file for the phone

`node projects/demos/tools/build.mjs <name>` reads `projects/demos/<name>/index.html` (a page anywhere else: paste `kit.js` into it yourself) and puts scripts and typefaces into one HTML file in `media-out/demos/`. It opens without internet and can be sent or put in a folder. It fails when the page still asks for another file, and then deletes the older `<name>.html` there: keep what you have delivered under another name. A file name that a script puts together is not seen by it, so the built file, not the folder, goes through `page-check`.

**Licences travel with the file.** The 3D library's licence text stands at the top of `lib/three.min.js` and the builder takes it along; never strip it. A cut-down typeface may have to change its name (look for "Reserved Font Name" in its licence), and one cut on Linux can have letters of width 0 on Windows: look at every title in Chrome on the PC.

A private page on claude.ai runs in a frame that ignores downloads and printing: hide such buttons there, keep them in the file, and always offer a copy button for the request.

**Send first, copy second.** On a phone the request leaves by one "Send" button that opens the phone's own share menu (`navigator.share`, else a text message with the words filled in); nothing goes anywhere until the customer presses send in their own app. Copy stays beside it for a desk and for frames that forbid sharing. Every test viewer of the films named copy, change app, paste as the weak spot. The pattern is in `projects/demos/fence-line/index.html` (look for `share`).

**The message holds only what the customer chose.** On 23 December 2026 all twelve finished demos failed this after every check and judge had passed them: a cake order nobody had touched said "ALLERGIES: none that I know of", 400 guests became 200, a reload wiped everything without a word. Load `projects/demos/lib/letter.js`.

It does by itself: an untouched page says "Example only"; after the first own choice the examples leave the message and stand above Send as "Shown, but not chosen by you"; what nobody answered goes out as "Still open"; the customer's own words have their own box; a reload brings everything back and says so (a closed tab forgets, so the next client you show it to starts fresh); a day that passes, also overnight with the page left in view, or stays half typed is named, and so are a full box and a name without a phone number; "Copied" goes away when the message changes; the first tap on a line above Send, and on Send itself, counts, although it leaves a field and the page moves; the number of the example, typed by hand, is a choice; the mouse wheel over a number just typed scrolls the page and does not turn 120 guests into 112; a full box is named in the message too, because half a list of allergies reads like a whole one; after a change the customer may add "This replaces my earlier message" with one tap (never the page by itself: it may be a second order); name, phone and suburb are stored nowhere.

Your page must do the rest:

- **Never answer for them.** Allergies, health, safety and dates are not filled in by the page and not kept by a button. What the page works out is an answer too: "Monday, once" went out as Monday 11 January, a day nobody had chosen, and a sample file as "2400 pixels wide". Work it out from the number in the order, not from the one the picture can draw: a banner of 24 feet got the sharpness and the cut of one of 12.
- **Never change what they typed.** "Bar fridge" is no bar stool, "chairs" are not armchairs, "150 boxes" not 99, "beds" without a number is a question, and a "5 drawer chest" is one chest, not five. Leave a field alone while somebody types in it: the old number written back made 2500 guests out of 180, and setting the `min` of a date field on every change made 2 January out of 12 January, only on a keyboard. A number the picture cannot show stays in the message, and the page says so at the field.
- **Name what they began and did not finish** (`notes` in `letter.js`): typed and never pressed "Add", a colour picked and never painted, a length typed and closed by a tap beside the field. Only a number a hand typed counts: the one your page wrote into the box is old as soon as something else moves, and one more corner made a fence of 33.8 m into 39.3 m. A number box drops what it does not take without a word: "40-50" guests went out as 40, "6,5" ft as 65 and "5 1/2" as 512. `letter.js` now says so, or takes the comma as a point; a page without it has to do this itself.
- **A second change takes nothing back in silence.** Fewer guests cut the marked allergies from 8 to 6, and more guests did not bring them back. Keep the wish, say what does not fit, give it back when it fits again. A choice belongs to the thing, not to its place in the list: one more tier turned the top flavour into the middle one. Undo brings the answers back too, not only the picture.
- **One piece of a set is one answer** (one tier, one stop), but whoever moves a stop has chosen the whole order. Another shop or place opens the answers that now mean something else, and whoever only looked and comes back finds their own again. A second product goes beside the first one, not over it, with a picture of its own, and the message names each file. After a reload each product asks for its own file again; until then its place stays empty, or one logo goes on both. A button names all that it changes: "All ten" beside the shapes repainted every nail.
- **Two things close together stay two:** a tap on the next door is a new mark, not the old one.
- **The message counts for itself.** The opening show plays with other numbers; a page said "coals 04:55" and its message 06:55. A time that is already over today is no wish.
- **Their own work starts on free ground.** "Draw mine" went on from the last peg of the example, so a fence of 8 m became sides 5 and 6 of somebody else's.
- **Looking is not doing.** A list for the last morning ticked a job off when the guest only opened it: "All done", and the bins were not. A tick is set by the customer, and can be taken off. Words your page takes away with another choice are not the customer's "none".
- **The big number holds for every week it stands for.** "About 2½ days alone" was true for the first week only; with the single visits gone it was nearly 7. Two single visits in different weeks are not one week either: measure between the real days.

Test it with `truth.mjs`. A new fault gets its case in the demo's `truth.json` under `more` first; see it fail, then repair. Set two and three of everything, open every list and read its first entry: the second list of days began three months late, because all of them moved one shared date. Tap everything once at 320 x 568 and sideways: on one page a see-through layer ate every tap there and the page looked perfect.

### A film of the demo

A demo needs somebody who opens it. A film of 12 to 17 seconds plays by itself, can be shown on your own phone, and says in the first second whose trouble this is. `film.html` in each demo folder is that film, a page of its own around the demo:

`node projects/demos/tools/film.mjs projects/demos/<name>/film.html` (add `--draft` for half size, `--still 0.5,3,9` for single pictures)

It writes `media-out/demos/film/<name>.mp4` and a sheet with four pictures a second beside it. Until it is done the film is called `<name>.part.mp4` and the older one stays; a cut with `--from` and `--to` gets `-part` in its name. What the page complains of (an error, a missing file, an address on the internet) is named at once and again at the end. `Math.random` gives the same numbers in every run, so parts of one film fit together. The recorder holds the page's clock, so the film is smooth on the slowest computer, and its finger is a real touch: the page answers as it would to a customer. `tools/film.js` says how to write one; `fence-line/film.html` is a finished example.

1. **It speaks to the owner,** not to the owner's customers: their trouble in the words that land in their inbox, the page doing its one thing under a finger, the message on their phone, one sentence and one request. The question of the opening is the one the end answers.
2. **Words never lie on busy parts of the page.** Open on a plain board from the page's own world and let it lift off the picture; hide the page's own headline while yours stands there.
3. **Zoom until it can be read on a phone,** and look whether a line is cut off at the edge. `--draft` names every text of the film page that leaves the picture, is cut off by its box or lies on other text, with its seconds; words inside the demo and in pictures it does not see.
4. **It shows only what the page can do.** The page itself sends nothing: "Send" opens the phone's share menu and the customer sends from their own app. Test viewers noticed at once when a film skipped that step, so show the tap on "Send" under words that are true ("They send it from their own phone", not "They press Send. You have it"), then the message arriving: three to five large lines, read from the page by code, not the whole letter. A price is the owner's own, say so or leave it out. No savings, no customers, no numbers that are not on the page. The last picture says that the business is an example.
5. **It has no sound.** Add licensed music only when it is posted as an advert.
6. **Let a stranger see it** who knows neither the demo nor your plan: another AI gets the film as pictures, two a second, and answers which trade it is for after one second, what it does for the owner and when that was clear, what could not be read, what looks untrue, and the one change that would help most. Repair once. Two viewers in a row asked for the trade in the first picture ("To your grooming van"), and nobody wants to end on a sad dog.
7. A film is a sales message like any other: section 7 decides whether you may send it.

## 7. The first contact

Go there or ring; no unasked email. The words, the law and the price: [Finding clients](Finding%20clients.md), sections 3 to 6. Open with their gap in one sentence, checked on their page the same day, hand over the phone and be quiet. Say that the business is invented and nothing is connected. Offer one pilot for one problem, with an end date and something to measure. Never bill for a demo nobody asked for. Whoever sells first checks their own permission to work, tax and insurance.

## 8. When the client is real

For a business that exists, and even more for family and friends. All of it stays in the user's private folder, never in this repository.

1. **Read what they already show** (page, brochure, forms) and list every statement in it. What cannot be shown by a paper or a photo is left out, not improved.
2. **Rules of the trade first, design second.** Look for the licence, the registration and the words a company may not use without them, at the authority's own page. Write findings as questions to the owner ("Do you have ...? Then add the number here"), not as accusations.
3. **Mark every gap where it belongs,** `[TO ADD: licence number]`, in a colour nobody can miss. Never fill one with a likely value. A list of the gaps goes beside the draft.
4. **Show the price only as they publish it,** and work the example out by hand once.
5. **The draft says on itself that it is a draft.** Nothing goes onto their pages, and nobody is written to, before they say so.
6. **Say plainly when a ready-made tool for a few hundred pesos or dollars does the job.** It costs an order now and then and brings the next one.
7. Deliver three things together: what to fix this week, texts ready to paste, and the new page or brochure. A review alone gives them work; texts alone hide the reason.
