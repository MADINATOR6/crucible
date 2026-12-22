---
name: beat-edit
description: Cut footage to music - phonk edits, car and drift edits, velocity edits, transition edits, sports, travel and hype films, product films on the beat - with a free local tool that finds the beat and the drop, ramps speed, makes whip, zoom and spin transitions with real motion blur, and checks every cut against the music. Use for "make an edit", "phonk edit", "car edit", "cut this to the beat", "velocity edit", "transition video" or a montage. Speech goes to edit-video; an advert with an offer starts at video-ad.
---

# /beat-edit (footage plus music to a finished edit)

Any agent can work from this page and [beat.py](beat.py) beside it (Python, numpy, opencv-python-headless, pillow, ffmpeg; `python beat.py test` proves it on your machine). Upright, 1080x1920, 30 pictures a second, 12 to 20 s, unless the brief says otherwise.

**The one idea: the build-up promises one thing, the drop delivers it.** An engine starts and the car leaves; a hand turns the key and the wheels spin. Find that moment in the footage first. Everything else is arranged around it.

## 1. What a good one looks like

- **First second: words and movement.** A story of 6 to 9 words on two or three cards, each cut on the beat: "53 YEARS / NOBODY WENT BACK / UNTIL THEM". One odd true fact beats a big phrase. It opens a question that the drop answers. Behind it something that burns, moves or looks at you. `at` 0, `size` "fit".
- **The drop comes at second 3 to 3.5** (at 150 beats a minute the drop is beat 8): set `from_beat` so. Before it a tension you can count or hear: 3-2-1 on the beats, an engine starting, one quiet word. The last quarter to half beat is black, the sound sucked away.
- **The drop throws the picture itself:** the promised action exactly on the beat (`land`), and within half a second the picture turns (`turn` from level to steep) or rushes in, while the subject grows. Plus flash, shake, punch. Then something new at once, not three more views of the same take-off.
- **The name straight after it,** 1 to 1.5 s after the drop, for two or three beats: huge letters in the real sky with the subject passing in front (`poster` without `color`). That is the picture people screenshot. A flat `color` instead only when the cut-out is clean at full size.
- **Then one beat a shot, and movement carries one shot into the next.** After the drop two of three cuts have a move that goes on in the same direction in the next shot (section 4); the rest are hard cuts, best as bursts of four half beats. 35 to 47 cuts in 16 s, nothing longer than four beats.
- **The subject fills the height.** A long thing seen from the side (jet, train, board, boat, a car from above) stands upright: `turn` 90 or -90 shows all of it, sharper than any crop. A car on the road stays level or leans 10 to 20 degrees; go close instead.
- **It is not a report.** No row of similar views, no split screens, no explaining captions. A person gets one or two beats, with a face you can see.
- **The end is the beginning.** A last line answers the first ("ALWAYS THE QUIET ONES"), then the last clip runs into the first picture: same recording, `land` = the second where clip 1 starts, on the last beat, ending at its `focus` and `zoom`. That buys the second look.
- **One look for all of it:** `night`, `hot`, `mono` or `clean`; for one strong colour `mono` with `accent`. The subject stays bright: what is moody on your screen is mud on a phone.

## 2. Order of work

1. `beat.py beats song.wav --out beats.json`: speed, grid, drop. Feels twice as fast or slow as you count? `--bpm 85`. The drop it names is a guess on a real song: compare `loud_per_beat`. The user's song, or `beat.py track` for an own practice track free of rights.
2. `beat.py shots a.mp4 b.mp4 --out shots/`: every shot with number, seconds, movement and three pictures. **Open all sheets and look.** Write down the promise, the words of the first cards, the action for the drop, the shot for the poster, and which shots move left, right, towards you.
3. Write `edit.json` (section 3). Clips by **beat**, never by second.
4. `beat.py render edit.json --out draft.mp4 --draft` (seconds), then `beat.py check draft.mp4 --edit edit.json` and **open the sheet it writes: one picture for each beat.** Is the subject in every picture, large, not cut in half? Is any shot dull, twice the same, or from the wrong place? Would beat 0 stop your own thumb? Which picture would somebody screenshot? Repair, again; only changed clips are made again. Expect three rounds.
5. Render without `--draft`, check again, look at the first, the drop and the last picture at full size.

## 3. edit.json

```json
{"size": [1080, 1920], "fps": 30, "track": "song.wav", "beats": "beats.json", "from_beat": 8, "beats_long": 40, "look": "night",
 "clips": [
  {"at": 0, "src": "a.mp4", "in": 11.6, "focus": [[0.3, 0.5], [0.5, 0.5]], "zoom": [1.0, 1.12]},
  {"at": 8, "src": "a.mp4", "land": [85.2, 8], "speed": [[0, 0.5], [0.4, 0.5], [1, 2.6]], "follow": [0.6, 0.35, 0.25, 0.35], "turn": [-5, 20], "zoom": 1.25, "leave": "whip-up"},
  {"at": 10, "src": "b.mp4", "in": 40.0, "poster": {"keep": "any"}, "enter": "whip-up", "leave": "zoom-in"},
  {"at": 13, "src": "b.mp4", "in": 92.0, "speed": "ramp", "enter": "zoom-in"},
  {"at": 38, "src": "a.mp4", "land": [11.6, 40], "focus": [0.3, 0.5], "enter": "whip-left"}],
 "hits": [{"at": 7.5, "do": ["black"]}, {"at": 8, "do": ["flash", "shake", "punch", "split"]},
          {"on": "kick", "from": 8.1, "to": 36, "do": ["punch"], "amount": 0.4}],
 "text": [{"at": 0, "until": 2, "text": "ONE LAP", "size": "fit", "pos": [0.5, 0.6]}, {"at": 10, "until": 13, "text": "E30", "size": "fit", "tall": 1.7, "behind": true, "pos": [0.5, 0.4]}],
 "sounds": [{"kind": "riser", "at": 7.5, "beats": 5, "db": -16}, {"kind": "impact", "at": 8, "db": -9}, {"kind": "whoosh", "at": 10, "db": -15}]}
```

