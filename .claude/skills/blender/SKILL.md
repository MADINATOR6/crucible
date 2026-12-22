---
name: blender
description: Build, fix and render Blender scenes with Claude and Codex - realism diagnosis (scale, construction, contact, materials, light), staged scene building from scripts, safe handling of downloaded .blend files and add-ons, and resumable background renders with automatic frame checks. Use for /blender, "make this Blender scene look real", "render this .blend", "batch render", a Blender animation or short film, or auditing a downloaded .blend.
---

# Blender (Claude + Codex)

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Blender scene
- Type: video
- Makes: 3D scenes, as still pictures or video, built and rendered on your PC.
- Pick it when: You need real 3D: exact camera moves, a product, a car, a room, or fixing a scene that looks fake.
- Not for: A quick AI clip (veo, higgsfield) or flat drawing (animate-2d).
- Cost: Free on your PC. A cloud render uses your Colab units and is quoted first.

1. Claude: Write the shot list and what to deliver
2. You (approve): The plan and every download
3. Claude: Collect the models with their licences and check each file
4. Claude: Build in stages, with a test picture after each
5. Codex: Review the scene scripts and the evidence
6. Claude: Test the whole clip small and estimate the render time
7. You (approve): Any render over 30 minutes
8. Claude: Render, check every cut and encode

Shared method for both agents. Codex does not read `.claude/skills`, so it prints this file with `blender.ps1 show`. Sources and licences: [NOTICE.md](NOTICE.md).

```powershell
.\scripts\blender.ps1 show                                   # this method
.\scripts\blender.ps1 version                                # which Blender the wrapper found
.\scripts\blender.ps1 audit  -Blend <file> -Out <new.json> [-Match "Chair|Sofa"]   # exit 3 = safety findings to read
.\scripts\blender.ps1 render -Blend <file> -Out <dir> -Frames 1-240 [-Samples 128] [-Percent 50] [-Engine CYCLES] [-Device GPU] [-Camera <name>] [-PersistentData] [-TrustedFile]
.\scripts\blender.ps1 check  -Out <dir> -Frames 1-240 [-Cuts 61,121]
.\scripts\blender.ps1 test                                   # offline self-test
```

Blender is found through `CRUCIBLE_BLENDER_EXE`, then `blender` on PATH, then the newest `Program Files\Blender Foundation\Blender *\blender.exe`. Python for `check`/`test`: `CRUCIBLE_PYTHON_EXE`, else `python` or `python3` on PATH (skipping the Microsoft Store stubs in `WindowsApps`), else the newest `%LOCALAPPDATA%\Programs\Python\Python3*\python.exe`. The scripts run in Blender 4.4 or newer; they were tested on Blender 5.3. The wrapper never installs anything, never goes online and never saves a `.blend`.

## Roles and gates

- **Claude** builds (scene scripts), runs Blender, looks at the renders and reports. **Codex** plans pipeline code under the usual Roles, reviews scene scripts and checks the evidence read-only (audit JSON, `check` output, stills). If Codex's sandbox cannot start Blender (as with the WinGet ffmpeg in FRICTION.md), Claude runs it and Codex works from the saved files.
- **The user decides**: the brief or storyboard before anything is built; every download (asset, add-on, texture pack); any render estimated over 30 minutes; any live control of their open Blender window.
- **Never**: install an add-on or run a script nobody has read; sleep or shut down the PC after a render; commit `.blend` files, renders or downloaded assets; put private data (the workbook, `nursing-a2/`, personal photos) into a scene or a third-party tool; present a 2D generated or retouched image as a fixed 3D model.
- Blender is free and local, so there is no paid-action gate. Paid assets or generators (`/generate`, Higgsfield) keep their own L4 rules.

## Project layout

Everything under gitignored `media-out/blender/<project>/`:

