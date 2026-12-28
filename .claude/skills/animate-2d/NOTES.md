# Notes for animate-2d

History, patterns and measurements for [SKILL.md](SKILL.md). New lessons go here; what every builder must know goes into the guide itself, in place of something weaker.

## Pattern library (three reference shorts: 3 colours, no text, no camera moves; the full notes lie only on the user's PC, `media-out/ref-2d/`)

- **Ink-morph loop** (9:16, 13 s): drop → splash → hero in front of the sun (hold) → the shadow becomes a creature → glint → slash → splatter → birds → drop. 4 start/end-frame shots, seams hidden in bursts. SFX only, one hit per beat.
- **Cut-out parallax** (9:16, 15 s): still layers on white with Multiply blend; a fixed anchor (sun), a framing element that eases in and holds, opposing layers, a reflection made by flipping the subject at about 20% opacity. Music instruments enter as layers appear. No AI video.
- **Tracking flight** (1:1, 8 s): the subject flaps in place, particles stream past in 3 depth layers, ink trails behind, the environment blooms from mist to a dark base without a cut.

## Model notes

From one Higgsfield tutorial (2026-12, check live; prices and choice: [Higgsfield playbook](../higgsfield/playbook.md)): Kling 3.0 gave the best cartoon physics (squash, rebound, comic face); Seedance 2.0 Fast followed a multi-beat gag with a camera tilt; Cinema Studio 3.5 was best at mood lighting and its Slow Zoom camera setting stayed clean. All drifted off-model without reference frames.

## Lessons (add after every project)

- 2026-12-02: three reference shorts looked smooth on 1s at 24–25 fps (whole-clip `mpdecimate` estimate: short 1 had 276 distinct frames out of 313, the other two none repeated). So do not step this look down to 12 fps. Gemini samples at 1 fps and cannot tell 1s from 2s: measure it.
- 2026-12-02, professional films (short `tblend` samples, so a strong clue rather than proof): the festival comedy alternates one big change and two near-zero (drawings held 2–3 frames at 25 fps) and the school comedy alternates big/small (drawings on 2s, camera and compositing on 1s).
- 2026-12-02, Bakunawa ribbon rig (`scripts/ribbon_rig.py`): for long creatures, warp a STRAIGHT side-view cut-out along the head's path. Slicing the strip into warped quads failed (saw-tooth steps on every edge, wings crumpled in bends); the user rejected it. What works: inverse mapping (each canvas pixel reads the strip from its nearest spine point, in tail-to-head chunks) plus fins cut out as rigid parts pinned to the body that take their angle from a point slightly behind (trailing). Get the picture of the creature on flat chroma green from `scripts/gemini-image.ps1`. Judge rig output on 100% crops of single frames, never on contact sheets: downscaling hid the saw-tooth.
- 2026-12-02, creature motion (user feedback: jaw, head, smoothness, logic): read [creature-motion.md](creature-motion.md) before animating any creature. Learned the hard way: the mouth must open to 1.3-1.6x the prey's size (moons), so size the creature or the prey to fit; drive the head along the path with a continuous-velocity curve (monotone cubic), never eased-to-zero between keys; no 1-frame flips; staging must be physically logical (a sea creature rises from open water with a pinned splash, nothing slides on sand); check generated clips for sliding props (Veo moved boats across the sand in shot 2).
