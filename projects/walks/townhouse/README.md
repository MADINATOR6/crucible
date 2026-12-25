# Wattlefold Mews · Threadclay Works
**Example only. 3D model, not a photo.** An invented six-metre NSW townhouse, not a listing, site assessment or construction document.

Open **index.html** locally with this folder intact. No install, server, account or connection is needed. A finished eye-level picture is already in the HTML. A WebGL2-capable browser opens the Three.js walk; other browsers keep three locally rendered daylight plates per room. In room-picture mode, **Walk in 3D** starts a real, lower-detail CPU-rendered walk. **Room pictures** switches back.

**Walk:** tap a clear patch of floor and follow a collision-checked route. Drag to turn, W/S or ↑/↓ to move, A/D to sidestep, and ←/→ to turn; click the scene to give it keyboard focus. The room menu jumps to a safe eye point. Follow the sun from 8 am to 5 pm. This is illustrative light, not the measured sun on a real site.

**Enquiry:** choose any rooms, bedroom need, car need, move timing, and a suitable time to talk. Unanswered items share one final line. Review, go back, copy or open an unaddressed email/text draft. No account, data storage, analytics, network API or automatic send. Reloading clears your choices.

## Model and sources
- **plan.json** is the millimetre source of truth. **plan.js** is its identical file-open-friendly copy; **build-plan.py** generates both from an original design. Width 6,000; house depth 12,600; floor-to-floor 2,880; nominal clear internal doors 820; main bench 900; 16 × 180 risers / 265 goings. Eye 1,600 above the support; 61° vertical lens.
- **geometry.js** builds the real bevels, reveals, face frames, handles, cupboard fronts, fixtures, stairs and planting for all three drawing paths. Original polygonal materials and forms only.
- **walk.js** batches one mesh per material in Three.js 0.188.0. One directional shadow map, low hemispheric fill, baked surface tint/contact and local procedural grain. MIT text is retained at the beginning of **three.min.js**. Repository blob `c325348375682a9e755da7ef512fb2bd4484e6e2`; SHA-256 `14fd063e27435ce518b2c12ae0d8c3062f0d545d18e87ba3ee6ad6a59b3cd711`.
- **softwalk.js** is an original depth-buffered perspective renderer with near-plane clipping and depth picking. It uses the same plan, head height and collision code. Motion temporarily lowers resolution; neither walk rerenders at rest.
- **render-clean.cpp** is an original offline CPU ray renderer for the stills, including side light, shadow rays, an eight-ray ambient/contact term and material grain. It projects the same vertices, faces, cameras and FOV as the walk. Screen crops adapt to the viewport. No third-party images or photos.
- See **five-lines.md** for creative brief, names and reference-guide sources. See **shots/** for actual browser screenshots, and **proof/** for observed data and verification notes.

## Recheck, without installing anything
```sh
node check.mjs
node check-three.mjs
```
The first checks the file-open copy against the plan, measures built structural wall pieces and door openings, verifies 900 mm worktops, tests obstacle and edge collisions and traverses a body-clearance-aware 100 mm grid from the front porch to all nine viewpoints. Every upstairs route has to include all 16 risers. The second uses the actual bundled Three.js geometry, camera and raycaster, but **stubs the GPU renderer**: it checks the triangle budget, floor picking, walking, stair rise, sun movement and idle frames, not shader pixels.

**Optional offline render rebuild:** Node, Python with Pillow, and a C++17 compiler are needed only to make new pictures, never to open the page. Run `sh build-views.sh`. Render intermediates are kept in an explicitly named build folder; the 27 finished local WebPs go in `views/`.
