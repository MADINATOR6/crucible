---
name: shorts
description: Make your own upright short videos (YouTube Shorts, TikTok, Instagram and Facebook Reels) from one idea to a pack you post yourself - kind, opening, script, look, painted or code-drawn pictures, sound, checks, labels, and a plan for the first six. Use for "make a short", "a reel for my channel", "faceless video", "explainer video", "essay film" or "what should I post". Not for adverts (video-ad), recorded speech (edit-video) or clips cut to a song (beat-edit).
---

# /shorts (your own short videos)

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Your own shorts
- Type: video
- Makes: One upright film of about a minute, checked, with title, text, tags and a copy for your phone.
- Pick it when: You want something new for your own channel and have an idea, or only a topic.
- Not for: An advert (video-ad), recorded speech (edit-video), or clips cut to a song (beat-edit).
- Cost: Nothing beyond the plans you already have. You add the song and post it yourself.

1. You: Give one idea, as a sentence or a voice note
2. Any AI: Check the facts, pick the kind, write the script and make the first picture
3. You (approve): The script and the first picture
4. Any AI: Make the film and its sounds, then measure it
5. Another AI: Watch it like a stranger and name the worst faults
6. Any AI: Repair, two rounds at most, and pack the files for the phone
7. You: Listen once with headphones, add the song, set the AI label and post

No AI posts anything. Nobody can promise views. Sources and guesses: [NOTES.md](NOTES.md).

## 1. Pick the kind

| Kind | When | Who makes it | Effort |
| --- | --- | --- | --- |
| **Explainer without a face:** big words, one object, redrawn screen parts | A how, a why, a trick | Any AI, drawn by code (6A) | Small: start here |
| **Upgrade film:** one thing that gets better step by step, a line sweeps from look to look | How it is made, before and after, what a trade adds | Any AI, 3D in code (6D) | Medium |
| **Painted story film:** 9 to 11 painted shots that move | A small story, a funny why | One AI paints, one cloud session moves it (6B) | Large |
| **Essay film:** free archive footage plus scenes drawn by code | One big thought, 1 to 3 minutes | Any AI, your voice (6C) | Large, mostly rights work |
| **Talking to camera** | You know it and show your face | [edit-video](../edit-video/SKILL.md) | Small for you |
| **Cut to music** | You have good clips | [beat-edit](../beat-edit/SKILL.md) | Medium |
| **Advert** | Something is for sale | [video-ad](../video-ad/SKILL.md) | Medium |

AI video clips cost credits: only after a price and a yes ([veo](../veo/SKILL.md), [higgsfield](../higgsfield/SKILL.md)).

## 2. The first two seconds

**Worked:** a question of 4 to 7 words, on screen within 0.6 s, over a moving picture that raises it. "WHOSE TOES ARE THESE?" over dancing green toes that slip out of the picture.

**Swiped away:** AI viewers left our first eleven films at 0:05 to 0:45, half by 0:15. Reasons: a still or dark first picture, early silence, 3 to 5 seconds of nothing, a cryptic caption, a melted face.

## 3. Script by beats

Aim for 61 to 66 seconds, because TikTok pays only from one minute. If the idea is over at 0:30, stop there.

- Something new every 2.5 s; no standstill over 1.2 s. While somebody reads, the drawing stays quiet but alive (breath, steam), it does not wobble. A thing that changes beats a cut.
- At most 7 words at once, on screen for 0.3 s a word plus 1 s. One idea per film.
- The opening question stays open until after 0:46. The end leads into the first picture.
- Cuts on half seconds, for the song.

| Time | Beat | Fill in | Example: where does bread go stale fastest? |
| --- | --- | --- | --- |
| 0:00 | Question over movement | WHERE / WHY / WHOSE ...? | A slice bends, then snaps. "WHERE DOES BREAD GO STALE FASTEST?" |
| 0:02.5 | The players | the 2 or 3 choices | One slice each: counter, fridge, freezer. Doors shut |
| 0:10 | The obvious answer | what everybody would say | The counter slice grows spots. "THE COUNTER?" |
| 0:20 | First turn | why that is not it | "THAT IS MOULD. NOT STALE." |
| 0:24 | How it works | one object, changing inside | Into the crumb: loose starch threads line up and lock. "STIFF THREADS = STALE" |
| 0:40 | Second pull | a new force | A cold wind blows in, the threads lock faster. "COLD SPEEDS IT UP" |
| 0:46 | The answer | the surprise, seen | The fridge slice snaps. "THE FRIDGE." |
| 0:54 | Use it | what to do today | Freezer: "KEEP IT LONGER: FREEZE IT". Toaster: "HEAT SOFTENS IT AGAIN" |
| 1:00 | Loop | back to picture one | The warm slice bends in the same hand as at 0:00 |

**A "why" question** is answered by "How it works" itself. So show the works at 0:24 without the result (a ring is cut, it goes dark), follow another part until 0:46 (the iron that fell out), then show the result. If there are two causes, show the first one whole by 0:22 and let the second be the surprise.

