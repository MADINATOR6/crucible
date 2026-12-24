# Six sample pages: report of the polish

25 December 2026, branch `claude/six-pages-polish`, built on `dot/six-pages` (bab6737). Changed only under `projects/drafts/`. Nothing published, no pull request.

**All six pages pass:** at least 11 of 14 points, no zero, and `page-check` with 0 FAIL.

| Page | Points | page-check | What changed | Still weak |
| --- | --- | --- | --- | --- |
| `step-out` (decks) | **11** (2 2 2 2 1 1 1). Earlier: 10, 9 | 0 FAIL, 0 LOOK | Full-screen yard in the mist. You pull the deck by the yellow end of its tape; steps, height, rail and furniture follow. The "/" with too little contrast is gone, and so is the "sun and shade" figure, which was not a sun study. | "4 steps" counts the stone at the foot, so a customer may count 3 wooden treads. On the phone, Copy lies below the questions (the other five keep it on screen). The title runs over tree trunks on the desk. Both repair rounds were used, so this was left. |
| `golden-side` (property photos) | **12** (2 1 2 2 1 2 2). Earlier: 7, 10 | 0 FAIL, 1 LOOK (see below) | The front always faces you; a compass on the lawn turns the sun round it, with real light and shadows. The day is a contact strip of small photographs, the best hour circled in red pencil. | House and sun would also suit another trade; the photographer's tripod is small. The red ring is wider than the hour it marks. |
| `wet-wall` (bathrooms) | **13** (2 2 2 2 2 1 2). Earlier: 12, 13 | 0 FAIL, 0 LOOK | A pink-tiled room cut open. The floor blocks lift out where a pipe moves. Handles sit on the fittings; chooser and slider are gone. | The basin's label hides much of the basin on a phone. The new pipe is a short piece there. |
| `switched-on` (electrician) | **12** (2 2 1 2 2 1 2). Earlier: 12 | 0 FAIL, 0 LOOK | Rests lit instead of dark and empty. A furnished house at night from above; light stops at walls and falls through doors and windows. Power points go to solid wall only. | The switch plate can be read as "lights on" instead of "what to add". No kitchen or bathroom in the plan. |
| `drip-line` (roofer) | **12** (2 2 2 2 1 1 2). Earlier: 12, 11 | 0 FAIL, 0 LOOK | You look up from your own room; the plaster opens inside the stain. The blue "water path" is gone, because it looked like a diagnosis. | The phone shows no window, so "outside wall" has nothing to point at. The safety line on the first screen is complete; the message sheet repeats only "Never climb onto the roof". |
| `first-week` (gym) | **12** (2 1 2 2 2 1 2). Earlier: 11 | 0 FAIL, 0 LOOK | The free hours build the week: turn the wall clock, tap a day, and a plate drops onto that day's pin. Colour means a class fits, black means none. | On a phone the plates are small and carry only the hour. The time label crowds the 3 and the 9. The coloured ring has no legend. |

The seven numbers are the seven questions of the showpiece skill, in order.

## Where your findings were right, and where not

- Right: the shared look, the scene in a box, small labels, clever titles, `switched-on` resting dark, `first-week` being a clock beside a form, the contrast in `step-out`.
- Not quite: "nothing under 13 px" was already met in the drafts, `page-check` found no smaller text. The labels were hard to read because they were thin, spaced monospace, not because they were under the limit. Now nothing is under 13.5 px apart from words drawn inside pictures (the numerals of the compass and the clock on a phone, the sign in the yard).

## How it was judged

- After each round a fresh helper that had built nothing saw only the pictures. The pictures it judged are in each page's `shots/` folder; `golden-side`, `wet-wall` and `switched-on` had small changes after their last verdict (below).
- The first three verdicts (`step-out` 10 and 9, `golden-side` 7) came from a helper meant for finding files. My picture sets also mixed two visits, which it read as contradictions. From then on I used the reviewer helper, one visit per set and a clearer wording of question 2. So the early and the late points cannot be compared one to one. The real faults it named were repaired.
- Every judge is an AI of the same family as the builder. Codex was at its limit. A person's opinion is still missing.

**Changed after the last verdict, not judged again:**

- `golden-side`: "Sun on the front door 7:45 to 8:45" now says "best sun on the front". The old words were wrong: the sun is there longer, this is the best hour.
- `golden-side`, `wet-wall`: they still work when a browser has no WebGL.
- All pages: the text-message link is written differently (next section).

## Checked

- `node scripts/page-check.mjs projects/drafts/<name>` for all six, in the container's Chromium. The one LOOK (`golden-side`, 28 pictures a second) was measured without a graphics chip.
- Sizes 1440x900, 1280x720, 390x844, 360x740 and 844x390, looked at by eye.
- Played by script with a mouse on desk and phone width: drag, tap, write the message, go back, take back. Keyboard alone on all six at 1280x720: Tab to the control, change it, open the message with Enter, leave it with Escape.
- One small check per page: `node projects/drafts/<name>/check.mjs`. All six pass.
- **One file:** the team's packer (`projects/demos/tools/build.mjs`) first refused all six pages, because it took the `sms:` link for a missing file. The link is now written so that it passes. Tested on a copy: 0.49 to 1.25 MB each, no script error, no outside request, nothing stored.
- Without WebGL a still picture stands there and the message still works.

## Not tested

- A real phone, a real finger, a real graphics chip, Safari and Firefox.
- A screen reader.
- Copy into another app, and the real mail and text apps. The links were built but not opened.
- Whether an owner of such a firm likes them.

## Decisions taken on the way

- The five 3D pages each carry their own copy of three.js, so every folder stands alone.
- The visitor's text names the invented firm ("Hi Splayfin, ..."). For a real client this is the `greet` line in `page.js`.
- The message leaves out everything the page itself worked out. In `golden-side` the hour is in it only when the visitor picked it.
- The furnished plan of `switched-on` is a picture made from our own 3D scene; `bake/` makes it again and is not part of the page.
- For the next step, putting them online: pack from a folder beside `projects/demos/tools`, because the packer looks only there.
