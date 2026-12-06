---
crucible: brief
id: FOLK-6
owner: codex
type: implement
class: normal
risk: low
owns: [media-out/blender/bakunawa/scripts/07_creature_v2.py, media-out/blender/bakunawa/scripts/08_sky.py]
checks: []
---
# FOLK-6 Bakunawa creature v2 and night sky (handoff from Claude at its usage limit)

## Outcome
Two new Blender 5.2 build scripts that run on top of `media-out/blender/bakunawa/scene/bakunawa-v017.blend` and save `v018` (creature) and `v019` (sky), following the existing stage pattern (`common.py`: `save(int(os.environ["BK_VERSION"]))`, get-or-create by name, never overwrite a version). Read `media-out/blender/bakunawa/scripts/02_bakunawa.py`, `04_shots.py`, `05_look.py` first; run `scripts/blender.ps1 show` for the method. If your sandbox cannot start Blender, write the scripts, check them with `python -m py_compile`, and report BLOCKED for the runs; Claude runs them.

## 07_creature_v2.py: rebuild the mesh named "Bakunawa" (shared by every `Bakunawa_S*` object)
Design sources: `projects/bakunawa/research.md` (no legs, no heavy scales, no fangs) and references in `media-out/blender/bakunawa/refs/web/` (traditional Visayan hilt carving in `small_kampilan_aswang.png`; modern art for silhouette only).
- Head (from the hilt): snout tip curls upward; brow ridges over amber eyes with dark pupils; a spiral scroll tube on each cheek (pale horn material); three spines sweeping back from the skull; keep the single nose horn, whiskers, red mouth and tongue, throat glow disc.
- No visible seam at the hinge: the first body ring must match the head's upper+lower cross-section, then blend to round within ~5% of the length.
- Dorsal crest: thin spiky sheet along the back for the first ~60% of the body, tallest at the shoulders.
- Fin-wings: two pairs, ribbed (5-6 ray tubes) with a scalloped membrane; three gill slits behind the jaw; tail loop gets a small vertical fin.
- Keep: +X build axis (head tip at x=0), LENGTH 300, HEAD 46, material slot names, shape keys `jaw_open` (lower jaw rotates +50 deg about the hinge, y axis at x=-HEAD) and `fin_flap` (driver `0.5 + 0.5*sin(frame*0.12)`), vertex group `undulate` on every `Bakunawa_S*` (0 at the head to 1 by 60 m behind the hinge). Move the old shape-key action (jaw keys from stage 04) onto the new mesh's Key so the jaw timing is unchanged.

## 08_sky.py: world and background
- Milky Way band across the sky (great-circle mask x noise, faint blue-white, darker dust lanes), denser stars inside it; two star layers with varied brightness; gentle twinkle via a Value-node driver on `frame`.
- Soft warm-violet horizon glow.
- Low cloud banks near the horizon at far distance (keep them below the moons' elevation, ~10-15 deg; dithered alpha from noise, faintly moonlit).
- Distant island silhouettes (noise-height meshes ~2.5 km out, left and right thirds of the view, not behind the moons); the existing mist haze fades them.

## Done When
- Both scripts run headless (`blender -b <in> --python <script>`) without errors and save the next versions; test stills at frames 200, 392, 860, 960 (`blender.ps1 render ... -Percent 50`) show the new head design, crest and sky. Report the paths.
- Nothing outside the owns list changes (renders and blends go to gitignored `media-out/`).
