# Sikad Sill House — Example
An original fictional Cebu house-and-lot study. Not a developer listing, a sale, a survey, a construction plan or an accessibility claim.

**Open `index.html` locally.** No server, accounts, analytics, storage or runtime downloads from other sites. The static room pictures and all household/enquiry controls work without WebGL. On a capable browser choose **Enter walk**, tap an unobstructed floor or use WASD/arrows. Drag to look. Hold the forward/turn controls with one thumb. Room picture returns from the walk. Room jumps provide a keyboard-friendly alternative. If scripts are entirely disabled, the arrival image and selected room-image links remain available.

Choose a couple, children or grandparents to change the dining table, second-room bedding and downstairs room. A downstairs bed does **not** move the bathroom downstairs. Drafts include only the visitor’s own room visits, choices and optional details. Copy locally or open a recipientless email/text draft. The site sends nothing.

## Model
- `plan.json` is the millimetre source. `make-data.mjs` emits a matching plain script so local files work without fetch. `model.js` creates the physical geometry; both Three and offline Blender read its output.
- House 5,000 × 6,200 mm; two 31 m² plates; upper stair opening 1,090 × 2,750 mm. About **59.0 m²** of plate excluding the opening, without deducting walls. Model lot 6,600 × 13,400 mm. Left side meets the lot boundary.
- Six open doors at 820 mm clear between jambs. Bathroom door slides clear. Worktop 900 mm. Stair: **16 rises × 175 mm = 2,800 mm**; 15 goings × 250 mm, then the upper floor. Clear floor and headroom are checked separately.
- Nine view stops: arrival, sala/dining, ground flex room, kitchen, rear service yard, stair, main bedroom, second bedroom and bathroom. A 1.6 m walk camera uses a fixed 60° vertical field of view; the initial exterior is also observed at 1.6 m.
- Original stove, rice cooker, basin and pail, clothesline, slippers, scooter, woven shade, timber and louvres. Punched coral screen in front of the upper windows. Shaded opening with a continuous stair run; front court and rear service area are distinct.
- Local Three.js 0.188.0 MIT (unchanged licence in `three.min.js`). Feature-detect WebGL 2 before offering the opt-in engine. Geometry is consolidated into a vertex-coloured house mesh plus the ground. Soft directional shadows are refreshed with the furniture, not every frame. Render resolution is lower in motion with a sharp frame on settling, then no animation loop.

## Reproduce
```sh
node make-data.mjs
node check.mjs
node check-scene.mjs
# Optional re-render: Blender 4.3.2, Node, Python+Pillow/NumPy/SciPy, local CPU only
./rebuild-pictures.sh
# Browser capture: pre-existing local Qt / Chromium renderer, no remote hosts
export HOUSE_RENDERER_DIR=/path/to/offline-renderer
./qa-local.sh
./qa-browser-modes.sh
```
Rendering temporarily creates `render-{couple,family,grandparents}.json`. They are generated from checked-in sources and not required to open the page. `pictures/` contains the final original model stills; `shots/` contains real browser screenshots, not handmade UI mockups; `evidence/` contains the textual QA results.

Design rationale and sources: [design notes](sources.html) and [five lines](five-lines.md). For scope, evidence and remaining limitations, see [verification](QA.md).
