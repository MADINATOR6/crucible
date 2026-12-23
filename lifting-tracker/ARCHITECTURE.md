# Lifting Tracker: architecture note

Personal powerlifting tracker. Offline-first PWA, plain JavaScript ES modules, no build step, one vendored runtime dependency (three.js, for the 3D map only; see "3D muscle map"). All data stays on the device. Node 24 is installed here (FACT: `node --version` = v24.21.0); tests use `node:test`, so Node 18+ is required.

## Privacy (hard rules)
- The athlete's real workbook and anything derived from it (parsed programme JSON, logs, bodyweight) is **never committed**. `.gitignore` blocks `*.xlsx`, `lifting-tracker/private/` and `lifting-tracker/data/private/`.
- Tests and examples use synthetic data only. Example data shown in the UI is labelled EXAMPLE.
- No accounts, server, analytics or third-party scripts. Fonts are system fonts.
- The athlete's name and phone number from the workbook are not imported into the data model.

## Folder layout
```
lifting-tracker/
  index.html, manifest.webmanifest, sw.js      app shell (PWA)
  styles/                                      design tokens, components
  src/
    core/      units.js e1rm.js prs.js sets.js weeks.js muscles.js schedule.js progress.js   pure logic, no DOM, no storage
    plates/    loading.js                                                         pure plate maths
    import/    xlsx.js programme.js report.js                                     workbook -> programme JSON
    store/     db.js backup.js                                                    IndexedDB + JSON backup/restore
    ui/        app.js views/*.js heatmap.js heatmap-body.js heatmap3d.js barbell.js barbell3d.js charts.js   DOM only
  assets/      body.glb body-front.webp body-back.webp build_body.py build_map2d.py quantize_glb.mjs  3D body, 2D shading, and the scripts that build them
  vendor/      three/                                                             three.js 0.170.0, pinned (3D map only)
  data/        exercises.json                                                     editable exercise + muscle catalogue
  test/        *.test.js, helpers/                                                node --test
  private/     (gitignored) real imported data, never committed
```
Progress statistics (`core/progress.js`): a set's estimated max comes from the RPE chart when it has an RPE, Epley otherwise; a session's point is its best set; light days (top set under RPE 7, or no RPE and under 90% of the best of the previous six weeks) are drawn faded and left out of trends. The kg/week figure and the drawn line are both Theil-Sen (median of pairwise slopes), so one odd day cannot tilt them. The meet-day range is the trend plus a prediction interval from the median absolute deviation of residuals, roughly 90%. It is shown only when the meet is no further ahead than 1.5 times the trend's span (4 weeks minimum) and the range is within ±8%. IPF GL points use the IPF's 2020 classic coefficients.

Dependency rule: `core` and `plates` import only `units.js` and `data/*.json` (passed in as arguments, not fetched). `import` imports `core/units.js` only. `ui` and `store` import everything else. Nothing in `core`, `plates` or `import` touches the DOM, `localStorage` or IndexedDB.

## 3D muscle map
- **Why three.js.** WebGL by hand (loading glTF, orbit controls, picking) would be several hundred lines that three.js already does well, and it is the established library for it. It is the app's only runtime dependency: version 0.170.0, pinned, copied into `vendor/three/` (six files, about 850 KB, MIT licence, integrity hash in `VERSION.txt`), never loaded from a CDN. `heatmap3d.js` and `barbell3d.js` import it with `import()` only when 3D is first shown, so startup and the 2D views don't load it. It and `assets/body.glb` are not in the service worker's install list (that saves about 2.4 MB on the first visit); the fetch handler caches them the first time a 3D view opens, so they work offline from then on. Offline before that, the import fails and the view falls back to 2D.
- **Import map.** The addons import the bare name `three`, so `index.html` carries an inline import map. The CSP still forbids inline scripts; it allows that one script by its SHA-256 hash, and a test fails if the two drift.
- **The model.** `assets/body.glb` (about 1.6 MB, 36 meshes, about 119k triangles; positions and normals stored as 16- and 8-bit integers with `KHR_mesh_quantization`, which three.js reads natively, so no decoder to vendor). Build order: `build_body.py`, then `build_map2d.py` (it reads the float model), then `node assets/quantize_glb.mjs assets/body.glb`; a test fails if the model is not quantized or its bounds are not a 1.80 m figure. The model is built by `assets/build_body.py` in Blender: `blender --background --factory-startup --python assets/build_body.py -- <source.glb> assets/body.glb`. The source is a sculpted mannequin made with Higgsfield's image-to-3D from a generated generic figure (kept out of the repo, in `media-out/higgsfield/body3d/meshy-raw.glb`). The script scales it to 1.80 m and remeshes it into one closed surface. Each muscle is the part of that surface inside its "patch" volumes, which are centred where a ray from inside the body meets the skin. Its outline is snapped onto the patch shape and raised slightly, so the muscles tile the body like an anatomy chart. Mesh names are muscle ids from `data/exercises.json` with `_L`/`_R`; the rest of the surface is `body_skin`, and the outlines between muscles are `body_groove`, drawn dark. glTF axes: Y up, facing +Z, metres, feet on 0. A test reads the GLB and fails on any mesh name that isn't a muscle or `body_`.
- **3D barbell.** `barbell3d.js` builds the bar and plates in code (lathe profiles, so no model file): IPF power-bar dimensions, plate sizes from `data/plates.json` (`drawHeightMm`, `thicknessMm`), weights printed with canvas textures, chrome from `RoomEnvironment` (vendored from the same three.js tarball). `barbell.js` draws the 2D side view from the same sizes.
- **The 2D map comes from the model.** `assets/build_map2d.py` renders `body.glb` from the front and back with each muscle in a flat colour, traces every muscle into an SVG path and picks non-overlapping pill positions, writing `src/ui/heatmap-body.js`. It also renders the sculpt in grey as `assets/body-front.webp` and `body-back.webp`, which `heatmap.js` lays over the colours with `mix-blend-mode: soft-light`, so the 2D map has the sculpt's shading in both themes. Rebuild both after changing the body: `blender --background --factory-startup --python assets/build_map2d.py -- assets/body.glb src/ui/heatmap-body.js assets`. The generated files and the shading images are in the service worker's install list, so the 2D map works offline from the first visit.
- **Fallback.** The 3D button appears only when WebGL works. If the model fails to load or the context is lost, the view returns to the 2D map with a toast. The 2D map and the sorted muscle list stay the accessible, colour-independent views.

