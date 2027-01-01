# The wall study

Open `index.html` directly, with the folders beside it. No server, package install, external fonts or internet connection is needed.

**Explore.** Compare the opened and existing kitchen wall with the blue handle: press it, or drag left and right. The same beam stays above the opening. Choose a room below the view. With WebGL2, enter the view or touch the picture itself: drag to look, tap the floor to walk, or use WASD / arrow keys with the picture focused. A floor tap finds a clear route; a room button is a viewpoint shortcut. Without WebGL2 the same control compares six matching, locally rendered room views.

**Enquiry.** Describe your own house or leave fields blank. Review, go back and change a choice, copy the words, or open an unaddressed email/SMS draft. Nothing is sent or stored by this example. No file uploads.

**Sources and scale.** The business and house are invented. The six pictures are original Blender renders, not photographs; the Three.js walk, Blender views and collision checks share `plan.json` and the authored drawing. No property for sale, construction advice, prices or approval are represented. See `five-lines.md` for the brief and sources. Three.js r188 carries the original MIT notice at the top of its local script.

**Reproduce.** Run `python author.py` in this folder to rebuild the local drawing and plan scripts. Run `node check.mjs` (no npm dependencies) for route, height, camera, input, renderer-budget and rest tests. Blender 4.3.2: `WALL_SAMPLES=14 WALL_OUT=/path/to/empty-folder blender -b -t 2 -P render.py`; then `python finish-views.py /path/to/empty-folder` uses local FFmpeg and Pillow to filter sampling noise and write the six small images.

**Graphics checks.** Blender rendered the six views on CPU. Three r188 instantiated the complete scene and used its real ray and camera matrices in Node, with a recording surface instead of a GPU. The available offline Chromium did not expose WebGL2: the fallback was exercised there, not live browser rendering. Physical-device controls, native mail/SMS apps and real GPU frame times are not certified. No external message was sent.
