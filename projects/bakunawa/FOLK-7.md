# FOLK-7 Bakunawa vertical 2D short: brief (Claude)

2026-12-01. User asks: a 2D animation of the Bakunawa for Instagram Reels, YouTube Shorts and TikTok; no Blender; no Higgsfield; Veo in Google Flow as the generator; Claude, Codex and Gemini working together.

## Format

- 9:16, 1080x1920, 30 fps, about 50 s (one cut fits all three platforms). Generated in 9:16 from the start, never cropped from 16:9.
- Hook in the first 2 s; a visual change every 2-5 s; sound effects on the beats.
- Captions: large, word-highlighted, inside the safe area (nothing important in the top 15%, bottom 25% or right 15% of the frame). Glosses on first use as small second lines: Bathala (supreme creator), bulan (moon), Bakunawa (moon-eating sea serpent), lusung (wooden rice mortar).
- Narration: Edge TTS `fil-PH-AngeloNeural` (free), as in the 3D version. Veo's own audio is muted in the edit.

## Style (all images and clips)

Layered paper-cut shadow-puppet theatre. Hand-cut paper shapes with visible cut edges and paper fibre texture, lit from behind, set in planes of depth like a toy theatre. Palette: deep indigo and teal night, warm amber backlight, bone-white moons, ash-grey for the serpent's fins, one accent red (tongue, torches). Moons are glowing paper discs. People are black silhouettes with amber rim light, so no clothing detail is invented. Motion is puppet-like: parts swing on joints, layers slide past each other in parallax, paper flutters. No photoreal texture, no 3D render look, no anime faces. Never name a studio or an artist in a prompt (the Gemini app refused that on the 3D run).

**Style target (user's choice, 2026-12-02):** the two first K1 takes the user sent back ("Serpent devouring glowing paper..." and "Sea serpent devouring glowing moon" in the Flow project): close, cinematic framing; thick textured paper with warm amber glow on the cut edges; a large glowing paper moon; simple layered paper waves and plain cloud shapes. Not wanted: ornamental borders or frames, decorative swirl clouds, wide busy scenes in close-up shots.

## Folklore rules (from research.md; Claude checks every image and clip)

- Creature: a shark-like sea serpent: wide jaws, red tongue, whiskers, one horn on the snout, gill slits on the throat, two pairs of ash-grey fin-wings, a looped tail. No legs, no claws, no fangs, no heavy dragon scales, no wings with feathers.
- Seven moons (bulan, Cebuano), presented as "the old folk say", never as fact.
- Villagers drive it off with wooden lusung (rice mortars) struck with long pestles, floorboards and drums, and shouting. No metal pots and pans, no kneeling prayer or Christian imagery.
- Setting: Visayan coast, stilt houses with thatched roofs, outrigger boats on the sand, palms. All ages: eerie, not gory.

## Shots and narration

Narration recorded 2026-12-01 (`media-out/veo/bakunawa/audio/line_00..09.mp3`, script `tts_vertical.py`, `fil-PH-AngeloNeural`, rate +0%): 3.77, 3.82, 3.79, 3.89, 4.08, 4.80, 4.82, 4.03, 2.88, 4.85 s. Each line starts 0.2 s into its shot. Film length 51 s.

| # | Time (s) | Shot | Narration |
| --- | --- | --- | --- |
| 1 HOOK | 0-4.5 | Close-up, low angle: the serpent's open jaws, red tongue and whiskers, close over a glowing paper moon; light snaps out. Hard cut. | A sea serpent once swallowed six of our seven moons. |
| 2 | 4.5-9.5 | Tall establishing shot: seven glowing moons stacked in an arc up the night sky, the village of stilt houses and boats small at the bottom, torches glowing. Slow tilt up. | The old folk say Bathala hung seven bulan above the sea. |
| 3 | 9.5-14.5 | The sea surface bulges, ripples ring out; the serpent rises out of the water in an S-curve toward the moons, fin-wings unfolding. | Then Bakunawa rose from the deep, drawn by their light. |
| 4 | 14.5-20 | The serpent's body winds up through the moon arc; moon after moon goes dark as its head reaches it, until one is left. | One by one it swallowed them, until one moon remained. |
| 5 | 20-25 | Village in shadow: silhouettes climb down from the stilt houses with torches, look up; the serpent's shape crosses the last moon. | The village woke in darkness, and saw it coming for the last. |
| 6 | 25-30 | The serpent coils around the last moon, jaws close, the frame goes almost black (only torches remain). | Its jaws closed over the last bulan. The world went black. |
| 7 | 30-36 | Backlit silhouettes pound tall lusung with pestles, beat drums and floorboards, shout up at the sky; sparks rise. Fast, rhythmic. | So the people struck lusung, floors and drums, and shouted at the sky. |
| 8 | 36-41.5 | The serpent flinches at each beat, jaws spring open, the moon bursts out whole and light floods back across sky and sea. | Startled by the noise, Bakunawa spat the moon back out. |
| 9 | 41.5-45.5 | The serpent dives back into the sea in a steep arc; the looped tail goes under last; ripples. | Frightened, it sank back into the sea. |
| 10 | 45.5-51 | Calm: one moon over the village; a thin dark shadow touches the moon's rim; a long shape glides under the water. | One moon remains. On eclipse nights, it still returns. |

## Who does what

| Step | Who | Output |
| --- | --- | --- |
| Narration (10 lines) | Claude, Edge TTS | `media-out/veo/bakunawa/audio/line_NN.mp3`, line lengths |
| Image and Veo prompts | Codex (FOLK-8) | `projects/bakunawa/FOLK-8-prompts.md` |
| Character sheet, location plate, 10 keyframes | Claude in Google Flow (Nano Banana Pro), from Codex's prompts | `media-out/veo/bakunawa/images/` |
| 10 clips | Claude in Google Flow (Veo, Frames to Video, 9:16) | `media-out/veo/bakunawa/clips/` |
| Code-animated fallback for any shot that stays off-model | Codex | `media-out/veo/bakunawa/clips/` |
| Edit, captions, sound, encode | Codex (media-edit), from `make_film.ps1` | `media-out/veo/bakunawa/edit/bakunawa_vertical.mp4` |
| Review | Claude (contact sheet, ffprobe, folklore rules) and Gemini (`gemini-video.ps1` on the cut) | review notes, fixes |
| Lessons | Claude | `.claude/skills/veo/SKILL.md`, Lessons |

Flow credits: state the live per-clip cost and the batch total in chat before generating, and go ahead only on the user's yes.
