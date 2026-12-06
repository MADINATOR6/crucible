# FOLK-12 Bakunawa v3: rebuild from scratch (plan, Claude, 2026-12-02)

User: the v2 code-animated serpent "looks terrible"; redo from scratch with a new model, apply what we learned, analyse before implementing. Approved new model: `media-out/veo/bakunawa/v3/design/turnaround_v2.jpg`.

## Analysis: why v1/v2 failed, and the rule that prevents each failure

| Failure | Cause | Rule for v3 |
| --- | --- | --- |
| Flat, collage look | A low-res cut-out drawn by code on a plate in another style | All art comes from Nano Banana keyframes and Veo clips; code only edits, times and captions |
| Problems found after credits were spent | No animatic | Free keyframes + animatic first; user approves before any Veo credit |
| Teeth, stray serpent, extra moons | Negative prompts; the creature text pasted into every prompt | Describe what we want positively; creature text only in shots it appears in; teeth now allowed (user) |
| Boats slid on the sand (Veo, shot 2) | Nothing in the prompt pinned the scenery | Every prompt says what stays still ("houses, palms and boats stay fixed on the sand"); camera locked unless the shot needs one move |
| Serpent rose in front of the houses | No staging logic | One location plate: village on the left third, open sea on the right two thirds; the serpent only ever enters or leaves through open water |
| Moon bigger than the mouth | Sizes never planned | Moons are drawn small enough that the open jaw is 1.3-1.6x a moon; close shots frame the head large |
| Clips drift after ~5 s | Start frame only | Start AND end frame for every serpent shot; use only the clean 4-5 s span |
| 8.7 h hang, uploads saved as outputs, Flow "unusual activity" | Tooling | Fixed in flow.mjs; images go through `gemini-image.ps1`; Veo generation stays low volume, one clip at a time, and stops at the first flag |
| Judged on thumbnails | Downscaled contact sheets hid defects | Every keyframe and clip is judged on 100% crops before it reaches the user |

## Style bible

- Look: the user's chosen paper-cut style (K1 frames): close cinematic framing, thick textured card with visible fibres and hand-cut edges, warm amber glow on cut edges, soft haze, shallow depth of field.
- Palette: deep indigo night sky, teal sea, bone-white paper moons, the serpent teal back / ash-grey belly / slate-blue head, one accent red (tongue, torch flames). Villagers are black silhouettes with amber rims.
- Moons: glowing paper discs, about 1/10 of the frame width in wide shots, so the serpent's open jaw is visibly larger than a moon.
- Location (one plate for all wide shots): Visayan coast at night, 9:16; stilt houses with thatched roofs on the left third, outrigger boats resting on the sand bottom-left, palms; open sea filling the right two thirds and the middle distance.
- Camera: locked, or one slow move per shot. 24 fps, 1080x1920 finish. No text, logos or music in generated media.
- Never name a studio, film or artist in a prompt.

## Beat sheet (10 shots, narration and timings unchanged, 51 s)

| # | Time | Narration | Start frame | End frame | Logic checks |
| --- | --- | --- | --- | --- | --- |
| 1 | 0-4.5 | A sea serpent once swallowed six of our seven moons. | Close, low angle: the new serpent's head rearing, jaw wide open, a glowing moon just in front of the open mouth (mouth clearly larger than the moon) | Jaws shut, the moon gone, dark sky, faint glow in the throat | Moon fits the mouth; one head; hard cut to black at the end |
| 2 | 4.5-9.5 | ...Bathala hung seven bulan above the sea. | Location plate with seven small moons in an arc over the open sea, calm | Same frame, camera pushed in slightly | Exactly seven moons; houses, palms, boats stay fixed (boats on sand never move) |
| 3 | 9.5-14.5 | Then Bakunawa rose from the deep, drawn by their light. | Same plate, the sea surface bulging in the open sea right of centre | The serpent risen out of the open sea in an S-curve, head turned up to the moons, water streaming off it | Rises from open water only, never near the houses; seven moons |
| 4 | 14.5-20 | One by one it swallowed them, until one moon remained. | The serpent among the moon arc, jaw open at a moon, three moons left | The serpent coiled near the top, jaw closed, one moon left | Moon count goes down only; mouth larger than each moon |
| 5 | 20-25 | The village woke in darkness, and saw it coming for the last. | Village close: silhouettes with torches climbing down ladders, one moon high | Villagers on the sand looking up; the serpent's dark shape crossing toward the last moon | Villagers walk on the sand, boats stay still; one moon |
| 6 | 25-30 | Its jaws closed over the last bulan. The world went black. | Close: the serpent's open jaws around the last moon (mouth larger than the moon) | Jaws shut, sky black, warm glow in the throat, a few torch dots below | Moon fits the mouth; ends nearly black |
| 7 | 30-36 | So the people struck lusung, floors and drums... | (reuse clip `clips/F9_V7/`: no serpent, clean) | | Wooden lusung, drums, no metal pots |
| 8 | 36-41.5 | Startled by the noise, Bakunawa spat the moon back out. | Dark: the serpent with jaws shut and the throat glowing, flinching | Jaws wide open, the whole moon out above it, moonlight back on sea and village | Moon comes out of the mouth, full size; one moon |
| 9 | 41.5-45.5 | Frightened, it sank back into the sea. | The serpent arching over the open sea, head down, one moon above | Empty open sea with spreading ripple rings, one moon | Dives into open water, not near the houses |
| 10 | 45.5-51 | One moon remains. On eclipse nights, it still returns. | Calm location plate, one moon, torches | Same, a thin dark crescent on the moon's rim and a long faint shape under the open sea | One moon; nothing on the sand moves |

