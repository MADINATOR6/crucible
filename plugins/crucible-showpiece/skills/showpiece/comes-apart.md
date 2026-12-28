# A thing that comes apart while you read

Learned on 29 December 2026 from one page the user liked, [Anatomy of a watch](https://claude.ai/artifact/MKwMLkDcxmqWu53eU3BAe1), by reading its code and scrolling through it. It states no licence: take the ideas and numbers, write your own code. The same day we built our first one with this page: a beating heart in 13 chapters, 4.3 MB in one file, 120 pictures a second. What it taught is worked in below, marked **(heart)**. Its source is on the user's PC in `media-out/heart-apart/`, not on GitHub: `app.js` is the engine, `live.mjs` the test by real scrolling. Not tried yet: a real phone.

**The sentence:** you read about a part, and the same watch turns, opens and shows you that part.

**Take it for** one thing with an inside that explains its price or its use: a machine, a bicycle, a coffee grinder, a roof, a shoe, an organ. **Not for** a place (section 9 of [SKILL.md](SKILL.md)), a thing people must operate at once (a tool), or a change that a film shows better ([scroll-site](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/scroll-site/SKILL.md)).

## How it is built

1. **Words left, one picture right.** The picture (55% of the width) stands still in the window, the words scroll past it: about 15 chapters, one part each, 2 or 3 short paragraphs, each at least one window high. The first line says what it is; the last chapter puts the thing together again and shows its other side. On a phone the picture stays on top (54% of the height) and the words run below.
2. **One model from the first chapter to the last.** Each chapter is a small record: which layers are there, the point looked at, the angle, how many millimetres fit in the picture, what is sharp. Scrolling gives one number, the place on the tour. It **holds while somebody reads** and moves only between two chapters, softly, with the camera stepping back about a fifth on the way. What the next chapter does not need lifts out of the picture, outermost first.
3. **The opened view gets more room:** its chapter is 2.3 windows high. The layers leave one after the other, never together. The names appear only when all have arrived.
4. **Words and picture point at each other.** Each part's name in the text has a dotted line under it. Pointer, finger or Tab on the name: everything else fades into the paper in about 0.4 s, and only this part's label stays. A name that merely slides under a resting pointer while the page scrolls does not count.
5. **The picture first, the model after.** For each chapter there is a finished still from the same angle; the first is loaded before anything else. The 3D model is made ready behind it (every shader, every part) and takes over in 0.3 s. No 3D on this device, or it fails: the stills carry the whole page, the opening as 59 pictures, running parts as short silent films.
6. **The guest may always turn it,** and is told once ("Drag to turn", gone after the first try). Zoom 0.6 to 6 times with buttons, pinch or keys; the plain wheel goes on scrolling the page. Scrolling on unwinds the guest's turn, so nobody gets lost.
7. **It really works.** Every wheel follows from one number through its true tooth count, so the hands go with the balance. Two parts get one control each, in the picture: a speed slider, and "Hold to wind" with the hours left.
8. **Extras stand aside.** Famous examples hide behind small numbers in the text; tables come after the tour; fine lines at the left edge are the table of contents.

## Why it looks expensive

- White page, one book typeface, one narrow typeface for labels, and **one accent taken from the thing itself:** the blue of the watch hands colours names, lines and links.
- The thing lies on pale paper with a fine grid of dots, so size and shadow can be read. Four large soft lights, contact shadows, a long lens (128 to 165 mm), only the talked-about part quite sharp.
- **The model is drawn by code, no file was downloaded:** outlines cut from plates with a small bevel on every edge, turned profiles, true gears, in 38 KB. The surfaces (brushed, polished, striped) are computed too. The bevels catch the light; without them metal looks like plastic.
- Many cheap samples: while the view rests, pictures are averaged into a finer one, and the size of the drawing follows what the graphics card can do.

## What to do differently

- **Phone:** in the HTML the picture stands before the words, or it cannot stay on top (heart). `touch-action: pan-y`, so that an upward finger scrolls and a sideways one turns the thing. A chapter is 72% of the window high; more is empty paper.
- **Names** stand in two columns beside the thing, in the order of their dots, so that no line crosses. They keep clear of every control, also of a slider that only one chapter has. Two names on one spot: leave the lesser one out.
- **A name must point at its part** (heart: five pointed at a neighbour, and both checkers found it before we did). Let the program find the middle of the visible part from a picture with one flat colour for each part, with dots, glass and helpers switched off. Then look at every chapter yourself. When the thing moves, the dots move with it.
- **"Watch how it works" needs something that moves.** Our words said that valves open and blood flows, and the stranger saw nothing move. Glass walls and dots running the whole way became the best chapter. Different things get different shape **and** colour, so that one sees what passes and what stays. Better than a speed slider alone: one cause to change (pressure, load, amount) and a number that answers.
- **Movement teaches, so it is tested like a fact.** Our first dots passed closed valves. Write the rule as a small test with numbers ("nothing passes this valve while it is shut", at slow and fast speed) and run it after every change.
- **A cut** needs closed ends, or people look into hollow walls. Move the slider from end to end and allow only the stretch where the cut stays whole. What the model lacks or has wrong is said in that chapter, not in the credits.
- **Parts from a finished model** can be stored inside out. Compute the volume of each part: below zero means turned round. Comparing the stored directions with each other finds nothing when both are wrong.

## Who checks it

Three different eyes, each with a fresh start: somebody who knows the subject and gets the words, the pictures and the numbers of the movement; a stranger with a phone who is asked questions afterwards ("what is the way of the blood?"); the page check. The subject check comes again after the repairs: ours needed three rounds, and each found something real.

## Order for a first one

1. The part list with a source for each fact, and which layer each part belongs to. Real sizes; a part you cannot find a size for is left out, not guessed.
2. The model in plain grey, right sizes, opened and closed. A body or an organ: take a checked, licensed model ([Teaching apps](https://github.com/MADINATOR6/crucible/blob/main/Reference/Teaching%20apps.md)), never one drawn from memory.
3. Three chapters only: whole, opened, one part. Test these on a phone and on a slow PC before the others. In the test really scroll: jumping to a chapter hides faults of the way there.
4. Light and surfaces, then the stills **from the same model and angle**, then the words, then the other chapters.
5. The check of SKILL.md, section 7, once more with 3D switched off, and once under the rules of the place where it will be shown (for the partners' page: no storage, no other hosts).
