# Pleatmere · fictional pre-opening studio

Open `index.html` from this folder. The first picture is an original, locally rendered model. Nothing needs to be installed for viewing; keep the folder together. No hosted assets, account, storage, real availability, recipient, booking or submission.

**Explore.** Choose Reformer, Mat or Stretch to set out the studio and see an explicitly fictional free-place count. Rooms opens six eye-level views. A WebGL2 browser offers **Enter 3D walk**: tap the floor, drag to turn and look, or use WASD; the arrow keys move forwards/back and turn. Switching back to still views works at any time. The three practice controls and enquiry builder also work without WebGL. With JavaScript disabled, ordinary links open the original room pictures.

**Enquiry.** Only explicit choices enter the draft. The initial example is not a personal preference. Missing answers appear together on one final “Not said yet” line. Copy the text or open an unaddressed email/SMS draft; nothing goes to a studio.

**Model.** `plan.json` records millimetre coordinates, the six rooms, 3,250 mm ceiling, doors and sliding leaves, stands/targets, furniture envelopes and the visitor's 210 mm collision radius. The camera is 1,600 mm above the floor; both angular gates are capped at 65°. The eight original reformers measure 2,360 × 740 mm including their hardware, with exposed rails, padded footbars, shoulder stops, ropes and a floating carriage. This is a concept, not a building survey or accessibility certification.

**Source.** `tools/build.py` writes both the canonical plan and the matching browser scene. Blender's CPU still renderer and Three's live renderer share the same geometry recipe and camera positions. The exact local Three.js r188 library retains its MIT licence (SHA-256 `14fd063e27435ce518b2c12ae0d8c3062f0d545d18e87ba3ee6ad6a59b3cd711`). All models, room pictures, line icons and materials are original. Brand search and equipment reference: `five-lines.md`.

**Checks.** Run `node check.mjs` and `node tools/mesh-check.mjs`. The first checks the shared plan, all four setup states, 100 mm entrance routes, 25 mm path sweeps, level-specific collision and door clearance. The second builds the actual Three meshes and exercises camera pose, field of view, walking, looking, a raycast floor tap and a sleeping render loop on CPU. Its substitute rendering backend never purports to test GPU pixels.

The `shots` directory contains viewport and room captures, the first picture before scripts, and the enquiry. The available offline Qt browser does not advertise WebGL2, so its genuine page captures show the rendered-still path, not a live GPU canvas. No physical phone, GPU-driver performance, external mail/SMS handler delivery or public hosting is claimed.

For repeatable browser checks, point `RENDER_PAGE` at the trusted offline viewport-capture executable. `python tools/capture.py views pre states rooms qa` drives ordinary page controls, checks all local picture files, and captures the layouts. `python tools/behaviour-check.py` checks early input and a simulated reduced-motion preference. These are release tools, not website dependencies.
