# Sources for the Blender skill

Read on 2026-11-16. Everything in this folder was written for Crucible; no file was copied.

| Source | Licence | What we took |
| --- | --- | --- |
| [zwl0520/codex-blender-skill](https://github.com/zwl0520/codex-blender-skill) (`blender-realism`, commit f6121ee) | None stated; its RIGHTS.md grants no reuse. | Ideas only, rewritten in our own words and code: diagnose by physical cause before changing, an issue register, separate modelled / rendered / checked / approved states, and its API pitfalls (quaternion rotation, localised node names, dynamic enums, object scale and textures, ray casts as weak evidence). No text or code copied. |
| [mromidev/claude-blender-skills](https://github.com/mromidev/claude-blender-skills) (`blender-film`, `blender-forest`, `blender-car-film`, commit 567116b) | MIT, Copyright (c) 2026 Mr omi | Workflow lessons: storyboard first, real assets, staged build scripts with a test still after each stage, physics-driven motion, practical lights at night, benchmark samples with denoising, persistent data, baked caches, render only the edit's frames, resumable PNG sequences, check every frame before encoding, audit downloaded `.blend` files with auto-run off, read add-ons before installing, the particle-emitter visibility lesson. Our `render.py` and `audit.py` are new code inspired by its render and audit scripts. Its live socket bridge was deliberately not adopted (any local program could run code in Blender). |
| [ilisho/blender-cmd-rendering-cheatsheet](https://github.com/ilisho/blender-cmd-rendering-cheatsheet) (topic `blender-batch-render`, commit e70609e) | None stated | Command-line facts that are also in the [Blender manual](https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html): argument order, one scene per process, `--python-expr`, `--factory-startup`. Its sleep/shutdown-after-render commands were deliberately not adopted. |

Added 2026-11-19 from videos the user shared (watched, no material copied; the takeaways are restated in our own words):

| Source | What we took |
| --- | --- |
| [Levels of realism in Blender](https://www.youtube.com/watch?v=R-CHTQAezWw) (Mister 3D) | The realism ladder: texture, path-traced light, depth of field, letterbox framing, grade. |
| [10+ Blender Tricks That Will Make Your Renders Cinematic](https://www.youtube.com/watch?v=LIYtVHs9zAA) (Extra 3d) | Starting values for back/side key light, hidden emission planes, lens by subject, DOF blades and ratio, Volume Scatter fog, Mist-pass haze, compositor glare and lens distortion. Its f-stop range was flagged as scale-dependent. |
| [Ultra-Realistic 3D Environment Using Claude](https://www.youtube.com/watch?v=Udahf4a0UwQ) (Mr omi) | A tutorial as the brief, per-shot measurement of a reference clip, scripted world and cameras but asset heroes, render-and-compare loops on cheaper subagents, the wheel motion-blur bug, persistent data for heavy scatter, 16-bit output, sound as its own step. |
| Codex review of this update (2026-11-19) | Corrections: subframe-aware handlers, Mist pass location, PNG vs EXR, persistent-data memory cost, estimates not measurements, lighting as a default not a rule. Later: Constant interpolation for per-shot sun keys. |
| "Claude Blender Workflow" page by Mr omi (pasted by the user, 2026-11-19) | Mostly already here. New: a Defender scan of downloads, a Workbench preview of the whole clip before the final run, steering and suspension bounce in a scripted car rig, one sun angle per shot. Its timing (128 samples with OpenImageDenoise matched 256 samples at about 45% less time per frame) is one machine's benchmark, kept as a reason to benchmark rather than a setting. Not adopted: its Telegram asset links (downloads stay the user's decision, one by one) and its 560k-730k-instance Geometry Nodes scatter (our pitfall stands: keep generated trees small). |
| [How to Make Viral 3D Animations Using Gemini 4 Argon](https://www.youtube.com/watch?v=vycSazWipdw) (GambitDev; transcript read 2026-11-29) | Narration-first shot timing: words per shot, then seconds, then frame count, before building. Not adopted: one-shot monolithic `bpy` scripts (staged builds stay) and its "viral" claim (the creator reported no results yet). |
| [Blender manual, Cycles optimisations](https://docs.blender.org/manual/en/latest/render/cycles/optimizations/index.html) | Albedo pass for the denoiser, caustics and clamping as noise levers. |

The other two repositories under the `blender-batch-render` topic ("Blender 3D Pro" Windows downloads) were not used: Blender is free from blender.org, and repackaged "Pro" Windows builds are a common malware pattern.

MIT licence of mromidev/claude-blender-skills, in full:

```text
MIT License

Copyright (c) 2026 Mr omi

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files
(the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify,
merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR
IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## Trials and sources of 22 December 2026

- Blind trial, one still, one brief, the same model, 40 minutes at most, no downloads: the picture made without the guide won, 2 of 2 judges, both "clear" (photograph at first glance 8 against 6). One pair only. The guide in use then had 4,766 words, most of them about films, add-ons, cloud renders and past projects; the cloud and pitfall parts now stand in their own files.
- Second round with the shorter guide, new pictures, four judges: without the guide again first, 3 of 4, all "narrow" (round one: "clear"). The other picture was a real bedroom, with warm lamp light fading into cool, and a bright patch in the glass shadow; ours had the better objects and stood before a bare wall. That became point 2 and parts of the light and wear points. 
- Third round, two new jobs, the corrected guide, about 30 minutes each side. An old film camera on a map in a train: **2 of 4, a real tie**; every judge took the picture shown second, whichever it was. Ours had the better light and wear, the other the better window and landscape. A market stall at dusk after rain, lit by one bulb: **6 of 6 for the guide, all "clear"**, three judges for each order. Reason in all six: it looks as if a camera took it, close, cropped by the edge, sharp in front, soft behind; the other shows the whole stall in focus and reads as a scene from a game. That became point 1. Wanted from ours: fruit less smooth and alike, crates that differ, a background of more than plain boxes, no other lamps when the brief says one bulb. The points added after this round are not tested.
- Bevelled edges catch highlights ([Blender manual](https://docs.blender.org/manual/en/latest/render/shader_nodes/input/bevel.html)); the apparent size of a light sets how soft it is ([Strobist](https://strobist.blogspot.com/2007/07/lighting-102-unit-21-apparent-light.html)); AgX and Khronos Neutral ([manual](https://docs.blender.org/manual/en/latest/render/color_management/displays_views.html)); albedo pass for the denoiser ([manual](https://docs.blender.org/manual/en/latest/render/cycles/render_settings/sampling.html)); brighter sky, sensor noise, film grain and bloom in 5.x ([release notes](https://developer.blender.org/docs/release_notes/)).
- Same light and camera, one change at a time, and a finished render as a guide for a video model: [Evan Burger](https://www.youtube.com/watch?v=Lsiz7mzwrRM), sponsored by Higgsfield.