| Path | Holds |
| --- | --- |
| `scene/<name>-v001.blend`, `-v002` ... | Never overwrite a version; save the next one. A low-res test copy never replaces the delivery file. |
| `scripts/NN_<stage>.py` | Scene-specific build scripts, one per stage. Promote one into the repo only when the user asks. |
| `assets/` + `ASSETS.md` | Each asset: source URL, author, licence, date, audit result. |
| `review/` | Audit JSONs, `ISSUES.md`, test stills, before/after pairs. |
| `renders/<run>/f_####.png` | One folder per run and settings; `render-manifest.json` and `status.json` sit beside the frames. |

## Untrusted files first

A `.blend` can carry Python that runs on open when auto-run is on. Before using anything you did not make:

1. List each archive before unpacking. Any `.exe .dll .bat .cmd .ps1 .vbs .js .py .pyc .sh` inside: stop and tell the user. Before unpacking, ask the user to scan the download folder with Windows Security (Defender).
2. Run `blender.ps1 audit` (factory settings, auto-run off). Exit 3 means text blocks, scripted drivers, OSL script nodes or linked libraries exist: read each one and record the result in `ASSETS.md` before the file is ever opened with auto-run on.
3. Add-ons: read the source first. Compiled-only (`.pyc`) code cannot be read, so it is not installed. A small script of our own usually replaces an add-on (a scatter, a car rig, a camera shake).
4. Renders keep auto-run off. `-TrustedFile` is for the user's own file whose scripted drivers need Python.

Live control: some public Blender skills run a socket listener inside Blender that executes any code sent to it. Any program on the machine can then run code as the user. Do not set one up by default; background scripts do the same work. If the user wants to watch changes live, make it a separate task: bind 127.0.0.1 only, require a per-session token, and stop it afterwards. Claude may also see a `Blender` MCP connector (`mcp__Blender__*`) that drives the user's open window; it is still live control of their file, so use it only when the user asks for that session, inspect before changing, and never save over their file.

## New scene

1. **Brief first.** Shot list: each shot's timing, camera move, lens, where the subject is, mood, sound cue. Delivery: stills or video, resolution, fps, length. Nothing is built until the user approves it, and every later choice is checked against it.
   - **A tutorial or reference clip is the best brief.** When the user gives a tutorial link, read its whole transcript and take the reference shots apart instead of inventing a look: find the cuts (`ffmpeg -vf "select='gt(scene,0.3)',showinfo"`) and look at the frames either side of every detected cut, since short shots slip through. Then for each shot write the cut times and an estimate of camera height, lens, move and speed, marked as estimates with the assumption behind each (a known object size, a door height, metadata); frames alone do not pin these down. Credit the tutorial's author in `ASSETS.md`. Its paid add-ons are replaced by our own scripts, never installed unread.
2. **Real assets over invented ones.** Use the user's own, CC0 (Poly Haven, ambientCG) or properly licensed models for organic and complex things. Script the simple things (roads, terrain, walls, scatter, rigs) and the cameras; scripted hero models (houses, cars, characters) read as flat boxes beside scanned assets, so get the hero from an asset or cut it from the shot. Record the licence.
3. **Build in stages**, one script per stage, saving a new version after each. Scripts must be safe to re-run: get-or-create by name, never duplicate. Layout data that several stages share (paths, positions, camera spots) lives in one JSON; look values you will tweak (haze, exposure, density) live in a params JSON, not in code.
4. **Test after every stage**: a small still (`-Percent 25 -Samples 16`) next to the reference frame (`ffmpeg ... -filter_complex hstack` into `review/`), fixed before moving on. A clay or Workbench pass checks layout and timing in minutes; render one of the whole clip before the final run, so a camera or timing mistake costs minutes, not hours. When the render-and-compare loops get long (many stages or cameras), a subagent on a cheaper model can run them with a tight brief (stage, cameras, reference frames, what to compare) and return a short report, so the main session keeps the plan. Use `video-expert` for judging clips; Claude still makes the fix decisions, and Codex's review role is unchanged.
5. **Motion from physics or measurement**, not guessed curves: a speed profile, wheels turning by distance over radius, front wheels steering toward the path's direction a little ahead, body roll and a small suspension bounce from the road, banking from acceleration, a camera height and lens measured from the reference. If a hero asset still looks wrong after honest fixes, swap the hero and keep the world, path and cameras.
6. **Look**: lighting first, grade last and only where a shot needs it. At night the practical lights (lamps, windows, headlights) light the scene, not the sky. Use subtle real-feeling camera shake, a plausible lens and depth of field. Details in Cinematic look below.
7. Then render, check and encode (below). Renders are silent: sound is its own step (CC0 or properly licensed effects, each listed in `ASSETS.md`, mixed with ffmpeg or by the user in their editor).

