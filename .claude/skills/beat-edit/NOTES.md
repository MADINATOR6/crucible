# Where beat-edit comes from

Read this only when you change the guide or doubt a value. 22 December 2026.

## What was measured here

- **Beat and drop:** on three practice tracks of our own (97, 130, 152 beats a minute) the grid is at most 3 ms off and the drop exact. On five openly licensed phonk tracks from Jamendo (92 to 148) the claps lie 3 to 7 ms from the nearest sixteenth of our grid (chance would give 25 to 40 ms), so the speed is right in all five. **Whether the beat or the off-beat was taken, and whether "the drop" is the one a listener would name, nobody has checked by ear.** librosa agreed on the speed in two of the five.
- **Film one:** NASA's X-59 (public domain, test only): 21 clips, 15.4 s, draft in 12 s, full size in 79 s on four cores; every cut at most one picture from its beat.
- **A second reader** (another agent, who had not written it) tried to break `beat.py` and found twelve real faults, all repaired the same day: recordings with an uneven picture rate, as phones make them, showed the wrong second; `check` compared the plan with itself and not with the film; `--out` could write over a recording; misspelt words were ignored in silence. `beat.py test` now covers the main ones. Run by us on Linux only: **Windows, real phone recordings, HDR and 4K files are untried.** On 29 December 2026 the test stopped on the user's PC at once: no Python there has OpenCV.
- **The blind trial** stands at the end of this page.

## What others say, with the weight it deserves

| Claim | Source | Weight |
| --- | --- | --- |
| Car edits run 7 to 15 s with 8 to 12 clips | fluxnote.io, car edits | tool seller |
| Drift phonk 140 to 160 beats a minute, often felt at half; classic phonk 80 to 100; Brazilian 130 to 160 | beatstorapon.com, splice.com | music sites, agree with each other |
| Intro 4 bars, build-up 8, drop 16 at 150 | beatstorapon.com | one site |
| Speed 200 % on the mark, 20 % between | aejuice.com | tool seller |
| The slow part of a ramp belongs on the beat | capcut.com | tool seller |
| Whip about 10 pictures, five on each side | premiumbeat.com, creativecow.net | editors, agree |
| Zoom through to 300 %, full shutter blur | motionarray.com | template seller |
| Kick zoom 4 to 6 %, flash gone after 120 ms | onsetengine sales page | tool seller |
| Nothing found: cuts per bar, length of a ramp in pictures, when the title comes | | our own values, a guess |

Famous edits (view numbers as reported on 22 December 2026): the "Creed" fan edits by Areq (195 million, seg3), "Phonky Town" pose edits (9.1 million), a Juventus edit (9.7 million in a week, Know Your Meme), Rick Mereki's MOVE (17.3 million, Vimeo), Watchtower of Turkey, Gymkhana Seven (58 million, Top Gear), Volvo's Epic Split (one take, no cut at all). What they share is one idea a stranger reads at once, and movement carried across the cut. **That cutting on the beat causes views is not shown anywhere.** We read about these films and did not watch them. `scripts/gemini-video.ps1` could time the cuts of those on YouTube; it takes only YouTube addresses and local files.

Rights: YouTube on reused clips, support.google.com/youtube/answer/1311392; TikTok's commercial music library for business accounts, support.tiktok.com.

## Tools looked at

No free auto-editor did this well enough, so `beat.py` is our own small renderer on numpy, OpenCV and ffmpeg. If its beat finder fails on a song: Beat This! (MIT licence). madmom's models may not be used commercially. Better slow motion on a machine with a graphics card: RIFE (MIT).

## Trial

**Round one, 22 December 2026: the guide lost.** The same rocket footage (NASA, Artemis II) and the same song to two builders who knew nothing of each other, one with this guide and tool, one without. Four blind judges, order and names swapped: the film made **without** the guide won 4 to 0, two clearly, two narrowly. All four gave the same reasons:

| | with the guide | without |
| --- | --- | --- |
| First second | a calm black silhouette, no words | "53 YEARS / NOBODY WENT BACK / UNTIL THEM" |
| Drop | second 4.8 | second 3.2, after a 3-2-1 |
| Changes of picture | 30 in 14.4 s | 41 in 16 s |
| Picture to screenshot | none, a small title | red poster, the rocket in front of huge letters |
| Loudness | -14.1 LUFS | -8.9 LUFS |

What they praised in ours: one look held to the end, and the lift-off itself. Section 1 was rewritten from this, `poster`, `behind`, `fit`, `tall` and `slant` were added to the tool, and the default loudness went from -14 to -10. The judges saw pictures and measurements; none of them heard anything, and no viewer has seen either film.

**Round two, the same day: the corrected guide lost again, 4 to 0** (three narrowly, one clearly). Other footage (NASA, first flight of the X-59), another song, two new builders, four new judges. What all four saw in the film made without the guide:

| | with the guide | without |
| --- | --- | --- |
| The jet in an upright picture | level, cropped, small | turned upright, fills the height |
| At the drop | a cut to the take-off, then three seconds of similar take-offs | the picture itself rolls until the jet points straight up |
| Cuts after the drop | mostly hard | 20 of 22 shots carried in or out by a whip, spin or zoom |
| Name | red poster at second 10.5, 1.4 s long, ragged cut-out | second 4.7, in the real sky, jet in front of the letters |
| End | a good last line | runs backwards into the first picture, an endless loop |

