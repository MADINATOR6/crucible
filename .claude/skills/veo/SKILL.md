---
name: veo
description: Make AI video with Google Veo through Google Flow (and pictures with Nano Banana) on the user's Google AI Pro plan. Use for "make it with Veo", Flow, keyframe-to-video or 2D/animated shorts when Higgsfield is not used. Includes the Veo playbook; add lessons after every run.
---

# /veo (Google Flow on the Google AI Pro plan)

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Veo in Google Flow
- Type: video
- Makes: AI video clips on your Google AI Pro plan.
- Pick it when: You want AI video without paying per clip, up to about 8 seconds a shot.
- Not for: Many shots with one exact character, or ads (higgsfield).
- Cost: Flow credits from your Google plan, told to you first.

1. Claude: Write the brief and count the credits
2. You (approve): The credits, and each picture that goes into Flow: no private file, no face without that person's yes
3. Codex: Write the picture and shot prompts
4. Claude: Have the character sheets and start frames drawn by Gemini
5. Claude (credits): Draft each shot and redo only the failed ones
6. Codex: Trim, sound and subtitles
7. Antigravity: Give a second opinion on the cut
8. Claude: Review, deliver, add lessons

Google Flow is Google's web app for AI video; its models are Omni and Veo, its picture model is Nano Banana. Chosen by the user on 2026-12-01 for films without Higgsfield. Their own short films need no AI video: painted pictures moved by code, see [/shorts](../shorts/SKILL.md), 6B.

## Before the first clip

1. Not signed in yet? `node scripts/flow.mjs login` opens a plain Chrome with its own profile; the user signs in there once and closes it. The everyday Chrome profile cannot be scripted.
2. `node scripts/flow.mjs credits` prints the balance. A number means that the sign-in works. Every film gets a Flow project of its own: make it by hand at https://flow.google.com and copy its address (`https://flow.google.com/project/...`) for `--project`; the script cannot make one.
3. Price check: run `generate` without `--max-credits`. The cap is then 0, so any quote above 0, or one it cannot read, stops it before generating (exit 5). A quote of 0 (pictures) does not stop it: it generates at once. `--ref` files are uploaded before the quote is read, so check prices only with files the user has already allowed into Flow.
4. Tell the user the quote for the whole batch and wait for the yes.

