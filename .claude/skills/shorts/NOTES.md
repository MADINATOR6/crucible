# Notes for /shorts: where the values come from

State 29 December 2026. "Own films" means eleven painted shorts of about 63 seconds made between 26 and 28 December 2026 and their code-drawn first versions. **No human audience has been measured yet:** every swipe time comes from an AI (Gemini) asked to watch like a stranger.

## Measured on our own films

| Value in SKILL.md | Where it comes from |
| --- | --- |
| Swiped at 0:05 to 0:45, half by 0:15 | AI strangers on the eleven code-drawn first versions: 0:05, 0:05, 0:06, 0:10, 0:12, 0:15, 0:17, 0:18, 0:21, 0:28, 0:45 |
| Openings that worked | The painted versions: three got "I stay"; two are the examples in section 2. Others were still left at 0:02 (melted face), 0:03 (four frozen seconds), 0:10 to 0:12 (dim wide shot), 0:12 (shrill sound), 0:28 to 0:39 (stall) |
| Words before 0.6 s, no hold over 1.2 s, change every 2.5 s, 7 words, turns near 0:20 and 0:40, answer after 0:46, 9 to 11 shots of 4 to 8 s, no picture over 7 s, 14 to 16 pictures, no face in the bottom 20% or right 12% | Our briefs for the second round, written from the swipe reasons. They helped together; no single one was tested alone |
| Cuts on half seconds | 238 of 238 cuts, so 120 beats a minute fits |
| Pose change in 2 to 4 pictures, cut-out and green rim rules, what the engine cannot do | Repairs on the painted films |
| About ten pictures, then a pause of hours | Free picture tool on the Google plan, 70 seconds to 3 minutes a picture |
| Computer voice recognised with 85 to 95% certainty | Five voices, listeners who were told nothing; a real person was recognised as real (95%) |
| Built effects failed, versions ranked blind | Four blind comparisons with 5 to 8 versions; the version made only by measuring came last or next to last each time |
| Judge good on sound and darkness, weak on time | It sees about one picture a second; its faults were checked against measurements |

## Limits inside check.py

| Limit | Origin |
| --- | --- |
| 61 to 66 s | Above TikTok's minute, below our longest film |
| Dark opening over 0.3 s, a second under brightness 20 of 255 | Mistakes in our films |
| Standing still 1.2 s (mean change under 0.15 of 255), calm under 0.6 | Set so that finished films pass and a frozen one fails; a guess beyond that |
| 3 flashes a second | The common limit for people with photosensitive epilepsy (WCAG 2.3.1). The program counts them on a small grey picture and does not see red flashes: no medical clearance |
| Effects only: -30 to -18 LUFS | Finished films measured -25.8 to -28.0 |
| With a voice: -16 to -12 LUFS, peak under -1.5 dB | [edit-video](../edit-video/SKILL.md) |
| Sound and picture start and end within 0.1 s of each other | A guess; the eleven finished films differ by 0.00 s |
| Silence: 0.5 s is shown, over 3 s in all is a fault | A guess |
| Sound within 0.13 s of a picture jump | About 3 pictures; a guess. It knows only large jumps, so small movements appear in the list although they fit |

Proof: `check.py test` builds one good film and one with faults and expects each fault to be found. Two finished films passed with 0 FIX and 3 LOOK each. `engine.py test` draws its own picture.

## Read on official pages

