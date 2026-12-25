# Tessera Elbow · corner café

Open **index.html** directly. Keep its neighbouring files together. There is no install, server, account, form submission, analytics or storage.

**The study.** Slide a 3.4 m zinc-topped counter between two bays along the rear wall. Its 3.05 m shift moves the queue inlays, makes room for a two-seat table, and shortens the illustrated plate carry.

| Counter bay | Indoor seats | Footpath seats | Carry to pass |
|---|---:|---:|---:|
| Street end | 6 | 4 | 5.1 m |
| Kitchen end | 8 | 4 | 2.0 m |

These are two sample layouts for the same invented 10 × 7 m interior, not a capacity determination. The two carry lines run from the service point behind the counter to the centre of the kitchen pass. The displayed routes are the rounded 5,055 / 2,005 mm orthogonal polylines. The last part is a handover reach onto the pass, not a walking line through the wall.

## Walk and note

Tap a zone jump or, in live 3D, tap clear floor to walk, drag to look, move with WASD or the arrows. Turn using left/right arrows; A/D sidestep. An opening sample plays once and stops on first input; reduced motion keeps the first layout still. While a counter is sliding, navigation input settles it before movement. The counter snaps rather than travelling through a visitor in its swept area.

The bright initial view and the plan are in the HTML before scripts. Without WebGL2, ten original Cycles renders cover five viewpoints in each bay. The two positions, plan, numbers, note and room jumps still work. With scripts turned off the entry view, plan and labels remain static.

The note asks about the owner's real shop size, seats, service, date, existing fit-out and photos. A blank is not silently replaced with the example. The selected example is mentioned only on an explicit tick. Review before copying or opening a recipient-free email or SMS draft; Back retains edits until the page is closed or reloaded. No photos are attached or uploaded.

## Plan and build

- `plan.json` is the dimensioned source. All model, collision, routes, counts and cameras use millimetres; generated vertices use metres. `plan.js` is a checked twin so direct `file:` use needs no fetch.
- Door openings are 820 mm clear with a 2,250 mm clear head. The counter, pass and kitchen benches are 900 mm. A 1,600 mm eye uses at most a 62° field of view on the wide axis. A 190 mm visitor radius is a navigation choice, **not an access assessment**. The nominal rear aisle is 980 mm behind the counter body; physical lips and projecting shelf edges are included in collision checks. The kitchen threshold and pass are separately modelled.
- `geometry.js` tessellates the same model for offline Cycles and Three.js. `model.js` includes eased edges, pane thickness, glazing beads, skirting, fluted joinery, cabinet handles, tile joints, bent chair frames, coffee equipment and printed signage. No third-party photo or brand.
- Three.js 0.188.0 is bundled locally with its original MIT notice. Live batches are split by material and moving parts. The renderer is loaded only after a positive WebGL2 feature check. It draws at lower pixel density during movement, then one sharp still; no continuous animation loop is scheduled at rest.
- Optional art rebuild, on the stated tools: `python3 art.py` (Pillow with Debian DejaVu fonts); `node bake.mjs`; then `blender -b -t 2 -P render.py -- 0` and `blender -b -t 2 -P render.py -- 1` (Blender 4.3.2, Cycles CPU, 15 samples); `./finish-images.sh` (ImageMagick). Scratch meshes and intermediate JPGs go in `checks/`; they are not part of the distributed page.

## Verification

Run **node check.mjs** and **node verify-three.mjs**. The first checks two layouts, room area, worktop heights, seat/route calculations, both unobstructed doorways, knee and head occupancy, conservative furniture collisions, both moving footprints, the 100 mm navigation grid and reachability of every zone. The second executes the **real pinned Three maths, BufferGeometry, Raycaster and production walk controller** with a renderer double. It checks floor taps, keyboard walking, look drag, jumps, motion sharpness and rest. It is not a GPU render.

The delivered entry was also opened directly in Qt Chromium 83. Seven exact viewport captures and a real rendered-page capture of each zone are in **shots/**. At each size the study and main action stay within the viewport, controls are at least 44 px high, and there is no horizontal overflow. State and final-note checks are recorded in **checks/qa.json**.

**Limitations.** This environment had no WebGL2. Its actual interactive page used the still-view fallback; live shader pixels, physical touch, real mobile Safari and external mail/SMS handlers remain unverified. The repository Playwright page-checker could not launch its Chrome executable (exit 3). The offline Qt entry tests were run instead. The exterior beyond the glazing is intentionally simplified, particularly the tree silhouettes. No planning, safety, food-service or accessibility approval is implied. This is a private example, not a surveyed premises or a quote.
