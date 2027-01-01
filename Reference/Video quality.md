# Video quality: picture, voice, joins, export

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Video quality
- Type: check
- Makes: A film whose light, colour, voice, cuts and file are as clean as a professional's.
- Pick it when: Any film is cut or exported, whoever makes it: a helper for the four editing playbooks.
- Not for: Finding the idea, the opening or the captions. Those are in the playbook of the film.
- Cost: Free, on your PC. Nothing to install.

1. You: Film with the list for the phone (section 1)
2. Any AI: Measure every recording, make clean working copies
3. Any AI: Repair only what was measured: voice, light, colour
4. Any AI: Cut, and look at both sides of every cut
5. Any AI: Export with the one command, check the finished file
6. Another AI: Watch it without knowing how it was made
7. You: Listen once with headphones and once on the phone

For Claude, Codex, Gemini, Antigravity and Dots alike. It needs Python with numpy, and ffmpeg with the filter zscale (tried with 9.0.2); the program is [scripts/video-check.py](../scripts/video-check.py). An AI without a shell uses sections 1 and 4 and hands the rest to one that has one.

**The one idea: measure, repair only what fails, look again.** Every repair costs something. A filter that was used "to be safe" is a fault nobody ordered.

```
python scripts/video-check.py --raw clip.mp4               what is wrong with the recording
python scripts/video-check.py --ready clip.mp4 ready.mp4   HDR to normal colours, even frame rate, 48 kHz stereo
python scripts/video-check.py --voice ready.mp4 voice.mp4  less hum and hiss, only as far as they are there
python scripts/video-check.py film.mp4 --joins joins.jpg   the cut film; more than 24 cuts: joins-2.jpg and so on
python scripts/video-check.py film.mp4 --speech voice.wav --bed bed.wav   where the voice is less than 12 dB above everything else
python scripts/video-check.py --finish film.mp4 post.mp4   the file to post; upright: add --size 1080x1920
python scripts/video-check.py shot.mp4 new.mp4 --match best.mp4   gives a shot the light and colour of the best one
python scripts/video-check.py a.mp4 --spot 300,200,40,40 --at 2   red, green, blue of one grey thing
```

FIX is a fault. LOOK is a question: a night scene is meant to be dark. The recording itself is never changed, and the working copies press the sound no second time (stereo, 48 kHz); only the file to post does. No line does not mean good: the program knows the faults on its list and no others, so look at the pictures too. Then check `post.mp4` once more. Values marked *opinion* are starting points of ours, not measured truths.

## 1. Filming with an Android phone

In the order of how little an edit can do about it afterwards (the order is *opinion*):

1. **Microphone 20 to 30 cm from the mouth** [1], or a second phone lying close by. Nothing free takes echo out of a voice.
2. **Face a window or stand in the shade,** never with the sun behind the person [2].
3. **Wipe the lens.** Haze lies over every detail.
4. **Lock focus and exposure** before you start [2]: long press on the face in most camera apps. Otherwise the light pumps.
5. **HDR off:** Samsung: Advanced video options [3]; Pixel: Video settings [4], and no Video Boost, which records HDR. Forgotten? `--ready` repairs it.
6. **4K at 30 pictures a second,** Samsung's "Auto FPS" off [3]. In dim light the phone otherwise slows down by itself.
7. **The main lens at 1x;** walk closer instead of zooming.
8. **Lamps in Australia pulse 100 times a second:** in Pro Video shutter 1/50 or 1/100 [5], at 60 pictures a second only 1/100. Film ten seconds and look for moving bands; LED lamps differ.
9. Tripod or both hands. Three quiet seconds before and after each action, or there is nothing to cut on.
10. **20 seconds of the empty room's sound** at every place, and one clap in view if the sound is recorded apart.
11. Ask everybody who is seen or heard, on camera, also for advertising if it is an advert.

Menu names change with the model.

## 2. Picture

**Order:** even frame rate, HDR to normal, noise, shake, light, white balance, match the shots, look, size, sharpness. A look laid over an unbalanced shot lands in the wrong tones.