## Cinematic look

The realism ladder, biggest win first. When a shot looks CG, find the lowest rung it is missing before touching anything higher:

1. Real textures at real scale (Surface scale and Material optics in the table below).
2. Path-traced light (Cycles): soft contact shadows under objects, correct reflections. EEVEE is for previews and stylised work.
3. Depth of field with a focus object, so the eye knows where to look.
4. Motion blur on anything that moves, the camera included.
5. Framing: a wide aspect set by the render resolution (2.39:1, e.g. 1920x804, rather than bars painted on top).
6. Grade last: contrast, white balance, a slight vignette.

Lighting and camera rules of thumb (starting points from tutorials; judge by eye, and keep the reason in the params JSON):

- **Key light behind or beside the subject** is the usual default: backlight and rim give shape and separation, while a key straight from the camera flattens. A motivated frontal key or a soft fill is fine when the reference or story calls for it. Indoors, large emission planes (top and back) with ray visibility Camera off make soft studio light.
- **Lens**: about 24 mm for environments, 50-85 mm for characters and products. Set a real sensor size.
- **Depth of field**: f-stops only mean what they mean at real-world scale, so fix scale first. Tutorials quote f/0.1-0.8 for their scenes; at true scale start nearer f/1.4-4 and stop down until it stops looking like a miniature. Eight blades round the bokeh; aperture ratio 2 gives an anamorphic oval (a style choice).
- **Fog**: a box with Volume Scatter (density about 0.01, anisotropy about 0.7, which scatters forward and gives god rays behind the subject) is real but slow. Background haze is almost free: enable the pass in View Layer > Passes > Data > Mist, set Start and Depth in World > Mist Pass, and in the compositor use Mist as the factor of a Mix between the image and a haze colour.
- **Compositor finishing**, all subtle: Glare (bloom or fog glow) on bright highlights, Lens Distortion with a little dispersion for chromatic aberration, vignette. If you can name the effect when you watch, it is too strong.
- **Output depth**: 8-bit bands in skies and fog. The wrapper always writes PNG; set `image_settings.color_depth = '16'` in the render-settings stage script (the wrapper keeps the file's depth). That PNG has the AgX view transform baked in, so it suits delivery and light grading. Heavy grading wants scene-linear half-float EXR, which the wrapper does not write yet; that is a separate wrapper change.

## Fixing realism in an existing scene

1. Audit, then render the current state from the problem cameras. Find the user's "that chair" by camera and position; ask only when two objects fit and the fix would differ.
2. Keep `review/ISSUES.md`: ID | where (object, camera, frame) | what looks wrong | likely physical cause | change | evidence (version, stills, measurement) | state.
3. Diagnose by cause (table). State a testable hypothesis and isolate it before rebuilding anything: swap in a neutral grey material, light with a neutral studio setup, look from an orthographic or 50 mm view.
4. Order: structure before surface; what the main shots show most; shared assets that appear in many shots.
5. Re-render with the same camera, exposure and framing as before. Open the images and look. A script exiting 0 or a finished sample count is not a visual pass.
6. Re-render every view that sees the changed object, its shadow or its reflection.

| Cause | Typical symptoms | Check | Usual fix |
| --- | --- | --- | --- |
| Scale and silhouette | toy-like, odd proportions, edges too round or razor sharp | units, real dimensions against a reference, lens, bevel width | correct size and bevels; judge in a 35-50 mm view |
| Construction | reads as one solid block, seams that make no sense | panels, wall thickness, parts, fasteners, openings | model the parts and thicknesses the real object has |
| Load and contact | floating, intersecting, soft things look rigid | supports, gravity, compression, contact shadow; low side views | seat it, compress it (cloth or soft-body sim), add contact geometry |
| Surface scale | giant wood grain, fabric like a grid, stretched grass | UV or mapping space, object scale, real texture size | fix the mapping, use world-size textures, break repetition |
| Material optics | metal reads as plastic, glass vanishes, every surface equally bright | metal vs dielectric, roughness range, thickness, normals, colour space (roughness and normal maps are Non-Color) | right material class, roughness variation, something for shiny things to reflect |
| Light and imaging | flat, grey, blown out, no depth | light direction and size, HDRI, exposure, view transform (AgX), white balance, depth of field | fix the light; never paint shading into base colour |
| Environment logic | plants where nothing grows, furniture you could not use | ground zones, walkways, door swing, growing areas | arrange by function |
| Variation | copy-paste look, too clean, random damage | instance repetition, where hands, feet and water actually go | variation with a cause, not uniform noise |

Choose the right level: geometry for anything that changes the silhouette, occlusion or contact; normal or bump for detail inside the silhouette; roughness for how reflections spread; base colour for colour only. More samples, noise or polygons never fix wrong geometry.

Record four states separately: **modelled**, **rendered at the current version**, **checked by eye**, **approved by the user** (with the version and their words). Never mark something approved without a real reply.

## Rendering

The wrapper already uses absolute paths, keeps auto-run off, writes a PNG sequence, resumes, and refuses to mix frames from a changed file or changed settings. Command-line facts (Blender manual): arguments apply in order, so `-o`, `-s`/`-e` and `-S` go before `-a` or `-f`; render one scene per process; `--factory-startup` gives a clean run.

- Never render inside the live UI session; render in background Blender from a saved file. Do not save the `.blend` while a render of it runs: the manifest will then (correctly) refuse to resume.
- Test small, render big: `-Percent 25 -Samples 16` stills while building; final quality only at the end. Judge fine textures (gravel, fabric) at production samples, because the denoiser smears them at low samples.
- Benchmark before a long job: render the same 3-5 frames at two settings (for example 256 samples, then 128 with denoising) into two folders, compare the seconds on the `FRAME` lines and the stills side by side, and keep the cheapest that looks the same.
- Speed levers: adaptive sampling with denoising (feed the denoiser at least the Albedo pass); fewer bounces where the scene allows (night); caustics off and clamp indirect for fireflies; `-PersistentData` for heavy static scenes (a likely cause when the GPU idles between frames while the CPU prepares a big scatter; it costs memory, so benchmark with and without it and check memory headroom); bake particles and simulations to disk first (otherwise every frame re-simulates); texture limits and simplify for tests only; camera culling.
- Render only the frames the edit uses (`-Frames 1-60,121-180`). A crash then costs one frame.
- An overnight render needs the machine awake but never a sleep or shutdown command: the user's power settings, or the desktop app's keep-awake, cover it.
- Light per shot when the reference does: one sun angle per camera is a standard cheat. Set it in that shot's stage, or keyframe it at each cut with Constant interpolation (otherwise the sun turns during the shot and shadows crawl). Keep the angle where two shots must match.
- Estimate before the final run: average seconds per frame from a test times the frame count. Tell the user, and over 30 minutes wait for their OK.
- After rendering: `blender.ps1 check` with the planned cuts, then look at the first, middle and last frame of every shot and at every cut. Then encode with ffmpeg (`-pix_fmt yuv420p` for ordinary players).
- **Cloud GPU (Google Colab) is an option, not the default.** A public notebook (`ynshung/blender-colab`) renders a `.blend` from Google Drive on a free Tesla T4 (reference: "How to Render Blender Files in Google Colab", Blender 0 To 1, studied 2026-12-06). In that video one 1920x1080 frame at 1024 samples took 5 min 03 s, and its own log showed `Cannot find lib '...rusty metal.blend'` and `setgpu.py could not be opened`, so it rendered without a linked library and without its GPU setup script, and nobody noticed. Before any cloud render: (a) make the file self-contained: *Automatically Pack Resources* packs images, but **not linked libraries**, so make them local first; `audit` lists them; (b) read the notebook's code before running it (Colab warns that it was not written by Google); (c) render single frames or a PNG sequence, never one video file, since a free session can stop at any time; (d) read the log for `Cannot find`, `Error` and `Warning` lines before trusting the frames; (e) PNG, not JPEG. Use it when the laptop runs out of memory or a render is estimated at hours. It is the user's decision each time, because the file goes to Google Drive and the free tier's limits and terms vary.
  - **Measured 2026-12-06 (user's Google AI Pro plan, about 200 Colab compute units a month).** Use the official Colab CLI (`uv tool install google-colab-cli`; README says Linux/macOS only, but it ran on Windows Python here), not the browser notebook: `colab new --gpu T4`, `upload`, `exec`, `download`, `stop`, `usage`. Official Blender 5.2.3 Linux (SHA-256 checked) rendered with OptiX on a T4 (15 GB, driver 580). Benchmark frame (1920x1080, 512 samples, glass): **laptop RTX 3050 4 GB 58.0 s, T4 46.1 s**, only 1.26x faster, so the T4 buys memory, not speed. T4 uses 1.32 units/hour (about 150 h a month). The L4 returned HTTP 503 (no capacity) that day; its speed is unmeasured. Setup on a fresh VM takes about 35 s.
  - **CLI pitfalls:** `colab exec` aborts after 30 s of silence (`--timeout`) and a long call can hit a 10 s HTTP read timeout from Windows, so start the render detached on the VM (`Popen` with `start_new_session`, log to a file) and poll the log with short `exec` calls; a dropped laptop connection then leaves the render running. Wrap every run in try/finally with `colab stop`, and abort if `colab new` fails. Install and sign in from the user's own terminal (`colab usage` prints the OAuth link; the user approves and pastes the code): the agent's sandboxed shell cannot see that install.
  - **One command:** `scripts/blender-cloud.ps1 -Blend <f> -Out media-out/blender/<project>/frames -MaxUnits <cap> -QuoteOnly` packs a copy and prints the quote; after the user's yes and `ccx gate -Action paid-action`, run it again without `-QuoteOnly`. Render one test frame locally first and pass its time as `-SecondsPerFrame` (the 46.1 s T4 default is only a rough figure). It tries L4, then T4, downloads frames as they finish, stops the VM in every case and checks the frames; a rerun renders only missing frames and refuses after the `.blend` or settings changed. Only Cycles is tested. If it exits 5, or the laptop lost its connection mid-render, run `colab sessions` and `colab stop -s <name>` at once: the VM-side deadline stops Blender at the cap, but nothing releases the VM except `colab stop` or Colab's own idle timeout. Not handled: on-disk simulation bakes and point caches (bake into the file), files too big for one upload (the CLI reads the whole file into memory).
- Do not hard-code OptiX, CUDA or one machine's GPU. `-Device GPU` uses the devices set in that machine's Blender Preferences. When none is usable (Preferences > System set to None, or a driver too old for OptiX), Cycles quietly renders on the CPU; `render` then prints a `WARN ... runs on the CPU` line, so read it before trusting a GPU timing.

## Blender Python pitfalls

- Render engines and other enums are registered at run time, and the listed items can be incomplete (in Blender 5.3 the list shows only `BLENDER_EEVEE`, yet `CYCLES` works). Set the value and catch `TypeError`. EEVEE's identifier is `BLENDER_EEVEE` in 5.x (checked on 5.3); 4.2-4.5 used `BLENDER_EEVEE_NEXT` (release notes, not re-checked here).
- Blender 5 actions are layered: `action.fcurves` no longer exists (checked on 5.3). Use `bpy_extras.anim_utils.action_get_channelbag_for_slot(action, slot)`.
- From 5.x, set `image_settings.media_type = 'IMAGE'` before choosing a still format.
- Imported objects often rotate by quaternion; writing `rotation_euler` then does nothing. Check `rotation_mode`, parents and constraints, and confirm orientation from the geometry (the seat faces the table), not from numbers. `audit` lists these objects.
- Node display names are localised and renamed between versions. Find nodes by type (`node.type == 'BSDF_PRINCIPLED'`), not by the name "Principled BSDF".
- Object scale changes Object-space texture size. Applying scale can break instances, rigs and animation; check before you apply.
- A ray cast that misses does not prove contact, and non-overlapping bounding boxes do not prove thin parts (legs, leaves, cloth) don't intersect.
- A particle emitter hidden from the camera can also hide its particles; use `show_instancer_for_render = False`.
- Motion blur samples sub-frame times, so only animation Blender can evaluate between frames blurs: keyframes, drivers, constraints. A `frame_change` handler or per-frame script that sets values from the integer frame is frozen inside each frame (wheels that spin but never blur); a handler only blurs if it reads the fractional time (`frame_current_final`). Baking such motion to keyframes is the reliable fix; then check a moving part in a still at full samples.
- Geometry Nodes trees built from Python break easily (socket names and node types change between versions). Keep generated trees small, find sockets by identifier or type, and prefer plain Python plus instancing for scatter.
- Relative paths (`//textures/...`) resolve against the `.blend`. When saving a copy elsewhere, check `relative_remap` and reopen to confirm; pack or ship textures for a portable delivery, and re-run `audit` on the copy.
- A script that edits materials or node links may not be safe to re-run after it crashed halfway. Work on a version copy.
- Assign material slots before `bmesh.to_mesh()`: `mesh.materials.clear()` after it resets every face to slot 0 (checked on 5.2).
- Curve modifier (mesh slid along a path by animating its local X): set the curve's `use_stretch = False`. With stretch on and deform bounds off the mesh was thrown about 100 km away and vanished from every shot (5.2).
- glTF imports: the importer's Y-up to Z-up rotation lives on the armature (-90 deg X) and the rest mesh is already Z-up in armature space. Copying the armature's world matrix onto a new rig laid every character flat; keep only its scale, then measure the posed bounding box before rendering.
- A new armature object has no `pose` until `view_layer.update()`; NLA strips use `extrapolation`, not `extend_mode`, and strips on one track must not overlap.

## Lessons from past projects

Each line cost a render pass or a debugging loop. Check them before the first full render.

- **Memory on a 7-8 GB laptop.** An Ocean modifier at resolution 14 with 12x12 repeats crashed Blender and the dispatch launcher; a resolution-8 tile repeated 3x3 near the action plus a flat far plane looks the same. Never run a Codex or Gemini dispatch while a Blender render runs on such a machine: one render died with `EXCEPTION_ACCESS_VIOLATION` (a plain retry rendered fine). Close idle browser tabs before long renders.
- **Night skies and haze.** A compositor mist mix treats the sky and far objects as mist = 1 and paints them out; cap the factor (about 0.3). A saturated horizon colour tints the whole sea through reflections; keep the horizon close to the sky's blue.
- **Many shots, one creature.** One object per shot, all linked duplicates of one mesh, each on its own path with `hide_render` keyed to its shot: shape-key and material animation on the shared mesh drives them all from one timeline. Bind cameras to frames with timeline markers and render the whole film in one pass. Rebuilding the shared mesh later means moving the old shape-key action onto the new mesh's Key.
- **Readable silhouettes at night.** Dark-clothed figures vanish; give some of them hand torches (an emissive sphere plus a small point light parented to the hand bone). A cool Fresnel coat or rim light on a dark creature keeps its outline against the sky.
- **Picking downloaded models.** Look at every candidate before downloading: reject wrong period or place (a modern painted boat, highland houses on a coastal set, another culture's mortar) and anything NonCommercial. For distant land, real terrain-data models (DEM scans) beat stylised islands; exaggerate their height 2-3x and darken photo textures for night. Scans often have a ragged base: sink them until it is under water.
- **Ground that reads at night.** Sand or soil with albedo under ~0.25 renders black under a low moon; moonlit sand needs ~0.3-0.5. A bare ground plane reads as empty: break it with a shore line (an alpha foam sheet hugging the ground, its edge driven by `sin(frame)` so the swash runs up and back), scattered rocks with algae-dark wet bases, driftwood and grass clumps, all kept clear of character paths and camera positions. Foam texture scale must suit the nearest camera: coarse noise reads as grime in a close shot.
- **Period clothing on a modern rigged model.** Build garments as simple ring lofts in the rig's rest space, parent them to the armature with an Armature modifier and vertex groups named after its bones: torso pieces blended along the spine bones, skirt hems partly weighted to the upper legs so they follow a walk. Pick each person's colours in the script and store them per face (a float attribute read by an Attribute node); random colour from Object Info gave two neighbours the same dull colour.
- **Turnaround sheets before any model.** Before modelling a creature or character, make a turnaround sheet in the Gemini app (Nano Banana) on the user's Google AI Pro plan: full side, front, top and three-quarter views on flat light grey, labelled, in a stylised 3D animated-film look, with the design facts from the research. Never name a studio, film or artist: a prompt naming one was refused, while the user's own sheets (creature, villager man and woman) went through and lifted the film. Model, proportion and colour from the sheet; for hand-built geometry on a dark night set, tone sheet whites and blues down (they blow out in torchlight). Template: *"Character turnaround sheet of [subject: design facts from the research, clothing, colours, materials]. Four labelled views in one image: Full Side View, Front View, Top View, Three-Quarter View. Neutral standing pose, arms slightly away from the body. Flat light grey background, soft even studio light, faint guide lines. Stylised 3D animated-film look, clean shapes, no text other than the view labels."* Before sending, check the prompt names no studio, film, franchise, game or artist. On a refusal, remove the named thing and resend; on a hang, retry once in a fresh tab; if it still fails, ask the user to make the sheet rather than modelling without one.
- **Remodelling to a reference sheet.** Rebuild the shared mesh in one stage that keeps every name the shots use (shape keys, their action, deform groups), check it in a studio preview first, then in 3-4 film frames. A studio script must clear timeline markers, or the shot markers override its camera. Tapered tubes need a fixed reference axis for their cross-section; `orthogonal()` per point twists the tube at bends.
- **Fix only the shots that changed.** Render the fix into its own folder, then hard-link a merged frame folder (old frames plus new) and encode from that; `check` the merged folder.
- **Contact sheets before the full render.** Render 8-16 frames covering every shot at 25-50 % and tile them; nearly every bug above showed up there first, and a full render of the same film took 45-60 minutes.
- **Audio cue timing.** Frame N plays at (N - 1) / fps when frame 1 is at t = 0; cues placed at N / fps land one frame late.

## Done

Report per issue ID what changed, the evidence paths (audit JSON, stills, `check` output), the four states, the model and render paths, and an `Untested:` line for anything no check or look covered. Opening the result in the user's Blender window is a separate step: a background load does not mean the user can see it.
