---
crucible: brief
id: FOLK-10
owner: codex
type: media-edit
class: normal
risk: low
owns: [media-out/veo/bakunawa/edit/, projects/bakunawa/FOLK-10-report.md]
checks: []
---
# FOLK-10 Hybrid recut: Veo clips in the user's chosen look, smoother motion

Do this now. Rebuild the vertical Bakunawa film from your FOLK-9-era edit (`media-out/veo/bakunawa/edit/`: `assemble_vertical.py`, `timings.json`, `selected_shots.json`, captions, narration, sound bed) with the new Veo clips. Local ffmpeg/Python only; no Flow or Higgsfield calls. Use the task-local copies `media-out/veo/bakunawa/edit/tools/ffmpeg.exe` and `edit/tools/ffprobe.exe` (your sandbox cannot start the WinGet ffmpeg). All paths below are relative to `media-out/veo/bakunawa/`.

## Why
The user prefers the look of the close, backlit paper frames (the hook clip `clips/V1b/`), and found the code-animated serpent shots flat (a light-grey cut-out pasted on a night plate, mostly wide and static). They asked for "realistic and smoother" animation.

## Shot sources (timings stay as in `timings.json`; 51.0 s total)
| Shot | Source |
| --- | --- |
| 1 hook | `clips/V1b/*.mp4` (Veo, start/end frames). Use the open-jaws approach and the light snapping out; the blackout must land at your existing `first_blackout` cue or move the cue to the clip's real blackout frame. |
| 2 seven moons | keep your Veo `clips/V2/` shot |
| 3 rise | `clips/F9_V3/`. Around 3.5-5.5 s the moon count wobbles; prefer 0-3.5 s and 5.5-8 s (the clip ends on the seven-moon frame). |
| 4 six moons go out | keep your code animation (exact count and order), but re-render it at 24 fps and restyle the serpent to match the Veo look as far as code can: darker slate card, warm amber rim light on its edges, no flat light-grey fill |
| 5 village wakes | `clips/F9_V5/` (clean throughout) |
| 6 last moon swallowed | `clips/F9_V6/`. The bite and the light going out are at about 3-5 s; the moon stays as a dim disc after, which reads as the eclipse. |
| 7 villagers drum | `clips/F9_V7/` (no moon, no serpent; re-time `pestle_hits`/`drum_hits` to the strikes you see in the clip) |
| 8 moon spat out | `clips/F9_V8/`. Use only about 1-4.5 s (moon returns, jaws open); after about 5 s the serpent morphs into a red-throated shape: never use that span. Slow it no more than you can without visible stutter, or hold on shot 9's first frame. |
| 9 dive | `clips/F9_V9/` (clean throughout) |
| 10 eclipse ending | No Veo clip (Flow stalled twice). Animate it in code from the still `keyframes/F9_K10/*.jpg`: slow push in toward the moon, torch flicker, gentle sea drift, a thin dark crescent shadow creeping onto the moon's lower edge in the last 2-3 s, and a long dim serpent-shaped shadow gliding under the water. 24 fps native. |

Any `F9_*` folder that is missing or whose clip fails the checks below: keep your current shot for that slot and say so in the report.

## Smoothness and realism
- Finish at **24 fps** (Veo's native rate), 1080x1920, H.264 + AAC. No 24→30 conversion and no frame interpolation; re-render code-animated shots natively at 24.
- Scale Veo 720x1280 to 1080x1920 with a high-quality scaler (lanczos); no cropping unless a shot needs it, and then keep the safe area.
- Pick each clip's cleanest continuous span (playbook: keep any clean span; judge per span, not per clip); never use a span with morphing, a second head, extra moons, flicker or a sudden brightness jump.
- Joins: match brightness and colour between neighbouring shots (gentle grade, no crushed blacks); use a short dissolve (6-10 frames) only where a hard cut jumps visibly; the hook's blackout stays a hard cut.
- Mute all Veo audio; keep the Angelo narration, word captions, glosses and your synthesized sound bed, moving each cue to the frame where its event now happens.

## Checks before you report
- ffprobe: 51.000 s ±1 frame, 24 fps, 1080x1920, AAC; full decode with no errors.
- A contact sheet (`hybrid_contact_sheet.jpg`, one frame per shot) and a frame-difference scan for frozen spans longer than 1 s or single-frame jumps.
- Folklore rules (FOLK-7): one serpent, one horn on the snout, no legs/fangs, seven moons at the start, wooden lusung/drums/floors, no metal pots or prayer.

## Deliver
`media-out/veo/bakunawa/edit/bakunawa_hybrid.mp4` and `projects/bakunawa/FOLK-10-report.md` (sources used per shot with in/out times, cue changes, checks, and an `Untested:` line).
