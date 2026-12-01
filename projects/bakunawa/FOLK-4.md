---
crucible: brief
id: FOLK-4
owner: codex
type: media-edit
class: normal
risk: low
owns: [media-out/blender/bakunawa/edit/]
checks: []
---
# FOLK-4 Bakunawa edit: sound design, narration mix, subtitles, encode

## Outcome
One PowerShell script, `media-out/blender/bakunawa/edit/make_film.ps1`, that turns the rendered frames and narration into `media-out/blender/bakunawa/edit/bakunawa_60s.mp4` (1920x1080, 24 fps, H.264 yuv420p, AAC 48 kHz stereo, exactly 60.0 s), plus `edit/subtitles.srt`. Local ffmpeg only, no paid or downloaded audio. Run it yourself if your sandbox can start ffmpeg; if not, report that as BLOCKED with the exact error and Claude runs it.

## Inputs (all local, gitignored)
- Frames: `media-out/blender/bakunawa/renders/final_v012/f_0001.png` .. `f_1440.png` (16-bit PNG; may still be rendering when you start: the script must take the folder as a parameter and must not assume the frames exist at write time).
- Narration: `media-out/blender/bakunawa/audio/fil-PH-AngeloNeural/line_00.mp3` .. `line_09.mp3` (Edge TTS). Start times in seconds, in order: 0.5, 6.5, 12.3, 18.5, 24.3, 30.3, 37.2, 43.3, 49.5, 54.8. Each line's text is in `projects/bakunawa/shotplan.md` (Narration table; line 10 starts at 54.8, not 55.2).
- Shot list and sound cues: `projects/bakunawa/shotplan.md` and `projects/bakunawa/storyboard.md` (Shot List "Sound cue" column).

## Sound design (synthesise with ffmpeg filters only: anoisesrc, sine, aevalsrc, lowpass/highpass, afade, adelay, amix, volume)
- Whole film: sea wash (filtered pink/brown noise with a slow 0.1-0.2 Hz swell), quiet; a low drone that rises in shots 3-6 (12-37 s) and drops out at the release (44.9 s).
- Bass pulses (short low sine thumps, ~50-60 Hz, 0.4 s) exactly at the swallow frames: 395, 455, 480, 505, 530, 555, 868 (frame/24 = seconds).
- Shot 7 percussion (37.0-43.0 s plus one hit carried across the 6→7 cut at 36.9 s, and strikes continuing under shot 8 until about 45 s): wooden mortar thuds every 0.5 s (from 37.04 s; a lusung strike reads as a dull knock: short filtered noise burst plus a low sine), hand-drum hits on the off-beat. Shouting crowd: skip voices; let the percussion carry it.
- Release (frame 1078 = 44.92 s): a soft rising shimmer (high sines with slow attack) under the moonlight returning.
- Splash at the dive (shot 9, around 52.3 s): filtered noise whoosh.
- Ending (55-60 s): quiet sea, one distant drum echo at ~57 s, fade the last 1.5 s.
- Mix: narration on top at about -16 LUFS integrated for the full mix target; duck everything else ~6 dB under narration; no clipping (alimiter at -1 dBTP).

## Subtitles
- `subtitles.srt`: one cue per narration line, from its start to start + its mp3 duration (read durations with ffprobe in the script). On the first appearance of each Visayan word add the gloss in brackets on the same cue: Bathala (supreme creator), bulan (moon), Bakunawa (moon-eating sea serpent), lusung (wooden rice mortar).
- Burn them in: white, readable at 1080p, bottom-centre, thin dark outline; a font that ships with Windows (e.g. Segoe UI).

## Done When
- Running `powershell -NoProfile -ExecutionPolicy Bypass -File media-out/blender/bakunawa/edit/make_film.ps1 -Frames media-out/blender/bakunawa/renders/final_v012` produces the mp4 and srt; `ffprobe` shows 1920x1080, 24 fps, 1440 frames, audio 48 kHz, duration 60.0 s.
- Nothing outside `media-out/blender/bakunawa/edit/` changes.

## Stop conditions
- If ffmpeg cannot start in your sandbox, write the script anyway, check its syntax with PowerShell's parser, and report BLOCKED for the run with the exact error.