- **HDR read as normal video looks pale.** In our test a light grey of 192 came out at 162; `--ready` brought it back. Many recipes on the web use `npl=100` with `hable` and darken faces: white landed at 182 of 235, with ours at 202.
- **Labels are only labels.** A film without them is guessed at by each player. ffmpeg 9 writes only one of the three with `-colorspace bt709 -color_trc bt709 -color_primaries bt709`; the filter `setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709` as the last in the chain writes all. It converts nothing: HDR goes through `--ready` first.
- **Match the shots of one place.** Take the best shot as master, then `--match` lays the dark, middle and bright parts of red, green and blue on each other, each colour apart, and turns towards grey what was pressed to black, because its colour is lost. Look at the picture it saves: before, after, master. When the two shots show different things, name the parts that are alike with `--box` and `--box2`; one frame full of lawn is no colour cast. **One factor for each colour is not enough:** in our blind trial a crushed orange shot matched that way came out green.
- **To check by numbers,** `--spot` reads one grey or white thing (wall, shirt, paper) in both shots. It also saves a picture with the box drawn in: look whether it lies on the grey thing and not on a face.
- **Look along all four edges** of made or steadied clips: a black strip can creep in at the bottom.
- **Skin** has no right brightness: broadcast studies in one ITU report average it at 75% in one and about 54% in another [6]. Compare the same face across the shots, never push it to a number.
- **A jump at a cut** counts only inside one place: more than 10 steps of light or 3 of colour on the same thing (*opinion*). The program compares whole pictures and speaks up later, at 25 and 8. Between two places a jump is a scene change.
- **Shake:** only when it disturbs. In the clip's folder: `ffmpeg -i in.mp4 -vf vidstabdetect=result=t.trf -f null -`, then `ffmpeg -i in.mp4 -vf "vidstabtransform=input=t.trf:smoothing=10" -crf 14 -c:a copy out.mp4`. It zooms in: look at heads and edges. Walking and fast pans wobble afterwards, so leave those.
- **Clips that stutter:** 24 pictures a second blown up to 30 show every fourth one twice. In a clip of moving things, the program says "every 5. picture", and `-vf decimate=cycle=5` (the number the program names) takes out one of five and gives the real 24 back (`cycle=6` for 25 in 30). Do it before anything else is changed. Mixed recordings: take the rate of the one with the speech.
- **Noise:** start at `hqdn3d=1.5:1.5:3:3`, which does very little; up to its default 4:3:6:4.5, more only after looking at skin and hair in full size. Faces turn to wax quickly.
- **Flicker of the whole picture:** `deflicker=mode=pm:size=9`. Never above 17: with 21 and 25 our film turned black. Moving bands it cannot repair; film again.
- **Flashes:** the program counts them over the whole finished film as WCAG 2.2 (2.3.1) defines them, saturated red apart: 3 within one second is a LOOK, more a FIX. Slow them down or make them weaker. A camera that rushes past stripes can be counted too: look there. It measures in fields of 0.1 degree, so a pattern of 0.1 to 0.2 degree can come out too weak; it is no certified test.
- **Sharpness:** none. Phones and picture models have sharpened already. If a shot really is soft: `unsharp=5:5:0.4:5:5:0`, once, last.
- **No film grain** for social apps: the same test clip needed ten times the space with noise, and the app takes that from your picture.

## 3. Voice and sound

**Order:** clipping, clicks, rumble and hum, hiss, tone, harsh S, uneven volume, music, loudness last ([7]; the place of the harsh S is *opinion*). `--voice` does rumble, hum and hiss. In a test with a computer voice, planted hum and hiss made the recogniser mishear one of 96 words; after the repair it heard all 96. Without a pause of a fifth of a second it does nothing, because it cannot tell the room from the voice.

