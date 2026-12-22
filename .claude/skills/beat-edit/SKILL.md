---
name: beat-edit
description: Cut footage to music - phonk edits, car and drift edits, velocity edits, transition edits, sports, travel and hype films, product films on the beat - with a free local tool that finds the beat and the drop, ramps speed, makes whip, zoom and spin transitions with real motion blur, and checks every cut against the music. Use for "make an edit", "phonk edit", "car edit", "cut this to the beat", "velocity edit", "transition video" or a montage. Speech goes to edit-video; an advert with an offer starts at video-ad.
---

# /beat-edit (footage plus music to a finished edit)

Any agent can work from this page and [beat.py](beat.py) beside it (Python, numpy, opencv-python-headless, pillow, ffmpeg; `python beat.py test` proves it on your machine). Upright, 1080x1920, 30 pictures a second, 12 to 20 s, unless the brief says otherwise.

**The one idea: the build-up promises one thing, the drop delivers it.** An engine starts and the car leaves; a hand closes the visor and the jet lifts off. Find that moment in the footage first. Everything else is arranged around it.

## 1. What a good one looks like

- **First second:** the strongest calm picture, already moving, the subject recognisable. Nobody waits for a logo.
- **Build-up, 2 to 4 bars:** 4 to 8 shots of 2 to 4 beats. Close things: hands, badge, wheel, eyes, light. Slow pushes, no tricks. What you use up here is missing at the drop.
- **The last half beat before the drop is empty:** black or still, the sound sucked away.
- **The drop:** the promised action, exactly on the beat (`land`), at its slowest there, with the only big hit of the film: flash, shake, punch. Then two beats of room to see it.
- **After it:** one or two beats a shot, at least twice as many cuts a second as before. Wide, close, wide. Every fourth bar one longer shot to breathe, then a second, smaller peak.
- **The end** falls on a whole bar and fits the first picture, so that it loops.
- **One look for all of it.** `night`, `hot`, `mono` or `clean`; for one strong colour `mono` with `accent`. Dark parts keep their detail. Lettering: one or two words, at most twice.

## 2. Order of work

1. `beat.py beats song.wav --out beats.json`: speed, grid, drop. Feels twice as fast or slow as you count? `--bpm 85`. The drop it names is a guess on a real song: compare `loud_per_beat`. The user's song, or `beat.py track` for an own practice track free of rights.
2. `beat.py shots a.mp4 b.mp4 --out shots/`: every shot with number, seconds, movement and three pictures. **Open all sheets and look.** Write down the promise, the action for the drop, and which shots move left, right, towards you.
3. Write `edit.json` (section 3). Clips by **beat**, never by second.
4. `beat.py render edit.json --out draft.mp4 --draft` (seconds), then `beat.py check draft.mp4 --edit edit.json` and **open the sheet it writes: one picture for each beat.** Is the subject in every picture, large, not cut in half? Is any shot dull, twice the same, or from the wrong place? Repair, again; only changed clips are made again. Expect three rounds.
5. Render without `--draft`, check again, look at the first, the drop and the last picture at full size.

## 3. edit.json

```json
{"size": [1080, 1920], "fps": 30, "track": "song.wav", "beats": "beats.json", "from_beat": 4, "beats_long": 36, "look": "night",
 "clips": [
  {"at": 0,  "src": "a.mp4", "in": 11.6, "focus": [[0.3, 0.5], [0.5, 0.5]], "zoom": [1.0, 1.12]},
  {"at": 12, "src": "a.mp4", "land": [85.2, 12.5], "speed": [[0, 0.5], [0.4, 0.5], [1, 2.6]], "follow": [0.6, 0.35, 0.25, 0.35], "zoom": 1.25, "leave": "whip-right"},
  {"at": 14, "src": "b.mp4", "in": 92.0, "speed": "ramp", "enter": "whip-right"}],
 "hits": [{"at": 11.5, "do": ["black"]}, {"at": 12, "do": ["flash", "shake", "punch", "split"]},
          {"on": "kick", "from": 12.1, "to": 32, "do": ["punch"], "amount": 0.4}],
 "text": [{"at": 12, "until": 14, "text": "FIRST FLIGHT", "size": 0.11, "pos": [0.5, 0.25]}],
 "sounds": [{"kind": "riser", "at": 11.5, "beats": 5, "db": -16}, {"kind": "impact", "at": 12, "db": -9}, {"kind": "whoosh", "at": 14, "db": -15}]}
```

