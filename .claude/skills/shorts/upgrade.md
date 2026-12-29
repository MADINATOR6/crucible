# Upgrade film: one thing, getting better step by step

One object moves on without a stop. A bright line sweeps across the picture, and behind it stands the same object at the same moment, one step better. Learned on 29 December 2026 from a 28-second short ([source and what it hides](NOTES.md#upgrade-film)), then tried with an own subject. Program: [upgrade.html](upgrade.html), a small ferry in four looks.

**Good for:** how something is made, before and after (a room, a garden, a car, a product, a page), what a trade adds that nobody sees, how a body part works layer by layer. **Not for:** people and faces, and a real client's before and after: that needs their real photos, never a drawn "before".

## The pattern

| Second (of 28) | What | Why it holds |
| --- | --- | --- |
| 0 to 1 | The finished thing, moving. "You wanted this" | The reward comes first |
| 1 to 2.5 | The line sweeps, the poor version. "You got this" | The gap is the question |
| 2.5 to 5 | One joke on the wrong way (a silly spoiler, struck out) | A smile, and a reason |
| 5 to 21 | Steps 1/6 to 6/6, about 2.5 s each: small number, name of the step, one line "does what" | The count says how much is still to come |
| 21 to 24 | Back to the poor version, back to the finished one. "Same road, same jet" | The whole way in two seconds |
| End | The first picture again | It loops |

For our own minute: 5 to 7 steps of 6 to 8 s, each with its own small turn, or stay at 30 s and give up TikTok's pay.

## What makes it work

1. **One clock.** Object, way, camera and light are functions of the second `t`. Each look is asked for the same `t`, so they fit at the line. The camera circles slowly and never cuts.
2. **Each step changes only what it names,** as strongly as it can. The model short cheats here: with "ray tracing" the whole sky turned pink, with "snow" the engines lit up. An attentive viewer sees it, and in a film that explains it is untrue. Our first draft made the same mistake (sky and sea changed with the shapes) and a blind viewer named it: keep every colour until the step that is about light.
3. **Show the inside for a second:** the boxes with their lines, the net over the shape, the moving part in yellow. That second is the proof.
4. **One number runs on** (speed, height, days, dollars): it ties the looks together. Real or clearly part of the play.
5. **Words** stand still at the upper left, come word by word, one accent colour, the object stays free of them. A pale sky swallows white words: a dark veil behind them.
6. **Motion blur:** four moments laid over each other for every picture. Without it 30 pictures a second look like a game.
7. **Sound:** one soft whoosh for each line, loudest when the line crosses the object, not before; noise is heard as a breath, `sweep()` still is (Gemini, twice): lay it low under a song, or take a recorded sound you may use. Water, wind or an engine only in the looks that have them. One sound that belongs to the step. No music, no computer voice (section 7).

Not taken: "comment a word and I send it" (Meta ranks posts down that ask for comments), the drawn presenter at the end, the promise that six prompts were enough.

## Name the thing, not "cool"

This is what the short teaches, and it holds for every page, scene and film we order from an AI. Say the technique **and what one sees afterwards**. "Make visuals look better" may still stand at the end of an order; it does not replace this.

| You feel | Say this | One should see |
| --- | --- | --- |
| It looks like boxes | bevelled edges, curved surfaces (subdivision, lathe, ribs), smooth normals | a light line along every edge |
| It looks like plastic | physical materials with their own roughness, reflections from a sky made for this scene | the sky in the paint, wood that stays dull |
| It floats | contact shadows, a ground that gives way (tracks, wake, dust) | a dark line where it stands, a trace behind it |
| It is flat | one low sun from the side, a cold sky against it, haze that grows with distance | a bright and a dark side, far things paler |
| The world is empty | generated ground: hills from noise, plants in groups, three distances | something near, in the middle, far |
| It moves like a toy | weight: lean into the bend, late parts, springs, motion blur | the body answers the way |
| It is dull | bright parts that glow (lamps, exhaust), tone mapping, dark rest | the eye goes to one spot |

One line at a time, look at a picture after each, keep what helped.

## How to make it

1. Copy `upgrade.html` to `media-out/<film>/film.html`. Set `T` to the length, change `PLAN` (seconds and words) and the list `[0, 1, 2, 3].map(look)` to the looks you use, then `look(n)` (what each look adds) and the last lines of `look` (how it moves). Keep the clock.
2. The hardest look first, as still pictures: `node projects/demos/tools/film.mjs media-out/<film>/film.html --draft --still 0.6,4.6,7.2 --out media-out/<film>/s.mp4`. Two or three rounds.
3. Sound with [sound.py](sound.py): `sound.wav` beside `film.html`, `T` seconds long, a `sweep()` at the `at` of every step after the first (it is loudest when the line is in the middle). Then write `sound: [{ file: 'sound.wav', at: 0, gain: 1 }],` into `film({ ... })`; the template has none. `film.mjs` brings the sound to -14 LUFS, right for a film without a song. If a song is added later, lay the quieter `sound.wav` (-30 to -18) under the finished film again: `ffmpeg -i film.mp4 -i sound.wav -map 0:v -map 1:a -c:v copy -c:a aac out.mp4`.
4. Then the small film (`--draft --out media-out/<film>/draft.mp4`), and somebody else watches it (SKILL.md, section 8).
5. Finished size once, at the end, in the background. Measured on the user's PC, 29 December 2026: the draft of 13 s (540 x 960, 15 pictures a second) took 2 minutes, 0.67 s a picture. The finished size (1080 x 1920, 30 a second) took 11.5 minutes, 1.7 s a picture. More than a minute of film: a cloud session (not tried with this program); it needs Playwright with its Chrome, `ffmpeg` and the whole repository.

Every motion must run a whole number of times in the length, or the end does not meet the beginning.

**Before you film the finished size,** look at one still in the middle of every step: does the camera stand on the side the words speak about? In our trial it stood behind the dark stern during "One low sun". `upgrade.html` still does: move the camera or the sun first. Give the last two lines at least 1.2 s each.
