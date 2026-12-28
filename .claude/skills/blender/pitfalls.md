# Blender pitfalls and lessons

Part of the [Blender guide](SKILL.md). For whoever writes the build script or renders a film.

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
- **Turnaround sheets before any model.** Make one in the Gemini app before modelling a creature or character, and take model, proportion and colour from it. Never name a studio, film, franchise, game or artist: such a prompt was refused. Template: *"Character turnaround sheet of [subject: design facts from the research, clothing, colours, materials]. Four labelled views in one image: Full Side View, Front View, Top View, Three-Quarter View. Neutral standing pose, arms slightly away from the body. Flat light grey background, soft even studio light, faint guide lines. Stylised 3D animated-film look, clean shapes, no text other than the view labels."* On a refusal remove the named thing; on a hang retry once in a fresh tab; then ask the user to make it. On a dark set tone the sheet's whites and blues down.
- **Cars and products** (two films, November 2026):
  - Two surfaces at the same height flicker in turns: move one by a few centimetres.
  - Downloaded glTF cars mark solid parts as BLENDED, and EEVEE then shows see-through tyres: set them to DITHERED with alpha 1, except glass and lamps. A pure blue normal map can sit in Base Color.
  - A baked ground shadow may be longer than the car: delete it before measuring. Take the scale from wheelbase and tyre.
  - Spinning wheels in EEVEE: `scene.eevee.motion_blur_steps` about 6 with a shutter of 0.5.
  - Red paint that turns pink is overexposed: lower the lights first, then AgX "Punchy" and -0.5 EV. Light linking keeps rim lights off the glossy floor and the tyres.
  - Particles that collide with the whole track took a frame from 8 to 122 s: end each drop's life instead.
  - Planned fades come out of `check` as "FAIL black": compare with the light keys and note it.
  - A film in which a thing builds itself from its parts (one artist's recipe, not tried here): each part lands on a beat, pictures per beat = fps x 60 / beats a minute; outdoors one low sun where the sky glows, no area lights; change speed before adding grain, never on spinning wheels.
- **Remodelling to a reference sheet.** Rebuild the shared mesh in one stage that keeps every name the shots use (shape keys, their action, deform groups), check it in a studio preview first, then in 3-4 film frames. A studio script must clear timeline markers, or the shot markers override its camera. Tapered tubes need a fixed reference axis for their cross-section; `orthogonal()` per point twists the tube at bends.
- **Fix only the shots that changed.** Render the fix into its own folder, then hard-link a merged frame folder (old frames plus new) and encode from that; `check` the merged folder.
- **Contact sheets before the full render.** Render 8-16 frames covering every shot at 25-50 % and tile them; nearly every bug above showed up there first, and a full render of the same film took 45-60 minutes.
- **Audio cue timing.** Frame N plays at (N - 1) / fps when frame 1 is at t = 0; cues placed at N / fps land one frame late.
