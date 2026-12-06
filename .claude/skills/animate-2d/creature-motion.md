<!-- Gemini (Pro plan) research, 2026-12-02, checked by Claude; referenced from SKILL.md. -->
# 2D Cut-Out Serpent Animation Playbook (Python / PIL, 24 fps)

Built from industry 2D cut-out pipelines (Toon Boom Harmony curve/envelope rigs, Spine path + physics constraints, After Effects Duik springs, Moho bone dynamics, and Lotte Reiniger’s jointed silhouettes) adapted for a code-driven Bakunawa spline/ribbon rig.

---

## 1. Animation Principles & Concrete Numbers (24 fps)

* **Anguilliform / Chinese Dragon Wave Propagation:** Drive lateral undulation along arc length $s$ as a traveling wave whose amplitude grows toward the tail:
  $$\Delta n(s, t) = A(s)\sin(\omega t - k s)$$
  Use $0.8\text{–}1.5$ full wavelengths along the body, $A(s)$ scaling from $0.15\times$ body width at the neck to $1.2\text{–}1.8\times$ at the tail tip, and a cycle period of **18–36 frames** (0.75–1.5 s) depending on speed.
* **Follow-Through & Overlapping Action:** Never peak all joints on the same frame. Offset wave phase down the spine by **2–4 frames per major section** (head → upper body → mid → tail tip). Secondary fins, barbels, and mane tufts lag their parent segment by **2–5 frames** and settle **6–10 frames** after the body stops.
* **Ones vs. Twos:** Animate slow glides and holds on **twos** (12 unique poses/s) for a handmade paper-cut feel, but switch to **ones** (24/s) during fast lunges, bites, tight coils, and splashes so silhouettes do not strobe.
* **Slow-In / Slow-Out & Speed Ramps:** Avoid linear spacing. Ease out of holds and into coils with cubic/quintic curves (e.g., 10% distance in first 30% of frames). Vary cruise speed dramatically: **0.25–0.4×** during stalking coils, **2.0–3.0×** during strikes, and **0.5×** during recovery glides.
* **Eating / Biting Action (24–32 frames total):**
  * **Anticipation (6–8 f):** Pull head/neck back $15\text{–}25\%$ of head length along a curved arc; coil neck slightly; open lower jaw to **55°–75°** and tilt upper cranium up **10°–20°**.
  * **Prey-to-Mouth Scale:** For a clear silhouette read (e.g., swallowing a moon), open gape height should reach **1.3–1.6× prey diameter** at peak anticipation so the gap frames the prey before impact.
  * **Strike / Snap (2–3 f on 1s):** Lunge head forward with **+8–15% stretch** along the velocity vector; snap jaws shut in **1–2 frames** (optional 1-frame smear/teeth flash).
  * **Impact Squash & Overshoot (2–3 f):** Clench **3°–6° past** closed rest angle; squash head/cheeks **8–12% wider** horizontally while preserving area.
  * **Settle & Swallow (10–18 f):** Rebound jaw **2°–4°** then settle over **4–6 f**; send a **+20–35% width bulge** traveling down the neck over **12–18 f**.
* **Moving Holds & Idle Breathing:** Never freeze completely dead. Hold dramatic beats (eye reveal, poised jaw) for **8–16 frames** with a subtle **0.3–0.5 Hz** breathing/bob cycle (**1–3 px** vertical drift, **1°–2°** jaw/fin micro-sway).
* **Path Choreography:** Break up straight A-to-B splines with **figure-8s** (Lissajous / Chinese *Pan Long* loops), **Archimedean spirals** (coiling tight then snapping open), and **S-curves** that cross foreground/background depth planes.
* **Grounding (Water & Shore):**
  * **Entry (3–5 f):** On contact frame, dent waterline; burst a **back splash** behind the body and a **front crown splash** in front over **3–4 f**, with heavy droplets arcing **10–16 f** under gravity.
  * **Submerged Occlusion:** Split rendering at the waterline—tint/darken submerged segments and clip them beneath a foreground wave strip.
  * **Exit (6–12 f):** Drag clinging water sheets/filaments from the chin and fins for **5–8 f** before snapping into droplets; expand an elliptical ripple ring pinned at the exact breach coordinates.
  * **Zero Sliding:** Pin splashes, shoreline foam, ripples, and boat contact shadows to **world-space coordinates**. Spawn new splashes as the serpent moves rather than translating an existing splash sprite with the rig.