- Instagram, Facebook: 29 December 2026, links in section 9. Same day: [Meta on engagement bait](https://transparency.meta.com/features/approach-to-ranking/content-distribution-guidelines/engagement-bait/), which names no penalty and does not name "comment a word" (a risk, not a proven ban); [YouTube AI label](https://support.google.com/youtube/answer/14328491?hl=en).
- TikTok pay, YouTube pay, YouTube three-minute Shorts, [Meta AI label](https://transparency.meta.com/enforcement/taking-action/transparency-for-ai-generated-media/): 26 December 2026.
- Edge voices: the code is free, but only [a forum answer](https://learn.microsoft.com/answers/a/12839267) speaks about commercial use, and it says nothing public settles it.
- NASA: [images and media](https://www.nasa.gov/nasa-brand-center/images-and-media/), 29 December 2026. "Generally" not under copyright in the US; people who can be recognised need to agree to commercial use. Internet Archive: [rights](https://help.archive.org/help/rights/), same day.
- TikTok's AI label: its help page could not be opened by our tools. A search excerpt of it says realistic images, sound and video must be labelled. Hence "check in the app" for cartoons.
- Safe areas: the published advert guides of YouTube and Meta allow x 65 to 972, y 269 to 1248; SKILL.md uses the narrower box of edit-video. TikTok's file was not opened. [HANDOFF.md](../../../HANDOFF.md), "Vertical social format", still says 45 to 60 s and wider free margins; these shorts follow the newer values here.

## Drawn explainer

First one: "Why does a bruise turn green?", 29 December 2026, 64 s, 10 shots, all drawn with engine.py. `check.py`: 0 FIX. One AI stranger saw still pictures of the draft: "I stay", but "REPAIR FIRST"; its faults were repaired, nobody has looked again. No human has seen or heard it.

- **The look:** one glossy ball that falls (it is also the loop), a block of skin cut open, a see-through cell that swallows red cells, a ring of beads that is cut. Three grounds: skin, dark blue, purple. The object that carries the answer changes colour, nothing else does.
- **Depth:** light from the upper left on everything, a soft shadow under everything, blurred background, big things in front. Light must grow with the slope: switched on at an edge it draws a hard line across a ball.
- **Skin and cloth** are `mist` used as a height map: brightness from the difference to the neighbouring pixel. Strong relief looks like cracked mud: go gentler than you think. `mist` repeats as a mirror, so at a large size keep to one part of it.
- **Speed on the PC, 1080 x 1920:** `place` on the whole picture was the slowest step (0.34 to 0.43 s a picture); `soft=True` for blurred grounds makes it about three times faster. Put grounds into `memo`. The finished film took 17 minutes at low priority with little free memory, about twice as slow as single pictures had promised: 0.3 to 1.4 s a picture. Time ten pictures (`--from 1 --to 1.4`), times 1,536, then double it. The file has 259 MB, because the grain is kept.
- **What the stranger found:** words over a falling thing; a vessel that did not look broken; a ring that flew up while the words said "falls"; "day 4" read as a rule (now "about"); one doctor's rule standing for all.

## The bread example

- Fastest starch change at 4 °C, compared with 25 °C and -18 °C: Aguirre and others, 2011, [record](https://agris.fao.org/search/en/records/65df4ed90f3e94b9e5d73a52).
- Fridge stales faster but holds mould back, the freezer keeps bread longest, warming or toasting makes it usable: [Quadram Institute](https://quadram.ac.uk/blogs/what-is-the-best-way-to-store-bread/).
- Simplified: drying also hardens bread, and "threads that lock" stands for starch forming crystals. "Six times faster" goes round the web without a study behind it: do not use it.

## Taken from films by others

Two films, described by an AI and not checked picture by picture. From a 64-second explainer without a face: 35 or more changes, a headline every 1 to 3 s, captions of 2 to 4 words, one accent colour, a new pull near 0:32, an end that returns to the start. Not taken: the brand joke, "never pay again", "comment a word". From an essay film of 2:45: the metaphor, the rhythm, the black pause, the grade, the small print, the end card. How it cleared its broadcast clips is unknown.

## Upgrade film

Source: a 28-second short of 28 December 2026, [6 Claude prompts for a flight game](https://www.youtube.com/shorts/J5MS-jMh-Ho), watched on 29 December by Gemini with sound and by Claude in 40 pictures, with the cuts and the movement measured. Measured: 27.7 s, 30 pictures a second, no hard cut and not one picture standing still, sound at -14 LUFS.

- **Seen:** the pattern in [upgrade.md](upgrade.md). **Only said:** that Claude made it, that six prompts were enough; no prompt, code or program is shown, and the game cannot be seen being played.
- **What it hides:** steps change more than they name (sky, snow, engines, ground), "ray tracing" is a mirror finish, "HDR" does not make northern lights.
- **Our trial,** 13 s, a small ferry, three steps: Gemini, told nothing, said "I stay", then "REPAIR FIRST": whooshes too early and like a breath, step 1 changed more than it named, the wake like a caterpillar track, white words on a pale sky, "three words" that were seven. The pictures were repaired in `upgrade.html`, the sounds in the trial's own file, its whoosh is now `sweep()` in `sound.py`. Codex read the program afterwards and found six faults more (small 3D picture at full size, light and sea still changing in step 1), repaired too. The finished film (1080 x 1920) went to Gemini again: "I stay", and still "REPAIR FIRST". Open, not repaired: in step 3 the camera is behind the dark stern while the words speak of the bright side; the whoosh and the water still sound like breath, and the sound stops too suddenly in the still looks; the last two lines stand only 0.7 s; a hill seems to float in the evening haze. The boat still jumps a little at the line between flat and moving water, because the waves lift it: that is the step.
- 5,649 views after a day: no proof that the form works. It is taken for its idea, not for its numbers.

## Only a guess

- That 61 to 66 s is a good length for viewers. It is a pay rule plus habit.
- That a loop helps, and how many people watch without sound: no platform page found.
- The headline size, the three numbers after a week and what to change for each, one film a week, six films. The names of these numbers in each app were not checked.
- Recording effects with the phone: advice, not yet tried here.
- 6C has not yet produced a finished short by this playbook; 6A (one, see "Drawn explainer") and 6B have.
- The sounds of sound.py: measured, never judged by ear.
