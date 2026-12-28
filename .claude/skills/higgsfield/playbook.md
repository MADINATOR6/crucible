# Higgsfield playbook

Read this before a job with several shots, an advert or a returning character. Model names, tool names and prices change every few weeks: ask `models_explore` and quote with `estimate_image_cost`, `estimate_video_cost` or `estimate_audio_cost`; the numbers here only show what was once paid.

**Tool names, looked up on 29 December 2026.** Older notes and tutorials use names that are gone: `manage_reference_elements` is now `elements_create`, `get_workflow_instructions` is `get_preset_instructions` with `/<name>`, and `get_cost: true` is no longer accepted in a generate call.

Bookkeeping (no network, spends nothing): `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\higgsfield.ps1 new|element|log|summary -Project <name>`, below written `higgsfield.ps1`. Its files lie in gitignored `media-out/higgsfield/<project>/`.

## 1. Settings intake (ask once, then reuse)

Before the first generation of a project, ask ONE question covering: image model, video model, aspect ratio, resolution, duration, quality. Then `higgsfield.ps1 new -Project <name> -Image .. -Video .. -Aspect .. -Resolution ..` and reuse those silently for every later call in the project. Override only when the user says so.

Defaults when the user has no preference: `auto` for picture and video model (Higgsfield's own choice), 16:9 (9:16 for a phone), 8 s per clip, 1080p for finals. The first draft of any video is 480p or the lowest there is.

## 2. Order of work (each step feeds the next)

1. **Story first.** Give the characters, ask for 4 story ideas, user picks one. List every character, location and prop the story needs: each one needs a reference before any video.
2. **Hero image.** Full body, whole silhouette visible, clear lighting. This is the one image worth running 2-3 times; everything downstream builds on it.
3. **Angles (optional).** The Higgsfield app *Angles 2.0* turns one finished image into the same scene from 12 camera positions with no prompt. It sometimes returns a glitched frame: run it twice and swap in the good one. Find it with `apps_search`.
4. **Reference sheets**, then **elements** (section 3).
5. **Video shots** with elements bound (section 4). Draft at low resolution, fix only what failed.
6. **Upscale last**, once the take is final (section 5).
7. Assemble with [edit-video](../edit-video/SKILL.md) or [beat-edit](../beat-edit/SKILL.md): cut dead frames, add music and captions there, not in the generator.

## 3. Reference sheets and elements (consistency)

- **Character:** three panels in one image: full body front, full body back, face close-up. Plain grey background, flat studio lighting. Dramatic light gets baked into every later shot, so never build a reference in it.
- **Prop or product:** plain background, soft light, nothing else in frame. Keep any label or wordmark big and simple (text is where image models fail). That is for an invented thing: a real, sold product is never redrawn as an element (section 8).
- **Location:** generate it EMPTY, no people. A person in the reference competes with the character element and the wrong one shows up.
- **Same image model for the hero and every reference.** A reference built on one model reads differently on another and consistency drifts.
- Save each as an element (`elements_create`; category `character`, `environment` or `prop`), then register it: `higgsfield.ps1 element -Project p -Name runner -Category character -Id <uuid>`, which prints the placeholder.
- Tool-call rules: put `<<<ELEMENT-UUID>>>` inside `params.prompt`. `@name` does not work in tool calls, and element ids must not go in `medias`. Only elements with status `completed` are usable. `kling3_0` ignores elements unless a `start_image` is also supplied; otherwise pick another video model.
- Reuse beats rebuilding: the same prop element can drive a cinematic scene and a product ad.

## 4. Video prompting

- One dense paragraph per shot: scene and mood, camera angle, lighting, atmosphere, then technical camera language at the end. Claude should write this from plain-English intent; the user does not write prompts.
- Name the lens as a field of view in degrees per shot (for example 8 degrees for a very long lens, 84 degrees handheld at the shoulder) rather than "cinematic wide shot". A number is something the model can act on.
- Multi-shot in one generation works: bind all elements as references, name 3-4 shots, leave the start frame EMPTY. A start frame locks the opening composition to that image.
- Spoken dialogue goes in word for word, in quotes. Paraphrase causes drift and ad-libs.
- Describe sound too, and check audio sync in the draft (a wrong beat before the action is a common defect).
- Fix by regenerating ONLY the failed shot with a plain-English correction ("it looks like it runs on a treadmill"). Never regenerate a whole multi-clip set for one bad clip.
- Batch size multiplies credits (1 image 6.5, 2 images 13 in one tutorial). Prefer `count: 1` for drafts.
- **Draft mode** (`draft: true` on Seedance 2.5): a cheap 480p version, then that exact shot in full quality. Elsewhere: the lowest resolution at `count: 1`.
- Which model: `auto`, unless `models_explore` (`list`) names another one for this purpose. Our own takes: Kling 3.0 pro was the cheap, steady one from a real photo; Seedance 2.5 followed timed beats, at four times the price and more (section 9).

### 4b. Blender previz for exact camera moves (from Kyle Skelly, "Claude + Blender + Seedance 2.5", 2026-09-05)

Use when a shot needs a precise camera path or composition (scroll-driven website videos, product explodes, orbit-then-pull-back). Text-only prompting guesses the pacing; a grey-box scene fixes it.

1. **Block the scene in Blender, free and local.** Low-poly shapes only, no textures. Ask for duration, camera path and object positions in plain English (for example "camera exits the window, then drops onto the skyline, 10 s"). Claude builds it through the `Blender` MCP (`execute_blender_code`) or a script (/blender).
2. **Check the camera** on the timeline keyframes; fix path and timing in Blender, not in the prompt.
3. **Render a clean playblast** (View > Render Playblast, MP4, same aspect as the final, 24 fps, `render_viewport_to_path` via the MCP). Clean means: simple primitives or one coarse model, flat grey, no camera path lines, gizmos, grids, axes or text overlays. Overlays confuse the model, and any text in a reference video can come back as subtitles.
4. **Claude analyzes the playblast** (`video_watch`, local file) and writes the prompt: one-sentence summary, then a timeline in whole seconds (`0-3s: ...`, `[3s-7s]: ...`; timing granularity is 1 s), each beat with shot, camera move, action and sound. Positive phrasing ("the camera holds steady"), not "no shaking". Negatives only for audio and captions ("no subtitles", "no BGM").
5. **Bind each reference by number and role in the prompt text.** Names inside an image do not count. Examples from the official guide: "Refer to the camera movement and motion in Video 1", "the knight in Image 1", "Refer to Image 2 for lighting". Say which parts of the playblast to follow (camera, motion, timing) and that its grey shapes are stand-ins for the subject in the image.
6. **Generate in Higgsfield** (`seedance_2_5`, `mode: omni_reference`; `models_explore` with `get` confirms roles `video_references`, `image_references`, `start_image`, `end_image`): the playblast goes in as a video reference, the real subject or product as image references, optionally a `start_image` to pin the opening composition. Upload only what the task file names (`media_upload`). Limits: up to 30 images, 10 videos and 10 audio clips, 4-30 s per clip. Draft first (`draft: true`, 480p), then finalize with `draft_job_id` within seven days (CLI: `--draft true` for the draft, `--draft_job_id <job>` for the final; the two are mutually exclusive, checked with `higgsfield model get seedance_2_5`). `bitrate_mode: high` only on finals, and only if the quote shows a small extra cost.
7. **Long moves:** one take up to 30 s works; beyond that chain `mode: video_extension` from the approved clip instead of regenerating. Prompts that mix many references and edits in one pass are unstable; split them into steps.
8. **Check against the playblast, not just the brief.** Compare start, middle and end frames side by side: camera direction and travel, subject placement, foreground order, then face and layout drift. Fix by regenerating only the failed shot with a plain-English correction, or edit the blockout when the camera itself was wrong.
9. **Known pitfalls** (official Seedance 2.5 guide): non-standard JPEG references (asymmetric chroma subsampling) return HTTP 400, so re-save as PNG or standard JPEG; high-resolution references can print fingerprint-like texture on grass and foliage; with several characters the wrong reference can be mapped, so number them and repeat each one's fixed traits per beat; "no BGM" is not always honoured; water and echo wording can add audio artefacts; edited output can run about 0.33 s short. Product explodes will not be internally accurate: improve the reference and prompt, not the reroll count.
10. **Brief and review hooks.** In a media task brief, list the playblast under References (`Previz: media-out/higgsfield/<p>/previz/<name>.mp4, camera and timing`) and write the numbered binding into the Prompt. `video-expert` runs the step 8 comparison in review. Treat the blockout as locked once approved; Codex does not rebuild it.

Cost: Blender and the analysis are free; only the Higgsfield draft and final spend credits, so the usual quote, approval and cap rules apply. Keep all intermediate files under gitignored `media-out/higgsfield/<project>/previz/`.

## 5. Finishing

- `upscale_video` last, after the cut is final: upscaling a take that gets cut wastes credits and about 14 minutes per 20 s (Topaz to 4K). Providers: `topaz` (resolution 1080p/2160p, aspect) or `bytedance` (needs source width and height; presets common/aigc/short_series/ugc/old_film). The tutorial's Topaz preset "Rhea" for skin and fabric detail is a web-UI setting that the MCP tool does not expose; tell the user if they want it.
- Most video models cap at 1080p; 4K is always a separate upscale pass.

## 6. Other things Higgsfield can do

Load the workflow first with `get_preset_instructions` and `/<name>`; loading spends nothing, and browsing never allows running. Untested here unless a note below says so. `create_project` only when the user asks for a project.

| Need | Load or use |
| --- | --- |
| Product or shop advert, several versions | `/ads-studio` (own quote and own yes: [SKILL.md](SKILL.md), rule 1); a creator-style clip: `/ugc-video` |
| New versions of an advert that works | `/ad-multiplier` (one 4-30 s video), `reframe` for 9:16 |
| One character from all sides | `/character-sheet` |
| Change an existing video, keep the rest | Genjutsu in `generate_video`: `hf_mult_motion_control` copies a movement, `hf_mult_replace_object` swaps an object. With a retouched photo and our own render as the movement it invented nothing |
| Motion graphics from supplied footage | `/katana` |
| Product photos, thumbnails, logos | `/product-photoshoot`, `/thumbnail-generation`, `/brand-asset-creation` |
| Join clips, music, captions | `/video-montage`; free on this PC: [edit-video](../edit-video/SKILL.md) |
| Voice-over, sound effects, another language | `generate_audio`, `/sfx`, `/dubbing` |
| Narrated video without a face | `/faceless-video`, only when asked for; the user's own way is [/shorts](../shorts/SKILL.md) |

## 7. Plan in Claude, not in Higgsfield's own chat

Higgsfield's assistant spends credits on every message. Story, prompts and planning happen in Claude; only generation calls go to Higgsfield.

## 8. Real places and products: enhance, never invent

Applies whenever the media shows a real place, property, product or business that a customer could book, buy or visit (listings, menus, ads, before/after).

- **Allowed:** upscaling, sharpening, denoising, exposure, white balance, colour, straightening, and removing temporary clutter that isn't part of what is sold (a bin, a car, a stray towel).
- **Never:** add, remove or resize features or amenities; hide damage, wear or flaws; change views, sky or surroundings in a way a guest would see differently; put food, people or stock on display that isn't really there.
- **A real product:** another clean table or background is allowed; label, logo, shape, colour and what it does are not touched, and no camera circles the label (image models rewrite small print). Make all photos equal in light and white first.
- **No invented footage.** Do not generate walkthroughs, flyovers or camera moves through spaces that no source photo or video shows. Image-to-video is fine for motion inside one frame's space (a slow push-in on a single real photo), but not for joining photos into a tour.
- **Check against the source.** Before delivery, compare every output side by side with its source and record any change beyond the allowed list in the report. If the brief asks for something on the never list, stop and report; do not soften it into a smaller invention.
- Why: Airbnb may require hosts to remove AI content that edits flaws, hides damage, adds amenities or otherwise materially misrepresents a listing (Airbnb statement to CBC, 2026), and misleading images can breach consumer law (in Australia, Australian Consumer Law s18; have a lawyer confirm how it applies to a contractor). This rule applies on top of the privacy rules, never instead of them.

## 9. Measured on our account

**Prices once paid, in credits** (24 October to 23 November 2026; quote again): picture 0.5 (low quality) to 2.75 (high, 2k); Seedance 2.0 fast 480p 4 s: 4; Seedance 2.5 for 5 s 9:16 with sound: draft 15, 720p 35, 1080p 80; Kling 3.0 pro 1080p without sound: 7 for 4 s, 8.75 for 5 s. Quotes matched the charges exactly.

**Calls**

- Seedance 2.0 with an element in the prompt and no start frame kept hat, coat, beard and lantern. `fast` stops at 720p, 1080p needs `std`.
- Seedance 2.5: `mode: omni_reference`, a frame as `start_image` and timed beats (`0-2s: ...`) hit every beat. `generate_audio` is on by default. A draft becomes the final with `draft_job_id` within seven days, at the 1080p price.
- Higgsfield may answer with a preset suggestion instead of a job: send again with `declined_preset_id` when it does not fit the brief.
- Upload: the PUT needs the headers `Content-Type` and `If-None-Match: *`, then `media_confirm`. A former job id works as an input without a new upload.
- **A timeout is not a failure:** `--wait` can end on a job that still finishes and charges. Look it up (`higgsfield generate get <id>`) before sending again.
- "Free models" (`unlim: true` in `models_explore`) counts only when `unlim.available` is true; on our plan it read `false`, so promise nothing free before you have looked. Free Genjutsu runs were on the website only, 720p; the button must say "Free" before it is pressed, because a change of quality switches that off.

**The command line, for Codex media tasks**

- Quote: `higgsfield generate cost <model> <flags>` makes no job but uploads local files given to it, so quote with ids. Balance: `higgsfield account status`; history: `higgsfield account transactions`.
- Generate: `higgsfield generate create <model> --prompt "..." [--start-image|--image <path-or-id>] [--param value]... --wait --json`; the names come from `higgsfield model get <model> --json`.
- `workspace-write` cannot read the CLI's sign-in ("Access is denied"): ask for `codex-full-access` together with the paid-action approval. Codex finds no ffmpeg on its own (HANDOFF.md, Media task step 5).
- Open the brief with "do this now", and pass `-Model` and `-Effort` together.

**What the models do**

- **Big actions land, small lead-ins are skipped.** The sneeze and the burst of popcorn came, "sniffs the kernel" did not. Give a lead-in its own clear movement and time, or start from that pose.
- **Say where things go:** "pops into popcorn" filled the pan; "shoots up out of the pan and scatters across the counter" sent it flying.
- **They invent at the edges:** people in mirrors, a new doorway, new pictures on a TV, a ceiling lamp. "No people appear" and a second take did not stop it. Crop up to 15% in the edit first; it is free. A forward glide on a real photo invented nothing, a sideways track invented a door as soon as it left the photo.
- **Judge the usable middle, not the whole take.** Two takes "failed" whole; their middles (1.5 and 1.15 s) were the best shots of the film. Write pass rules for a part ("usable span of at least 1 s") that a good take can reach.
- Towards the lens a car looks real for about 0.8 of the clip, then its front deforms: cut before that.
- For a rendered source, the measure is the render's own look; say so in the brief.
- **A pilot must not end the task:** "stop if a pilot fails" used up both dispatches. Claude reviews the pilot and gives the go-ahead in a new task.
- Check that sound and picture meet with ffmpeg `astats` for each half second, before sound goes anywhere.

## 10. Films of rooms and homes from photos

Section 8 comes first: no virtual furniture and no AI people either. For a home on the market also [Property pages](../../../Reference/Property%20pages.md).

- **Look at the photos before any credits:** even light, high resolution, no screenshots, text, watermarks or contact details. Bad photos cause most failures.
- **Order them as a walk:** outside, entrance, living, kitchen, bedroom, garden, and finish outside.
- **Moves:** straight push, sideways, up or down, round; small and steady. Not "drone" and not "slow luxurious". Prompt = the move plus "preserve the exact architecture, layout, furniture, materials, colours, windows and lighting; straight lines; no objects appear, disappear, move or change shape". One photo a clip, 3-5 s; check doors, windows and furniture in every take.
- **Cut hard, in motion:** clips slow down at the end, so cut before that. Dissolves make walls appear and vanish. Music with cuts on the beat; place and request at the end.
- **For no credits:** pans and zooms over the real photos, in ffmpeg or, with real depth, in Blender (a depth map from `depth-anything-v2-small`, the unlit photo on a displaced grid, camera travel 0.08 to 0.14). Exact lettering, no shaking, nothing invented. A 2:1 photo stands whole over a blurred copy of itself; a 9:16 crop cuts the subject.
- **Small photos:** Swin2SR x4 took 7 to 11 minutes a picture here: keep the result. Upscaling shows hidden people: look at mirrors and far edges at 1:1 before any upload, and again afterwards.
- **Mixed photos:** correct light and white of each shot first, then one grade over all. Very dark photos stay very dark.
- **Kling gives 24 pictures a second;** plain conversion to 30 looks unsteady. Keep 24, or `minterpolate`. Steady each raw take before cropping (vidstab, smoothing about 30).
- **Text on a branded floor or wall is not readable:** show the place first, then dim the picture to about 30% and centre the text.
- **Files:** heavy grain made 90 MB of 23 s; `noise=alls=3`, crf 20 and `-maxrate 12M` made 10 MB with no loss to see. ffmpeg on this PC needs `fontfile` in every `drawtext` and `-/filter_complex <file>` in place of `-filter_complex_script`.

## Sources

Tutorials (YouTube ids; most are paid to praise Higgsfield): `Lj-PpzAlqek`, `dJSJMt4ESEU`, `3W1VhiKLNp4`, `ssviusnvaec`; rooms: `ReASV_e1mwc`, `eQq1bKAcJV8`, `y31BN4FEdwc`, `OKwlVvXcbK8`; section 4b: `mvfo3pUiCCA` and the Seedance 2.5 guide (docs.byteplus.com/en/docs/ModelArk/2607689). Section 8: `vOBKA8n15vg`, whose AI walkthroughs of rental homes it rules out, and [Airbnb's statement](https://www.cbc.ca/radio/costofliving/artificial-intelligence-airbnb-photos-9.7371277). Everything else: our own jobs, 24 October to 23 November 2026.
