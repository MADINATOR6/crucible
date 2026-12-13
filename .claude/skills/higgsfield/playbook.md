# Higgsfield playbook

Distilled from four public tutorials (Roboverse x2, Metics Media, Zinho Automates; see "Sources"). The tool-routing table in section 6 is where the Zinho video's feature tour landed. Model names and credit prices change weekly: confirm with `models_explore` and `get_cost:true`, never trust the numbers here. Affiliate links and paid "bonus packs" in those videos are ignored.

Bookkeeping helper (no network, spends nothing): `scripts/higgsfield.ps1 new|element|log|summary -Project <name>`. State lives in gitignored `media-out/higgsfield/<project>/`.

## 1. Settings intake (ask once, then reuse)

Before the first generation of a project, ask ONE question covering: image model, video model, aspect ratio, resolution, duration, quality. Then `higgsfield.ps1 new -Project <name> -Image .. -Video .. -Aspect .. -Resolution ..` and reuse those silently for every later call in the project. Override only when the user says so.

Defaults when the user has no preference: image `gpt_image_2` (high quality), video a Seedance model, 16:9, 1080p for finals, 8 s per clip. Use 480p or the lowest resolution for the first draft of any video.

## 2. Order of work (each step feeds the next)

1. **Story first.** Give the characters, ask for 4 story ideas, user picks one. List every character, location and prop the story needs: each one needs a reference before any video.
2. **Hero image.** Full body, whole silhouette visible, clear lighting. This is the one image worth running 2-3 times; everything downstream builds on it.
3. **Angles (optional).** The Higgsfield app *Angles 2.0* turns one finished image into the same scene from 12 camera positions with no prompt (observed ~2.4 credits per run). It sometimes returns a glitched frame: run it twice and swap in the good one. Find it with `apps_search`.
4. **Reference sheets**, then **elements** (section 3).
5. **Video shots** with elements bound (section 4). Draft at low resolution, fix only what failed.
6. **Upscale last**, once the take is final (section 5).
7. Assemble in an editor (CapCut or similar): cut dead frames, add music and captions there, not in the generator.

## 3. Reference sheets and elements (consistency)

- **Character:** three panels in one image: full body front, full body back, face close-up. Plain grey background, flat studio lighting. Dramatic light gets baked into every later shot, so never build a reference in it.
- **Prop or product:** plain background, soft light, nothing else in frame. Keep any label or wordmark big and simple (text is where image models fail).
- **Location:** generate it EMPTY, no people. A person in the reference competes with the character element and the wrong one shows up.
- **Same image model for the hero and every reference.** A reference built on one model reads differently on another and consistency drifts.
- Save each as an element (`manage_reference_elements` action `create`; category `character`, `environment` or `prop`; name at most 32 chars), then register it: `higgsfield.ps1 element -Project p -Name runner -Category character -Id <uuid>`, which prints the placeholder.
- Tool-call rules: put `<<<ELEMENT-UUID>>>` inside `params.prompt`. `@name` does not work in tool calls, and element ids must not go in `medias`. Only elements with status `completed` are usable. `kling3_0` ignores elements unless a `start_image` is also supplied; otherwise pick another video model.
- Reuse beats rebuilding: the same prop element can drive a cinematic scene and a product ad.

## 4. Video prompting