**Prices** ([Google's page](https://support.google.com/flow/answer/16526234), read 2026-12-20): Omni 1.2 Flash 3 credits a second at 720p (24 for 8 s), 1 a second at 360p, double for seconds 11 to 15; Veo 3.1 Lite 10 a clip; pictures 0; upscale to 1080p free up to 10 s. The plan gives 1,000 a month and 50 a day. Prices and models change: Flow's own quote before each batch decides.

## The commands

- **Pictures:** `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\gemini-image.ps1 -Prompt <text> | -PromptFile <file> -Out media-out/<name>.jpg [-Reference <picture>...]` (one of the two, not both; say the shape in the prompt, such as "wide 16:9") draws through Antigravity (`agy`) on the plan. Exit 0 written, 2 usage, 3 no picture, 4 quota used up (about ten pictures on 26 December, then 4 h 43 min of pause). Then Flow by hand: Image, one output, 0 credits, one picture at a time (45 s; several sent quickly fail). A whole film's pictures: Dots ([shorts](../shorts/SKILL.md), 6B).
- **Video and pictures in Flow, without a window:** `node scripts/flow.mjs generate --project <url> --prompt-file <file> --kind image|video --aspect 9:16 [--model "Veo 3.1 - Lite"|"Omni 1.2 Flash"] [--start "<picture title in the project>"] [--end "<picture title>"] [--ingredient "<media title>"]... [--ref <file> --agree-upload-rights] --out media-out/veo/<project>/<dir> --max-credits <n> [--expect <1 to 4 outputs>] [--debug]`. It cannot set the length: look at what the panel is set to (see Lessons, the panel traps), because the quote depends on it.
  - It sets kind, shape, model and number in the prompt's own panel, refuses above the cap (exit 5), saves the 1K originals (when that fails another size or only the preview, still with exit 0: read its lines and check the size) and writes quote, balance and files to `flow-log.jsonl`.
  - `--start`, `--end` and `--ingredient` use media already in the project, by title. A picture from this PC goes in first by hand, under that title. `--ref` uploads a file as an ingredient; Flow's notice "Rights to use this image" is accepted only with `--agree-upload-rights`, which needs the user's OK for that file (else exit 6).
  - Flow looks different or a run fails: `probe --project <url>` lists the controls, `--debug` saves pictures of each step to `%TEMP%\flow-debug-*.png`.
- **Account risk:** scripting Flow may break Google's terms; the user accepted that on 2026-12-01. No stealth flags and no way round a CAPTCHA: a robot check stops the run (exit 3). No outside service that wants the user's Google sign-in, and never `--dangerously-skip-permissions` for `agy`.
- **By hand:** when the script fails, Claude drives https://flow.google.com or gemini.google.com in the user's signed-in Chrome, never types a password, and stops at the first click that fails. Never the free `GEMINI_API_KEY`, the old `gemini` CLI or `gemini-api` for making media (CLAUDE.md).

- **Flow project of the Bakunawa film:** https://flow.google.com/project/ce0173d6-db05-4794-93b0-881cec1839c1 (its Memory holds the style and folklore rules).

**Who:** Claude writes the brief, runs Flow, reviews and saves lessons here. Codex writes picture and shot prompts and does every local edit (HANDOFF.md, Media task, `media-edit`); its sandbox cannot reach Flow. Gemini watches reference videos first and gives a second opinion on the cut (`scripts/gemini-video.ps1`).

## Rules

1. **The user's credits.** State the expected credits in chat and go on only with the yes. Never top up or buy credits.
2. **Privacy.** Only the user's named references and our own pictures go into Flow. No faces of people who have not agreed, no private files (Higgsfield skill, rule 4).
3. **Save locally.** Every kept clip and picture goes into gitignored `media-out/veo/<project>/`, with a line in its `ledger.md`: file, model really used, mode, credits, prompt. Never commit media.
4. **No publishing** from Flow (sharing links, galleries) without a request for exactly that.
5. **On a refusal or quota stop,** report it and stop. Describe a look; never name a studio, film or artist (the Gemini app refuses it).

## Order of work

1. **References first.** One character sheet for each recurring character (front, side, back, face; flat grey, flat light), an empty place, prop sheets, all on one picture model so that the look does not drift.
2. **Keyframes.** One start picture per shot, made from the sheets. Claude checks them against the project's rules before any video.
3. **Video.** Start picture plus end picture when a shot must land on a pose; an ingredient alone keeps the look but misses the timed action. Times in the prompt (`0-2s: ...`), one camera move a shot, the style named in every prompt. Draft on the cheapest model, one output; make only failed shots again, with a plain correction.
4. **Judge spans, not clips.** Keep any clean second or more and trim in the edit. Plan 4 to 5 usable seconds for an 8 s clip.
5. **Sound.** Mute Veo's own sound when the project has narration or a sound design.
6. **Way out.** Still wrong after one retake: Codex moves the approved keyframe as cut-out layers in code, for no credits.

## Lessons (add after every project: what worked, cost, timings)

**Spending**

- The panel traps: it does not follow the Agent's defaults (it stood on 16:9 and two outputs), and switching from picture to video once put it on 15 s and two outputs, 120 credits. Set shape, length and number first, then read the quote.
- In the Agent: "Confirm before generating: Always", never "Always approve". End the first prompt with "Don't generate video yet.", correct the text storyboard (free), then stills, then video. Attach the character (`+` or `@Name`) before submitting, or Flow takes the "Me" avatar.
- Two new shots for a finished 11.5 s film (2026-12-20): 39 credits, no retake; blind judges gave the old film 5 and 4, the new one 8 and 7. What worked: judge the old film first and keep what is good; free start pictures, two at a time; the close-up made with the wide picture as reference; one clip from each.
- Some prompts stall silently and cost nothing (two timed out twice). Change the technique, do not try a third time.

**Prompts**

- Blocks that worked: `SETTING / CAMERA CONTINUITY / DELIVERY / DIALOGUE / IMPORTANT`; "Static camera. No zoom. No cuts."; always "Do not generate captions, subtitles, lower thirds, on-screen text or background music" (Omni burned in garbled captions without it).
- Omni 1.2 follows times: "at 1.7 seconds a lightning bolt strikes" came within 0.1 s.
- Say what should be there. "Shark-like" gave teeth in every open mouth, and "no teeth" did not remove them (4 of 4 retakes, 40 credits): draw the closed or beak-like mouth into the start and end pictures. "Moon" gave a crescent: say "full round moon".
- The words that describe the creature go only into shots about it; elsewhere they grew a serpent among the villagers. There, name what is seen instead.
- Dialogue: at most about 10 s (28 to 34 words) a clip. Text drawn on a still (a logo on a box) did not survive into the video.

**Longer than one clip**

- **Extend** (clip page, "What happens next?") continues a clip from its last picture with the same creature, light and camera. It works on Veo clips only and is greyed out on Omni; the user saw 10 s more for 10 credits (2026-12-02). It has no end picture, so drift adds up: only from a clean last picture, after reading the quote, never for a shot's main action or a change of camera.
- To go on from an Omni clip: Agent off, scrub to the last picture, Save Frame, load it as Start. End such clips with the subject still.
- Clips with a start and no end picture drift after 5 to 8 s (a village turned into bright lanterns and a cartoon moon).

**Voices and joins**

- Lock a voice on the character, or it changes between clips. One saved voice name returns the same recording for every line: save a new name for each scene. Sample dialogue ends at 120 to 128 letters.
- Every clip has its own sound and brightness; replace the sound and match the joins in the edit. Name clips differently before Scene builder joins them (equal names gave a duplicate).
- Flow clips are tagged smpte170m, films from code usually bt709. Convert every part (`scale=in_color_matrix=smpte170m:out_color_matrix=bt709`) or the cut shows.
- From close-up to wide without a cut: lay both on the same fixed object and pull back in code, in 1.75 s with a soft start and end (1.1 s read as a jump cut). Look at every picture of the join.

**Checking and files**

- Look at every picture for a second head: two rivets on a body read as a second serpent's eyes. Compare the framing with the shot list; a wide shot passed where a close-up was asked.
- Tiles in the grid are previews. The original (768x1376 at 9:16) comes from the clip page, "Download media"; 2K is only an upscale. Check "Visible watermarking" in the profile menu.
- Flow's picker does not find older media: upload the local copy with `--ref`.
- Files that Codex's sandbox writes may be unreadable for the user's Windows account; let Codex copy them, the copy is readable.

**Patterns:** three 2D ink and cut-paper shorts are described in [animate-2d/NOTES.md](../animate-2d/NOTES.md). For an ink-morph loop, make each beat one start and end picture and hide the joins in the splashes.

**Serpent/dragon motion reference** (the user's, 2026-12-02): the head steers in smooth arcs, every part of the body follows exactly the path of the head, the tail comes late and never whips, the movement never stops, fins stay swept back. Code does this best: [animate-2d/creature-motion.md](../animate-2d/creature-motion.md). In a Veo prompt: "every part of the body follows the exact path of the head like a ribbon through water".