---

## 2. Rig Design for a Long Serpent (Python / PIL)

### A. Path & Constant-Velocity Parameterization
1. **Arc-Length Lookup Table (LUT):** Raw cubic Bézier or Catmull-Rom parameter $t \in [0,1]$ speeds up and slows down unpredictably. Pre-sample each spline at $N \ge 1000$ points, accumulate Euclidean chord lengths into $S[i]$, and invert via binary search (`bisect`) to map arc length $s \to t$.
2. **Explicit Motion Curve:** Drive head arc length $s_{\text{head}}(f)$ through a dedicated easing/speed-ramp curve. Place every spine station $k$ at $s_k = s_{\text{head}} - d_k$ along the same LUT so segments maintain true physical spacing without accordion glitches.

### B. Flip-Free Orientation & Smoothing
* **Continuous Angle Unwrapping:** Never feed raw `atan2(dy, dx)` directly into rotation interpolators—crossing $\pm\pi$ causes a 360° whip. Track persistent angles and add the wrapped shortest delta:
  `delta = (target - prev + pi) % (2*pi) - pi`
* **Zero-Tangent Guard:** If $\|\mathbf{T}\| < 10^{-4}$, reuse the previous frame’s normalized tangent.
* **Consistent Dorsal Side:** Define the normal $\mathbf{N} = (-T_y, T_x)$ smoothly along the spine instead of flipping by `sign(T_x)`. If the serpent must reverse facing (left ↔ right), execute an intentional **6–8 frame head-turn/roll** (squash scale-X through a 3/4 or front-facing swap sprite), never a 1-frame horizontal mirror flip.
* **Curvature Clamping:** Keep minimum path turn radius $R_{\min} \ge 1.5\times$ local body half-width to prevent self-intersecting ribbon quads.

### C. Body Ribbon & Cut-Out Segment Architecture
* **Hybrid Ribbon ("Curvelope"):** Build the main torso as a continuous tapered mesh/polygon strip sampled at **24–40 spine stations** (evaluated per pixel/quad via PIL `Image.transform(..., Image.MESH)` or antialiased polygon strip) using a thickness profile $w(s)$. Add **+5–10% width compensation** at high-curvature crests so bends do not pinch thin.
* **Paper-Cut Overlap:** If using discrete painted cut-out plates (Reiniger style), round both ends of each plate around its pivot with **20–30% overlap** so tight S-bends never expose gaps. Add a subtle **1–2 px dark drop shadow** between overlapping layers for paper-craft depth.

### D. Head, Jaw & Rigid Fin Hierarchy
```text
SpineStation[0] (HeadPivot, smoothed look-ahead tangent 2-3% ahead of s_head)
 ├── UpperCranium (pitch +10° to +20° during bite anticipation; squash/stretch scale)
 │    └── Whiskers / Barbels (2-3 point spring chain, 2-4 f lag)
 └── LowerJaw (hinged at rear jaw joint, 0° rest to -75° gape; damped spring overshoot)

SpineStation[k] (Body stations)
 └── Dorsal / Pectoral Fins (RotateMix 0.65-0.85 + damped spring lag ±8° to ±15° from local curvature)
```
* **Spring Lag for Rigid Fins:** Even if fins are rigid cut-out sprites, never lock them 1:1 to spine tangent. Drive fin angle with a critically-damped or lightly under-damped spring ($\zeta \approx 0.6\text{–}0.8$) targeting the parent tangent so fins feather backward during fast surges and fan out on deceleration.

### E. Strict Compositing Stack (Back to Front)
1. Painted sky, moon(s), distant hills (slow multiplane parallax, 0.1–0.3×).
2. Back sea layer + **back splashes** (world-pinned).
3. Submerged serpent segments (alpha-masked below waterline + cool dark tint).
4. Mid sea wave / waterline strip + boats (bobbing out of phase at 0.25–0.4 Hz, rocked by nearby breach impulses).
5. Above-water serpent segments, head, jaw, fins (ordered tail-to-head or depth-sorted on figure-8 self-crossings).
6. **Front crown splashes**, spray droplets, foreground foam (world-pinned).
7. Global paper texture / vignette / subtle grain overlay.

---

## 3. Frame-by-Frame Motion Review Checklist

