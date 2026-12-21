# Dots draft, team polish

The playbook for a big build: Dots makes the first version fast with its own helpers, then Claude and the other AIs improve it. It extends [Dots.md](Dots.md), section 4 (Building jobs). Nothing here changes who approves done: ccx and the user.

## When to use it

- The job is big or splits into parts: a website, an app, a 3D model, a game, a Blender scene.
- A first version that works is worth more than a perfect plan. Dots' helpers do not use the Codex allowance (Dots.md, measured on 20 December 2026). OpenAI says Dots' own limit may go down again, so never build a deadline on it.
- Not for a small fix, a one-file change, or anything that touches Crucible's own rules or scripts.

## What the first test run showed

The 25 and 25A Caravel Street inspection site, Mon 21 Dec 2026. Dots built a 3D house from the listing plan; Claude then improved it.

| Part of Dots' build | Size | What happened |
| --- | --- | --- |
| Data and geometry: room plan, 3D model, furniture props, close-up catalogue | 46 KB of 132 KB (35%) | Kept unchanged at first; furniture then got its own pass |
| Renderer | 41 KB (31%) | Kept, with fixes: light that follows the sun, shadow acne, shadow precision on phones |
| Interface: page, styles, floor plan, controls | 45 KB (34%) | Rewritten |

So Dots was strongest at the slow, careful part (turning a floor plan into rooms, walls and a renderer) and weakest at the product: nobody had decided who the site was for, so it became a viewer instead of an inspection tool. Its labels were 8 to 10 px, the phone plan was unreadable, and the light never moved. Most of the rework came from missing decisions, not from bad code.

Time: Dots takes about 10 to 15 minutes for a heavy project (the user's observation, not timed by a tool). The polish took far longer: at least an hour by the file times on Claude's side, likely more. So the draft is the cheap step, and the time to save is in the polish. Five lines and a quality bar written before Dots starts cost a few minutes and are what shortens it.

## How a job goes

1. **Claude writes the five lines before Dots starts** (the AI Team Desk method for pages that impress): who uses it and where, the one thing it does that nothing else does, the one value the user changes, what happens in the first five seconds, and what the world looks like. Then the quality bar below. This is the step that saves the rebuild.
2. **Dots builds the draft.** The brief starts with the standard lines from Dots.md, section 4, unchanged, then the five lines, the quality bar, and one part per helper with its own files. Split data, geometry and interface into separate files so the good parts survive a rebuild of the others.
3. **Claude audits before changing anything.** Screenshots at phone (390 px), mid (720 px) and desktop (1440 px), every mode and state, the console, and a list of defects with the evidence. Keep the original files unchanged next to the work, for comparison. If the audit shows the draft answers the wrong question (a viewer where an inspection tool was wanted), fix the brief and let Dots build again rather than rewriting by hand: a second draft costs 10 to 15 minutes of Dots' limit, while the hand rewrite of the interface here took over an hour.
4. **Polish passes, one owner per file.** Big parallel passes run in a copy of the project each, and come back by file, never two AIs on one file:
   - interface, interaction and accessibility: Claude;
   - rendering, light and performance: Claude;
   - micro-detail (furniture, props, materials): a Claude helper in its own copy, or a second Dots job when it is large;
   - visual and UX review: Gemini (ccx type `ux-review`), from screenshots;
   - facts (dates, sizes, rules, sources): Gemini research, or Claude with sources;
   - one short check of the finished change: Codex.
5. **A blind judge.** An AI that built none of it compares old and new screenshots without being told which is which. Use its faults and fixes more than its score (Team map, Measured).
6. **You decide** about publishing or merging, as always.

## The quality bar (paste after the five lines)

```text
Quality bar:
- Nothing on screen smaller than 13 px; buttons and links at least 44 px tall on a phone.
- Test at 390, 720 and 1440 px wide and put those screenshots in the pull request.
- Readable code: one statement per line, short comments, no minified source.
- Keep data (facts, measurements, lists) in its own files, apart from the interface.
- Mark every invented value as an assumption in a comment, and say on screen what is illustrative.
- Real sizes for furniture and fittings (for example a queen bed is 1.53 x 2.03 m), so the model shows what fits.
- No default look: no cream paper, serif headlines, bordered cards or rust buttons unless the five lines ask for them.
- Zero console errors. Say what you could not test.
```

## Mistakes to avoid

- Polishing before the product is decided: decide the five lines first, then polish.
- Counting Dots' "done" as tested: it is a claim until Claude has run it at three widths.
- Two AIs improving the same file at once: give each its own files or its own copy.
- Detail nobody can see: check micro-detail in the view a person really uses (here, walk mode at eye height), not only from above.
- Furniture that blocks a door: Dots stood a washing machine, a vanity and a sofa in front of doorways, and drew the open front door across the main bedroom door. Nobody saw it from above. A walk grid (10 cm floor cells, A* between rooms) found all four in a few milliseconds; run one before any walk-through goes out.
- Designing an interface that already exists: the user preferred the interface of an earlier Claude version of the same house to the new one. Look for earlier versions first and take their best parts.
