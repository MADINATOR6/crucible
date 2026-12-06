# Bakunawa and the Seven Moons: project report

A 60-second, 16:9, all-ages animated short of the Visayan folktale, built in Blender by script, with sourced folklore research, English narration in a Filipino voice, synthesized sound design and burned-in subtitles. 2026-12-01.

## Where things are

| What | Where | In git |
| --- | --- | --- |
| Film (1920x1080, 24 fps, 60.000 s, H.264 + AAC, -16 LUFS) | `media-out/blender/bakunawa/edit/bakunawa_60s.mp4` | no (media) |
| Subtitles | `media-out/blender/bakunawa/edit/subtitles.srt` | no |
| Blender scene (latest) | `media-out/blender/bakunawa/scene/bakunawa-v034.blend` | no |
| Build scripts (stages 01-10, params) | `media-out/blender/bakunawa/scripts/` | no |
| Frames | `media-out/blender/bakunawa/renders/` | no |
| Research, storyboard, build plan, briefs, this report | `projects/bakunawa/` | yes |
| Web source pack used by the research | `projects/bakunawa/sources/` | no (local only, `.git/info/exclude`) |

## Who did what

| Step | Agent | Task | Result |
| --- | --- | --- | --- |
| Source pack (6 files from 7 web pages) | Claude | - | Wikipedia, The Aswang Project (Buyser 1913 translation + Eugenio retelling), Gods and Monsters, DitoSaPilipinas, Esplanade, dictionary and house/boat sources |
| Folklore research | Gemini (`gemini-4-neon-medium`) | FOLK-1 | `research.md`, 48 quotes, all verified by `check-sources.mjs`; reviewed by Claude; ccx done |
| Storyboard, narration, prompts | Gemini | FOLK-2 | `storyboard.md` |
| Storyboard review | Codex (`gpt-6.2-sol`) | FOLK-2 | found narration overruns, three hard-to-build shots, two beats that would not read; all fixed in `shotplan.md` |
| Blender build, animation, render | Claude | FOLK-3 | scene v001-v014, frame check PASS (1440 frames, no missing, black or jumping frames) |
| Narration | Claude | - | Edge TTS `fil-PH-AngeloNeural` (free); `fil-PH-BlessicaNeural` also saved |
| Sound design, mix, subtitles, encode | Codex | FOLK-4 | `make_film.ps1`; Claude re-probed the output independently |

## Folklore choices (from research.md)

- Follows the Eugenio/Roa retelling of Buyser's 1913 story. The seven moons are narrated as "the old folk say", not as ancient fact; the moon-eating serpent and the noise-making are the older recorded belief (1660s Alcina, 1731 Ortiz, via secondary sources).
- No Christian framing or kneeling prayer (Buyser's 1913 layer). Villagers strike wooden lusung (rice mortars), house floors and drums, and shout; no metal pots and pans.
- Creature follows the Panay tellings and Visayan carvings: shark-like serpent, wide jaws, red tongue, whiskers, one horn, throat gills, two pairs of ash-grey fin-wings, looped tail. No legs, scales or fangs.
- Cebuano *bulan* (moon), not Tagalog *buwan*. research.md left this UNKNOWN; Claude's gap-fill pack (`sources/setting-and-words.md`) has the dictionary excerpts (translate.com Cebuano "bulan"; Wiktionary: Tagalog "buwan", synonym "bulan").
- Sound cues sit on the frame they belong to (`(frame - 1) / 24`; the first encode was one frame late, found by Codex's review).

## Versions

- v1 (`edit/bakunawa_60s_v1.mp4`): frames from scene v012. Shot 5 villagers invisible at night; shot 10 serpent floated on the sea and the eclipse shadow missed the moon.
- v2 (`edit/bakunawa_60s.mp4`, current): shots 5 and 10 re-rendered from scene v014 (villagers carry torches, serpent deep under water, shadow bites the moon), merged with v012's other frames by hard links in `renders/film_v014/` (frame check PASS on all 1440). Encoded with Codex's `make_film.ps1` after one fix by Claude: `Find-Tool` took every `ffprobe`/`ffmpeg` on PATH and failed when there were two; it now takes the first (one change covers both tools).

- v3 (FOLK-5, scene v017, frames `renders/final_v017/`): procedural textures (sand ripples and wet sand, woven thatch, bamboo, wood grain, serpent scale bump and sheen, veined fins, cratered moons, ocean foam); the body now swims (travelling Wave modifier, head held steady by a vertex group) and the fins ripple; splash rings and spray where the serpent breaks the surface in shots 2 and 9; Sketchfab huts, palms and rigged villagers (credits in `ASSETS.md`) replacing the scripted ones, with walk cycles in shot 5 and scripted pounding, drumming and shouting in shot 7; EEVEE samples 64 -> 32; light film grain in the encode against banding. Scripts `05_look.py`, `06_assets.py`.

- v4 (FOLK-6, scene v034): creature v2 (hilt-style head, crest, cheek scrolls, gills, amber eyes; `07_creature_v2.py` by Codex, eye fixes by Claude); a night sky with a Milky Way band, twinkling stars and low cloud banks (`08_sky.py`); real-terrain islands, Mount Mayon and two ridged Kauai-terrain islands (`09_islands.py`, credits in `ASSETS.md`); a livelier shore, all procedural: pale moonlit sand, a seaweed wrack line, animated surf foam, rock clusters with algae-dark bases, driftwood, coconut husks and dune grass (`10_shore.py`); villagers dressed to the user's Gemini character sheets over the rig, skinned to its bones: salakot hat, cream shirt with rolled sleeves, tied sash, mid-calf trousers and a sheathed bolo for men; cream blouse with three-quarter sleeves, dark tapis sash, indigo skirt with orange and brown hem stripes and a low bun for women (`11_villagers.py`); the creature rebuilt to the user's character sheet: a smooth slate-blue shark-eel with a pale belly, one crescent horn sweeping back, long drooping barbels, gill slits, translucent ribbed sail fins and a spiral tail with a fan fin (`12_creature_sheet.py`, replacing v2's crest and spines). Full film rendered from scene v034 (`renders/final_v034/`). The creature and villager sheets were made by the user in the Gemini app.

## Known limits

- Villagers are one low-poly model in a modern cut (T-shirt and trousers), recoloured; at night it reads as silhouettes, but it is not period clothing. The paraw boats, torches, lusung and drum are still scripted.
- None of the 16 Sketchfab houses is labelled Visayan; the lowland bahay-kubo stands in.
- Claude's own Gemini-app reference prompt was refused for naming a studio, and the retry hung. The user then made the creature and villager turnaround sheets in the Gemini app, and v4 is modelled from them.
- The final render (~45 min) ran past the 30-minute approval line on the user's instruction "don't stop till it's done".
- FOLK-2 stays open in ccx: its scope check flags `FOLK-2-review.md` and `shotplan.md`, which Claude wrote after Gemini's task started; `task update` cannot widen owns. Bookkeeping only.

Untested: how the narration voice and synthesized sound feel to a listener (no human has listened yet) - user.
