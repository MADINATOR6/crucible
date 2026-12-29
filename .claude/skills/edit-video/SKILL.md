---
name: edit-video
description: Edit recorded footage (talking head, screen recording, voice-over) into a finished film - cuts by the spoken word, a title that works without sound, calm framing, captions people can read, one graphic that explains, clean sound, and a check by someone who did not build it. Free and local. Use for "edit this video", "make a reel or short from my recording", "cut out the pauses and mistakes", "add captions or motion graphics to my recording", or re-timing a narrated film. A new short without a recording is /shorts; making new footage goes through veo, higgsfield, animate-2d or blender.
---

# /edit-video (recorded footage to finished film)

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Edit footage
- Type: video
- Makes: A finished film from something you recorded: talking head, screen or voice-over.
- Pick it when: You already have a recording and want it cut, captioned and given graphics.
- Not for: A new short without a recording (shorts), new footage (veo, higgsfield) or drawing (animate-2d).
- Cost: Free, on your PC.

1. You: Say what it is for, the length, shape and look
2. Any AI: List every word and make the rough cut
3. You (approve): The cut
4. Any AI: Plan numbered beats with a still for each
5. You (approve): The storyboard
6. Any AI: Build one clip per beat
7. Another AI: Check a full-size frame of every beat. A film with a private screen never leaves your PC; one with a person only with your yes and theirs
8. You: Listen to the sounds and music
9. Any AI: Render the final film and check it

Sections 1 to 4 are the job and need only ffmpeg and a speech recogniser with word times, so any agent can build from this one file. Section 5 is this PC. A recording shows a real person: it goes to an AI outside this PC, Dots included, only with that person's yes.

**The one idea: decide cheap things first.** Moving a cut costs seconds while only the voice exists; after the graphics are made it shifts every one of them. So: voice, plan, pictures, sound, big render.

## 1. What the finished clip looks like

Values for an upright clip, 1080x1920, 30 frames a second, 30 to 90 s. They are a floor, not a look: after them comes your own eye on the finished frames.

- **First picture = the promise.** From frame 1 at most ten words say the whole gain (how many, what, how much): "3 bike noises. One can cost you $145." The number is by far the largest thing on the screen. Readable without sound, clear of the face, up while the first sentence is spoken. The voice starts within 0.3 s. No fade-in, no logo, no greeting.
- **The words stay.** Slips, false starts, fillers and noises go; every thought, number and warning stays, and so does a line repeated on purpose. Pauses shrink to about 0.2 to 0.4 s, a little longer before the important line.
- **Calm framing.** Change the size of the picture only between sentences or to cover a joint, about every 5 to 8 s, in clear steps of 15 to 25%, never inside a phrase. Two or three sizes are enough. A cut or a zoom answers a new thought; it is not a clock.
- **A silent viewer always knows where they are.** When the speaker counts (three noises, five steps), a small label stands at the top for as long as each one lasts: number, name, and what to do ("1 Squeak. Dry chain: wipe, oil, wipe"). The label's number box is for the count only, never for a value. It holds what the caption does not say at that moment (the step, the amount worth a screenshot) and stands well clear of the caption: two texts with the same words are one too many. Do not grey out the room behind it.
- **Show it when it is said.** "If the water is coloured, it leaks": the bowl turns blue on that word. This decided a trial 6 to 0; the other film had captions under a face for 24 s. No stretch over about 10 s without something to see. What you drew into the recording goes into the notes for the speaker's yes, and a caption never covers the thing you show.
- **Captions** as large as two lines allow (60 to 76 px), in phrases of up to 25 letters a line, two lines and never four, the last sentence too; broken before "and", "but", "of", "to"; up at least 0.8 s, at a pace of about 0.3 s a word. Strong outline or plate, one place for the whole film, not on the chin or the mouth. Numbers in figures, never ahead of a number the graphic is about to show. Lighting up the spoken word is a matter of taste: judges held it against one film and praised it in another.
- **One graphic that explains, and it is the best picture of the film.** It fills the width, centred: two things side by side, true to scale, each with its number, and the difference written between them ("$145 more") with air around it, so that the promise of the first picture is paid off. A number you worked out yourself goes into the notes for the speaker's yes. It appears together with its first number, not only in the summary, and comes back there: no second of dark or empty screen, no blurred ghost of the face behind it. It grows with the words. Smallest lettering 40 px. Complete, it stays for 0.2 s per word plus 1.5 to 2 s. The voice goes on under it. A small box squeezed in above the head loses against a full screen.
- **Safe on every platform:** words that matter lie between x 120 and 888 and y 288 and 1248, and below y 840 small lettering stays left of x 780, where the buttons are. Shapes, faces and large numbers may cross that line: a graphic pushed to the left to obey it looks like a mistake.
- **Sound:** the voice in both ears, no hum, -14 LUFS (how loud the whole film is), peaks under -1.5 dBTP (its loudest instant). Start without effects.
- **The end:** last word, half a second, out. If the speaker asks something, that question is the last thing on the screen.

One clip has one job. Under 90 s, cut the second-best thought rather than speeding up the voice.

## 2. Order of work