- One dense paragraph per shot: scene and mood, camera angle, lighting, atmosphere, then technical camera language at the end. Claude should write this from plain-English intent; the user does not write prompts.
- Name the lens as a field of view in degrees per shot (for example 8 degrees super-telephoto wide, 84 degrees handheld at the shoulder) rather than "cinematic wide shot". A number is something the model can act on.
- Multi-shot in one generation works: bind all elements as references, name 3-4 shots, leave the start frame EMPTY. A start frame locks the opening composition to that image.
- Spoken dialogue goes in word for word, in quotes. Paraphrase causes drift and ad-libs.
- Describe sound too, and check audio sync in the draft (a wrong beat before the action is a common defect).
- Fix by regenerating ONLY the failed shot with a plain-English correction ("it looks like it runs on a treadmill"). Never regenerate a whole multi-clip set for one bad clip.
- Batch size multiplies credits (1 image 6.5, 2 images 13 in one tutorial). Prefer `count: 1` for drafts.
- **Draft mode** (web UI, pricey models like Seedance): render a cheap low-quality preview, then send that exact shot to the full-quality render. If `generate_video` / `models_explore` exposes no draft option, the equivalent is the lowest resolution at `count: 1`.
- Model fit (one tutorial's opinion; confirm with `models_explore recommend`): image: Nano Banana = speed and reference work, GPT Image = clean edits and text, Soul = cinematic editorial look. Video: Kling 3.0 = affordable all-rounder, Seedance = best cinematic but costly, Veo 3.1 and Sora 2 = premium, with built-in sound.

### 4b. Blender previz for exact camera moves (from Kyle Skelly, "Claude + Blender + Seedance 2.5", 2026-09-05)

Use when a shot needs a precise camera path or composition (scroll-driven website videos, product explodes, orbit-then-pull-back). Text-only prompting guesses the pacing; a grey-box scene fixes it.

1. **Block the scene in Blender, free and local.** Low-poly shapes only, no textures. Ask for duration, camera path and object positions in plain English (for example "camera exits the window, then drops onto the skyline, 10 s"). In this session the `Blender` MCP builds it (`execute_blender_code`); Higgsfield's Blender plugin and "Higgsfield Bridge MCP" (higgsfield.ai plugins page) do the same inside Blender and sync assets with the account.
2. **Check the camera** on the timeline keyframes; fix path and timing in Blender, not in the prompt.
3. **Render a clean playblast** (View > Render Playblast, MP4, same aspect as the final, 24 fps, `render_viewport_to_path` via the MCP). Clean means: simple primitives or one coarse model, flat grey, no camera path lines, gizmos, grids, axes or text overlays. Overlays confuse the model, and any text in a reference video can come back as subtitles.
4. **Claude analyzes the playblast** (`video_watch`, local file) and writes the prompt: one-sentence summary, then a timeline in whole seconds (`0-3s: ...`, `[3s-7s]: ...`; timing granularity is 1 s), each beat with shot, camera move, action and sound. Positive phrasing ("the camera holds steady"), not "no shaking". Negatives only for audio and captions ("no subtitles", "no BGM").
5. **Bind each reference by number and role in the prompt text.** Names inside an image do not count. Examples from the official guide: "Refer to the camera movement and motion in Video 1", "the knight in Image 1", "Refer to Image 2 for lighting". Say which parts of the playblast to follow (camera, motion, timing) and that its grey shapes are stand-ins for the subject in the image.
6. **Generate in Higgsfield** (`seedance_2_5`, `mode: omni_reference`; `models_get` confirms roles `video_references`, `image_references`, `start_image`, `end_image`): the playblast goes in as a video reference, the real subject or product as image references, optionally a `start_image` to pin the opening composition. Upload only what the task file names (`media_upload`). Limits: up to 30 images, 10 videos and 10 audio clips, 4-30 s per clip. Draft first (`draft: true`, 480p), then finalize with `draft_job_id` within seven days (CLI: `--draft true` for the draft, `--draft_job_id <job>` for the final; the two are mutually exclusive, checked with `higgsfield model get seedance_2_5`). `bitrate_mode: high` only on finals, and only if the quote shows a small extra cost.
7. **Long moves:** one take up to 30 s works; beyond that chain `mode: video_extension` from the approved clip instead of regenerating. Prompts that mix many references and edits in one pass are unstable; split them into steps.
8. **Check against the playblast, not just the brief.** Compare start, middle and end frames side by side: camera direction and travel, subject placement, foreground order, then face and layout drift. Fix by regenerating only the failed shot with a plain-English correction, or edit the blockout when the camera itself was wrong.
9. **Known pitfalls** (official Seedance 2.5 guide): non-standard JPEG references (asymmetric chroma subsampling) return HTTP 400, so re-save as PNG or standard JPEG; high-resolution references can print fingerprint-like texture on grass and foliage; with several characters the wrong reference can be mapped, so number them and repeat each one's fixed traits per beat; "no BGM" is not always honoured; water and echo wording can add audio artefacts; edited output can run about 0.33 s short. Product explodes will not be internally accurate: improve the reference and prompt, not the reroll count.
10. **Brief and review hooks.** In a media task brief, list the playblast under References (`Previz: media-out/higgsfield/<p>/previz/<name>.mp4, camera and timing`) and write the numbered binding into the Prompt. `video-expert` runs the step 8 comparison in review. Treat the blockout as locked once approved; Codex does not rebuild it.

Cost: Blender and the analysis are free; only the Higgsfield draft and final spend credits, so the usual quote, approval and cap rules apply. Keep all intermediate files under gitignored `media-out/higgsfield/<project>/previz/`.

## 5. Finishing

- `upscale_video` last, after the cut is final: upscaling a take that gets cut wastes credits and about 14 minutes per 20 s (Topaz to 4K). Providers: `topaz` (resolution 1080p/2160p, aspect) or `bytedance` (needs source width and height; presets common/aigc/short_series/ugc/old_film). The tutorial's Topaz preset "Rhea" for skin and fabric detail is a web-UI setting that the MCP tool does not expose; tell the user if they want it.
- Most video models cap at 1080p; 4K is always a separate upscale pass.

## 6. Other Higgsfield surfaces worth routing to

| Need | Use |
| --- | --- |
| Product ad (vertical, 15 s, 5 segments) | Marketing Studio (`marketing_studio_video`), preset "hyper motion" for high-energy product shots, reuse the product element. Load `get_workflow_instructions` `ads-studio` first |
| Explainer from one line | Higgsfield Explainer: pick animation style, voice, length, 16:9 or 9:16; leave subtitles off and add them in the edit. `get_explainer_presets` / `resolve_explainer_preset` |
| Many shorts from one take | Shorts Studio: a flat, well-lit 4-120 s source video, then a style preset does the restyle with no prompt; speech timing and audio are preserved. `shorts_studio_create` with `get_cost:true` first (720p only) |
| Character generation | `soul_cast` / AI Cast for characters, a cinematic-locations model for environments, `ai_influencer_prepare` then `_generate` |
| Voiceover | `generate_audio` with a plain-English voice description ("warm, calm, friendly"); or a voice sample for a specific voice |
| Change an existing video, keep the rest | Genjutsu via `generate_video`: motion transfer = `hf_mult_motion_control`, object/product swap = `hf_mult_replace_object`, restyle (20+ styles) via presets. Film once, swap many products |
| Motion-graphics edit from one product photo | Katana (`get_workflow_instructions` `katana`, `get_katana_config`); styles aura farming, motion, clipping. Runs well straight from Claude |
| Product ad from a URL (UGC, unboxing, review, TV spot, try-on) | Marketing Studio: fetch the product page, pick format and avatar; script, video and lip-sync in one pass. For UGC load workflow `ugc-video` |
| Other bundled workflows (load with `get_workflow_instructions`) | `character-sheet`, `product-photoshoot`, `thumbnail-generation`, `video-montage` (assemble clips, music, captions), `video-editing`, `narration`, `ads-studio`, `brand-asset-creation`, `website-builder-flow` |
| 10 variants of an ad that works | Ad Multiplier (`get_workflow_instructions` `ad-multiplier`, one supplied 4-30 s video), then `reframe` for 9:16 |
| Same video in another language | `dubbing` (about 18 languages, lip-synced) |
| Whole faceless-channel episodes | Faceless Studio (theme, script, visuals, voice; saves style and voice). Load workflow `faceless-video` (only when a faceless channel is explicitly asked for) |
| Recurring AI persona | `ai_influencer_prepare` then `_generate` (character builder, shuffle for ideas), saved as an element. Genjutsu can swap her into real footage |
| Directed multi-character scene | Cinema Studio 4.0: up to 50 references, shots to 30 s, 30+ camera presets, per-character emotion setting, extend forward or back. Web UI features; the MCP route is `create_project` with surface `cinematic_studio` |
| Project-style shot management | `create_project` (Cinema Studio surface `cinematic_studio`): keeps elements and generations in one place. Only on user request |

## 7. Claude MCP versus Higgsfield's built-in assistant

Prompt writing, planning and iteration through Claude uses Claude tokens. The in-app Higgsfield assistant spends Higgsfield credits on every chat message. Keep planning, prompt drafting and story work in Claude and send only generation calls to Higgsfield.

## 8. Real places and products: enhance, never invent

Applies whenever the media shows a real place, property, product or business that a customer could book, buy or visit (listings, menus, ads, before/after).

- **Allowed:** upscaling, sharpening, denoising, exposure, white balance, colour, straightening, and removing temporary clutter that isn't part of what is sold (a bin, a car, a stray towel).
- **Never:** add, remove or resize features or amenities; hide damage, wear or flaws; change views, sky or surroundings in a way a guest would see differently; put food, people or stock on display that isn't really there.
- **No invented footage.** Do not generate walkthroughs, flyovers or camera moves through spaces that no source photo or video shows. Image-to-video is fine for motion inside one frame's space (a slow push-in on a single real photo), but not for joining photos into a tour.
- **Check against the source.** Before delivery, compare every output side by side with its source and record any change beyond the allowed list in the report. If the brief asks for something on the never list, stop and report; do not soften it into a smaller invention.
- Why: Airbnb may require hosts to remove AI content that edits flaws, hides damage, adds amenities or otherwise materially misrepresents a listing (Airbnb statement to CBC, 2026), and misleading images can breach consumer law (in Australia, Australian Consumer Law s18; have a lawyer confirm how it applies to a contractor). This rule applies on top of the privacy rules, never instead of them.

## Verified on the live MCP (2026-10-24 smoke test, 5 credits)

- Hero `gpt_image_2` 16:9 (default 1k, low quality): 0.5 credits. Character sheet from the hero as a reference (`medias: [{value: <hero job id>, role: "image"}]`): 0.5 credits, came back as clean front/back/face panels on grey.
- `manage_reference_elements` create from the sheet's `image_job` id and its url: status `completed` at once.
- `seedance_2_0`, `mode: "fast"`, 480p, 4 s, `generate_audio: false`, prompt `<<<ELEMENT-UUID>>> walks ...` and NO start frame: 4 credits (`get_cost` quoted exactly 4). The keeper's hat, coat, beard and lantern all held in the clip.
- `std` mode is needed for 1080p/4k; `fast` allows 480p/720p only. A 4 s fast clip took about 3 minutes; poll `jobs_wait` sparingly (`type` reads `image` for videos, ignore it).
- Total matched the balance drop (574 to 569) and `higgsfield.ps1 summary` (5.0).

## Verified on the live account (2026-10-24 poodle test, 162.75 credits)

- Character from a pet photo: `gpt_image_2_5` with the photo as `image_references` gave a 3D first frame that kept the likeness (2.75 credits; quality high, 2k, 9:16).
- Video: `seedance_2_5` with `mode: omni_reference`, that frame as `start_image` and timed beats in the prompt (`0-2s: ...`) hit every beat; `generate_audio: true` produced a sound track. Quotes for 10 s 9:16: 1080p 160, 720p 70; `kling3_0` pro 25.
- Higgsfield may answer a generate call with a preset suggestion instead of a job. Re-send with `declined_preset_id` when the preset does not fit the brief.
- MCP upload: the presigned PUT needs the headers `Content-Type` and `If-None-Match: *`, then `media_confirm`. The CLI uploads local paths passed to media flags by itself.
- Seedance 2.5 (checked 2026-10-25): `draft: true` renders 480p and can be finalized at 1080p with `draft_job_id` within seven days; duration 4-30 s; `generate_audio` defaults on. CLI quotes for 5 s 9:16 with audio: draft 15, 720p 35, 1080p 80.

## CLI equivalents (Codex media tasks)

- Quote: `higgsfield generate cost <model> <flags>` creates no job, but it uploads local paths given to media flags, so quote with job or upload ids. Balance: `higgsfield account status`. Spend history: `higgsfield account transactions`.
- Generate: `higgsfield generate create <model> --prompt "..." [--start-image|--image <path-or-id>] [--param value]... --wait --json`. Params use the model's schema names (`higgsfield model get <model> --json`), for example `--mode omni_reference --duration 5 --aspect_ratio 9:16 --resolution 480p --draft true --generate_audio true`.
- A previous job id works as a media input, so a saved character frame is reused without a new upload.
- **Codex models for media dispatches (2026-11-24):** gpt-6.2-sol for making and editing media, gpt-6.3-astra (since 2026-12-14) for scripts, briefs and independent visual reviews (`codex.cmd exec --sandbox read-only -m gpt-6.3-astra -i <image> ... -`). 6.2 needs Codex CLI 0.172.0 or later and 6.3-astra needs 0.177.4: 0.160.0 rejected them with "not supported when using Codex with a ChatGPT account" although `models_cache.json` already listed them. Check `codex.cmd --version` before blaming the model.
- **Media-generate needs full access:** `workspace-write` cannot read `%USERPROFILE%\.config\higgsfield\config.json`, so the CLI fails "Access is denied" (FRICTION.md 2026-11-24). Ask for `codex-full-access` together with the paid-action approval.

## Pilot media task (2026-10-25, HF-P1, 50 credits)

- **The loop worked end to end:**
  - Claude wrote the brief and quoted;
  - the user set the cap (60);
  - ccx gated each dispatch;
  - Codex generated through the CLI, downloaded and logged;
  - Claude reviewed and closed the task.

  Quotes matched the charges exactly, and the ledger matched `higgsfield account transactions` and the balance drop to the credit.
- **Deliverables:** `seedance_2_5` omni_reference from a saved frame (job id as start image, no upload).
  - 480p draft: 15 credits, HEVC 480x854 with AAC.
  - Fresh 720p final: 35 credits, H.264 720x1280 with AAC.
- **Big physical actions land; subtle lead-ins get skipped.** The sneeze, the ears flaring and the popcorn burst all came through. The draft ignored "sniffs the kernel", and the final only leaned in for "lowers its nose to the rim and sniffs twice". Give a lead-in its own clear motion and time, or start from a frame already in that pose.
- **Spell out where things go.** "Pops into popcorn" filled the pan; "shoots up out of the pan and scatters across the counter" sent it flying.
- **Check sound sync locally.** `generate_audio` put the loudness peak on the sneeze both times. Check it with ffmpeg `astats` per half second before sending audio anywhere.
- **Cost of the review loop:** one draft plus one round of fix notes fit a 60 cap (15 + 35). The final is a fresh render; finalizing the draft itself needs `draft_job_id` and the 1080p price.

## Real-estate and listing reels (from four reference tutorials, 2026-10-30)

Sources: Market U `ReASV_e1mwc`, Artificial Quotient `eQq1bKAcJV8`, Luke Byrne `y31BN4FEdwc`, EditorLab `OKwlVvXcbK8` (transcripts and sampled frames; all Higgsfield affiliate content, so the tool pitch is ignored).

- **Audit the photos before any credits.** Consistent lighting and angles, high resolution, no screenshots, text, watermarks or contact details. Bad photos, not prompts, cause most failures.
- **Order them as a route:** exterior, entrance, living, kitchen, bedroom, outdoor, and finish outside again.
- **Moves that work:** dolly (straight push), axis lock (truck), crane (up or down), orbit. Moves that don't: "drone" (looks piloted) and "slow luxurious" (no energy). Small, believable motion beats dramatic motion. Image-to-video models drift toward handheld wobble, so ask for a stable, straight line.
- **Cut hard on motion.** Generated clips accelerate, then decelerate and "die" at the end: trim before the slow-down and hard-cut into the next moving shot. Dissolves and one-take morph transitions make walls and furniture appear or disappear.
- **Paid generation per photo:** one photo per clip (or overlapping pairs 1+2, 2+3 for a continuous walk), 3-5 s, model Kling 3.0 or Seedance, prompt = the move plus preservation: "preserve the exact architecture, layout, furniture, materials, colours, windows and lighting; straight lines; no objects appear, disappear, move or change shape". Check doors, windows, rooflines and furniture in every take; regenerate only the failed one.
- **Finish:** music with cuts on the beat, then location and a clear call to action at the end.
- **Never** use virtual staging or AI people in a live listing's video: it misrepresents the stay.
- **Free (ffmpeg) version of the same rules:** `media-out/higgsfield/whyte-pyne/build-reel2.ps1` applies route order, push/truck/crane moves at constant speed, hard cuts via concat, 2.5 s shots (4 beats at 96 BPM) and an exterior bookend with the call to action. Overlaying a looped still on a shot needs `shortest=1`, or every shot stretches to the still's length.

## Zero-credit listing reel (2026-10-30, WP-REEL-1, 0 credits)

- **"Free models" means the unlim allowance.** `models_explore` `unlim: true` lists the models that can run free, but its top-level `unlim.available` says whether this account can use them now; on the Pro plan it read `false`. Show the user both before promising anything free.
- **When nothing is free, a media-edit reel from the real photos still works:** pans and zooms, crossfades, text cards, no AI fill. For a property it is also the honest choice, since generated rooms would misrepresent the stay.
- **ffmpeg 9 on this host:** `-filter_complex_script` is gone (use `-/filter_complex <file>`); fontconfig is missing, so every `drawtext` needs an explicit `fontfile`; Segoe UI lacks U+2605 (star), and seguisym.ttf covers it plus Latin. `textfile=` with `expansion=none` avoids filtergraph escaping.
- **Too-wide photos:** a 9:16 crop of a 2:1 photo cuts the subject; lay the whole photo over a blurred copy instead.
- **Screens in listing photos:** a TV showing a broadcast reads as a censor box when blurred; filling the screen's four corners with near-black (geq) looks like a TV that is switched off. Measure the corners on a `drawgrid` crop at 1:1, not from a downscaled view.
- **Codex's sandbox cannot read `%LOCALAPPDATA%\Microsoft\WinGet\Links`,** so it finds no ffmpeg; see FRICTION.md (2026-10-30).

## Zero-credit gym reel (2026-11-05, SNAP-1, 0 credits)

- **AI-tour reference reels:** the examples were labelled AI content and showed imagined houses. For a real gym, keep their pacing, hard cuts and moody grade, and keep every shot inside one real photo (section 8). Their aerial openers and fly-throughs stay out.
- **Branded floors break lower-third cards:** white text landed on the white turf lettering, and red on red failed too. Show the branding clean first, then dim the whole frame to about 30% and centre the text. It costs one extra second.
- **Grain drives file size:** `noise=alls=5`, crf 18 and no cap gave 31 Mbit/s (90 MB for 23 s). `noise=alls=3`, crf 20 and `-maxrate 12M` gave 3.5 Mbit/s (10 MB for 24 s), with no loss visible in a 1:1 crop. Always set a maxrate.
- **Check motion without watching:** per-frame `signalstats` YDIF per shot, mean against standard deviation, shows a steady move or a jitter.
- **Codex and ffmpeg:** see FRICTION.md (2026-11-05) for the task-local copy that avoids full access.

## Filmed-style tour from photos (2026-11-05, SNAP-3 and SNAP-4, 87.5 credits)

- **Kling 3.0 pro from one photo per shot gives real parallax:** 1080p, 7 credits per 4 s, 8.75 per 5 s, sound off, quotes unchanged with a start image. Machines stayed solid, and hard cuts between spaces hold together as a tour.
- **It invents at the edges:** people in mirrors, a new doorway at a frame edge, new pictures on TVs. "No people appear" and a corrective retake did not stop it (two takes, same figure). Cropping up to 15% in the edit is free and worked, so allow that before any retake.
- **Set reachable pass rules:** a brief that fails any changed TV picture or soft small lettering stops the job on takes the user would accept. Fail on melted machines, warped walls, people or new rooms in the frame, and garbled lettering that is the shot's subject.
- **A pilot gate must not end the task:** shots 1 and 10 first caught problems cheaply, but "stop if a pilot fails" used up both of the task's dispatches. Have Claude review the pilot and give the go-ahead in a new task.
- **Very dark photos stay very dark:** the leg press crop came out at about a third of the average brightness of the other gym shots. Lift exposure in the crop or in the edit.
- **Keep the source frame rate:** Kling outputs 24 fps. Converting to 30 repeats frames and reads as unsteady. Stabilise each raw take (vidstab smoothing about 30, optzoom=0, zoom about 4) before cropping or grading.
- **Uniform look on mixed sources:** per-shot exposure and white-balance fixes first, then one shared grade (SNAP-5, `build-polish.ps1`). Compare `signalstats` per shot. A cast in one photo, like the blue "feeling" wall, is what breaks the match.
- **Tiny figures hide in gym crops:** two crops with small reflected figures got past a by-eye check and were uploaded (SNAP-6). Zoom to 1:1 on mirrors and far edges before any upload.
- **Reels from 16:9 takes:** a 1680-wide window over a darkened blurred copy keeps machines whole and fits the safe area; cropping to full 9:16 cuts machines off. Concat with `h264_metadata` to keep SAR 1:1 and BT.709 tags. 24 to 30 fps by `minterpolate` (mci) held up on these takes, and half speed gives a fast push-in more screen time.
- **Free options checked the same day:** Hugging Face ZeroGPU without login ran out after about three runs (Wan 2.2 was far steadier than LTX-2.3 but 832x480, 16 fps). Supercomputer's Free Mode is text only. This laptop (4 GB VRAM, 7 GB RAM) cannot run these models.

## Local full-screen reel from tall photos (2026-11-06, Snap v20 to v22, 0 credits)

- **The method:** depth map (`depth-anything-v2-small` ONNX on CPU), then Blender EEVEE with the unlit photo on a depth-displaced grid and linear camera keyframes. It gives true 60 fps, no shake and exact lettering, and fills 9:16 without cropping when the photo is tall enough. There is no subject motion and no new picture. Keep dolly about 0.08 to 0.14; a negative dolly starts close and ends on the full photo, so the subject stays in frame.
- **Blurry photos:** Swin2SR x4 ONNX in overlapping tiles on CPU took about 7 to 11 minutes per shot here. Cache the result and apply later retouches to it, so a fix never repeats the upscale.
- **Upscaling shows what was hidden:** a person on the gym floor became obvious only after upscaling. Zoom to 1:1 again after upscaling, and compare with the source before calling something a person: a wall print in a mirror and a bench leg both looked like people in frames.
- **Extending a wide photo:** a dark ceiling can be padded on, but blurring the photo's top rows smears any light cut by that edge into a vertical streak. Paint the light and its glow out before padding.
- **Size:** a 29 s master at CRF 16 with light grain came to 36 MiB. A two-pass copy at 7.9 Mbps fits the 30 MiB send limit at SSIM 0.99 against the master.
- **Kling on the same stills (SNAP-7, 14 credits):** kling3_0 pro at 9:16 from upscaled, retouched 1080x1920 start images came back sharper than the local render, with real parallax and no cropping. A forward glide invented nothing. A sideways track invented a door, wall camera and light switch once it passed the photo's edge, so prefer forward moves on real places and check where a track ends. Kling moved about 4 times faster than the local shots: half speed plus `minterpolate` to 60 fps matched the pace and showed no ghosting in the frames checked.
- **`--wait` can time out on a job that still completes and charges:** run `generate get <id>` before any resubmit.
- **Genjutsu on real places (2026-11-07, 2 free generations, 0 credits):** motion transfer with a local render as the reference video and the same retouched photo as the image copied the camera move and invented nothing. Genjutsu Lite is an edit model: the same inputs with "change nothing, make it look like sharp real footage" also stayed faithful. Free generations are website-only here and top out at 720p; the Generate button must say "Free" before pressing it, because changing quality can switch the free toggle off (28 to 80 credits shown). Reference videos must be at least 4 s, and 720p output needs upscaling in the edit.

## Rendered car short (2026-11-23, G63-1/G63-2, 17.5 credits)

- **Kling 3.0 pro from render frames, 9:16, 5 s, sound off: 8.75 credits each; std is 7.5 for 720p.** Two shots plus a free ffmpeg re-cut was enough to fix a weak hook and a fade-out ending.
- **Judge a take by its usable middle, not the whole clip.** Both takes "failed" whole: the push-in invented a water fountain in its first 2.5 s, and the drive-in warped the grille after 4 s. Their middles (1.5 s and 1.15 s) were the best shots in the edit. Brief pass rules per segment ("usable span of at least 1 s"), not per clip, or credits get thrown away.
- **For a CGI source, the realism bar is the source's own look.** Codex rejected a take for "plastic paint" that matched the render it was cut into. Say in the brief which source the take has to match.
- **Kling invents set dressing at the frame edge on push-ins** (a ceiling light panel here). Acceptable when it reads as part of the location.
- **Driving toward the lens:** spray and wheel motion read real up to about 0.8 of the duration, then the front deforms as it nears the lens. Trim before the closest approach and cover the end with a white flash.
- **Dispatch:** open media briefs with an imperative "do this now" line (a medium-effort run once read the brief and asked what to do), and always pass `-Model` with `-Effort` (FRICTION.md 2026-11-23).

## Sources

`Lj-PpzAlqek` (Roboverse, Claude + Higgsfield MCP), `dJSJMt4ESEU` (Roboverse, advanced settings), `3W1VhiKLNp4` (Metics Media, beginner). Section 4b also draws on the BytePlus ModelArk "Dreamina Seedance 2.5 prompt guide" (docs.byteplus.com/en/docs/ModelArk/2607689), Runway's Seedance 2.5 prompt guide, and the Mixar and Flick Blender-to-AI-video guides (all read 2026-10-29). `mvfo3pUiCCA` (Kyle Skelly, Blender previz; section 4b; transcript from yt-dlp auto captions after a retry, frames not viewed because Gemini returned 503). `ssviusnvaec` (Zinho Automates, beginner guide; transcript via the video-vision tool because YouTube captions returned 429). Workflow names in section 6 were checked against the live `get_workflow_instructions` catalog on 2026-10-24. Section 8 comes from reviewing `vOBKA8n15vg` (Iman Gadzhi, a Higgsfield investor; 2026-10-29, transcript only), whose AI-enhanced Airbnb walkthroughs it rules out, and from Airbnb's statement in https://www.cbc.ca/radio/costofliving/artificial-intelligence-airbnb-photos-9.7371277.
