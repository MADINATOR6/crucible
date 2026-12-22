---
name: veo
description: Make AI video with Google Veo through Google Flow (and images with Nano Banana Pro) on the user's Google AI Pro plan, in the user's signed-in Chrome. Use for "make it with Veo", Flow, keyframe-to-video or 2D/animated shorts when Higgsfield is not used. Includes the Veo playbook; add lessons after every run.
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
4. Claude: Make the character sheets and start frames
5. Claude (credits): Draft each shot and redo only the failed ones
6. Codex: Trim, sound and subtitles
7. Antigravity: Give a second opinion on the cut
8. Claude: Review, deliver, add lessons

Added 2026-12-01 at the user's request ("Can we use Veo in the workflow? ... add it to the playbook/workflow"), first used on the Bakunawa 2D short (`projects/bakunawa/`), where the user took Higgsfield out of the picture.

## Headless scripts (user decision 2026-12-01: "automated and headless")

- **Images:** `scripts/gemini-image.ps1 -Prompt <text> | -PromptFile <f> -Out media-out/... [-Reference <img>...]` runs agy on the Pro plan and copies the image out of agy's conversation folder. Exit 0 written, 2 usage, 3 no image.
- **Flow (video and images), verified headless 2026-12-02:** `node scripts/flow.mjs login` once (plain Chrome on its own profile `%LOCALAPPDATA%\Crucible\flow-profile`; the user signs in there; the everyday Chrome profile cannot be scripted). Then:
  - `node scripts/flow.mjs credits` prints the balance.
  - `node scripts/flow.mjs generate --project <url> --prompt-file <f> --kind image|video --aspect 9:16 [--model "Veo 3.1 - Lite"|"Omni 1.2 Flash"] [--start "<project image title>"] [--end "<project image title>"] [--ingredient "<title of media already in the project>"]... [--ref <file> --agree-upload-rights] --out media-out/veo/<p>/<dir> --max-credits <n> [--expect <n>] [--debug]`.
  - It sets kind, aspect, model and output count in the prompt's settings panel (the project's agent defaults do NOT reach it), reads Flow's own quote "Generating will use N credits" and refuses to submit above the cap (exit 5; default cap 0, so a cap-0 run is a free price check). It then submits, waits for the new media, opens each one and takes "Download media → 1K Original size" (never the upscales), and logs quote, balance before/after and files to `flow-log.jsonl`.
  - `--ingredient` attaches project media with no upload. `--ref` uploads a local file; every upload shows Flow's "Rights to use this image" notice, which the script accepts only with `--agree-upload-rights` (the user's OK), otherwise exit 6.
  - `probe --project <url>` lists the page's controls when Flow's layout changes; `--debug` saves step screenshots to `%TEMP%\flow-debug-*.png`.
- **Account risk:** scripting Flow may break Google's terms; the user accepted that risk on 2026-12-01. No stealth flags or CAPTCHA workarounds: a robot check stops the run (exit 3).
- **Bakunawa project:** "Bakunawa vertical", https://flow.google.com/project/ce0173d6-db05-4794-93b0-881cec1839c1 (defaults 9:16, 1 output; image Nano Banana 2.1, video Omni 1.2 Flash; project Memory holds the style and folklore rules).

## Route and roles

- **Browser fallback.** Veo on the Pro plan runs only in the web apps: Google Flow (`labs.google/flow`) for video, the Gemini app (gemini.google.com) or Flow for Nano Banana Pro images. Claude drives them in the user's signed-in Chrome (Claude in Chrome tools). Never use the free `GEMINI_API_KEY`, the old `gemini` CLI or `gemini-api` for generation (CLAUDE.md). `agy` is for text, review and video analysis only.
- **Codex** writes the image and shot prompts and does every local edit (trims, audio, subtitles, encode; HANDOFF.md, Media task, `media-edit`). Its sandbox cannot reach the user's browser, so it never generates in Flow.
- **Gemini** (via `scripts/gemini-video.ps1`) watches reference videos first and gives a second-opinion review of the cut.
- **Claude** produces: brief, pastes Codex's prompts into Flow, downloads results, reviews, saves lessons here.

## Rules