Scrub the rendered sequence in a frame-stepper (1 frame at a time, plus 0.5× and 1× playback):
- [ ] **Silhouette Clarity:** At 50% thumbnail size or pure black fill, can you read the head, open jaw, and body S-curve on key poses?
- [ ] **Arc Tracking:** Track the snout tip, jaw tip, and tail tip over 5–8 frames—do they trace smooth arcs rather than jagged zigzags or straight lines?
- [ ] **Constant-Speed & Easing:** Does body length stay constant along the spline with no sudden surging at control-point knots?
- [ ] **Zero Flips / Pops:** Any single-frame 180°/360° sprite flips, dorsal-to-belly inversions, or sudden z-order pops at self-intersections?
- [ ] **Joint & Ribbon Integrity:** No cracks between cut-out segments, no bowtie folds or pinched ribbon waists on tight turns?
- [ ] **Wave & Overlap Lag:** Do bends travel head-to-tail smoothly, and do fins/whiskers lag 2–5 frames behind turns and stops?
- [ ] **Bite Readability:** Is there a clear 6–8 f anticipation, a mouth gape larger than the prey, a 1–2 f snap on 1s, and a 2–3 f overshoot/settle?
- [ ] **Water & Ground Contact:** Does the waterline cleanly occlude submerged parts, do front splashes overlap the body, and do splashes/ripples stay pinned in world space with zero sliding?
- [ ] **Alive Holds:** Do pauses breathe subtly instead of freezing like a static PNG?

---

## 4. Common Beginner Mistakes

1. **Stepping raw spline `t` uniformly:** Causes erratic acceleration around uneven control points; always use an arc-length LUT.
2. **Unwrapped `atan2` & vertical-tangent flips:** Causes violent 1-frame spinning or belly-up inversions whenever the serpent swims straight up/down or crosses the $\pm 180^\circ$ seam.
3. **In-phase ("marching") motion:** Updating every segment and fin on the same sine phase makes a serpent look like a bent metal wire instead of a swimming creature.
4. **Rigidly welded fins:** Locking fin rotation 100% to body tangent kills fluid feel; fins need 2–5 f spring drag.
5. **Slow, linear bites with undersized gapes:** A 10-frame linear jaw close reads as yawning, not snapping; a mouth narrower than the moon ruins staging.
6. **Flat water compositing & sliding FX:** Drawing the entire serpent on top of the sea or translating splash sprites along with the serpent breaks physical weight instantly.
7. **Dead holds & uniform speed:** Constant velocity from frame 1 to frame 240 feels mechanical; rhythm needs slow stalking holds, fast snaps, and subtle idle drift.
8. **Sharp knots on Catmull-Rom/Bézier paths:** $C^1$ breaks or tight curvature ($R < 1.5\times$ width) cause ribbon twisting and sudden angular velocity spikes.

---

## 5. Sources

1. Toon Boom Harmony — Curve Deformations: https://docs.toonboom.com/help/harmony-20/premium/Deformations/014_R_Curve.html
2. Toon Boom Learn — About Curve Deformation Rigging: https://learn.toonboom.com/modules/deformation-rigging/topic/about-curve-deformation
3. Esoteric Software — Spine Path Constraints: https://esotericsoftware.com/spine-path-constraints
4. Esoteric Software — Spine Physics Constraints: https://esotericsoftware.com/spine-physics-constraints
5. RxLaboratorio — Duik Ángela (2D Rigging & Spring Automation): https://rxlaboratorio.org/tools/duik-angela/
6. Lost Marble — Moho Manual (Bone Dynamics): https://www.lostmarble.com/moho/manual/index.html?bone_dynamics.htm
7. BFI Sight & Sound — Lotte Reiniger’s Silhouette Animation Technique: https://www.bfi.org.uk/sight-and-sound/features/lotte-reiniger-scissors-make-films-silhouette-animations
8. Pomax — A Primer on Bézier Curves (Arc Length Parameterization): https://pomax.github.io/bezierinfo/#arclength
9. Freya Holmér — The Continuity of Splines: https://www.youtube.com/watch?v=jvPPXbo87ds
10. Animation Mentor — Follow-Through and Overlapping Action: https://www.animationmentor.com/blog/follow-through-and-overlapping-action-the-12-basic-principles-of-animation/
11. Wikipedia — Twelve Basic Principles of Animation: https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation
12. Wikipedia — Fish Locomotion (Anguilliform Swimming): https://en.wikipedia.org/wiki/Fish_locomotion