Write the table first, a source you opened beside each fact, two for health.

## 4. The look: a style sheet

1. Send two or three reels you like (this and every picture given with `-Reference` goes to Google: nothing private, nobody who has not agreed): `scripts\gemini-video.ps1 -Source <film> -Out media-out/<name>.md`. It takes YouTube links and files on this PC, no other site. AIs misread films: open the seconds that matter.
   Run every `scripts\<name>.ps1` here from the repository folder as `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\<name>.ps1 ...`.
2. **Take pace, structure and kind of transition. Leave pictures, words, characters, footage: not ours.**
3. Write down: 3 colours and one accent, one bold typeface (give its file to `say(font=...)`, the built-in one is thin), colours that mean something (cold blue, blood red), surface, light, how things enter and leave, 3 sounds. Never name a studio, film, franchise or artist in a prompt.

Keep one signature (colour, letters, a sound), but tell each film a new way: a trial, a race.

**Sizes:** 1080 x 1920, 24 or 30 pictures a second. Words between x 120 and 888, y 288 and 1248; below y 840 keep small words left of x 780. No face in the bottom 20% or the right 12%.
**Two levels of text:** a headline of 2 or 3 short lines (one word in the accent colour), and, only with a voice, captions of 2 to 4 words. A drawing without a voice has names on its parts ("BLOOD VESSEL"), 40 to 48 px, with a line.

## 5. Start with the hardest

One folder per film in `media-out/`. Make the hardest and the first shot first, as small drafts. If they fail, change the idea.

## 6. Making it

### A. Explainer drawn by code

For words, objects, a thing cut open, screen parts, cut paper; not for people, they look stiff. No picture and no browser needed:

1. Copy [engine.py](engine.py), [check.py](check.py) and [sound.py](sound.py) into the film's folder. One small file per shot; `draw(t)` makes the picture from nothing. The top of engine.py shows a drawn shot: `ball`, `shade`, `say(a, 'WHY *GREEN?*', since=t)`.
2. **Choose things with volume and light:** glossy balls, jelly, skin, a block cut open, each with a shadow. Flat icons look cheap. How the first one was drawn, and what was slow: [NOTES.md](NOTES.md), "Drawn explainer".
3. One still per beat (`--still`; no word on top of the thing that moves), then movement, then sound, then the whole film as a draft (`--scale .34`, two minutes). Finished size once, at the end.

Weight, arcs, holds: [animate-2d](../animate-2d/SKILL.md), "Craft rules". A screen part becomes one large card, no invented results.

### B. Painted film

1. **Paper:** story, table of 9 to 11 shots of 4 to 8 s, look lines that open every prompt, facts with sources.
2. **Pictures, 14 to 16:** first a sheet of the characters, then a start picture per shot: `scripts\gemini-image.ps1 -PromptFile media-out/<film>/p.txt -Reference media-out/<film>/sheet.jpg -Out media-out/<film>/start/s01.jpg`. That is for single ones and repairs: after about ten it pauses for hours. A whole film's pictures go to Dots (80 in under two hours, free), one test picture first.
3. **Poses:** "Redraw exactly this picture: same framing, same light. The only change: the hand is open." Also an empty background and loose parts on flat green. Count fingers.
4. **Movement:** the same programs, one small file per shot. The engine bends, swells, swaps poses, slides cut-outs, adds light, mist and words. It cannot make somebody walk, turn round or handle small things.
5. **Cloud:** one session per film, picture only, with `pip install torch numpy pillow` and its own font. It cannot hear, so its order says so. The PC makes the sheets, and later the sound from the same event times (section 7).

### Both: commands

`python engine.py s01 --sheet` is the quick look, without `--sheet` the finished shot; `engine.py test` proves it works. Needs `ffmpeg` and `ffprobe`. On this PC `python` is `"$HOME/.local/share/PaulieVoice/qwen-venv/Scripts/python.exe" -B` (in PowerShell with `& ` before it).

Rules that came from mistakes:
- Pose changes take 2 to 4 pictures; look at each. In a hold somebody breathes or blinks. No picture stays over 7 s.
- Every effect has a visible cause. Nothing jumps from place to place. One shot leads into the next: a zoom into the part, or the same thing at the same spot.
- Cut-outs: clean edges at full size, no green rim, a shadow. No dark opening.

### C. Essay film

- **Copy:** one metaphor that opens and pays off. Slow, fast, slow. After the peak up to two seconds of black silence, once (the only FIX you may leave). One colour grade. The other opinion too. Small print on uncertain numbers.
- **End card:** what is real and whose, what is code or synthetic.
- **Rights, clip by clip,** in a list with link and licence. NASA footage is mostly free, but not its logo or third-party parts, and never as if NASA endorsed you. Internet Archive: read each item's rights. Broadcast clips of real people are not free by themselves. No proof, no clip.

### D. Upgrade film

One object, one way, one camera, 3 to 7 looks; the finished one comes first. Pattern, the words that get a good picture out of an AI, and the program: [upgrade.md](upgrade.md). It joins its shots itself.