What they praised in ours: the opening words, the story, the black gap before the drop, the last line. What they called dead weight: split screens with black parts, and two seconds of pilot and cheering ("a news recap set to phonk"). The sound measured the same for both.

**The lesson for the guide:** it was too careful. It warned against moves ("three of four cuts are hard", "a spin is cheap") where the better film moved all the time. Section 1 and 4 now ask for movement; the tool learned `turn` and `"keep": "any"`.

**The rocket again, same day, with the guide of round two: 2 to 2,** all four narrow (round one was 0 to 4). A real tie: every judge took the film that was named second, whichever it was. All the 4 to 0 results held in both orders. The same judges' brief, the same rival film. For it: one look from start to end, a drop with a new picture, the last line. Against it, all four: three seconds after the drop it goes back to people boarding and a hatch being closed.

**Round three, a job nobody had tuned anything for: the guide won 4 to 0,** all four narrow. A raft in a rapid (Bureau of Land Management, Creative Commons BY 2.0, shaky recordings on board), a third song, new builders and judges.

| | with the guide | without |
| --- | --- | --- |
| Words | THE DEVIL HAS A GATE / THEY BROUGHT A RUBBER BOAT ... THE DEVIL WAS HOME | MILE 5.7, CLASS III, THE WARM-UP ... AGAIN? |
| Drop | black, flash, the paddler under the wave | sky and forest turn red for the rest of the film |
| End | runs into the first picture | a last shot that stands almost still |
| Cuts within 40 ms of a half beat | 52 of 56 | 40 of 63 |

The reason all four gave: a joke with a pay-off that can be retold, and the loop. What the other film did better: one strong idea of colour that changes the world at the drop. What all four want changed in ours: the middle is a row of similar shots with red flashes that follow no rule, and two whips are only smear. The first went into section 1, the second into the tool.

**The jet again, with the guide of round three: 4 to 0,** one clear, three narrow, against the very film that had won round two 4 to 0 (but on the job the guide was corrected on). The reason all four gave: something to tell a friend. "NO FRONT WINDOW / JUST A SCREEN", a countdown on the real 3 and 2 beside the runway, and at the end "HE FLEW IT ANYWAY" on the soaked, laughing pilot. The rival had the darker look, the smoother moves and the harder drop, but only mood. Wanted from ours: the last shot of the pilot stood 1.7 s, the text covered the badges, four landing shots in a row were alike.

**So far, with : without the guide.** Version one 0 : 4 (rocket). Version two 0 : 4 (jet), 2 : 2 (rocket). Version three 4 : 0 (rapid, new), 4 : 0 (jet, corrected on it). The lines added since then are not tested.

The judges see pictures and measurements, not the running film with sound, and they are Claude, like the builders. No viewer has seen any of these films.

## Practice run (from ChatGPT Dots' test in its cloud, 29 December 2026)

No footage needed. Copy `beat.py` into a new folder in `media-out/edit/`, stand in that folder, use one and the same Python for all lines. Needs OpenCV; without it write `render --plain` and leave out `shots`.

```sh
ffmpeg -f lavfi -i testsrc2=size=360x640:rate=30 -t 6 -c:v libx264 -threads 1 -pix_fmt yuv420p a.mp4
ffmpeg -f lavfi -i testsrc2=size=360x640:rate=60 -t 6 -vf hflip,negate -c:v libx264 -threads 1 -pix_fmt yuv420p b.mp4
python beat.py track --out song.wav --bpm 150 --build 4 --drop 8
python beat.py beats song.wav --out beats.json
python beat.py shots a.mp4 b.mp4 --out shots
```

`--build` and `--drop` count bars of four beats, so the drop is beat 16 of the song. Save this as `edit.json`:

```json
{"size": [360, 640], "fps": 30, "track": "song.wav", "beats": "beats.json", "from_beat": 8, "beats_long": 32, "look": "clean",
 "clips": [
  {"at": 0, "src": "a.mp4", "in": 0},
  {"at": 8, "src": "b.mp4", "land": [1, 8], "speed": "ramp", "leave": "whip-right"},
  {"at": 12, "src": "a.mp4", "in": 2, "enter": "whip-right"},
  {"at": 16, "src": "b.mp4", "in": 0, "leave": "zoom-in"},
  {"at": 20, "src": "a.mp4", "in": 3, "enter": "zoom-in"},
  {"at": 24, "src": "b.mp4", "in": 1},
  {"at": 28, "src": "a.mp4", "in": 0}],
 "text": [{"at": 0, "until": 3, "text": "TEST PATTERN", "size": 0.1, "pos": [0.5, 0.2]}],
 "sounds": [{"at": 8, "kind": "impact", "db": -16}]}
```

```sh
python beat.py render edit.json --out draft.mp4 --draft
python beat.py check draft.mp4 --edit edit.json
```

The film starts at beat 8 of the song, so the song's beat 16 is beat 8 of the film. It lasts beats x 60 / bpm = 12.8 s. Keep the same `--out` name when you change something: only changed clips are made again.

**What that test found.** The whole self-test passed with OpenCV (28 of 28). Used by newcomers the program still had eight faults: a film of the wrong size, speed or length passed the check; a clean clip kept the night colours of the film; `shutter` 0, an empty clip list, a tempo of 0 and two cuts inside one picture ended in a crash; a misspelt look value was ignored. All repaired, 44 of 44 since. Three films of 13 s (night, hot, mono): every cut that could be measured sat on its beat, 35 of 35.
