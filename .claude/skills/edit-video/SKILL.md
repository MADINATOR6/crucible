---
name: edit-video
description: Edit recorded footage (talking head, screen recording, voice-over) into a finished film - sound check, cuts by the spoken word, a storyboard of numbered beats, motion graphics where one beat renders alone, few and quiet sounds, a check by someone who did not build it, and a look that is kept for the next film. Free and on this PC. Use for "edit this video", "cut out the pauses and mistakes", "add motion graphics or captions to my recording", or re-timing a narrated film. Making new footage goes through veo, higgsfield, animate-2d or blender.
---

# /edit-video (recorded footage to finished film)

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Edit footage
- Type: video
- Makes: A finished film from something you recorded: talking head, screen or voice-over.
- Pick it when: You already have a recording and want it cut, captioned and given graphics.
- Not for: Making new footage (veo, higgsfield) or drawing (animate-2d).
- Cost: Free, on your PC.

1. You: Say what it is for, the length, shape and look
2. Any AI: List every word and make the rough cut
3. You (approve): The cut
4. Any AI: Plan numbered beats with a still for each
5. You (approve): The storyboard
6. Any AI: Build one clip per beat
7. Another AI: Check a full-size frame of every beat
8. You: Listen to the sounds and music
9. Any AI: Render the final film and check it

Added 2026-12-20 at the user's request, from four videos about AI editing and our own tests. Every agent uses it by path or with `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/footage.ps1 show`. It is a `media-edit` job, so HANDOFF.md, Media task says who edits (Codex; Claude produces and reviews, and edits only when the user says so for that job) and how Codex gets a working ffmpeg, and holds the social format. Only the folder differs: `media-out/edit/<project>/`. Nothing here costs credits, and no recording leaves the PC except where step 4 says so.

**The one idea: decide cheap things first.** Moving a cut costs seconds while only the voice exists. After the graphics are made, the same move shifts every one of them. So: voice, then plan, then pictures, then sound, then the big render.

| Tool on this PC | Job |
| --- | --- |
| `scripts/footage.ps1` | word list, cuts, captions, check; uses the local faster-whisper and the graphics card |
| FilmCraft (`~\ArtCraft\apps\filmcraft`) | where the user trims by ear; `footage.ps1 open -Out <folder>` |
| EffectCraft (`~\ArtCraft\apps\effectcraft`) | motion graphics from a script, with a see-through background |
| ffmpeg | puts beats and sound together, final render with `h264_nvenc` |

## 1. Set up (one question to the user)

Folder `media-out/edit/<project>/` with `raw/`, `references/`, `sounds/`, `beats/`, `delivered/`. Ask once, with defaults: what the film is for, length, shape (9:16 or 16:9), and the look: a template from an earlier film, or reference films. For a reference, ask **which part** of it counts (pace, framing, lettering, colour, sound): take parts from several films, never one person's whole style. Fix shape, frame rate, safe area and loudness (-14 LUFS for social) now, not at the end.

`footage.ps1 words -Source <recording> -Out <folder>` first tests that there is sound at all. The first sound track counts. Camera and microphone recorded separately: one clap at the start lines them up by hand (the tool does not do this yet); check lips against voice once at the start and once at the end.

## 2. Rough cut (first approval)

1. Read `words.txt`: every word with its number and time, plus hints (filler, said twice, long pause, `LISTEN` = sound without words).
2. Write `cuts.json`, the words that go, by number: `[[11, 15, "said twice"], [27, 27, "um"]]`. Keep the **last clean** take of a line. Leave out false starts, fillers and repeats. Never cut a word that carries meaning to win time. Pauses and dead air at both ends shorten by themselves.
3. `footage.ps1 cut -Out <folder>` writes `cut.mp4`, captions, and a FilmCraft project. `footage.ps1 check -Out <folder>` listens to the cut again. `WRONG` = a word seems lost or extra: play that second, then repair it or say why it is right (the recogniser hears some words differently the second time, and once wrote a word nobody said after the last one). `LISTEN` = only heard differently: play that second too. Only a plain `OK` needs no ear; a talk of a minute usually gives a few `LISTEN` lines.
4. The user hears `cut.mp4`, or trims in FilmCraft and saves; `footage.ps1 pull -Source <saved.fcproj> -Out <folder>` takes those cuts over. It takes cuts only and refuses anything else (a gap, a moved piece, a zoom, speed, volume, an effect, another clip): export that film from FilmCraft. A project the user changed is never overwritten; a new `cut` sets it aside as `by-hand-1.fcproj`. A hand cut through a word is taken over, but `pull` and `check` name it as `LISTEN`. Close `cut.mp4` in the player before a new `cut`. Silence is taste: the user's ear decides, not the numbers.

Correct the spelling in `cut.srt` by hand (names, numbers, a capital after a removed word).

## 3. Storyboard (second approval, made while the user listens)

