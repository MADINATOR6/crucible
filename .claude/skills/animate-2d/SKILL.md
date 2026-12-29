---
name: animate-2d
description: Direct and quality-check 2D animated shorts end to end for a busy user - one intake question, then style bible, turnaround sheet, beat sheet, free animatic, per-shot technique choice (drawn by code, cut-out parallax, AI video), cheap drafts, a measurable quality gate and the finish (grain, glows, SFX). Use for "make a 2D animation", animated shorts, ink-wash or paper-cut pieces, loops, or "make it look professionally animated". Generation itself goes through the veo or higgsfield skills.
---

# /animate-2d (2D animation director)

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: 2D animation
- Type: video
- Makes: Short 2D animated films, one planned shot at a time.
- Pick it when: You want something drawn that moves: a short, a loop, an ink or paper-cut piece.
- Not for: Filmed footage (edit-video) or a 3D scene (blender).
- Cost: Free when drawn by code. Video credits (Flow or Higgsfield) for shots that need AI video, quoted before any are spent.

1. You: Pick the idea, format, style and credit limit
2. Antigravity: Study the reference videos you allowed to go to Google
3. Claude: Write the style guide
4. Claude: Have the Gemini app draw each character from every side
5. Codex: Write the beat sheet and shot list
6. Codex: Build a free animatic from still pictures
7. You (approve): The animatic, shot list and credit quote
8. Claude (credits): Draft the Flow shots, the cheapest way that works
9. Codex (credits): Draft the Higgsfield shots, each order after its own yes
10. Codex: Add the finish and sound
11. Claude: Run the quality gate, deliver, add lessons

Drawn wholly by code, steps 8 and 9 fall away and nothing is spent. This skill holds the craft and the quality gate. AI clips follow [veo](../veo/SKILL.md) (Flow) or the [Higgsfield playbook](../higgsfield/playbook.md), which keep their spend rules. A story with people for the user's own channel goes to [/shorts](../shorts/SKILL.md), 6B (painted pictures moved by code): the user found people drawn by code ugly (26 December).

**Words used here:** an *animatic* is the film as still pictures with their real lengths; *on 2s* means a new drawing every second picture (12 a second at 24), *on 1s* every picture; a *turnaround sheet* shows one character from all sides.

**Who builds from it.** Any agent can make the first version from this one file: the pipeline, "Drawn by code", the craft rules and the quality gate need no tool of ours but ffmpeg and a browser or a compiler. Dots gets it attached ([Reference/Dots.md](../../../Reference/Dots.md), Building jobs) and hands back the source, the film and one strip of frames. Generators (Flow, Higgsfield), references and the last word stay with Claude and the user.

## Respect the user's time