1. **Quota, not money, but still the user's.** Flow credits come with Pro (third-party figures, 2026: 50 a day for every account plus 1,000 a month on Pro; Veo 3.1 Lite about 10 and Fast about 20 credits per clip up to 8 s; Quality about 100). Read the live balance and per-clip cost in Flow before a batch, state the expected credits in chat, and go ahead only on the user's yes. Never top up or buy credits.
2. **Models change.** One source says Veo 3.1 Fast retires on 5 Dec 2026. Use whatever Flow lists; record the model actually used in the project report.
3. **Privacy.** Only the user's named references and our own generated sheets go into Flow. No faces of people who have not agreed, no private files (same list as the Higgsfield skill, rule 4).
4. **Save locally.** Download every kept clip and image into gitignored `media-out/veo/<project>/` with a line in `media-out/veo/<project>/ledger.md`: file, model, mode, credits, prompt. Never commit media.
5. **No publishing** from Flow (sharing links, galleries) without an explicit request for that action.
6. **On a refusal or quota stop**, report it and stop. The Gemini app refused an image prompt that named a studio on the 3D Bakunawa run: name the look, never a studio or artist.

## Playbook (order of work)

1. **References first.** One character sheet per recurring character (front, side, back, face; flat grey, flat light), an empty location plate, prop sheets. Make them all on the same image model (Nano Banana Pro) so the look does not drift.
2. **Keyframes.** One start frame per shot, made from the sheets as references. Claude reviews them against the project's rules before any video.
3. **Video.** Flow "Frames to Video" from each keyframe (add an end frame when a shot must land on a pose), or "Ingredients to Video" with the sheets when there is no keyframe. Timed beats in the prompt (`0-2s: ...`), one camera move per shot, the style named in every prompt. Draft on the cheapest model; re-run only failed shots with a plain-English correction.
4. **Judge per span, not per clip.** Veo clips run up to 8 s; keep any clean span of 1 s or more and trim in the edit (same lesson as Higgsfield/Kling).
5. **Audio.** Veo adds its own sound; mute it in the edit when the project has narration and a sound design.
6. **Fallback.** A shot that will not stay on-model after one retake: Codex animates the approved keyframe as 2D cut-out layers in code (ffmpeg), at no quota cost.

## Lessons (add after every project: what worked, cost, timings)