- **Everything else only if a listener complains.** Harsh S: `deesser=i=0.3` (0, its default, does nothing; from 0.4 people lisp). Uneven: `acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:knee=4`. Dull: `equalizer=f=3000:t=q:w=1:g=2` (*opinion*).
- **Echo, wind over words, a far microphone, heavy clipping:** say it again, closer. No free filter here saves that.
- **At every cut inside speech:** 5 ms fade out and in, so nothing clicks. `acrossfade` shortens the sound by its own length: twenty joins of 10 ms put the lips 0.2 s off, so use `afade` where a picture hangs on it.
- **A hole is louder than a noise.** Fill gaps with the empty room's sound, never with nothing, faded over 0.2 to 0.4 s.
- **Sound recorded apart:** find the clap in both (the highest peak), shift the good one by the difference, check lips again at the end of a long take.
- **Music 20 dB under the voice, 15 at the least; 10 when the film lives from its music** (*opinion*, on the careful side). People over 65 chose 13.5 to 15.3 in the middle, half of them between 10 and 21 [8]; lay listeners wanted 4 dB more than sound people [9]. Measure voice and music alone, set one fixed volume, join with `amix=inputs=2:normalize=0`: without that word both get quieter. The song from the app: turn it down there by ear.
- **Loudness:** -14 LUFS, peaks under -1. `--finish` uses one gain for the whole film. `loudnorm` in a single pass changes the volume all the time: pauses swell.

## 4. Joining shots

Studies disagree here more than teachers do, and of several only the summary could be read (see Sources). They tell what viewers noticed, not how to cut; the advice is ours.

- **A plain cut.** About 99% of the joins in popular films are plain cuts [10]. A dissolve means "later" or "elsewhere"; between two pictures of one speaker it shows two faces.
- **Let sound run across the cut.** Viewers of film clips overlooked many cuts, and mostly no longer without the sound [11]. So: the next place is heard 0.3 to 0.5 s before it is seen (J), or the speaker goes on over the next picture (L). The length is *opinion*. Never across a joke's last word.
- **Cut while something moves, and let the movement go on in the next shot.** Taking movement away after the cut made cuts easier to see [11]. How many pictures of overlap? One study liked about 3, one found less than one, one preferred a small gap. Start exact, move by one picture, look.
- **A cover shot starts within a second of the word it shows:** so did editors with 73% of theirs [12]. Show the proof, not wallpaper. Back to the face for the conclusion.
- **Hiding a jump in a talking head,** best first (*opinion*): a cover shot; another angle; the picture 15 to 20% closer, eyes at the same height (5% looks like a mistake); or leave the jump, at the end of a thought. No proof either way that jumps cost trust.
- **Direction:** who walks right keeps walking right; two people who talk look at each other. Breaking it did not make viewers like a film less, but it confused them [13].
- **Small faces and full pictures need longer** [14]. Text: words divided by 2.2 = seconds (*opinion*).
- **Show each moment once.** Two recordings of one action, or the same clip used twice, are noticed at once: both judges of our trial named a splash that came back.
- **Do not cut** while a hand proves something, while a face changes, or only because time has passed.
- "Fast cutting overloads people" is wrong as a rule: within one scene, faster cutting raised attention and memory [15]. Too much **new** at each cut is the problem.

**Look at `joins.jpg`:** left before, right after the cut. Same place? Then same light, same colour, clearly different size or angle, eyes where they were, movement going on.

## 5. Export

`--finish` is for a film whose sound is complete; one that gets its song in the app stays quieter (`--lufs -20`), and our upright shorts follow [their own check](../.claude/skills/shorts/SKILL.md). It writes H.264, yuv420p, both labels and range, a closed group of two seconds (YouTube would like half a second, Facebook two to five), AAC 384 kbit/s at 48 kHz, quick start, and no edit list, which YouTube and Instagram ask for. Frame rate as recorded. Size: upright always `--size 1080x1920`, also from 4K; what does not fit is cut off at the sides, so look at the edges. Wide: as recorded.

| | Size | Length | Know this |
| --- | --- | --- | --- |
| YouTube Shorts | 1080x1920 at most | 3 min | cover up to 2160x3840, on a computer |
| YouTube, wide | as recorded | 15 min, checked accounts 12 h | give an SRT file too |
| TikTok | 360 to 4096 px | depends on the account | 23 to 60 pictures a second |
| Instagram Reels | 1080x1920; at least 720 wide | 20 min; over 3 min it is not shown to new people | 25 Mbit/s at most; no foreign watermark; sent by a program: 300 MB, sound 128 kbit/s |
| Facebook Reels | 1080x1920 | app: no limit; other programs: 90 s | constant frame rate, 24 to 60 |

