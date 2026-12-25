# Purlin Nine / Iron Shed

An invented pre-opening strength gym. Open **index.html** from this folder with its local assets alongside it. No install, keys, tracking, requests to outside services, storage or real booking.

**At the door:** choose a route to paint its first three stops. The zone menu jumps anywhere; arrows move through all eight views, or just the chosen route. **Live 3D:** drag to look, tap or click the floor to walk there, use W/A/S/D to move and ←/→ to turn (↑/↓ move forward/back). **Without WebGL2:** eight eye-level renders show the same floor plan and equipment; the route stripe, jumps and visit worksheet still work. Static view images also open without JavaScript. No training programme or exercise advice is given.

**Visit note:** training history, preferred days, worries and first-visit plans are optional. The example route is never treated as an answer. Clear choices or go back. Copy asks the browser clipboard; Email draft and Text draft hand the actual note to the visitor's composer with an empty recipient. Nothing is transmitted by the demo, and no selections survive reload.

## Source and reproducibility

- `plan.json`: all dimensions in mm, with exact generated object bounds, walls, openings, camera poses, routes, and a 1,600 mm eye. The front/change openings are 960/920 mm between jambs and at least 917/910 mm clear with their leaves open. Both have 2,130 mm vertical clearance. The cable approach has a verified 1,320 mm clear diameter. Design illustration, not an accessibility or building-code certificate.
- `model.js`: shared geometry builder for Blender and Three; `walk.js` is the shared 100 mm path and 220 mm camera-radius clearance check. `projection.js` lays the selected stripe on each CPU-rendered room with perspective and obstacle occlusion.
- `node check.mjs`: audits plan against generated vertices, door widths, heights, blocking, route continuity and per-zone reachability. No dependencies.
- Original local materials: run `python tools/art.py` with Pillow, NumPy, and Barlow Condensed; change its font path if needed. `node tools/geometry.mjs` builds temporary Blender input. `blender -b -t 2 -P tools/render.py`, then `python tools/finish-art.py`, regenerate the eight Blender 4.3.2 CPU stills. `node tools/bake-entry.mjs` updates the embedded plan and pre-JS entrance overlay. The local GPU view generates its tile textures without fetching images.
- `shots/` contains captures of the actual entry, not viewport mockups. `tools/probe.js` exercises the actual UI in a browser. A compatible local Qt screenshot harness can run `python tools/capture.py /path/to/render-page.sh`.
- Pinned local Three.js 0.188.0, MIT notice at the start of the library; Barlow Condensed, SIL OFL. Sources and name screening in `five-lines.md`.

The mathematical test `node tools/check-live-math.mjs` uses this project's real Three matrices, meshes and ray picker with a test renderer in place of WebGL. It exercises a floor click, turning, collision, room jumps and stopping at rest; it does not claim a GPU benchmark.