## Steps and owners

1. Claude: location plate and 18 keyframes with `gemini-image.ps1` (free), each checked on a 100% view against the turnaround and the logic column; regenerate failures.
2. Codex: review this plan read-only (research dispatch) before keyframes are final.
3. Claude: animatic (keyframes timed to the narration, ffmpeg, free) to the user for approval with the credit quote.
4. After the user's yes: Veo 3.1 Lite clips, one at a time, start + end frames (about 9 clips x 10 credits, plus retries).
5. Codex: edit at 24 fps (FOLK-10 pipeline), then the quality gate; Claude reviews at 100% and with Gemini.

## Codex review (read-only, 2026-12-02; `media-out/veo/bakunawa/v3/codex_review.md`), applied

1. Shot 1: bite inside the first 2 s, locked profile, short recoil then a fast snap; the moon disc hides behind the jaw on contact.
2. Shots 2-3: no Veo for shot 2. A slow push on the approved still in the edit (nothing can slide); shot 3 opens on that exact crop with the seven moons in the same positions.
3. Shot 3: head and first bend revealed through a foreground wave; splash rings pinned to the breach point.
4. Shot 4 (biggest risk: Veo cannot be trusted with the 7 -> 1 count): Veo animates the serpent's pass through the arc; the moons are a separate clean layer whose discs disappear behind the jaw on each hit in the edit. If Veo's own count is right, keep Veo's.
5. Shots 4-6: one eyeline toward the surviving moon over open water, same head direction and size through the village insert; dim the village after shot 4.
6. Shots 6-8: grade the reused shot 7 surf down to the blackout level; carry the last pestle hit into shot 8's flinch.
7. Shots 8-9: shot 8 locked on the same profile as shot 6, one jaw opening, one full-size moon moving out from the mouth; match rim light and head size into shot 9; the looped tail goes under last.
8. Shots 9-10: shot 10 is the approved still with the rim shadow and underwater shape as edit layers (no Veo; it stalled twice); carry moon position, waterline and fading rings across the cut.
9. All shots: mark usable in/out points and holds in the animatic; contact beats inside the clean span; frame-step for moon count, duplicate heads, flips and light jumps.

Veo clips now: shots 1, 3, 4, 5, 6, 8, 9 (7 x 10 credits plus retries). Shots 2 and 10: stills plus edit moves. Shot 7: reused.

## Narration: English only (user, 2026-12-02)

Voice `en-US-ChristopherNeural`, rate -4%, script `media-out/veo/bakunawa/audio/tts_english.py`, files `audio/en/line_00..09.mp3`. Filipino words replaced: bulan -> moon(s), lusung -> rice mortars, Bathala -> the creator; the name Bakunawa stays. Captions need no glosses now.

New timings (0.2 s lead, ~0.5 s tail; film 55.5 s, inside the 45-60 s social format): shot 1 0-4.8, 2 4.8-10.1, 3 10.1-15.1, 4 15.1-20.6, 5 20.6-25.9, 6 25.9-32.1, 7 32.1-38.9, 8 38.9-44.4, 9 44.4-48.9, 10 48.9-55.5. Shots 6, 7 and 10 exceed a clean Veo span and end on planned holds (blackout, the 8 s reused villagers clip, the still ending).

## Extend (user suggestion, 2026-12-02; +10 s costs 10 credits, user-observed)
Main action per shot: start + end frame clips. Then Flow Extend (from a clean last frame only, quote checked) where a shot runs past the clean span: shot 6 (bite -> blackout hold) and, if the clips match, shot 8 -> 9 (spit -> dive) as one continuous move. Shots 2 and 10 stay stills with edit moves.
