---
name: blender
description: Build, fix and render Blender scenes with Claude and Codex - realism diagnosis (scale, construction, contact, materials, light), staged scene building from scripts, safe handling of downloaded .blend files and add-ons, and resumable background renders with automatic frame checks. Use for /blender, "make this Blender scene look real", "render this .blend", "batch render", a Blender animation or short film, or auditing a downloaded .blend.
---

# Blender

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
7. You (approve): Any render over 30 minutes, and every cloud render with its quote in Colab units: it sends the file to Google
8. Claude: Render, check every cut and encode

What a good picture has, how to build and fix it, how to render it: any agent can work from it. **Before you open a `.blend` or add-on somebody else made, read Safety and our PC, below.**

**Words used here:** *Cycles* is Blender's slow, true-to-life renderer, *EEVEE* the quick one, *Workbench* the grey preview; *AgX* is its film-like colour setting; an *HDRI* is a photograph of a whole sky that lights the scene.

A real product, car, room or house is shown as it is, never improved into something else: [Higgsfield playbook](../higgsfield/playbook.md), section 8. A page the visitor moves through is not a film: `Reference/Client demos.md`, section 4.

Dots or another builder of the first version hands back the build script, the `.blend`, the picture at full size, and what was not tested. It needs no script of ours.

## A picture that passes for a photograph

From four blind trials against the same model without a guide (22 December 2026, [NOTICE.md](NOTICE.md)): lost, lost, tie, then won 6 of 6, all clear. The winner stood close with a soft background; the loser showed every surface sharply and read as "a scene from a game". In this order:

