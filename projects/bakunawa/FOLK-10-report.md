# FOLK-10 Bakunawa hybrid recut

Status: READY_FOR_CLAUDE_REVIEW

Task / start HEAD: FOLK-10 / `da70c9960f5dc4f7a599ce163b5990d248b46528`

- [Hybrid film](../../media-out/veo/bakunawa/edit/bakunawa_hybrid.mp4)
- [Contact sheet](../../media-out/veo/bakunawa/edit/hybrid_contact_sheet.jpg)
- [Local rebuild script](../../media-out/veo/bakunawa/edit/assemble_hybrid.py)

The build keeps the existing 51-second timeline, Angelo narration, word-highlighted captions, four glosses, and synthesized sound bed. It rebuilds the prior articulated shots at 24 fps and reads the Veo takes at their source cadence. The existing shot 2 crop keeps its presentation framing. All selected footage is portrait and the finished image is scaled to 1080 × 1920 with Lanczos. The exposure eases into shot 6, the hook ends on a hard cut, and the dive uses an eight-frame dissolve into the matching ending plate. The build used local FFmpeg and Python.

## Source selections

Input times are in seconds and the out time is exclusive. Each named clip or still folder contained one matching media file. Fallback slots reuse the blocking and assets of the later articulated cut (`articulated_shots.json`, `bakunawa_motion.mp4`). The renderer was made importable for the native-rate rebuild.

| Shot | Film time | Source and in/out | Decision |
| --- | ---: | --- | --- |
| 1. Hook | 0–4.500 | `clips/V1b/`, 0–4.500 | Open jaw, visible moon drop and blackout. Tracked paint repair covers two generated teeth as the jaw moves. The repair leaves a slight edge in some close-up frames. |
| 2. Seven moons | 4.500–9.500 | `clips/V2/`, 0–5.000 | Retained the selected 574 × 1020 crop at x78, y162. |
| 3. Rise | 9.500–14.500 | Articulated shot 3, 0–5.000 | `F9_V3` showed fangs during the emergence and ghost moons during the transition. The fallback has a slight camera push through the rise. |
| 4. Six moons go out | 14.500–20.000 | Articulated shot 4, 0–5.500 | Preserved the trajectory and extinction order. The moving cutout uses slate texture and an amber-lit edge. |
| 5. Village wakes | 20.000–25.000 | Articulated shot 5, 0–5.000 | `F9_V5` showed a row of teeth as the serpent passed the moon. The fallback keeps the silhouette above the villagers and the one remaining moon. |
| 6. Last moon swallowed | 25.000–30.000 | Articulated shot 6, 0–5.000 | `F9_V6` showed sharp teeth in the lit bite and again in silhouette over the dim disc. The fallback closes the jaw over the moon and fades to torchlight. |
| 7. Villagers drum | 30.000–36.000 | `clips/F9_V7/`, 0–6.000 | Visible pestle and hand downstrokes guide the new cue times. The village scene contains wooden instruments and structures. |
| 8. Moon spat out | 36.000–41.500 | Articulated shot 8, 0–5.500 | `F9_V8` showed prominent fangs throughout the release window, before the later head morph. The fallback restores the moon at native speed. |
| 9. Dive | 41.500–45.500 | `clips/F9_V9/`, 1.375–5.375 | Steep dive through the tail submerging and ripples. Source 5.375–5.708 supplies the outgoing dissolve handle. |
| 10. Eclipse | 45.500–51.000 | `keyframes/F9_K10/*.jpg`, animated 0–5.500 | An 8.4% push toward the moon, torch flicker, slow water drift, a dim moving shape under the water, and a textured crescent entering the lower rim from 48.340 s. |

## Sound cues

All times are on the film timeline. The first blackout moved from 4.140 s to **3.333 s** at V1b frame 80, when the disc clears the picture. The last blackout moved from 29.220 s to **29.250 s**, the first 24 fps frame with the fallback fade complete. The dive cue moved from 43.720 s to **43.458 s** for the impact and emerging ring. The six extinction cues, rise, and moon return retain the prior timings.

- Pestle downstrokes at 30.625, 31.208, 31.917, 32.542, 33.208, 34.167, 35.000 and 35.958 s.
- Drum downstrokes at 30.667, 31.292, 32.000, 32.625, 33.167, 33.833, 34.417, 35.000 and 35.833 s. Some contact points are partly occluded, so these follow the nearest visible lowest position.

## Verification

- **PASS** Local FFprobe measured 51.000000 s, 1080 × 1920, H.264, constant 24 fps, 1,224 video frames, and 48 kHz stereo AAC. FFmpeg decoded both complete streams with `-xerror` and exit 0.
- **PASS** Frame-difference scan compared all 1,223 consecutive pairs in reduced RGB, above the caption region. Zero identical pairs. The longest run below 0.15 mean absolute pixel difference was 16 consecutive transitions (0.667 s). The largest within-shot changes align with the V1b source's moon drop and light loss. The opening and dive show alternating stronger and weaker motion in their source takes. The edit preserves that cadence.
- **PASS** Inspected the exported one-frame-per-shot sheet, both sides of each join, and separate frame samples for the six extinctions and the eclipse. Count stages are 7 → 6 → 5 → 4 → 3 → 2 → 1. Reviewed creature poses show one serpent with a snout horn and no legs. The village percussion frames show a wooden mortar and drum, without metal pots or prayer.
- **PASS** Ten shots matched the original timeline boundaries. The native 24 fps render used each selected Veo source frame once and generated the fallback and ending frames at 24 fps. The final audio was assembled from the narration and local sound bed.

INTENT: The first render showed residual fang edges and near-static spans above one second. The brief requires a fang-free design and a freeze check. The repair tightened the hook masks and added small camera moves during the blackout and rise.

TWINS: Checked the same pointed-tooth pattern in the other Veo serpent takes. It appeared in four rejected slots, `F9_V3`, `F9_V5`, `F9_V6` and `F9_V8`.

Untested: A full-speed listening pass and exact contact instants where the drum hand or pestle tip is occluded. Next owner is Claude for review.

Initial Git status contained local changes to `CLAUDE.md` and `scripts/flow.mjs` and untracked `FOLK-10.md` and `FOLK-9-prompts.json`. This report is the only new path from this run shown in Git status. The render and rebuild files live in the ignored edit folder.

Final git status --short

```text
 M CLAUDE.md
 M scripts/flow.mjs
?? projects/bakunawa/FOLK-10-report.md
?? projects/bakunawa/FOLK-10.md
?? projects/bakunawa/FOLK-9-prompts.json
```
