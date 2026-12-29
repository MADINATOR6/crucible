---
name: beat-edit
description: Cut footage to music - phonk edits, car and drift edits, velocity edits, transition edits, sports, travel and hype films, product films on the beat - with a free tool of our own that finds the beat and the drop, ramps speed, makes whip, zoom and spin transitions with real motion blur, and checks against the music every cut it can measure. Use for "make an edit", "phonk edit", "car edit", "cut this to the beat", "velocity edit", "transition video" or a montage. Speech goes to edit-video; an advert with an offer starts at video-ad.
---

# /beat-edit (footage plus music to a finished edit)

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Cut to music
- Type: video
- Makes: A 12 to 18 second edit cut on the beat: phonk, cars, sports, travel, hype.
- Pick it when: You have footage and want wanting, not explaining: fast cuts, a drop, big letters.
- Not for: Somebody speaking (edit-video) or an advert with an offer (video-ad).
- Cost: Free. A known song is added in the app's own music library; a business may use only the commercial one.

1. You: Bring footage you may use, the song and the one idea
2. Any AI: Find the beat and the drop
3. Any AI: Look at every shot and pick the moments
4. Any AI: Write the cut plan by beats
5. Any AI: Make a draft, check it against the music, repair
6. Any AI: Render the final film and check it again
7. You: Listen once with headphones and once on the phone
8. You (approve): Post it

Any agent can work from this page and [beat.py](beat.py) (Python, numpy, opencv-python-headless, pillow, ffmpeg). First step: `python .claude/skills/beat-edit/beat.py test` must pass on your machine. The user's PC lacks OpenCV (29 December 2026): there it ends with exit 2, `NOT TESTED`, and `track`, `beats`, `check` and `render --plain` (a rough cut, says what it omits) still work. For `shots` and the real film use a cloud session (Dots made three there on 29 December 2026: all checks ok) or ask before installing. **First time? [NOTES.md](NOTES.md), "Practice run"** makes a film from test patterns in a few minutes. Everything lies in gitignored `media-out/edit/<project>/`. Upright, 1080x1920, 30 pictures a second, 12 to 18 s, unless the brief says otherwise.

**The one idea: the build-up promises one thing, the drop delivers it.** An engine starts, the car leaves. Find that moment in the footage first and arrange the rest around it.

## 1. What a good one looks like

- **Words somebody can retell.** Six to nine of them on two or three cards in the first two seconds, each cut on the beat; the last shot brings the answer. "THE DEVIL HAS A GATE / THEY BROUGHT A RUBBER BOAT", at the end "THE DEVIL WAS HOME". Or one odd true fact, shown at once and answered at the end: "NO FRONT WINDOW / JUST A SCREEN", then "HE FLEW IT ANYWAY" on the pilot's laugh. Numbers and places mean nothing to a stranger. Behind the words something burns, moves or looks at you.
- **The drop comes at second 3 to 3.5** (at 150 beats a minute that is beat 8). Before it a tension you can count or hear: 3-2-1, an engine starting. The last quarter to half beat is black (`black` darkens only the picture; a `riser` that ends on the drop does it for the ear).
- **The drop throws the picture itself:** the promised action exactly on the beat (`land`), best with a person or the whole subject in it, and within half a second the picture turns (`turn` from level to steep) or rushes in. Plus flash, shake, punch.
- **The name straight after it,** 1 to 1.5 s after the drop, for two or three beats: huge letters in the real picture with the subject in front of them (`poster` without `color`). That is what people screenshot.
- **From the drop on the story only goes forward.** People getting ready, doors, walkways, an empty place: before the drop or not at all.
- **Then one beat a shot, and movement carries one shot into the next.** Two of three cuts have a move that goes on in the same direction (section 4); the rest are hard cuts, best as bursts of four half beats. 35 to 47 cuts in 16 s, nothing longer than four beats. **Only four to eight clips?** Then 12 to 20 cuts of two beats with `through` or `ramp`, one burst at most, and near and far by turns: the same angle five times is worse than fewer cuts (advice of a review, 29 December 2026, not measured).
- **The middle climbs.** Three similar shots in a row are one too many. Two thirds in, a second peak: the biggest hit held for two or three beats, slowed, with a face. A strong effect, such as all red, keeps a rule (only on the heaviest beats); scattered, it is flicker.
- **The subject fills the height.** A long thing seen from the side (jet, train, board, boat, a car from above) stands upright: `turn` 90 or -90 shows all of it, sharper than any crop. A car on the road stays level or leans 10 to 20 degrees; go close instead.
- **The end is the beginning.** The last line stands two beats, not four, and never on a face or a badge. After it the last clip runs into the first picture: same recording, `land` = the second where clip 1 starts, on the last beat (`beats_long`, the moment just after the last picture), ending at its `focus` and `zoom`; so leave room before that second. That buys the second look.
- **One look for all of it:** `night`, `hot`, `mono` or `clean`; for one strong colour `mono` with `accent`. The subject stays bright: what is moody on your screen is mud on a phone. No split screens, no explaining captions. Small lettering keeps to the [safe area of edit-video](../edit-video/SKILL.md).

## 2. Order of work