1. **Listen before you plan.** Which streams are there, does each sound track carry the voice, one ear or both, hum, how far picture and sound are apart, is the frame rate even, is it HDR: `python scripts/video-check.py --raw <recording>` says most of it, `--ready` and `--voice` make clean copies to cut from ([Video quality](../../../Reference/Video%20quality.md), sections 2 and 3). Then a word list with times. Never cut by the recogniser's times alone: move each cut to the real sound.
2. **Cut list by word number,** with the reason. Keep the last clean take of a line, unless the earlier one is the whole one. A sentence that corrects a number needs care: only the corrected number may stay.
3. **Hear the cut again** with the recogniser and compare it with the words that should be there. A missing word: play that second. This is the cheapest moment for the user's yes.
4. **Beats:** one row per thought: first and last word number, what is on the screen, the exact lettering. Real footage, a real screen or a real photo beats a drawing of the thing. The face alone is a choice. Show the stills of all beats on one page: second yes. When nobody can answer, take the calm version and say so.
5. **Every beat is its own script and its own clip,** so a note renders one beat again and nothing else.
6. **Sound last,** and only where a picture needs one: at most about 8 effects in 30 s, 18 dB or more under the voice, only sounds a human has listened to.
7. Notes come together in one go, by time or beat number. For each note ask: this film, this look, or always?

## 3. Check before anybody sees it

- The recogniser hears every word that should stay and none that should go. Lips and voice fit at the start, in the middle and at the end.
- One full-size frame from the first second, the middle and the end of every beat: cut or covered lettering, wrong spelling, outside the safe area, a graphic that is not finished before it goes.
- The first 3 s without sound, at the size of a phone: is the promise clear?
- `python scripts/video-check.py film.mp4 --joins joins.jpg`: no FIX left, every pair on the sheet looked at. How to join shots, match their light and hide a jump: [Video quality](../../../Reference/Video%20quality.md), sections 2 and 4.
- Look for a framing change in the middle of a phrase, and for any second in which the screen is nearly empty.
- Lay the first frame, one label, the graphic complete and the last frame side by side: one family, nothing pushed to an edge?
- Loudness, both ears, length, frame rate, equal length of picture and sound.
- **Then somebody who did not build it** watches it, best beside another version, without names.

## 4. First version by one agent, improved by the others

Dots or another builder hands back: the film, the cut list with reasons, one script per beat, one picture with the first frame and every finished graphic, and what was not tested. The team then checks section 3, trims by ear, and changes only the beats that need it. Set the promise, the length, the one graphic and the look before the first version; missing decisions cost more than bad cuts.

## 5. On this PC

It is a `media-edit` job: HANDOFF.md, Media task, says who edits and how Codex gets a working ffmpeg. Work lies in `media-out/edit/<project>/` with `raw/`, `references/`, `sounds/`, `beats/`, `delivered/`. Ask one question at the start, with defaults: what the film is for, length, shape, and the look: a template from an earlier film, or a reference and **which part** of it counts (pace, framing, lettering, colour, sound).

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/footage.ps1 <command>`:

- `words -Source <recording> -Out <folder>` tests the sound and writes `words.txt`: every word with number, time and hints (filler, said twice, long pause, `LISTEN` = sound without words). It hears the first sound track.
- Write `cuts.json`, the words that go: `[[11, 15, "said twice"], [27, 27, "um"]]`. `cut -Out <folder>` makes `cut.mp4` (from sound alone `cut.wav`), `cut.srt` and, where FilmCraft is installed, its project; pauses shorten by themselves. `cut.srt` is raw, the corrected copy is `film.srt`: one line of up to 32 letters, without the breaks and times of section 1. Correct names, numbers and line breaks by hand. The recogniser is set to English (`-Model small.en`).
- `check -Out <folder>` listens again. `WRONG` = a word seems lost or extra, `LISTEN` = heard differently: play both. Only a plain `OK` needs no ear.
- `open -Out <folder>` shows the cut in FilmCraft; `pull -Source <saved.fcproj> -Out <folder>` takes the user's own trims over, cuts only. A project the user changed is never overwritten.
- **EffectCraft** makes the beats (`~/ArtCraft/apps/effectcraft/*/effectcraft-cli.exe`): `effectcraft-cli script beats/02.jsx --save-as beats/02.ecproj`, still with `--project beats/02.ecproj render-frame --time 1 --out beats/02.png --transparent`, clip with `render --out 02.mov --format prores --prores 4444 --channels rgba --audio off` (`--out` counts from the project's folder). `layer.property('Text').property('Source Text')`, `layer.property('Transform').property('Position')`; else it fails yet saves the file: read the output. Without EffectCraft, Chromium or Pillow draws the same frames.
- Lay over, captions, loudness: `ffmpeg -i cut.mp4 -itsoffset 2.1 -i beats/02.mov -filter_complex "[0:v]scale=1080:1920[a];[a][1:v]overlay=eof_action=pass,subtitles=film.srt:force_style='Bold=1,Fontsize=10,BorderStyle=3,MarginL=43,MarginR=68,MarginV=101'[v]" -map "[v]" -map 0:a -c:a aac -b:a 384k -c:v h264_nvenc -cq 20 -b:v 0 -pix_fmt yuv420p draft.mp4`. Without a free NVIDIA card: `-c:v libx264 -crf 18` in place of `-c:v h264_nvenc -cq 20 -b:v 0`. Then loudness, colour labels and quick start in one go: `python scripts/video-check.py --finish draft.mp4 film.mp4`.
- `film-judge` (Antigravity) can watch the draft; that sends it to Google, so only with the user's yes for this file and the consent of everyone in it, and never with a private screen (then: single pictures here, and a person listens). Music: Google Flow Music, with its own monthly credits (Reference/Team map.md).
- **Keep the look:** when the user likes a film, copy its beat scripts, colours, lettering, pauses and "always" notes to `media-out/edit/templates/<name>/` with one page `template.md`: typefaces and sizes, colours and what each one means, how things move, and what never happens. The next film starts there, in a fresh chat.
- The finished file goes to `delivered/`. Posting needs its own request.

What was measured, tried and left out, and the sources of the values: [NOTES.md](NOTES.md).
