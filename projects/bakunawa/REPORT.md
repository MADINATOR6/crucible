# Bakunawa and the Seven Moons: project report

A 60-second, 16:9, all-ages animated short of the Visayan folktale, built in Blender by script, with sourced folklore research, English narration in a Filipino voice, synthesized sound design and burned-in subtitles. 2026-12-01.

## Where things are

| What | Where | In git |
| --- | --- | --- |
| Film (1920x1080, 24 fps, 60.000 s, H.264 + AAC, -16 LUFS) | `media-out/blender/bakunawa/edit/bakunawa_60s.mp4` | no (media) |
| Subtitles | `media-out/blender/bakunawa/edit/subtitles.srt` | no |
| Blender scene (latest) | `media-out/blender/bakunawa/scene/bakunawa-v014.blend` | no |
| Build scripts (stages 01-04, params) | `media-out/blender/bakunawa/scripts/` | no |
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

## Known limits

- Villagers are simple silhouette figures; in shot 7 they read as crude. Replacing them (and palms, boats, houses) with licensed Sketchfab models is proposed, pending the user's choice and per-download approval.
- No water splash or spray: the rise and dive cut through a flat ocean surface.
- Gemini-app reference images were not made: the first prompt was refused for naming a studio, the reworded retry hung and vanished. The creature was modelled from the sourced research instead.
- The final render (~45 min) ran past the 30-minute approval line on the user's instruction "don't stop till it's done".
- FOLK-2 stays open in ccx: its scope check flags `FOLK-2-review.md` and `shotplan.md`, which Claude wrote after Gemini's task started; `task update` cannot widen owns. Bookkeeping only.

Untested: how the narration voice and synthesized sound feel to a listener (no human has listened yet) - user.