## Units
Weights are stored exactly as entered: `{ value: number, unit: 'kg' | 'lb' }`. Maths is done in kg with `1 lb = 0.45359237 kg` (`core/units.js`). Display is in the user's chosen unit to 1 decimal place. A bare number with no unit in the coach's workbook is **assumed kg** (ASSUMPTION: the overview total reads "480kg"); a load with a unit word ("235 pounds") keeps that unit.

## Programme model (output of the importer)
```
Programme { schema: 1, importedAt, source: { fileName, sheetCount }, overview: { results: [{ date: 'YYYY-MM-DD'|null, squat, bench, deadlift, totalText, comment }] }, blocks: [Block], report: ImportReport }
Block     { id: 'b13', number: 13, name: 'Priming', goal: string, instructions: string, weeks: [Week] }
Week      { number, label, target: { squat, bench, deadlift, total } | null, avgCalories: number|null, avgBodyweightKg: number|null, bodyLog: [{ weekday: 'Monday'..'Sunday'|null, bodyweightKg: number|null, calories: number|null, raw }], days: [Day] }
Day       { number, entries: [Entry] }
Entry     { exerciseId: string|null, name, rawName, supersetGroup: 'A1'|null, tempo: string|null, cues: [string], sets: [PlannedSet] }
PlannedSet{ index, repsMin: number|null, repsMax: number|null, repsRaw: string|null, targetRpe: number|null,
            load: { value, unit, raw } | null, loadRange: { min, max, unit } | null,
            actualRpe: number|null, actualReps: number|null, actualLoad: { value, unit }|null, coachComment: string|null, athleteComment: string|null,
            completed: boolean, source: { sheet, row, col }, warnings: [warningCode] }
```
- `completed` is true when `actualRpe` is present or the athlete comment carries a performance note ("did 140", "8 reps").
- The workbook's Load column is **prescribed** for future weeks (loads present with no Actual RPE) and is treated as performed when the set is completed. (ASSUMPTION; confirm with the athlete.)
- Rows and columns are 1-based Excel rows / 0-based columns in `source` (documented in the importer spec).

## Logged-workout model (written by the app, stored in IndexedDB)
```
Session   { id, date: 'YYYY-MM-DD', programmeRef: { blockNumber, weekNumber, dayNumber } | null, note, createdAt, updatedAt }
LoggedSet { id, sessionId, exerciseId, order, weight: {value, unit}, reps, rpe: number|null, isWarmup: boolean, plannedRef: { entryIndex, setIndex } | null, note, createdAt, updatedAt }
Bodyweight{ id, date, weight: {value, unit}, calories: number|null, createdAt }
```
Every record has a stable `id` (UUID), `createdAt`, `updatedAt` and the store carries `schemaVersion`.