- `from_beat`: the beat of the song where the film starts; all other beats count from there. The drop's beat minus 8 at 150 beats a minute, minus 6 at 110.
- `in` = second of the recording where the clip starts. `land: [second, beat]` = this moment falls on this beat of the film, whatever the speed does.
- `speed`: a number, `ramp` (slow on the cut, racing into the next), `settle` (fast, then floating), `through` (fast, slow, fast), `pulse` (slow on every beat), or a list of `[part, speed]`.
- Upright from wide footage: `focus` = the point kept in the middle (two points: the picture glides along the subject), `follow` = a box `[x, y, width, height]` round a moving subject at the start of the clip. `zoom` = one number or from and to. `place` = where on the screen the subject stands.
- `turn`: degrees clockwise, one number or `[from, to]`; it gets there quickly and settles in half the clip. A subject flying left points up with 90, one flying right with -90. In between (30 to 60 degrees) the picture is enlarged about 2 times.
- `leave` and `enter`: `whip-left/-right/-up/-down`, `zoom-in/-out`, `spin`, `spin-back`. Use the same one on both sides of the cut.
- `hits`: `punch`, `shake`, `flash`, `split`, `negative`, and `black`, which stays for half a beat (`beats` changes it).
- `sound`: the recording's own sound under the music, in dB (an engine at -10 is worth more than any effect). It plays at normal speed; with `land` it is in step at that moment.
- `poster` of a clip cuts the subject out, and text with `"behind": true` stands behind it: `{"keep": "any"}` keeps everything that differs from a plain background, best a clear sky. With hills or clouds say what the subject is: `light`, `dark`, `warm`, `cool` or `[hue, width]`. `level` (0 to 1) moves the border; `"color": "#d00808"` replaces the background by one flat colour. **Look at one picture at full size:** wheels gone, a ragged rim, holes? Another shot, or no `color`.
- `text`: `size` a part of the width or `"fit"`, `tall` 1.7 and `slant` 0.12 for the poster look, `font`, `color`, `spacing`, `style` (`slam`, `fade`).
- `look` may be your own, on top of a named one: `{"base": "mono", "accent": [0, 20]}` keeps red; also contrast, gamma, saturation, black, shadows, lights, glow, grain, vignette. A clip may have its own.
- For the whole film also `silent` (true: without the song, for adding it in the app), `lufs` (loudness, -10 as phonk is mastered; -14 is what some apps turn it down to), `music_db`, `bars`, `shutter`, `move_frames`; hits also `on` `clap` and `bell`. The program refuses words it does not know.

## 4. Moves: when, and when it looks cheap

| Move | Take it when | Cheap when |
| --- | --- | --- |
| Hard cut on the beat | the build-up, the drop, the bursts | off by more than one picture |
| Match cut: same shape, place and direction on both sides | two shots allow it; the best of all | explained with an effect |
| Whip | after the drop, the workhorse: up, then up again; left, then left | the picture moves against the subject, or the way changes at the cut |
| Zoom through | from wide to close, into a window, a wheel, a visor | every time |
| Turn (`turn`) | on the drop, and to fill the height | a road or horizon that people read as level |
| Spin | one or two times, between two turned shots | anywhere else |
| Punch on the kick | small (`amount` 0.3 to 0.5), after the drop only | on every sound |
| Flash, shake, colour split | the drop and one second peak | a third time |

**Fast motion:** from about 1.3x the tool draws the trail between the recorded pictures: the background streaks, the followed subject stays sharp. 2 to 3x on a panning shot looks best. **Slow motion:** 30 pictures a second allow 0.5x with care, 60 allow 0.3x. Invented pictures tear at wheels, spokes, fences and lettering: look at them at full size. **Size:** the check names clips that are enlarged more than 2.2 times. Take the 4K version of just these seconds; `src` may be a web address, then only that part is loaded.

## 5. Rights, before the first cut

- **Music:** a known phonk song may be posted only through the app's own music library, and a business account may use only the commercial one. So: deliver the film with an own or licensed track, or with `"silent": true` plus a note "song X, start at second Y". An advert needs a licence that says so.
- **Footage:** the user's own, a client's, or a source whose licence you have read. Look at what is in it: we found a "free" drifting car that was a recording of a PlayStation game. Films, races and other people's reels are for learning, not for posting or selling. Blur number plates; faces need consent.
- YouTube does not pay for clips edited together without something of your own.

## 6. Handing over

Film, `edit.json`, the beat sheet, where every clip and the music come from with its licence, and what nobody has heard yet: the tool measures, it cannot hear taste. A person listens once with headphones, once on the phone. Posting needs its own request.

Where the values come from, and what is only a guess: [NOTES.md](NOTES.md).
