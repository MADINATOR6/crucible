---
name: animate-2d
description: Direct and quality-check 2D animated shorts end to end for a busy user - one intake question, then style bible, turnaround sheet, beat sheet, free animatic, per-shot technique choice (AI video, cut-out parallax, Grease Pencil, ffmpeg), cheap drafts, a measurable quality gate and the finish (grain, glows, SFX). Use for "make a 2D animation", animated shorts, ink-wash or paper-cut pieces, loops, or "make it look professionally animated". Generation itself goes through the veo or higgsfield skills.
---

# /animate-2d (2D animation director)

Added 2026-12-02 at the user's request: the workflow should know 2D animation well enough to make high-quality shorts with as little of the user's time as possible. This skill holds the craft and the quality gate. Generating clips follows `.claude/skills/veo/SKILL.md` (Flow) or `.claude/skills/higgsfield/playbook.md`, which keep their spend rules. Codex reads this file by path.

## Respect the user's time

- **One intake question, with defaults.** Ask once: idea, format, style (default from the pattern library below), generator (default Flow, Veo 3.1 Lite drafts), credit cap. Format is either an art short (default 9:16, 15 s, no captions) or the social format in HANDOFF.md, Media task, "Vertical social format" (45–60 s, captions, safe area, 1080x1920, 30 fps), which then governs. Then work without asking again until the spend approval and the final review.
- **Bundle the approvals.** The animatic is built from free stills only (Flow's Nano Banana at 0 credits, `scripts/gemini-image.ps1`, or existing assets). Then one message with the animatic, the shot list and the credit quote for the video batch; the user answers once. Higgsfield projects still follow HANDOFF.md, Media task: a separate paid-action approval per dispatch, draft before final.
- **Never hand back unchecked work.** Every delivery has passed the quality gate below. Report the result in 3 lines: file, length, what is still weak.

## Who does what

- **Gemini** (`scripts/gemini-video.ps1`, one video at a time; three at once ran out of memory): analyses reference videos. Makes the turnaround sheet in the Gemini app with Nano Banana before any character is animated (front, side, back, three-quarter, flat grey). Never name a studio, film or artist in a prompt. On a Higgsfield project, the sheets are then remade or uploaded on the project's one image model and saved as elements (Higgsfield playbook).
- **Codex** writes the beat sheet, shot list and prompts, does every local edit (ffmpeg trims, cut-out keyframing, grain overlay, audio) in `media-edit` tasks, and generates in Higgsfield inside an approved `media-generate` task. Its sandbox cannot start the WinGet ffmpeg: use the task-local `ffmpeg.exe`/`ffprobe.exe` paths the brief names (HANDOFF.md, Media task step 5) for every command below.
- **Claude** directs: intake, style bible, animatic review, generation in Flow (browser or `scripts/flow.mjs`) after the user's yes, the quality gate, lessons. Claude does not generate in Higgsfield unless the user says so for that job.
- **Blender Grease Pencil** (`.claude/skills/blender/`) for shots that need exact hand-drawn timing or a rig, at no credit cost.

## Pipeline

1. **References.** Gemini analyses any reference video. Write down what to copy: palette, technique, pacing, sound.
2. **Style bible** (`media-out/<generator>/<project>/style.md`): at most 3 colours plus paper (name the hex values), line type, texture, what glows (peak frames only), cadence (smooth on 1s, or 12 fps posterized for a hand-drawn feel). The same style line goes into every prompt.
3. **Turnaround sheet** for every recurring character or creature, then a location plate. Keyframes are made from these.
4. **Beat sheet.** Hook in the first second. Density arc: empty → build → peak → release. Mark each sound hit next to its visual. Loops end on the first frame.
5. **Animatic (free).** Keyframe stills timed to the beat sheet with temp sound (ffmpeg slideshow). Fix the story here, where it costs nothing.
6. **Technique per shot** (cheapest that works):
   - Rigid layers sliding or settling → **cut-out parallax** in ffmpeg or the editor. No video credits.
   - A morph, a creature moving, organic ink or smoke → **AI video** from a **start + end frame** (an ingredient alone keeps the look but misses the action beats). Flow: `node scripts/flow.mjs generate --kind video --start "<project image title>" --end "<project image title>" ...` (Frames mode, Agent off). Compose every shot in the final aspect; never crop a take.
   - Exact acting or timing that AI keeps missing → **Grease Pencil**, or Codex animates the approved keyframe as cut-out layers.
7. **Drafts.** Cheapest model, one take per shot, x1 output. Judge each span; keep any clean second or more. Regenerate only a failed shot, with a plain correction that names the failure.
8. **Finish.** Mute AI audio. Build the SFX/music timeline on the beat sheet (silence before the climax). One paper-grain overlay and grade across all clips to hide seams. Glows and glints added in post on 2–4 frames. No captions or burned-in text unless asked.
9. **Quality gate** (below), then deliver to `media-out/`, log credits, add lessons here.

## Craft rules (what makes it look animated, not generated)

- **Timing and spacing:** fast in, ease out into holds. Uneven spacing reads as weight; even spacing reads as a machine.
- **Holds:** give the eye 1–3 s on the hero composition before the climax. Without a hold nothing lands.
- **Anticipation:** a small opposite move or a cue (a glint, a curl of ink) right before every big action.
- **Follow-through and overlap:** tails, whiskers, robes and ink trails keep moving after the body stops. Trails also hide AI edge jitter.
- **Arcs:** limbs and creatures move on curves; straight-line motion only for machines and slides.
- **Silhouette and staging:** every key pose reads as a solid black shape at thumbnail size. One focal point per moment; keep the hero still when the world moves.
- **Opposing motion:** foreground and midground travelling opposite ways doubles the feeling of speed while each layer stays calm.
- **Depth without a camera:** 3 layers of particles (small faint behind, medium across the subject, large blurred in front).
- **Transitions:** prefer a morph (ink splash, smoke, a growing shadow) over a cut. A burst is the best place to hide the seam between two AI clips.
- **Camera:** locked by default. One move per shot at most; AI warps on moving cameras.

## Pattern library (reference shorts, notes in `media-out/ref-2d/`)

- **Ink-morph loop** (9:16, 13 s): drop → splash → hero in front of the sun (hold) → the shadow becomes a creature → glint → slash → splatter → birds → drop. 4 start/end-frame shots, seams hidden in bursts. SFX only, one hit per beat.
- **Cut-out parallax** (9:16, 15 s): still layers on white with Multiply blend; a fixed anchor (sun), a framing element that eases in and holds, opposing layers, a reflection made by flipping the subject at about 20% opacity. Music instruments enter as layers appear. No AI video.
- **Tracking flight** (1:1, 8 s): the subject flaps in place, particles stream past in 3 depth layers, ink trails behind, the environment blooms from mist to a dark base without a cut.

## Quality gate (run before showing the user anything)

Measurable (ffmpeg/ffprobe, free):
- `ffprobe -v error -show_entries stream=width,height,r_frame_rate:format=duration -of csv=p=0 <f>`: aspect, fps and length match the brief.
- Contact sheet at 2 fps (`-vf "fps=2,scale=160:-1,tile=8x4"`): look at every tile. It is coverage only; it can miss a one-frame error.
- Cadence: on a moving span, before grain is added, `-vf mpdecimate` with `-loglevel info` shows whether frames repeat in pairs (2s) or not (1s). A whole-clip count is only an estimate, since holds add repeats.
- Loops: `ffmpeg -i <f> -frames:v 1 first.png`, `ffmpeg -i <f> -map 0:v:0 -update 1 last.png` (the last decoded video frame, even when the audio runs longer), `ffmpeg -i first.png -i last.png -lavfi ssim -f null -`: the `All:` value must be over 0.9 (the reference loop scored 0.97, a non-loop 0.83). A small subject can jump while SSIM stays high, so also play the seam on repeat.
- `ffmpeg -i <f> -vf blackdetect=d=0.1 -f null -` reports no `black_start` you did not intend.

By eye and ear:
- Watch the full export with sound, then step frame by frame through every join, morph and impact. Listen for clipping, clicks at seams and missing cues.
- On-model against the turnaround sheet in every shot: no second head, extra limbs or eyes (rivets read as eyes), no style jump at a seam.
- Each beat in the beat sheet happens on screen (the action, not just the look).
- Every sound hit lands within 2 frames of its visual.
- No watermark or AI music left in. No text, unless the social format asks for captions; then they sit inside its safe area.
- Framing matches the shot list (a wide where a close-up was asked fails).

Any fail: fix only that shot, re-run the gate.

## Lessons (add after every project)

- 2026-12-02: three reference shorts looked smooth on 1s at 24–25 fps (whole-clip `mpdecimate` estimate: short 1 had 276 distinct frames out of 313, the other two none repeated). Gemini samples at 1 fps and cannot tell 1s from 2s, so measure it. Codex reviewed this skill the same day; its 8 findings are applied.