1. `beat.py beats song.wav --out beats.json`: speed, grid, drop. Twice as fast or slow as you count? `--bpm 85`. The drop is a guess on a real song: compare `loud_per_beat`. No song yet? `beat.py track --out song.wav` makes one free of rights.
2. HDR recordings of a phone come out pale: `python scripts/video-check.py --ready a.mov a.mp4` makes a normal copy with an even frame rate ([Video quality](../../../Reference/Video%20quality.md), section 2). `beat.py shots a.mp4 b.mp4 --out shots/`: every shot with number, seconds, movement and three pictures; very quick cuts can be missed (without OpenCV `ffmpeg -i a.mp4 -vf "fps=2,scale=150:-2,tile=12x9" a%d.jpg`). **Open all sheets and look.** Write down the words of the first cards and the last line, the action for the drop, the second peak, the shot for the name, and which shots move left, right, towards you.
3. Write `edit.json` (section 3). Clips by **beat**, never by second.
4. `beat.py render edit.json --out draft.mp4 --draft` (full length, a third of the size), then `beat.py check draft.mp4 --edit edit.json` and **open the sheet it writes: one picture for each beat,** a third of a beat after it, so look at the cuts themselves in the film. It measures only plain hard cuts. Is the subject in every picture, large, not cut in half? Is any shot dull, twice the same, or from an earlier moment? Would beat 0 stop your own thumb? Repair, again; only changed clips are made again. Expect three rounds.
5. Render without `--draft`, check again (it must now say "final", not "draft"), look at the first, the drop and the last picture at full size. Stills hide torn wheels and a wrong beat: let an AI that did not cut it watch the film with sound (`scripts\gemini-video.ps1`; it goes to Google: nothing private, and only with the yes of the user and of everybody seen or heard).

## 3. edit.json

An example; the clips between beat 13 and 38 are left out.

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
- `leave` and `enter`: `whip-left/-right/-up/-down`, `zoom-in/-out`, `spin`, `spin-back`. Use the same one on both sides of the cut; in short shots the tool makes them shorter.
- `hits`: `punch`, `shake`, `flash`, `split`, `negative`, and `black`, which stays for half a beat (`beats` changes it).
- `sound`: the recording's own sound in dB (an engine, a shout or laughter is worth more than any effect). It plays at normal speed, so it slips on a clip with a speed curve; with `land` it is in step at that moment.
- `poster` of a clip cuts the subject out, and text with `"behind": true` stands behind it: `{"keep": "any"}` keeps everything that differs from a plain background, best a clear sky. With hills or clouds say what the subject is: `light`, `dark`, `warm`, `cool` or `[hue, width]`. `level` (0 to 1) moves the border; `"color": "#d00808"` replaces the background by one flat colour. **Look at one picture at full size:** wheels gone, a ragged rim, holes? Another shot, or no `color`.
- `text`: `size` a part of the width or `"fit"`, `tall` 1.7 and `slant` 0.12 for the poster look, `font`, `color` (white dies on bright), `spacing`, `style` (`slam`, `fade`).
- `look` may be your own, on top of a named one: `{"base": "mono", "accent": [0, 20]}` keeps red; also contrast, gamma, saturation, black, shadows, lights, glow, grain, vignette. A clip may have its own: a name or a `base` replaces the film's look, single values without `base` only change it.
- For the whole film also `silent` (true: without the song, for adding it in the app), `lufs` (loudness, -10 as phonk is mastered; -14 is what some apps turn it down to), `music_db`, `bars`, `shutter` (0 = no blur, to 1), `move_frames`; hits also `on` `clap` and `bell`. `sounds` knows `riser` (ends on its beat), `impact` (starts on it), `whoosh` (lies across it); `silent` leaves these and `sound` in. The program refuses words it does not know.

## 4. Moves: when, and when it looks cheap

| Move | Take it when | Cheap when |
| --- | --- | --- |
| Hard cut on the beat | the build-up, the drop, the bursts | off by more than one picture |
| Match cut: same shape, place and direction on both sides | two shots allow it; the best of all | explained with an effect |
| Whip | after the drop, the workhorse: up, then up again; left, then left | against the subject's own way, or the way changes at the cut |
| Zoom through | from wide to close, into a window, a wheel, a visor | every time |
| Turn (`turn`) | on the drop, and to fill the height | a road or horizon that people read as level |
| Spin | one or two times, between two turned shots | anywhere else |
| Punch on the kick | small (`amount` 0.3 to 0.5), after the drop only | on every sound |
| Flash, shake, colour split | the drop and one second peak; never over 3 flashes in one second (photosensitive epilepsy) | a third time |

**Speed peak:** in a car edit we studied, each clip runs slow, steeply fast, slow, and the cut hides in the blur of the peak. Its best cut flies out through a wheel rim into the next scene; `beat.py` cannot do that one. **Fast motion:** 2 to 3x on a panning shot looks best: the background streaks, the followed subject stays sharp. **Slow motion:** 30 pictures a second allow 0.5x with care, 60 allow 0.3x; invented pictures tear at wheels, paddles, fences and lettering, so look at them at full size. **Size:** the check names clips enlarged more than 2.2 times. Take the 4K version of just these seconds; `src` may be a web address, then only that part is loaded.

## 5. Rights, before the first cut

- **Music:** as under Cost above. So: deliver the film with an own or licensed track, or with `"silent": true` plus a note "song X, start at second Y". An advert needs a licence that says so.
- **Footage:** the user's own, a client's, or a source whose licence you have read. Look at what is in it: a "free" drifting car was a recording of a PlayStation game. Films, races and other people's reels are for learning, not for posting or selling. Blur number plates; faces need consent.
- YouTube does not pay for clips edited together without something of your own.

## 6. Handing over

Film, `edit.json`, the beat sheet, where every clip and the music come from with its licence, and what nobody has heard yet: the tool measures, it cannot hear taste. A person listens once with headphones, once on the phone. Posting needs its own request.

Where the values come from, and what is only a guess: [NOTES.md](NOTES.md).
