---
crucible: brief
id: FOLK-2
owner: gemini
type: creative
class: normal
risk: low
owns: [projects/bakunawa/storyboard.md]
checks: []
---
# FOLK-2 Bakunawa storyboard, narration and reference prompts

## Outcome
One file, `projects/bakunawa/storyboard.md`: the shot-by-shot plan Claude builds in Blender, the narration Codex voices, and the prompts the Gemini app and Veo use to make reference images and reference motion. Creative writing only; no images, no building.

## Fixed decisions (the user's, do not change)
- 60 seconds (1440 frames at 24 fps), 16:9, 1920x1080. All ages; epic and a little eerie, no gore.
- Stylised "Pixar-lite" 3D with painterly moonlight: simple readable shapes, strong rim light, sea haze.
- English narration with a few Visayan words, subtitles burned in.
- Story: follow `projects/bakunawa/research.md` "Recommended telling" (Eugenio/Roa seven-moons arc, no Christian framing, no kneeling prayer). Villagers drive it off by striking wooden rice mortars (lusung), house floors and drums, and shouting. Ending: one moon left, and the Bakunawa still tries again on eclipse nights.
- Creature: follow research.md "Recommended creature design" (shark-like serpent body, lake-wide jaws, red tongue, long jaw whiskers, one horn above the nose, throat gills, two pairs of ash-grey fin-wings, looped tail; no Western four-legged dragon, no heavy scales or jagged fangs).
- Words: use **bulan** (Cebuano/Hiligaynon "moon"; see `projects/bakunawa/sources/setting-and-words.md`), never Tagalog "buwan". Bathala, lusung, Bakunawa are fine.
- Narration must frame the seven moons as a story told by the elders ("the old folk say", "it is told"), never as historical fact.

## Production limits (Claude builds this in Blender by script)
- 8 to 11 shots. Slow camera moves only (push-in, slow pan, crane up, static). No handheld chaos, no fast cuts under 2 seconds.
- The Bakunawa animates as a body following a curve: rising out of the sea, arcing through the sky, gaping its jaws, sinking back. No grabbing, no limbs, no lip-sync, no complex wing flapping (a slow fin ripple is fine).
- Villagers appear at small scale or in silhouette (no close-up faces, no dialogue lip-sync). At most one mid shot of a group.
- Setting: a Visayan coastal village of stilt houses with palm-thatched roofs on a beach, double-outrigger boats (paraw) pulled up on the sand, torches. Calm-ish sea, star field.
- The moon swallow reads as: the jaws close over a glowing moon, the light dims inside the serpent, the sky darkens. Spitting out is the reverse.

## Output format (`storyboard.md`)
1. **Logline** (one sentence).
2. **Shot list** as a table: # | start-end seconds | frames | shot type and lens (mm) | camera move | what we see | light and mood | sound cue. Durations add up to exactly 60 s.
3. **Narration**: 110 to 140 words total, split into lines with start times that sit inside the matching shots. Plain, spoken English, short sentences. Mark each Visayan word once with its meaning for the subtitle.
4. **Gemini app image prompts** (Claude pastes these into the Gemini app):
   - Bakunawa turnaround sheet: side view, front view, top view, three-quarter view, neutral straight pose, plain light-grey background, same scale in every view, stylised 3D render look.
   - Bakunawa head close-up sheet: mouth closed and mouth open, side and front.
   - Village concept: wide shot of the coastal village at night under seven moons.
   - Villager silhouette lineup: 5 figures, different ages, simple wrapped cloth and tattoos, holding a pestle over a lusung, a drum, a torch.
   - Colour script: one strip of 8 to 11 small frames, one per shot, showing the colour and light of each shot.
   Each prompt states 16:9 (or square for sheets), the style line above, and "no text, no watermark".
5. **Veo motion prompts**: one per key shot (4 to 6 shots: the rise, the first swallow, the last-moon attack, the noise, the release, the retreat). Each prompt 8 seconds, describes only camera move, creature motion and timing, so Claude can copy the timing into Blender.
6. **Risks**: anything in this plan that would be hard to build by script, with a simpler alternative.

## Done When
- `storyboard.md` has all six parts, the shot durations total exactly 60.0 s, the narration is 110 to 140 words with times, and nothing contradicts the fixed decisions above.
- No file other than `storyboard.md` changed.

## Stop conditions
- If a fixed decision conflicts with good storytelling, follow the fixed decision and note the conflict under Risks.