Read on 29 December 2026 on the platforms' own pages [16]; open them again before a client's film. Upload the best file once, never one downloaded from another app. Enlarging to 4K brings nothing upright.

**Captions:** burnt in for upright films, inside the free area ([edit-video, section 1](../.claude/skills/edit-video/SKILL.md)). Wide films and websites get an SRT file instead, or both kinds lie on top of each other: UTF-8 without BOM, comma before the milliseconds, speakers and important sounds named.

## 6. What this does not know

Tried with made-up faults, one computer voice and our own films. Blind trial on 29 December 2026: the same four faulty clips, edited by the same AI with this page and with the older speech guide. The judge of the still pictures clearly took the **older guide's film**, for colour and rhythm; Gemini, who saw them moving side by side, chose the left one both times although the sides were swapped, so it decided nothing. Ours also had more hum left in the voice. Both causes were repaired the same evening: with `--match` the same two shots came first of three in a second blind look at the colours alone, a little ahead of matching by hand. The whole film was not made again. **Not tried:** a real HDR recording from a phone, real skin, real shake, a real person's voice, an upload. `--ready` treats a phone's Dolby Vision (8.4) as plain HLG. Lamp flicker at 120 pictures a second is not found. The program cannot hear: whether a voice sounds under water, only an ear can say. The first real recording should correct this page.

## Sources

Opened on 29 December 2026; where only the summary could be read, it says so.

1 [Rode, lavalier](https://rode.com/en-au/about/news-info/how-to-use-a-lavalier-mic) · 2 [YouTube, filming](https://support.google.com/youtube/answer/12948118), [BFI](https://www.bfi.org.uk/commercial-partnerships-consultancy/bfi-enterprise-news-highlights/how-shoot-high-quality-smartphone-videos-5-easy-steps) · 3 [Samsung](https://www.samsung.com/us/support/answer/ANS10004601) · 4 [Pixel](https://support.google.com/pixelcamera/answer/7064897) · 5 [Samsung community, flicker](https://community.samsung.com/in/conversations/CamCyclopedia/Flicker/r2_13398084) · 6 [ITU-R BT.2408](https://www.itu.int/dms_pub/itu-r/opb/rep/R-REP-BT.2408-7-2023-PDF-E.pdf), also for the white of HDR · 7 [iZotope](https://www.izotope.com/en/learn/order-of-audio-repair-operations) · 8 [listeners over 65](https://arxiv.org/pdf/2006.14282) · 9 [22 listeners](https://cris.fau.de/publications/234640600) · 10 [Cutting and others](https://pmc.ncbi.nlm.nih.gov/articles/PMC3485803) · 11 [Smith and Martin-Portugues Santacreu](https://eprints.bbk.ac.uk/id/eprint/14904), summary · 12 [Huber and others](https://ar5iv.labs.arxiv.org/html/1902.11216) · 13 [Kachkovski and others](https://api.openalex.org/works/doi:10.1177/0093650219838959), summary · 14 [Cutting and Armstrong](https://api.openalex.org/works/doi:10.3758/s13414-015-1003-5), summary · 15 [Lang and others](https://api.openalex.org/works/doi:10.1207/s15506878jobem4401_7), summary · 16 [YouTube](https://support.google.com/youtube/answer/1722171), [Shorts](https://support.google.com/youtube/answer/15424877), [TikTok](https://developers.tiktok.com/doc/content-posting-api-media-requirements), [Instagram](https://www.facebook.com/help/instagram/1038071743007909), [Facebook](https://developers.facebook.com/docs/video-api/guides/reels-publishing). The rest of the overlap studies: doi 10.1037/a0034595, 10.1037/aca0000446, 10.2190/EM.27.1.aa, summaries.