- 2026-12-01, headless check: Google has no official Flow or Veo API on a Pro subscription (Gemini API Veo is billed per second; useapi.net is a third-party wrapper that needs the user's Google session, so not used). Headless images DO work through Antigravity on the Pro plan: `agy -p "<image prompt>" --mode accept-edits --print-timeout 0 --settings '{"permissions":{"allow":["command(cp)","command(copy)","command(Copy-Item)"]}}'` hands the job to agy's built-in image-generator subagent, which saves a JPEG in `%USERPROFILE%\.gemini\antigravity-cli\brain\<conversation>\` but finishes after print mode returns, so the caller copies the newest image out itself. Test image was on-style (paper-cut, backlit) but drew a crescent when "moon" was asked: say "full round moon". `--dangerously-skip-permissions` is refused by Claude Code's permission check; do not use it. Flow's newest video model on 2026-12-01: Gemini Omni 1.2 Flash; Veo 3.1 Fast/Quality retire in Flow on 2026-12-05 (third-party report).
- 2026-12-02, four Flow tutorials (Gemini notes in `media-out/flow-ref/`, checked against captions; UI and models from Oct–Nov 2026, so re-check live):
  - **Costs seen on screen:** Omni 1.1 Flash 15 credits per 10 s 720p clip (x1); Veo 3.1 Lite 10 per 8 s clip; Omni video-to-video edit of a 7 s upload 20. Text storyboards in the Agent cost 0. Accounts showed 50 daily credits. Outputs x2 doubles the cost silently: keep x1.
  - **Agent guardrails:** Agent settings → "Confirm before generating: Always", video default x1. Never pick "Always approve" / "Approve, do not ask again". Attach the character (`+` or `@Name`) before submitting, or Flow falls back to the "Me" avatar and burns the clip.
  - **Gate the spend:** end the first Agent prompt with "Don't generate video yet." → fix the text storyboard (free) → stills or a 2x3 storyboard grid → only then video. Text drawn on a still (a logo on a box) did not survive into the video: check every clip.
  - **Extend is Veo-only** (`Extend (Veo 3.1 - Lite)`, greyed out on Omni clips). To continue an Omni clip: turn Agent off (shows Start/End slots), scrub to the last frame, Save Frame, load it as Start. End every clip with the subject still and facing camera so the saved frame is a clean start.
  - **Prompt blocks that worked:** `SETTING / CAMERA CONTINUITY / DELIVERY / DIALOGUE / IMPORTANT`; "Static camera. No zoom. No cuts."; and always "Do not generate captions, subtitles, lower thirds, on-screen text or background music" (Omni burned in garbled captions without it). Dialogue at most ~10 s (about 28–34 words) per clip.
  - **Voices:** lock a voice on the Character ("Select a voice") or it may change between clips. Flow Voice bug: reusing one saved voice name returns the same cached recording for every line; save a new uniquely named voice per scene and per video (e.g. `Charon Water S1`). Sample dialogue is capped at 120–128 characters.
  - **Audio and seams:** each clip makes its own sound (one jumped into piano music on the cut), brightness can jump between chained clips, and age/look drifts from the portrait. Mute or replace clip audio and grade the joins in the edit, as rule 5 says.
  - **Scene builder:** rename clips first (identical names led to a duplicate), trim dead air at joins, the download arrow exports one file. Check the profile menu's "Visible watermarking" toggle.
  - **Tool Builder (Tools → + Create tool, free to create)** makes a custom Flow app that can own generation, timing to narration, mixing and stitching. One creator had Claude only paste the script, create voices and click Start once (7 scenes ≈ 1 min of video, 84–126 credits estimated, about 25 min). That run's guardrails are worth copying: never type credentials, stop on the first failed click (Flow's session expired mid-run with a 401), lock Start until inputs are valid, and never sign out before the download.
- 2026-12-02, headless Flow verified on the Bakunawa project (`scripts/flow.mjs`):
  - **Live quotes** in the settings panel: Nano Banana 2.1 images 0 credits; Omni 1.2 Flash video 24 credits per clip; Veo 3.1 Lite 10 per clip. Balance 1,050 = 1,000 monthly + 50 daily.
  - **The per-request settings panel wins** over Agent-settings defaults: it was still 16:9 x2 after the defaults were set to 9:16 x1, which gave 16:9 images with portrait content on blurred bars, and two outputs. Set aspect and count per request.
  - **Grid tiles are previews** (portrait 286x512, landscape 1376x768). Originals come from the detail page's "Download media": 1K original 768x1376 for 9:16; 2K is an upscale; 4K needs a plan upgrade.
  - **Review every frame for a second head:** one K1 take had two rivets on the body loop that read as a second serpent's eyes. A take with the wrong framing (wide instead of close-up) also passed the prompt; check framing against the shot list.
  - **Headless needs its own signed-in profile**; a fresh profile lands on `/about`. A false robot-check alarm came from hidden "protected by reCAPTCHA" text; only visible challenge text counts.
- 2026-12-02, first headless clip (V1, Veo 3.1 Lite, keyframe as an ingredient): quote 10 = spent 10; 720x1280, 7.9 s, with audio; about 4 minutes end to end. Style and puppet motion held well. The timed action did not: the jaws never closed and the moon only dimmed and came back. A tall crest behind the head can read as a second horn. With an ingredient (not a start/end frame), Veo Lite follows the look but not the beats; for action shots use start + end frames or a stronger model.
- 2026-12-02, three 2D ink-wash reference shorts (Gemini notes in `media-out/ref-2d/`, checked against 2 fps contact sheets and an ffmpeg duplicate-frame count). All three look smooth on 1s at 24–25 fps (a whole-clip estimate), so don't posterize to 12 fps for this look; do it only for a deliberate hand-drawn feel. Shared rules: 3 colours (paper, black ink, one red accent), no text, no camera moves, AI audio muted.
  - **Ink-morph loop** (cDjiv72Pm1E, 13 s, 9:16): drop → splash → hero silhouette in front of the sun (held about 2.5 s) → shadow grows into a dragon → glint → slash → red/black splatter → flock of birds → back to the drop. Every scene change is an ink morph, never a cut, and the last frame matches the first. In Flow, make each beat a start + end frame pair (`flow.mjs --start/--end`) and hide the seams inside splatter bursts. White glow only on the 3 peak frames (eyes, glint, slash core); add those in post. Sound is SFX only, each one timed to its visual hit, with silence before the climax.
  - **Cut-out parallax** (3oX3LJwJDSg, 15 s, 9:16): rigid layers on pure white (sun fixed, branch eases in then holds, mountains move left while the boat moves right, reflection = boat flipped at about 20% opacity). No AI video needed: generate the layers as stills, Multiply them over white, keyframe in the editor or with Codex/ffmpeg. Music instruments enter as new layers appear, standing in for cuts.
  - **Tracking flight** (6DkWj5mj6js, 8 s, 1:1; for a vertical short, compose new shots in 9:16 rather than cropping): the crow flaps in place near centre while red leaves stream past in 3 depth layers (big blurred ones in front) to sell speed. Ink ribbons trail from the tail and hide jitter. The background blooms from grey mist into an ink horizon with roots: an environment change without a cut. Beats: empty → burst of colour → clears to a heavy dark base.
- 2026-12-20, two new moving shots for a finished 11.5 s film, a storm in a bottle (notes in `media-out/veo/bottled-storm/`): 39 credits, no retake. Blind judges scored the old film 5 and 4, the new one 8 and 7.
  - **Official prices** (support.google.com/flow/answer/16526234, read that day): Omni 1.2 Flash 3 credits per second at 720p, 1 at 360p, double for seconds 11 to 15; Veo 3.1 Lite 10 per clip; upscale to 1080p free up to 10 s; pictures 0.
  - **Order that worked:** judge the old film first and keep what is good (sound, title, length); free start pictures, two at a time; the close-up made with the chosen wide picture as reference; then one clip from each start picture.
  - **Times in the prompt are followed** by Omni 1.2 ("at 1.7 seconds a lightning bolt strikes"): the flash came within 0.1 s, so the old thunder could stay where it was.
  - **Panel trap:** switching from picture to video put the panel on 15 s and x2 = 120 credits. Set length and count first, then read the quote.
  - **Colour:** Flow clips are tagged smpte170m, films from code usually bt709. Convert every part (`scale=in_color_matrix=smpte170m:out_color_matrix=bt709`) or the cut shows.
  - **Close-up into wide shot without a cut:** lay both on the same fixed object and pull back in code. Look at every frame of the join: the first versions showed picture corners and a second lighthouse.
  - **Give that move time:** 1.1 s read as a smear and a jump cut to a blind judge (6 of 10); 1.75 s with a soft start and end, made in code for 0 credits, scored 7, the only film of 92 that day whose first seconds held the judge.
  - **A second judging after the fixes pays:** it named the one fault left, and its remedy cost nothing.
- First full run: Bakunawa 2D (FOLK-7). Check on that run: Flow's live credit costs, whether "Ingredients" keep a 2D creature on-model, clip time per generation, download format and resolution.

### FOLK-9 lessons (2026-12-02, Bakunawa hybrid)
- Describing a creature as "shark-like" makes Veo 3.1 Lite draw rows of shark teeth in every open-mouth clip; "toothless, smooth paper gums, no teeth" in the prompt did not remove them (4 of 4 redos still toothed; 40 credits). Negatives do not steer Veo: design the mouth positively in the start/end keyframes (closed or beak-like mouth) or accept the trait.
- Global style text that names the creature (the "serpent" block) leaks it into shots that should not have it (V7 villagers grew a serpent and a moon). Include the creature block only in shots about it, and state "no creature, no moon" positively for others.
- Clips started from a frame and no end frame drift in style by 5-8 s (V8 turned into bright lanterns and a cartoon moon). Keep the clean span; plan 4-5 s usable per 8 s clip.
- Uploaded references land in the project before submission: snapshot "seen" media right before Start generation (fixed in flow.mjs) or the upload is saved as the output.
- Flow's picker search misses older media; upload the local copy (`--ref`) instead. Some prompts stall silently (E10, V10 timed out twice, no credits charged); switch technique rather than retry a third time.
- Codex's sandbox writes media your Windows account cannot read; have Codex copy the file (the copy inherits normal permissions) before sending it.

### Serpent/dragon motion reference (user, 2026-12-02; Gemini analysis `media-out/veo/bakunawa/refs/ref_yt_motion.md`)
The user wants long creatures to move like their references: head-led path-following ("ribbon" or follow-the-leader spine). The head steers along smooth arcs with no wobble; every segment travels the exact path the head drew, so bends stay pinned in space while the body streams through them; tail follows through late and never whips; motion never stops; coils pass over older coils (layered depth); fins stay swept back ~45-60 deg, fanning on outer bends and tucking on inner ones. Their second reference adds a gentle wave rolling head to tail while cruising. Code animation does this best: a spline path for the head plus a segment chain sampled along its trail. In Veo prompts say it positively ("every part of the body follows the exact path of the head like a ribbon through water"), never as negatives.
- 2026-12-02: Antigravity's image model has its own quota (HTTP 429 "ResourceExhausted", reset ~3.5 h) that ran out after ~15 images in a day; `gemini-image.ps1` now exits 4 at once with the reset time instead of waiting out its timeout. Budget images per day, and keep the Gemini app (gemini.google.com in the user's Chrome) as the fallback for stills.
- 2026-12-02 (user suggestion): Flow's **Extend** (clip detail page, "What happens next?", length adjustable: the user saw +10 s for 10 credits, as cheap per second as a Veo 3.1 Lite clip) continues a clip from its last frame with the same creature, light and camera. Use it to lengthen a clean clip past Veo's ~5 s clean span or to join two beats without a cut (e.g. bite -> blackout, spit -> dive). It has no end frame, so drift compounds: extend only from a clean, approved last frame, check the credit quote first, and keep start+end-frame clips for each shot's main action and for every change of camera.