- **One intake question, with defaults.** Ask once: idea, format, style (default from the pattern library in [NOTES.md](NOTES.md)), way of making it (default: drawn by code; AI video in Flow only where step 6 below says so, on the cheapest model by veo's price list), credit cap. Format is either an art short (default 9:16, 15 s, no captions) or a social short: 1080x1920, 24 or 30 fps, length and opening from [/shorts](../shorts/SKILL.md), captions and safe area from [edit-video](../edit-video/SKILL.md), section 1. Then work without asking again until the spend approval and the final review.
- **Bundle the approvals.** The animatic is built from free stills only (Flow's Nano Banana at 0 credits, `scripts/gemini-image.ps1`, or existing assets). Then one message with the animatic, the shot list and the credit quote for the video batch; the user answers once. Higgsfield projects still follow HANDOFF.md, Media task: a separate paid-action approval per dispatch, draft before final.
- **Never hand back unchecked work.** Every delivery has passed the quality gate below. Report the result in 3 lines: file, length, what is still weak.

## Who does what

- **Gemini** (`scripts/gemini-video.ps1`, one video at a time; three at once ran out of memory): analyses reference videos. Makes the turnaround sheet in the Gemini app with Nano Banana before any character is animated (front, side, back, three-quarter, flat grey). Never name a studio, film or artist in a prompt. On a Higgsfield project, the sheets are then remade or uploaded on the project's one image model and saved as elements (Higgsfield playbook).
- **Codex** writes the beat sheet, shot list and prompts, does every local edit in `media-edit` tasks, and generates in Higgsfield inside an approved `media-generate` task. It uses the `ffmpeg.exe` and `ffprobe.exe` paths the brief names (HANDOFF.md, Media task step 5).
- **Claude** directs: intake, style bible, animatic review, generation in Flow (browser or `scripts/flow.mjs`) after the user's yes, the quality gate, lessons. Claude does not generate in Higgsfield unless the user says so for that job.

## Pipeline

1. **References.** Gemini analyses any reference video. Write down what to copy: palette, technique, pacing, sound.
2. **Style bible** (`media-out/<generator>/<project>/style.md`): at most 3 colours plus paper (name the hex values), line type and weight (the same for characters and backgrounds, or a deliberate split: lined characters on lineless backgrounds), texture, what glows (peak frames only), a colour script (one palette and light direction per act, one painted colour key per act), cadence chosen per shot (default: character acting on 2s; morphs, ink and camera moves on 1s; a smooth ink-wash piece may stay on 1s throughout), and the delivery frame rate from the brief (24, or 30 for the social format). Every prompt repeats the shared style anchors plus only the current act's colour key and that shot's camera line from the shot list.
3. **Turnaround sheet** for every recurring character or creature, then a location plate. Keyframes are made from these.
4. **Beat sheet.** Hook in the first second. Density arc: empty → build → peak → release. Mark each sound hit next to its visual. Loops end on the first frame.
5. **Animatic (free).** Keyframe stills timed to the beat sheet with temp sound (ffmpeg slideshow). Fix the story here, where it costs nothing.
6. **Technique per shot** (cheapest that works):
   - Cut paper, silhouettes, simple figures, graphics, loops → **drawn by code** (next section). Free, exact timing, every note repeats only its span.
   - Rigid layers sliding or settling → **cut-out parallax** in ffmpeg or the editor. No video credits.
   - A long creature that swims → `scripts/ribbon_rig.py`, see [creature-motion.md](creature-motion.md). Free.
   - A morph, organic ink or smoke → **AI video** from a **start + end picture** (an ingredient alone keeps the look but misses the action). The full command stands in [veo](../veo/SKILL.md), "The commands". Compose every shot in the final shape; never crop a take.
   - Exact acting or timing that AI keeps missing → Codex animates the approved keyframe as cut-out layers.
7. **Drafts.** Cheapest model, one take per shot, x1 output. Judge each span; keep any clean second or more. Regenerate only a failed shot, with a plain correction that names the failure.
8. **Finish.** Mute AI audio. Build the SFX/music timeline on the beat sheet (silence before the climax). One paper-grain overlay and grade across all clips to hide seams. Glows and glints added in post on 2–4 frames. No captions or burned-in text unless asked.
9. **Quality gate** (below), then deliver to `media-out/`, log credits, add lessons to NOTES.md.

## Drawn by code (free)

Measured on 22 December 2026: one brief (a paper-cut whale lifts a sleeping boat, 10 s loop, 1080x1920), the same model with and without this guide, about 20 minutes each, no generator and no credits. Both blind judges took the film made with the guide, one clearly, one narrowly. How it was made, and what its judges still missed:

- **The program:** JavaScript draws each picture on a 2D canvas in headless Chromium, one PNG per frame; a script computes the sound; ffmpeg joins them. Every frame is a pure function of its time, so several processes draw at once. When a frame takes longer than about a second, a small compiled renderer (C++) is the faster way: it draws raw frames straight into ffmpeg.
- **The hardest moment first,** as plain shapes in motion: the lift, the landing, the grip. No blur, no grain, no light yet. If the weight cannot be seen there, no finish will bring it.
- **A lift has four parts:** the thing dips first, is pushed up, goes a little too far, settles. What hangs on it (lantern, scarf, line) follows on its own spring, later and longer.
- **Paper:** each sheet has a lighter cut edge and a soft shadow in one direction, one fibre texture for all, a lit sheet behind every hole.
- **Cadence:** the person, cloth and flame on 2s, the creature, the water and the camera on 1s. A thing that is carried moves with what carries it: look at the contact on both pictures of a 2 and at the highest point, where daylight shows first. Blur only for fast things, from 3 to 5 moments per frame.
- **A loop needs a reason to begin again** (asleep, wakes, waves, dozes off), not only equal pictures. Every repeated motion runs a whole number of times in the length (`sin(2*PI*n*t/T)`), springs are computed twice round so that the end meets the start, and particles are born and gone inside the loop.
- **Leaving is staged too:** the creature goes behind a layer one can see, or out of the picture whole. Both films lost points for a head cut by a straight edge or a body that faded.
- **Few loose drops.** Spray supports one moment, then it is gone.

## Craft rules (what makes it look animated, not generated)

- **Spacing:** fast in, ease out into holds. Uneven spacing reads as weight, even spacing as a machine. A small opposite move or a cue (a glint, a curl of ink) comes right before every big action.
- **Follow-through:** tails, whiskers, robes and ink trails keep moving after the body stops. Trails also hide jittering edges.
- **Arcs:** limbs and creatures move on curves; straight lines are for machines and slides.
- **Opposing motion:** foreground and midground travelling opposite ways double the feeling of speed while each layer stays calm; keep the hero still when the world moves.
- **Depth without a camera:** 3 layers of particles (small faint behind, medium across the subject, large blurred in front).
- **Joins:** prefer a morph (ink splash, smoke, a growing shadow) over a cut. A burst is the best place to hide the seam between two AI clips.
- **Camera:** locked by default, one move per shot at most; AI warps on moving cameras.

Four professional 2D films (4 to 8 minutes, studied 2026-12-02) agree on these as well:

1. **Drawings on 2s, camera and effects on 1s.** Measured: in both hand-drawn films checked, the drawing changes every 2–3 frames while camera moves and compositing change every frame. AI video changes every frame, which reads as floaty (the ink-wash shorts in NOTES are the exception: they run smooth on 1s). For a character shot with a locked camera and no ink or particle effects, posterize the clip (ffmpeg `-vf "fps=12,fps=24"`, tested: frames then repeat in pairs; use `fps=15,fps=30` for 30 fps delivery). It steps the whole frame, so never use it on shots with a camera move or effects; there, generate the character and the effect as separate layers and give each its own cadence, or leave the shot on 1s. Decide per shot.
2. **Holds and snaps beat constant motion.** Hold reactions and key poses 0.5–3 s in a film of minutes, at most 1.2 s in a social short, where somebody breathes or blinks meanwhile; make big moves slow-out then fast snap (speed-ramp the in-between to 150–250%). AI clips that move everything a little all the time look cheap.
3. **Use only the best part of each clip.** Trim the weak lead-in and drift, but keep the whole beat: anticipation, action, and the hold or follow-through after it. Vary shot length on purpose (4–8 s calm shots, 10–18 frame bursts for fast action). Every clip at its default 5 or 8 s reads as a slideshow.
4. **One idea per shot.** One hero prop and one action against negative space; the pose must read when filled solid black. Background faces and details simplify while the focus character acts. Crowded prompts duplicate props (two spears where one was asked).
5. **Stage in depth, decided in the keyframe.** Something dark in the foreground or a frame within the frame, off-centre subject, a clear shadow direction. Never let the video model invent the staging; it centres everything.
6. **Colour script per act.** Each act gets its own palette and light; grade each act with one adjustment. On an emotional spike, drop the background to a flat colour field (also makes AI faces steadier). Reuse one location plate under different light to show time passing.
7. **Contact goes in an insert.** Hands hitting objects, feet landing, cloth pulled: a tight 0.6–1.2 s close-up with a dry recorded hit, never inside a wide AI shot (feet slide, hands hover). Avoid wide full-body walks; frame waist-up or cut away on bad strides.
8. **Eyes lead, then the cut.** The character looks first (hold 6–12 frames), then cut to what they see. A cut beats an AI camera tilt or pan.
9. **Show feelings as things.** Visual metaphors (a heavy head becomes a brick), recurring props, spatial separation and shadows instead of dialogue. A silent climax with light moving across a face is where AI video is strongest.
10. **Sound is half the timing.** Mute AI audio. Build four layers: a quiet background of the place running across cuts (glues AI shots), a rising sound from the scene itself, dry hits on impact frames, and music that drops to silence before the peak. Cut the music structure first and size shots to its phrases. One instrument as the recurring motif.
11. **Lock the character before any video, and use one video model per sequence.** A tutorial that went text-to-video across 3 models without reference frames ended with 4 different-looking cavemen that could not be cut together.
12. **Impact FX in post.** Prompt clips with no text. Add 2–4 frame impact bursts in the edit (2–3 slightly different drawings in turn at 8–12 fps, so that the line lives).
13. **Acting reference.** For a hard action, a 3 s phone video of someone acting it out drives a motion-control or video-to-video model better than text. Upload it only if the user named the file, it holds nothing private, everyone whose face appears agreed, and the upload-rights and spend approvals for Flow or the Higgsfield task are in place.

**Prompt template that worked** (6 blocks, critical anchors in the first sentences): `VISUAL STYLE` (medium, line, fills, "limited animation", no 3D or photoreal look) / `CHARACTER` (silhouette, face, costume, one prop) / `COMPOSITION` (shot size, angle, placement) / `SETTING` / `ACTION` with timed beats (`0–1s anticipation, 1–2s snap, 2–4s hold, 4–5s settle`, naming squash, rebound, hold) / `CAMERA AND SOUND` (the shot list's camera line, locked unless it says otherwise; "single continuous shot, no transitions, no captions, no music"). Describe unwanted content affirmatively ("clean dry grey rock") rather than naming it in a negative ("no blood" produced blood); generic negatives like "no captions" worked in Flow.

## Quality gate (run before showing the user anything)

Measurable (ffmpeg/ffprobe, free):
- `ffprobe -v error -show_entries stream=width,height,r_frame_rate:format=duration -of csv=p=0 <f>`: aspect, fps and length match the brief.
- Contact sheet at 2 fps (`-vf "fps=2,scale=160:-1,tile=8x4"`): look at every tile. It is coverage only; it can miss a one-frame error.
- Cadence: on a moving span, before grain is added, `ffmpeg -ss <t> -t 0.6 -i <f> -vf "tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG" -f null -` prints the change between consecutive frames. A big value then one small value repeating = 2s; big then two small = 3s (or 2s re-encoded at 25 fps); all similar = 1s. Treat it as a clue: it reads brightness only (a colour change at the same brightness shows as zero), a camera move registers even while the drawing holds, and a 25 fps re-encode adds occasional extra repeats. Sample a locked-camera span over several cycles, and step through frames to confirm. `mpdecimate` counts are unreliable on compressed video (noise makes held drawings look new).
- Loops: `ffmpeg -i <f> -frames:v 1 first.png`, `ffmpeg -i <f> -map 0:v:0 -update 1 last.png` (the last decoded video frame, even when the audio runs longer), `ffmpeg -i first.png -i last.png -lavfi ssim -f null -`: the `All:` value must be over 0.9 (the reference loop scored 0.97, a non-loop 0.83). A small subject can jump while SSIM stays high, so measure the step across the seam too. For a film of N frames: `ffmpeg -v error -stream_loop 1 -i <f> -vf "scale=360:-1,tblend=all_mode=difference,signalstats,select='between(n,N-5,N+5)',metadata=print:key=lavfi.signalstats.YAVG:file=-" -an -f null -`. The value at frame N is the step from the last picture to the first: it must not stand out from its neighbours. Then play the seam on repeat.
- Never more than 3 flashes in one second (photosensitive epilepsy; four of our drawn films broke it unseen). `python .claude/skills/shorts/check.py <film>` counts bright ones only: it does not see red flashes and is no certified test, so look at those yourself. Its other rules are for shorts.
- `ffmpeg -i <f> -vf blackdetect=d=0.1 -f null -` reports no `black_start` you did not intend. The same with `-vf freezedetect=d=2`: no still stretch you did not plan; and `ffprobe` finds a sound track when there should be one (23 of 40 of our clips had none, unnoticed).

By eye and ear (a strip of stills shows staging, never motion; two versions side by side, without names and in both orders, tell more than points):
- Step frame by frame through every join, morph and impact. Claude cannot hear: Gemini listens twice for clicks, clipping and missing cues ([/shorts](../shorts/SKILL.md), 7).
- On-model against the turnaround sheet in every shot: no second head, extra limbs or eyes (rivets read as eyes), no style jump at a seam.
- Each beat in the beat sheet happens on screen (the action, not just the look).
- Every sound hit lands within 2 frames of its visual.
- No watermark or AI music left in. No text except captions the brief asks for, inside the safe area.
- Framing matches the shot list (a wide where a close-up was asked fails).

Any fail: fix only that shot, re-run the gate.

## More, when the job needs it

- A creature moves, bites, swims or flips: [creature-motion.md](creature-motion.md) first.
- Patterns for three reference shorts, notes on video models, lessons of earlier films: [NOTES.md](NOTES.md). Add new lessons there.