`beats.md`, one row per beat: number, first and last **word number**, what is said, what is on screen, the exact lettering, a still. Word numbers survive every trim; `cut.txt` gives their time in the cut. A beat lasts one thought, about 3 to 12 seconds. Real footage, a real screen or a real photo beats a drawing of the thing. Not every beat needs a graphic: the face alone is a choice.

Stills take a second each: `effectcraft-cli --project beats/02.ecproj render-frame --time 1 --out beats/02.png --transparent`, laid over the frame of the cut. Show all stills with their numbers on one page. The user answers by number ("10 too dark, 11 no full screen"). **No moving picture is rendered before the cut and the storyboard have a yes.**

## 4. Build, check, notes

- Every beat is its own script and its own clip, so a note renders one beat again and nothing else:
  `effectcraft-cli script beats/02.jsx --save-as beats/02.ecproj`, then `effectcraft-cli --project beats/02.ecproj render --out beats/02.mov --format prores --prores 4444 --channels rgba --audio off`.
  The script uses the After Effects object model (`app.project.items.addComp(...)`). Text style sits at `layer.property('Text').property('Source Text')`; without `'Text'` it fails, and the file is saved all the same, so read the output. Letters need an installed font.
- Lay them over the cut: `ffmpeg -i cut.mp4 -itsoffset 2.1 -i beats/02.mov -filter_complex "[0:v][1:v]overlay=eof_action=pass[v]" -map "[v]" -map 0:a -c:v h264_nvenc -cq 20 -b:v 0 -pix_fmt yuv420p -c:a copy draft.mp4`.
- **A checker who did not build it** looks at one full-size frame from the middle and one from the end of every beat: lettering cut off or covered, a line under the wrong word, outside the safe area, wrong spelling. Then, as an extra outside this local workflow, `film-judge` (Antigravity) can watch the whole draft. That sends it to Google: only with the user's yes when it shows a person or a private screen.
- Notes: a time or a beat number, best with a marked still of the paused frame. Collect all notes, then change them in one go. For each note ask where it belongs: this film only, this template, or always.

## 5. Sound (after the picture has its yes)

Only sounds a human has listened to; keep 10 to 15 good ones in `sounds/` rather than hundreds. Start with none and add where the picture needs one, at most about 8 in 30 seconds, 18 dB or more under the voice; the voice always wins. Music: Flow Music (its own rules), about 18 dB under the voice. Play it to the user; the machine cannot hear whether a sound is annoying.

## 6. Final render

Ask `nvidia-smi` and `ffmpeg -encoders` what the PC can do before a long render; `h264_nvenc` works here. FilmCraft's own export ran at 14 frames a second in our test, so use ffmpeg unless the edit only exists in FilmCraft. Then the quality gate of `.claude/skills/animate-2d/SKILL.md`, plus: `footage.ps1 check` on the last cut, every caption read once, loudness measured (`-af loudnorm=I=-14:TP=-1.5:print_format=json`). The finished file goes to `delivered/`. Posting needs its own request.

Other versions are cheap now: three openings on one body, another shape, a shorter cut. Same body, honest variants; no recoloured copies to slip past a platform's duplicate filter.

## 7. Keep the look

When the user likes a film, copy its beat scripts, colours, lettering, pauses and "always" notes to `media-out/edit/templates/<name>/` with one page `template.md`. The next film starts from it and makes it better. Start a fresh chat for every film; the template carries what matters.

## Measured here (2026-12-20)

- A 33.5 s test recording with known mistakes became 13.8 s: 45 of 45 words kept, cut and project in 11 s, picture and sound on the same frame. A copy with a missing part and one with shortened sound were both caught.
- The recogniser put a word 0.65 s too early, inside the silence. The tool moves every word to the real sound; a cut from the bare transcript keeps the pause or clips the word.
- Telling the recogniser to expect "um, uh" made it lose "twenty minutes to set". Do not prompt it.
- A file built like a phone recording (upright, uneven picture rate, sound 0.4 s late, a second silent track): all seven joints showed the right moment, within half a picture.
- Ten minutes with 300 cuts: just under two minutes, picture and sound equally long to the millisecond.
- 75 s of a real talk: word list in 38 s, cut in 15 s, and after three cuts all 238 words that should stay were heard again.
- One beat of 2 s at 720p: still 1 s, clip 2 to 6 s, laid over the cut in 4 s.

## Looked at and left out

HyperFrames (a good engine, but EffectCraft is already here and does titles and beats; see [Reference/Skills reviewed.md](../../../Reference/Skills%20reviewed.md)), Ronin Editor (closed beta, 250 MB), the NextPhase zip (a prompt that installs everything), Matt Penny's rough-cut, free-b-roll, motion-graphics and storyboard repositories (no licence), MMAudio (its weights forbid commercial use and need 6 GB of graphics memory; we have 4), eye correction and cutting people out of the background (not needed yet), clips from YouTube as "free B-roll" (free to download is not free to use).

## Lessons

Add dated lines here, newest first.