### Joining

`list.txt` holds one line per shot: `file 'out/s01.mp4'` (drafts: `out/s01-draft.mp4`). Then, in that folder:
`ffmpeg -f concat -i list.txt -i sound.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart film.mp4`
All shots, one picture a second, 66 s on each sheet: `ffmpeg -i film.mp4 -vf "fps=1,scale=180:-1,tile=11x6" all-%02d.jpg`

Own recordings, light that jumps between shots, a voice with hum: [Video quality](../../../Reference/Video%20quality.md).

## 7. Sound without ears

- **Voice:** your own, recorded on the phone in a quiet room; otherwise none, only words on screen. Blind listeners recognised our computer voices, and no Microsoft page allows commercial use of the free Edge voices.
- Claude cannot hear. Gemini can, but not to the exact second: `check.py` measures that.
- **Real recordings beat calculated sounds:** soft tones are heard as a voice, several notes in a row as music, an echo as another thing, so take short, dry sounds without pitch. A figure that sings stays silent. Listen again inside the whole film. Record with the phone, or note the licence of a free recording. Nobody can? [sound.py](sound.py) calculates small ones (thud, pop, gulp, bell) at the seconds you list.
- For each important sound put 5 to 8 versions under the same 4 seconds, labelled "SOUND 1, 2, ...". Ask Gemini what each sounds like, then best and worst.
- One well-placed sound beats five. No hiss, and no dead silence: a quiet sound with a cause (a pulse, a clock) on every second.
- **The song is yours.** From the app's own library, exactly 120 beats a minute, first beat at 0:00. Will the film go out without a song? Then make the sounds louder, -16 to -12 LUFS (`check.py --voice` measures that), over the quiet sound of the place.

## 8. Check before anybody sees it

1. `python check.py film.mp4`, in the film's folder (small draft `--draft`, voice `--voice`, other lengths `--length 20 35`). Repair every FIX; open every LOOK and decide.
2. Phone size, sound off: is the story clear, is every line read before it goes, does each shape say what it is?
3. **A stranger's look** by an AI that did not make it. It goes to Google: nothing private, only with the yes of you and everybody seen or heard. `scripts\gemini-video.ps1 -Source media-out/<film>/film.mp4 -Out media-out/<film>/look.md -Question "..."` with this:

> Watch this short twice, with sound, like a stranger who meets it in a feed. It has no music on purpose. Answer short, with timestamps. 1) Tell the story in three sentences. 2) The second where you would swipe away and why, or: I stay. 3) Picture faults a viewer would really notice. 4) Sounds that do not fit, come early or late, sound like a human voice, or are unpleasant. 5) Any statement that seems wrong. 6) Does the last picture run into the first? 7) Last line: SEND IT or REPAIR FIRST, then the one most important thing.

If answer 1 is not your story, repair the script. Repair only faults you can confirm, two rounds at most.

## 9. Pay, labels, rights (read 26 and 29 December 2026)

- [Instagram](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram): original is "work that you wholly created or reflects your unique perspective". Accounts that mostly post other work are not recommended; borders, subtitles or a credit do not help.
- [Facebook](https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/): the same; captions or speed changes are not enough.
- Meta ranks down posts that ask for votes, shares or comments.
- YouTube pays nothing for [unoriginal templates or an AI posing as a health expert](https://support.google.com/youtube/answer/1311392?hl=en). A Short over one minute with an active copyright claim is [blocked](https://support.google.com/youtube/answer/15424877).
- [TikTok, US terms](https://www.tiktok.com/legal/page/global/creator-rewards-program-us/en): one minute, 10,000 followers, 100,000 views in 30 days. Check your country.

**AI label:** yes on every platform for anything that looks or sounds real. Painted, cartoon or cut paper: not needed on YouTube and Meta ([links](NOTES.md)); on TikTok check in the app. When unsure, switch it on. Health topics: somebody with current training watches first.

## 10. The pack for the user

One folder:
- `film-phone.mp4`: `ffmpeg -i film.mp4 -vf scale=720:1280 -c:v libx264 -crf 22 -c:a aac -b:a 160k -movflags +faststart film-phone.mp4`. Post `film.mp4`.
- `film-silent.mp4` (`ffmpeg -i film.mp4 -map 0:v -c copy film-silent.mp4`) and `sound.wav`.
- The seconds of the turns and the answer, for the song. Title (the question), first line, 3 to 5 honest sentences with what the film simplifies, 3 or 4 tags, the AI label per platform.

**A week later, three numbers:** how many stayed, how much they watched on average, how many shared or followed. Many swipe: change only the first two seconds. They leave in the middle: move a turn before that second. They watch but do not share: another topic.

## 11. The first six

One idea a week, one change per film.
 An everyday why as explainer; the same kind with another opening; something from a hobby, in your own voice; a painted story film; the best topic so far, told in a new way; whatever the three numbers favour.

After six, keep the kind where most people stayed, drop the worst. If nothing happens, change topic and opening, not effects. Lessons: NOTES.md.