1. **Stand close, let the lens work.** The subject fills the picture and its edges cut it off; the front third is sharp, the rest falls soft (the winning market stall: 40 mm, f/1.35, focus on the price card 2.3 m away; the losing one: 29 mm, f/2.8, 3.5 m). What is soft needs no detail, so the time goes to the front. Never a whole stall, room or street with everything in focus.
2. **One hero, few helpers.** Every object you add has to stand being enlarged four times, like the hero. One that does not goes out of the picture, or far back into the blur. Never add a prop in the last hour.
3. **A place, not a stage.** Something of the room leans into the picture and is cut off by its edge (a headboard, a door frame, a curtain), darker and softer than the hero. The hero stands off the middle, things overlap and touch as if somebody had just put them down. A tidy row before a bare wall reads as a product render, however good each object is. Even soft, the background needs shapes: a view has near, middle and far (a flat green band was noticed), a wall has a frame or a pipe. Cloth gives a picture away (bedding, curtain, seat cover, a stall's skirt): leave it out or simulate it.
4. **Shape and contact before texture.** Real size, real wall thickness, rounded edges that catch the light, a joint where parts meet (a handle has a weld or a collar). A shadow begins where the thing touches the table; a detached shadow reads as floating. A thin string casts a thin shadow.
5. **One clear light,** from the side or behind, with a size: a small source gives hard shadows, a large one soft ones. It fades into a darker room of another colour (warm lamp, cool dusk). Then something for shiny things to reflect. Glass and water throw a real shadow with a bright patch in it; a weak shadow under a glass is noticed at once.
6. **Liquid, metal and glass are what they mirror.** Turn the camera or the window until the surface shows its own colour with one small highlight: black tea is dark with an amber edge and a window bar in it. Everyday metal is a little rough and scratched, not a mirror.
7. **Damage has layers and a cause.** A chip in enamel has a raised broken edge, a dark ground coat, then metal, then rust, where hands and tables hit it. Nothing perfectly round, no line of even width, no two stamped alike: stains, drips and pits give it away. Between the chips the old paint is worn, dusty and uneven too, not smooth like wax.
8. **Texture at real size, and no twins.** Fruit, crates, stones and boards differ in size, colour, dents and dirt; smooth and alike reads as wax. Grain bends round a knot, and the middle distance is not smeared: judge it at final samples, because the denoiser wipes fine grain away.
9. **Exposure:** AgX for a photographic look, no large burnt-out patch near the hero. The new sky of Blender 5 is very bright, so lower the exposure before you touch the lamps.
10. **Frame:** boards, window and shadows lead to the hero, camera at the height of a person's eye or chest. Steam, dust and glow only where somebody would miss them: one wisp that rises from the surface, or none.

**Look like a judge, not like the builder.** Whole picture for one second: photograph or computer? What gave it away? Then cut out rim, joints, contact, liquid, every helper object and the background at three to four times and look at each. Repair the worst one, render, look again. Two rounds are enough; the time goes to the hero.

## New scene

1. **Brief first.** Shot list: each shot's timing, camera move, lens, where the subject is, mood, sound cue. Delivery: stills or video, resolution, fps, length. Nothing is built until the user approves it, and every later choice is checked against it.
   - **A tutorial or reference clip is the best brief.** When the user gives a tutorial link, read its whole transcript and take the reference shots apart instead of inventing a look: find the cuts (`ffmpeg -vf "select='gt(scene,0.3)',showinfo"`) and look at the frames either side of every detected cut, since short shots slip through. Then for each shot write the cut times and an estimate of camera height, lens, move and speed, marked as estimates with the assumption behind each (a known object size, a door height, metadata); frames alone do not pin these down. Credit the tutorial's author in `ASSETS.md`. Its paid add-ons are replaced by our own scripts, never installed unread.
   - **Narrated pieces: time the shots from the script, before building.** Write the narration first, then per shot: its words, the spoken seconds (time a read-aloud or a draft TTS, otherwise estimate from words ÷ the narrator's pace, marked as an estimate), and the frame count (seconds × fps, rounded up, with a few frames of handle). The shot frame counts sum to the clip length; agree any over- or under-run with the user here, not after rendering. A Workbench pass with the draft voice laid over it checks the timing before the full render.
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
5. Framing: a wide aspect set by the render resolution (2.39:1, e.g. 1920x804, rather than bars painted on top); a film for the phone is 1080x1920.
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
- After rendering: `check` with the planned cuts, then look at the first, middle and last frame of every shot and at every cut. Then encode with ffmpeg (`-pix_fmt yuv420p` for ordinary players).
- **Cloud GPU (Google Colab)** is an option, not the default: [cloud.md](cloud.md). It is the user's decision each time, costs Colab units (paid-action gate) and sends the file to Google.
- Do not hard-code OptiX, CUDA or one machine's GPU. `-Device GPU` uses the devices set in that machine's Blender Preferences. When none is usable (Preferences > System set to None, or a driver too old for OptiX), Cycles quietly renders on the CPU; `render` then prints a `WARN ... runs on the CPU` line, so read it before trusting a GPU timing.

## Safety and our PC

- **A `.blend` or add-on somebody else made** can carry code. List the archive first; run `blender.ps1 audit` (exit 3 = read each finding) before anyone opens it; keep auto-run off; never install an add-on or run a script nobody has read. All steps: [our-pc.md](our-pc.md), Untrusted files first.
- **The user decides** the brief, every download, any render over 30 minutes, and any live control of their open Blender window.
- **Never** commit `.blend` files, renders or assets, put private data into a scene, overwrite a version, or sleep the PC after a render.
- Commands (`show`, `version`, `audit`, `render`, `check`, `test`), who does what and the folders: [our-pc.md](our-pc.md). Read it before the first command on the PC.

## Pitfalls

Read [pitfalls.md](pitfalls.md) before you write a build script (what changed in Blender 5, what breaks silently) and before the first full render of a film (memory, night scenes, cars, creatures, contact sheets). A script that exits 0 is not a picture: open the picture.

## Done

Report per issue ID what changed, the evidence paths (audit JSON, stills, `check` output), the four states, the model and render paths, and an `Untested:` line for anything no check or look covered. Opening the result in the user's Blender window is a separate step: a background load does not mean the user can see it.
