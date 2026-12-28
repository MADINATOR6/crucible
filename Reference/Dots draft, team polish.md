# Dots draft, team polish

The playbook for a big build: Dots makes the first version fast with its own helpers, then Claude and the other AIs improve it. It extends [Dots.md](Dots.md), section 4 (Building jobs). Nothing here changes who approves done: ccx and the user.

## When to use it

- The job is big or splits into parts: a website, an app, a 3D model, a game, a Blender scene.
- A first version that works is worth more than a perfect plan. Dots' helpers do not use the Codex allowance (Dots.md, measured on 20 December 2026). OpenAI says Dots' own limit may go down again, so never build a deadline on it.
- Not for a small fix, a one-file change, or anything that touches Crucible's own rules or scripts.
- The draft gets the one guide for its kind of job ([Dots.md](Dots.md), Which guide goes with which job).
- To lift something that already works, say so: "This is 7 out of 10. Keep the structure, the words and the brand, and make it 10 out of 10." In [Nate Herk's comparison](https://www.youtube.com/watch?v=e_7gMyGeM1Q) (seen 22 December 2026) that kept a site's identity, while "be creative" gave showpieces that no longer did a website's job. One person's impression, not a measurement.

## What the first test showed

A 3D inspection page for a house for sale, 21 December 2026: Dots built it from the listing plan with six helpers, Claude and the others improved it in three rounds.

| Part of Dots' build | Share | What happened |
| --- | --- | --- |
| Data and geometry: rooms, 3D model, furniture | 35% | Kept |
| Renderer (what draws the picture) | 31% | Kept, with repairs to light and shadow |
| Interface: page, plan, controls | 34% | Rewritten |

Dots was strongest at the slow, careful part and weakest at the product: nobody had decided who the page was for, so it became a viewer instead of an inspection tool. The draft took 10 to 15 minutes (the user's observation), the polish more than an hour. So the time to save is in the polish, and the five lines and the quality bar, written before Dots starts, are what saves it.

What worked in the polish, in the order of gain:

- **Pick the best part of each version** instead of improving one: the house from the new one, the interface from an earlier one the user liked more.
- **Light before more furniture.** Daylight worked out per room made the same furniture look better than new furniture would have.
- **Open on the best picture,** not on a closed roof. Then one or two tools a visitor would miss (a tour, a tape measure), not ten.
- **Fixed pictures as the shared language.** One script takes the same eight views each time; every AI judges from those, before and after side by side.
- **Narrow briefs, short rounds.** Antigravity changed only light and colour, two rounds of under ten minutes; an evening room it had turned salmon was right after one note.
- **Check the checker.** Of Codex's three findings one was real, one old, one harmless. Trace each in the code first.
- **Look in the real viewer,** and try the speed on a real phone: a person has to. Keep the live version untouched beside the working copy.

## How a job goes

1. **Claude writes the five lines before Dots starts** ([Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md), section 1), then the quality bar below. This step saves the rebuild.
2. **Dots builds the draft.** The brief starts with the standard lines from Dots.md, section 4, unchanged, then the five lines, the quality bar, and one part per helper with its own files. Split data, geometry and interface into separate files so the good parts survive a rebuild of the others.
3. **Claude audits before changing anything.** `node scripts/page-check.mjs <folder>`, pictures of every mode and state, and a list of defects with the evidence. Keep the original files unchanged next to the work, for comparison. If the audit shows the draft answers the wrong question (a viewer where an inspection tool was wanted), fix the brief and let Dots build again rather than rewriting by hand.
4. **Polish passes, one owner per file.** In the cloud: one session per page or film, each on its own branch with a written order and a last commit title that means done (user, 26 December). The PC keeps the check on Windows, the judge and going live. Never two AIs on one file:
   - interface, interaction and accessibility: Claude;
   - rendering, light and performance: Claude;
   - micro-detail (furniture, props, materials): a Claude helper in its own copy, or a second Dots job when it is large;
   - visual and UX review: Gemini (ccx type `ux-review`), from screenshots;
   - facts (dates, sizes, rules, sources): Gemini research, or Claude with sources;
   - light, colour and atmosphere: Antigravity (Neon high), in a throw-away copy, judged from the fixed pictures;
   - one short check of the finished change: Codex.
   In a cloud session (Linux) Claude can run Antigravity and Codex itself; the user signs them in first ([cloud/README](../cloud/README.md)). Then:
   ```text
   cd <copy of the project, outside the repository>; git init; git commit (the base)
   node <shots script you write for this job> <port> _before   # the same 8 views every time
   timeout 1800 agy -p "<brief>" --model gemini-4-neon-high --mode accept-edits --print-timeout 28m
   node <shots script> <port> _after1            # look; one note per fault
   timeout 1800 agy --continue -p "<note>" --model gemini-4-neon-high --mode accept-edits --print-timeout 28m   # round 2 keeps its context
   timeout 900 codex exec -m gpt-6.3-astra -c model_reasoning_effort=medium -s read-only -i before.jpg -i after.jpg < check-brief.md
   ```
   In a cloud session only Claude edits the project (`cloud/README.md`): what Antigravity changes stays in that copy, and Claude reads the difference and carries over what is good. The brief says what it may change, what it may not, that it cannot run anything, and to end with an `Untested:` line. The check brief asks for findings with file and line, most serious first, and a verdict: keep, keep with fixes, or reject.
5. **Check the result yourself:** one run on Windows with the real graphics card (`page-check` does that; own scripts need Chrome with `--use-angle=d3d11`), because the cloud draws 3D in software and shows neither the freeze at the start nor the true light; the real viewer, and the fixed pictures at phone and desk width. Then **a blind judge.** An AI that built none of it compares old and new screenshots without being told which is which. Use its faults and fixes more than its score (Team map, Measured).
6. **You decide** about publishing or merging, as always.

## A real place from design pictures

A gym rebuilt as a walk-through from 23 design pictures, Tue 22 Dec 2026: Claude with its own helpers, no Dots draft. What brought the model close to the design, in the order of gain:

1. **Solve the cameras first.** Mark known points in each picture and let a solver find position, direction and lens: they then land within 2 to 6 px at 1600 px width. A camera fitted on a repeating floor grid can sit exactly one tile off, so check it on something that does not repeat.
2. **Measure every item in two pictures.** 133 items, median spread 2.5 cm.
3. **Ask on day one who made the products.** The makers' catalogues gave sizes, names and movements and corrected a dozen guesses. The user named the makers half-way through; asked first, it saves a rebuild.
4. **Compare small windows.** The same small window of design and model side by side, 3 to 6 times enlarged. It found wrong doors, a sign too low, lamps turned the wrong way, tiles of the wrong size and black handles that are chrome. The whole picture had hidden all of them. To find what causes a glare or a tint, leave out one layer at a time.
5. **Light adds up.** Bake each group of lamps alone (15 to 30 s each), solve their strengths from the design's pixels, then bake once for good and store that picture without loss.
6. **One helper per group of machines,** each with its own file and one shared kit of shapes.
7. **Seat figures by measuring.** Test every skin point against every part (solid angle, not the nearest surface) and let a small solver move the body. By eye the figures sat up to 10 cm deep in the pads, afterwards 1 to 4 cm.
8. **Two reviewers who see different things.** A blind judge got pictures only, Codex got code only. Codex found ten faults that neither the pictures nor 52 green tests had shown, one of them three drawing loops running at once.
9. **Test a frozen copy** while editing goes on. Look at button rows at 320 to 390 px, at side panels in windows 600 to 800 px high, and at a phone whose scripts arrive five seconds late: it showed the desk layout, and no test had seen it because everything loads at once on the test machine.
10. **It is somebody's real business.** Say "unofficial" on the page itself, no join form, no prices, own pictures in place of the brand's photos, and get the owner's yes before the link goes round.

## The quality bar (paste after the five lines)

```text
Quality bar:
- Nothing on screen smaller than 13 px; buttons and links at least 44 px tall on a phone.
- Test at 360, 720 and 1440 px wide and at 844 x 390 (a phone held sideways), and put those screenshots in the pull request.
- Readable code: one statement per line, short comments, no minified source.
- Keep data (facts, measurements, lists) in its own files, apart from the interface.
- Mark every invented value as an assumption in a comment, and say on screen what is illustrative.
- Real sizes for furniture and fittings (for example a queen bed is 1.53 x 2.03 m), so the model shows what fits.
- No default look, which is: a narrow serif headline with one word in italics, tiny spaced typewriter capitals, "Plate 01 / 05" or "Fig. 1" labels, corner marks round a boxed picture, graph paper, cream with dark green, bordered cards, rust buttons. Two pages in one job never share letters, colours and layout: compare them before you hand them back.
- A choice that looks taken counts at once. Example data never ends up in the customer's message, and starting blank keeps what the customer already chose. There is one place for the customer's own words.
- The first view stands finished in the HTML, in the right layout for a phone, before any script has loaded.
- Zero console errors. Say what you could not test.
```

## Mistakes to avoid

- Counting Dots' "done" as tested: it is a claim until Claude has run it at every width of the quality bar.
- Two AIs improving the same file at once: give each its own files or its own copy.
- Detail nobody can see: check micro-detail in the view a person really uses (here, walk mode at eye height), not only from above.
- Furniture that blocks a door: Dots stood a washing machine, a vanity and a sofa in front of doorways, and drew the open front door across the main bedroom door. Nobody saw it from above. A walk grid (10 cm floor cells, A* between rooms) found all four in a few milliseconds. Do the same before any walk-through goes out; there is no ready script in `scripts/`.
- Reading the time wrong: Sydney in summer is UTC+11. Work out local times from the page or the clock, never from memory.
- Hiding an SVG dot by moving it off the chart: a chart that lets drawing spill over shows it at the card's edge. Hide it.
- Designing an interface that already exists: look for earlier versions first.