### Session swaps (settings)
A logged set's `exerciseId` may differ from its planned entry's: that is a substitution. Three settings fields drive it (`core/swaps.js`, `core/session.js`, sanitised in `store/programme-schema.js`):
```
exerciseSwaps { [fromId]: toId }                                  standing swap, catalogue ids only
sessionSwaps  { 'block:week:day:entry': { from, to, gen } }       one planned session; to === from opts out of a standing swap
skippedDays   { 'block:week:day': { on: 'YYYY-MM-DD', gen } }     a closed day
```
`gen` is the block's identity: `generated.at`, `'example'` for example data, `''` when imported. A record whose `gen` or `from` no longer matches is ignored and pruned on the next write, so positional keys cannot attach to a replaced block. Imported blocks all share `''`, so `app.setProgramme` (and `app.startProgramme`) keeps a session swap or a skip only where that day has the same list of planned exercises in the old and the new programme, in the same transaction; standing swaps stay, unless they were made on the example data. Each table holds 400 records; a full one drops its oldest. `app.exerciseFor(ref, entry)` resolves an entry (session swap, then standing swap, then the plan); with a `setIndex` in `ref` it answers for that set: a logged set keeps its own exercise and a set the workbook marks completed keeps the planned one. The set form and draft recovery use that: a set draft stores the exercise it was typed for (`resolvedId`) and is stale when the set now resolves to another. `app.programmeMerged()` marks a substituted set `completed` with `swappedTo`, the logged numbers in `swapped`, and no actual load, reps or RPE, so the planned exercise is never credited with the substitute's numbers. `fromProgrammeSets` turns such a set into an event for the substitute (Progress, By block) and never reads its planned load as lifted. Both marks exist only in the merged copy; the programme sanitiser drops them from anything stored. `nextSession(programme, isDone, isSkipped, lastLogged)`: the anchor is the last day trained (a skip never moves it). In the anchor's week, unskipped days come in this order: the partly done day the newest set was logged for (`lastLogged`, by `createdAt`), a partly done anchor, the days never started, a day cut short. After that comes the first open day after the anchor, and the programme's last day when nothing is open; Train checks that (`openNextSession`) before it offers a day as the next one. A new set logged in a skipped day removes the skip in the same transaction as the set, and the set's Undo puts it back the same way.

## Calculation contracts (core)
- e1RM: Epley `w * (1 + reps / 30)`; `reps === 1` returns `w`; `reps` must be an integer 1..12, otherwise `null` ("cannot estimate"). It is an approximation and the UI says so.
- Only working sets (`isWarmup === false`, reps >= 1, weight > 0) count for e1RM, PRs and volume.
- PR rules: per exercise and per PR type, the first working set is the baseline and is never a PR; a later set is a PR only if it strictly beats every earlier working set (by date, then order); ties are not PRs. Types: `e1rm` (best e1RM), `single` (heaviest set of exactly 1 rep), `repsAtWeight` (most reps at an exact weight in kg, compared at a 0.01 kg tolerance).
- Weeks run Monday to Sunday (Australia). Weekly hard sets per muscle = sum over working sets of the exercise's muscle weight (1 primary, 0.5 secondary).
- Estimated session dates: the workbook has no block dates (UNKNOWN). `core/schedule.js` assigns estimated dates from a block start date and a Day-N-to-weekday map; the UI marks them as estimates and lets the athlete edit.

## Import pipeline
`xlsx.js` (zip + XML -> cells, with date-formatted cells flagged) -> `programme.js` (find blocks, `Week N` labels and `Day N` headers by searching, never by fixed addresses; classify first-column text as exercise, cue or tempo; parse reps, RPE, loads) -> `report.js` (counts and warnings). The importer is pure and re-runnable; merging imported programme data into the athlete's logged data is the store's job and never overwrites logged sets without asking.

## Verified facts about the real workbook (inspected 2026-10-04, read-only; no personal values recorded here)
- 14 sheets, stored newest-first: `TRAINING OVERVIEW`, `Block 1 - Introduction` .. `Block 13 - Priming`.
- Week groups are 7 columns wide and start where a `Day N` header sits in the first column of the group; **group offsets are not always 7 apart** (Block 3's last two weeks start at columns 22 and 29, not 21 and 28) and one `Week N` label can be missing (Block 5 has 4 week groups but 3 `Week` labels), so groups must come from the `Day` headers.
- 1,465 reps cells are date values (4-8: 276, 4-6: 45, 5-10: 4, 6-10: 841, 8-12: 299); day < month in every one; rule `repsMin = day`, `repsMax = month`. 778 `-` placeholder cells; `.` and blank-space cells are also placeholders. Text rep ranges (`10-15`) exist.
- Target and Actual RPE use 11 very often (accessories; about 1,341 cells) as a "to failure" style marker, plus half steps. Some Actual RPE cells hold bodyweights (84, 84.1, 85.55, 86.5) or typos (`11$`, `6.5.`, `9 (140)`).
- Loads: plain numbers, ranges (`132.5-135`), and text with units (`235 pounds`, `30 kg`, `30 lg` typo).
- First-column text includes **cue/annotation rows** that are not exercises (`CHEST UP`, tempo `030`/`320`/`313`, `SUPERSET`, `3 seconds to knee...`, `1 set then 1 minute rest`, `Deload`, `Average Daily Calories`), mixed with real exercise names on set rows, so classification needs the catalogue in `data/exercises.json` plus cue patterns.
- `Paused on Chest` is its own exercise row directly under `Competition Bench Press`.
- Athlete Comments hold bodyweight/calorie lines (`Monday: 84.1 KG, 2000 Calories`), performance notes (`did 140`, `8 reps`, `Did 200, RPE 8.5`), and, where reps are a range, bare numbers (assumed reps achieved).
- Week labels sometimes carry the planned squat/bench/deadlift for the week: `Week 1 - 165/115/190 [470kg]`.
- Blocks: 4 days per week except Block 5 (3 days, 4 week groups) and Block 12 (3 days, 6 weeks); Block 13 has 2 weeks (in progress).