- `from_beat`: the beat of the song where the film starts; all other beats count from there. Choose it so that the drop falls 8 to 16 beats in.
- `in` = second of the recording where the clip starts. `land: [second, beat]` = this moment falls on this beat of the film, whatever the speed does.
- `speed`: a number, `ramp` (slow on the cut, racing into the next), `settle` (fast, then floating), `through` (fast, slow, fast), `pulse` (slow on every beat), or a list of `[part, speed]`.
- Upright from wide footage: `focus` = the point kept in the middle (two points: the picture glides along the subject), `follow` = a box `[x, y, width, height]` round a moving subject at the start of the clip. `zoom` = one number or from and to. `place` = where on the screen the subject stands.
- `leave` and `enter`: `whip-left/-right/-up/-down`, `zoom-in/-out`, `spin`, `spin-back`. Use the same one on both sides of the cut.
- `hits`: `punch`, `shake`, `flash`, `split`, `negative`, and `black`, which stays for half a beat (`beats` changes it).
- `sound`: the recording's own sound under the music, in dB (an engine at -10 is worth more than any effect). It plays at normal speed; with `land` it is in step at that moment.
- `look` may be your own, on top of a named one: `{"base": "mono", "accent": [0, 20]}` keeps red; also contrast, gamma, saturation, black, shadows, lights, glow, grain, vignette. A clip may have its own.
- For the whole film also `silent` (true: without the song, for adding it in the app), `lufs`, `music_db`, `bars`, `shutter`, `move_frames`; for text `font`, `color`, `spacing`, `style` (`slam`, `fade`); hits also `on` `clap` and `bell`. The program refuses words it does not know.

## 4. Moves: when, and when it looks cheap

| Move | Take it when | Cheap when |
| --- | --- | --- |
| Hard cut on the beat | always; three of four cuts | off by more than one picture |
| Match cut: same shape, place and direction on both sides | two shots allow it; the best of all | explained with an effect |
| Whip | both shots already move that way, or both stand still | the picture moves against the subject |
| Zoom through | from wide to close, into a window, a wheel, a visor | used more than twice |
| Spin | the subject turns itself | anywhere else |
| Punch on the kick | small (`amount` 0.3 to 0.5), after the drop only | on every sound |
| Flash, shake, colour split | the drop and one second peak | a third time |

**Slow motion:** 30 pictures a second allow 0.5x with care, 60 allow 0.3x. Invented pictures tear at wheels, spokes, fences and lettering: look at them at full size. **Size:** the check names clips that are enlarged more than 2.2 times. Take the 4K version of just these seconds; `src` may be a web address, then only that part is loaded.

## 5. Rights, before the first cut

- **Music:** a known phonk song may be posted only through the app's own music library, and a business account may use only the commercial one. So: deliver the film with an own or licensed track, or with `"silent": true` plus a note "song X, start at second Y". An advert needs a licence that says so.
- **Footage:** the user's own, a client's, or a source whose licence you have read. Look at what is in it: we found a "free" drifting car that was a recording of a PlayStation game. Films, races and other people's reels are for learning, not for posting or selling. Blur number plates; faces need consent.
- YouTube does not pay for clips edited together without something of your own.

## 6. Handing over

Film, `edit.json`, the beat sheet, where every clip and the music come from with its licence, and what nobody has heard yet: the tool measures, it cannot hear taste. A person listens once with headphones, once on the phone. Posting needs its own request.

Where the values come from, and what is only a guess: [NOTES.md](NOTES.md).
