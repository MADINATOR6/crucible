# Lifting Tracker

A personal powerlifting tracker that follows your coach's programme. It works offline, runs on a phone and a PC, and keeps every byte of your data on your device: no accounts, no server, no analytics, nothing loaded from other sites, system fonts only.

## What it does

- **Train.** The next unfinished set is shown first with large weight, reps and target RPE, plus a Log set button above the mobile navigation. Logging advances the focus and starts the rest timer. Expand Full workout to see every exercise, edit a set or open warm-ups. **+ Log** records anything outside the programme.
- **Swaps and skipped sessions.** Equipment taken, or a shift got in the way: **Swap exercise** replaces a planned exercise with a similar one for that session or every time it is planned, and **Skip session** closes a day so the next one comes up. Train the week's days in any order; a day you have not started stays owed until you train or skip it, or start the next week. Details under "Swaps and skipped sessions" below.
- **Coach.** A primary tab for the training review and block builder: describe a request, review an unsaved draft, then add it to the programme. Editable choice chips and a comparison with the learned template show exactly what will change.
- **Muscles.** A front/back body map coloured by weekly hard sets per muscle, with the number on every region (colour is only a guide). Tap a region to see which exercises contributed. Programme week or calendar week, done or planned. **3D** shows the same colours on a body you can turn and zoom; tap a muscle for its number and exercises. It falls back to the flat map where 3D isn't available.
- **Share images.** Plates, Muscles and each Progress lift chart have a Share image button for an Instagram story: the loaded bar with just its total (its loaded end pointing right or left, picked beside the button), the front and back heat map with its week and colour key (1080 × 1920), or a lift's estimated max, kg per week and chart. No branding; the background is transparent (to sit on a photo), dark or light, picked beside the button. Share image opens the share sheet on Android (elsewhere the file downloads); **Save image** always saves the PNG to the phone's Downloads, transparency included.
- **Weekly summary.** Optional notification (Data screen) with the last 7 days' sessions and sets and each lift's estimated max and trend. Android Chrome with the app installed; the app keeps the text on the device and Android shows it about once a week.
- **Progress.** One chart per lift: each session's estimated max (from the RPE chart when the set has an RPE, Epley otherwise), light days faded and left out of the trend, an outlier-resistant trend with kg per week, block bands, PR stars, and a meet-day projection with its likely range when the data supports one. Tap or drag a chart to read any point. Also: current form with the change on 4 weeks ago, total with IPF GL points, weekly sets and intensity, "same weight, lower RPE" signals, PR feed, planned vs actual RPE, and per-block bests. The meet date is set in the Progress options; the IPF GL category is your sex under Body & energy → Your details.
- **Eat for your goal** (top of Body & energy). Pick lose (gentle 0.25%, steady 0.5%, fast 1% of bodyweight a week; Helms et al. 2014), maintain, or gain (lean 0.25%, faster 0.5%; Iraki et al. 2019) for a daily calorie target using the energy of a kg of change for your body (Hall 2008: lean share 10.4 ÷ (10.4 + fat kg), 7.6 MJ/kg lean, 39.5 MJ/kg fat; the 7,700 kcal rule without a body fat %), with protein 1.6–2.2 g/kg (Morton et al. 2018; 2.3–3.1 g/kg lean mass when cutting with a body fat %), fat 0.5–1.5 g/kg (15–30% of calories when cutting) and carbs for the rest (flagged under 3 g/kg). Never below resting burn or 1,500 / 1,200 kcal. Maintenance starts as the 7-day average of the daily energy estimate; log calories eaten with your weigh-ins and after 2 weeks (14 intake days, 8 weigh-ins over 28 days) it is measured instead: mean intake minus the Theil–Sen weight trend × that energy per kg.
- **My meals** (under Eat for your goal). Build a plate from your usual foods (meats, white or brown rice, bread, Weet-Bix, Cornflakes, vegetables for curries and soups, butter, honey, full-cream milk, coffee) with values from the Australian Food Composition Database (FSANZ, Release 3.0); solids per 100 g, honey, milk and coffee per 100 mL as AFCD lists them, with an Australian 20 mL tablespoon and 250 mL cup. Live totals of kcal, protein, fat and carbs; save plates as meals and log them in one tap with Undo; add your own foods (such as PBfit) from a label. There is room for 50 own foods and 30 meals of up to 15 foods; past that the app says so, and what you typed stays in the form while you delete one. The day's eaten total shows against the calorie and protein target, and a past day feeds the measured maintenance once you confirm its food log was the whole day. The food log and those confirmations are in JSON backups (backup format 5; an older copy of the app refuses a newer backup rather than dropping what it does not know).
- **Body & energy** (second tab in Progress). Daily energy: sleep at your resting burn, each lifting session, cardio, sport and nursing shifts you add, the rest of your waking day as everyday movement (mostly sitting 1.3, mixed 1.5 or on your feet 1.8 METs, your choice) and digestion (about 10%), with a breakdown and a tap-to-pick 7-day chart. Quick-add buttons repeat your last few activities (for example "Typical shift · 8 h") in one tap, every add has Undo, and a day whose sleep and entries add up to more than 24 hours is flagged as a likely duplicate. Also calories per lifting session, bodyweight, and Your details (height, birth year, sex, optional body fat %, sleep hours). Activities use 2024 Compendium of Physical Activities METs (MET × 3.5 ml O₂/kg/min × bodyweight × time): lifting 3.5–6 (codes 02054/02052/02050, banded by the session's RPE, timed from when its sets were logged; pauses over 15 minutes count as 15, and sessions typed in later get no estimate), nursing shifts as whole-shift averages, quiet 1.8 / typical 2.3 / busy 3.3 (11600/11650/11610; ward nurses are active about 27% of a shift by accelerometry, Chappel et al. 2023), and walking, running, hiking, gym cardio, cycling, swimming and sports at their own codes. Resting burn is the ten Haaf & Weijs (2014) athlete equation (lean mass with a body fat %, else weight, height, age and sex). Train shows today's session estimate. Without heart rate, roughly ±30% on activities. Cardio and work entries are included in JSON backups.
- **Plates.** An interactive barbell: tap or drag plates on, type a target, or build a warm-up ladder. The side view shows one end of a power bar to scale (real plate diameters and thicknesses, printed weights, collar); **3D** shows the whole loaded bar to turn and zoom. kg and lb never mix silently. Includes a meet attempt planner (a suggestion, not advice).
- **Data and settings.** The persistent gear button opens workbook import, units/theme, JSON backup/restore and CSV export.

The first time you open it, it shows clearly labelled **example data** so you can explore. Then either:

- **Import your coach's workbook** in **Data**. The import asks whether the workbook's past weeks count in Progress and Coach, or you start clean and only what you log in the app counts. A switch in Data changes it later; nothing is deleted either way.
- **Start without a workbook** in **Coach**, if you are new to lifting or back from a break with no programme. Enter a best recent set for squat, bench and deadlift (leave any you are unsure of blank), pick 2, 3 or 4 training days, and tick "coming back from a break" if you are. The app builds four weeks of squat, bench and deadlift as your own programme, lighter in week 1 after a break. From then on the Coach reviews what you log and builds your next blocks, the same as for a workbook athlete.

## Run it

Requires Node 18 or later (checked here on Node 24). No install step: the one library, three.js for the 3D map, is already stored in `vendor/three/`.

```bash
node lifting-tracker/dev-server.mjs
```

Open `http://127.0.0.1:5173/`. Tests (from the `lifting-tracker` folder):

```bash
cd lifting-tracker && node --test
```

Those run in Node against stub elements. The browser smoke tests drive the real app in a real browser (Chrome and a phone-sized viewport) over the example data, and cover what the Node suites cannot: IndexedDB, event wiring, layout and the service worker. They need `@playwright/test`, a development-only dependency — the app itself still ships with no build step and one runtime dependency.

```bash
cd lifting-tracker && npm install && npx playwright install chromium
```

```bash
cd lifting-tracker && npx playwright test
```

They start their own dev server on port 5174. A push does not run them: the workflow that did is archived (`archive/github-workflows/pages.yml`).

## Coach: the block generator and training review

Open **Coach** from the main navigation. It does three things.

1. **Coach's review.** It reads your history and says what is working and what to improve, in order of priority, with the numbers behind each point: stalled or falling lifts (weekly best e1RM trend), a lift lagging the other two (strength ratios), effort running above or below the plan (your RPE against the coach's), effort creeping up week on week, missed sessions and which day gets skipped, muscles with very little or very high volume, no heavy work lately, possible weak spots from variation numbers (paused bench, tempo deadlifts, high bar vs low bar), cues your coach keeps repeating, bodyweight trend, and deload timing. Most points come with a button that builds the fix into the next block. It is a set of rules from common powerlifting practice, not a diagnosis, and every point shows its confidence.
2. **Describe.** Type a request (for example, "top single block, 4 days a week, 6 weeks" or "top triple and 3 back-offs at 90%, cap RPE at 8.5") or tap a goal, then **Build draft**. Choice chips show what was understood; tap one to edit its setting. Advanced settings and e1RM overrides stay folded until needed. Unsupported or conflicting wording stays visible for review.
3. **Review and add.** The draft compares days, weekly sets, main-lift style and maximum main-lift/variation RPE with the learned template. Loads use your history, rounded to 2.5 kg; weekly progression, deloads, accessory rotation, volume maps and explanations remain available. Building or applying a coach suggestion never saves a block. **Add to programme** is the separate save step; changing settings or source data requires rebuilding the draft. **Re-load remaining weeks** recalculates unfinished weeks later from your latest numbers.

What each goal does: *maintenance* keeps intensity but cuts main-lift sets by about a third and accessories by one set, holds loads flat and ends with a heavy single check-in; *return* starts at about 94% (more for longer breaks, down to 80%) and climbs to 100%; *specialise* adds a set to one lift's work and trims the others' variations; *volume* adds sets; *peak* sharpens towards singles; *deload* is an easy block. Details: `GENERATOR.md`.

## Calibrated plates

The Plates screen has a **Calibration** card. In Calibrated mode (kg) it shows how far the plates you loaded can be from the number on them, using the IPF disc table (25 kg may weigh 24.9375 to 25.0625 kg, and so on), so a loaded bar reads as a band such as 99.75 to 100.25 kg of plates. Gym plates carry no guarantee, and lb plates have no federation table. Under **My plates** you can enter what each plate size actually weighed on a scale; the card then shows your real total.
## Put it on your phone

The app is plain static files with nothing private in them, so it is safe to host anywhere that serves HTTPS (GitHub Pages, Netlify, Cloudflare Pages, your own server). Your training data never goes there: it lives in your browser's storage on each device.

**Live copy: https://madinator6.github.io/crucible/** — the version of 25 November 2026. A push no longer publishes the app: the workflow that did is archived (`archive/github-workflows/pages.yml`), and bringing it back is its own task.

1. Host the `lifting-tracker` folder as a static site over HTTPS.
2. Open the site on your phone. iPhone: Share → Add to Home Screen. Android: menu → Install app.
3. Open it once while online so it can cache itself; after that it works offline.
4. Import your workbook on the phone, or restore a JSON backup exported from your PC. The two devices do not sync; use backups to move data.

**Quick try on the same Wi-Fi (no hosting).** On the PC run `$env:HOST='0.0.0.0'; node lifting-tracker/dev-server.mjs` (allow Node through the firewall on Private networks if Windows asks), then open `http://<the PC's Wi-Fi address>:5173/` on the phone (find it with `ipconfig`). Plain http on a LAN address has no service worker, so there is no offline use or home-screen install; data still saves in the phone's browser. Close the server when you are done; it serves only this folder and never `private/`.

Browsers can clear site data. Export a backup now and then (Data → Export backup).

## Importing the coach's workbook

Data → **Choose .xlsx**. The file is read in the browser and never uploaded. The importer:

- finds Week and Day headers by searching (layouts differ between blocks);
- turns Excel's date-mangled rep ranges back into ranges (a cell showing 6 Oct was typed `6-10`);
- ignores `-` and `.` placeholders, keeps tempo and coaching cues, and warns (never silently fixes) about RPE above 10, loads with units like `235 pounds`, and anything it does not understand;
- does not import the athlete name or phone number, and redacts long digit runs in free text.

The import report in Data lists counts, warnings by type and every cell it could not place. Importing again replaces the programme; your logged sets stay.

**Dates.** The workbook has no dates. Charts place sets using a start date you set in Data (default: the START row of the overview sheet) and assume blocks follow each other week by week. Treat those dates as estimates.

Newly logged sets use the **Actual session date**, initially today. Choose a different date explicitly to backfill a workout. Editing keeps the saved date. Save, edit and remove offer Undo for the latest set change; a later data change makes an older Undo unavailable. Swipe the Undo message or rest timer left or right to dismiss it, or use its close button. Dismissing Undo keeps the saved set; dismissing the timer stops it. Saves retain your expanded workout/settings sections and position.

Unsaved set inputs and Coach requests/settings are kept on this device. After reopening, choose Resume for a set, or build a fresh Coach draft from the recovered inputs. Nothing is logged or added automatically. Set inputs only resume for the exercise they were typed for: after a swap the app says that they no longer match. Cancel/Discard clears the applicable inputs; replacing data clears both drafts. Drafts are excluded from JSON backups. If storage is unavailable, recovery is only temporary and the app warns you.

Workbook import and JSON restore show a preview with counts and replacement details before Apply. You can back up first or cancel. A preview becomes stale if training data changes; choose the file again.

Data shows the loaded app version and update status. A ready update can wait until after your workout; **Apply update** reloads the app only when you choose it. Open online once to install the offline files.

### Swaps and skipped sessions

**Swap exercise** (on the current set, and on each exercise under Full workout) lists similar exercises first: the same movement, then exercises that train mostly the same muscles (the editable muscle lists in `data/exercises.json`; a lift from another family, such as a deadlift for a squat, is never suggested). Every catalogue exercise is under **All exercises**. Choose **This session** for that planned day only, or **Every time** for a standing swap wherever that exercise is planned, until you change it back.

- Reps and target RPE stay as planned. The planned weight is for the planned exercise, so it is not shown or pre-filled: the form starts from your last logged set of the substitute, and the one-tap tick opens the form instead of logging the planned weight.
- A set logged with a substitute ticks off the planned set, and its numbers count for the substitute everywhere (estimated max, PRs, muscles). Nothing is credited to the planned exercise, and the coach's review and block re-loading see the set as done without numbers for the planned lift.
- Sets already logged keep the exercise they were logged with, and an exercise finished as its substitute keeps the substitute's name. To change a logged set, open it, remove it and log it again.
- A set your workbook marks as done was done as planned: a swap never renames it, and editing it logs the planned exercise.

**Skip session** (or **Skip the rest** once a set is logged) closes a day. It deletes nothing. **Un-skip** on that day reopens it, and so does logging a new set in it (Undo of that set skips the day again). You can skip a day in advance; the days before it stay on offer. The coach's review still counts a skipped session as missed: a skip records a decision, it does not make the work done.

**Next session.** Within the week you last trained, the app offers in this order:

1. The day in progress: the one you logged your newest set for, until it is finished or you choose **Skip the rest**.
2. The days you have not started, in order, so training Day 3 before Day 2 brings Day 2 back afterwards.
3. A day you cut short and followed with another one, before the week is left.

Then comes the next week. Starting a later week leaves the gaps of the earlier one behind: they are history and are not offered again. This is a change from earlier versions, which dropped a day once a later one had been trained. When nothing is open any more, Train says that there is no next session.

Swaps and skips are stored with your settings on the device and travel in the JSON backup. They belong to the block they were made in, so they do not follow a generated block that is removed and built again, or carry over from the example data to your own programme. When you import a workbook over another one, a skip or a **This session** swap stays only if that day plans the same exercises in both; importing the same workbook again keeps them all. **Every time** swaps stay, because they are your preference. Switching to the example data and importing from there starts without any of them.

### Samsung workout check

After a release is published, open the installed app online and check its version in Data. Apply an offered update after your workout; if an older installation cannot offer updates, close every browser tab and installed window for this site, then reopen online. Back up your data before testing. Check these on your phone:

1. Open a workout and confirm the actual date is today; choose a past date and check the Backdated label.
2. Open a set with the keyboard visible. Enter invalid reps, try Save, and confirm the error focuses Reps without losing your weight.
3. Correct and save, tap Undo, then save again. Check the next set, timer, and form controls remain reachable.
4. Leave an unsaved set, close/reopen the app, then Resume or Discard. Try the same with a Coach request; it must not add a block by itself.
5. Turn on airplane mode and reopen. Confirm the workout and saved data still load. Reconnect, preview a backup, then Cancel and confirm your records are unchanged.
6. If Data offers an update, leave it waiting during a set; apply it after the workout and confirm the data remains.

Browser checks do not verify the Samsung keyboard, home-screen lifecycle, vibration or screen wake lock. Those need this physical-device pass.

## Maths and rules (so you can check them)

- Weights are stored as entered with their unit; all maths is in kg with `1 lb = 0.45359237 kg`.
- Estimated 1RM = Epley `weight × (1 + reps ÷ 30)`; 1 rep returns the weight; above 12 reps there is no estimate. It is an approximation.
- PRs: the first working set is a baseline and never a PR; a PR must strictly beat every earlier working set; ties are not PRs. Types: best e1RM, heaviest single, most reps at an exact weight. Warm-ups never count.
- Weeks run Monday to Sunday.
- Hard sets per muscle: a primary mover counts 1 per set, a secondary mover 0.5. These weights are estimates, not research. Edit them in `data/exercises.json` (the same file defines exercise names, aliases and coaching-cue patterns for the importer).
- Plate colours: 25, 20 and 15 kg follow the IPF Technical Rulebook (red, blue, yellow); 10 kg and under may be any colour, so those are convention and editable in `data/plates.json`. Competition collars are 2.5 kg each (the rulebook gives bar plus collars as 25 kg for the 20 kg bar). Check the rules of the federation you compete in.
- IPF GL points are available in Progress when bodyweight and sex are set. Wilks and DOTS are not included.

## Privacy

`.gitignore` blocks `*.xlsx` and `lifting-tracker/private/` so a workbook can't be committed by accident. Tests use synthetic data only. The service worker handles same-origin requests only.

## Layout

```
index.html  manifest.webmanifest  sw.js  styles/app.css  icons/
src/core/    pure logic (units, e1RM, PRs, weeks, muscles, schedule, lifts, RPE chart and deltas, attempts, athlete model, template, generator, request parser, coach)
src/plates/  plate loading and warm-up ladders
src/import/  workbook reader (zip + XML, no dependencies) and programme importer
src/store/   IndexedDB storage, JSON backup/restore, CSV
src/ui/      views, heat map (2D and 3D), barbell, charts, state
data/        exercises.json (editable), plates.json (editable)
assets/      body.glb (3D body), the 2D shading images, and the Blender scripts that make them
vendor/      three.js 0.170.0 (pinned; see vendor/three/VERSION.txt)
test/        node:test suites
```

See `ARCHITECTURE.md` for the data model and the verified facts about the workbook layout.


## Cross-device quality update (lt-v21)

The same static app targets current Chrome, Edge and Firefox on Windows/macOS, Safari on Mac/iPhone/iPad, and Chrome/Samsung Internet on Android. Core logging, charts and JSON backup do not require installation, notifications, vibration, wake lock, 3D or file sharing. Those optional features depend on browser support. If file sharing fails, image export offers a normal download; check browser downloads or the Files app on Apple devices. Private browsing and blocked storage can prevent persistence; heed the in-app storage warning.

- Train shows your last actual working set for the same exercise, up to the selected date. The log sheet's **Use last numbers** copies its weight and reps with unit conversion. Enter the new effort yourself: old RPE is deliberately not copied. Nothing saves until **Save set**. A form whose source set changed is refused.
- Progress offers **All history** or **Logged sessions only** for strength charts, totals, weekly load and same-weight effort comparisons. Coach notes, personal records and workbook comparisons still use full history, as labelled. Imported dates remain estimates after assigning a block start.
- A running rest timer resumes after reloading the same tab where session storage is available. Dismissing it clears recovery; expired alarms are not replayed. Closing a tab or an OS killing the browser may discard session storage.
- Sheets support keyboard Tab/Shift-Tab, Escape and focus return. Phone controls use at least 16px text to avoid iPhone form zoom. Safe-area spacing and landscape are supported. Installation remains optional.

### Installation and device verification

Serve over HTTPS for installation and offline use. On iPhone/iPad use Safari's Share menu, **Add to Home Screen**; on Android use the browser's install option. On PC/Mac use a normal browser tab or its install option if offered. Devices keep separate data; transfer JSON backups deliberately. No cloud sync is added.

Before calling a release verified on a device, run the Samsung workout check above plus these checks on that device: portrait and landscape at 320px and wider; 200% desktop zoom; keyboard-only navigation and dialog close/focus return; input with the on-screen keyboard visible; log/edit/Undo; reload during rest; export and restore a synthetic backup; reopen offline after installing the cache online. Check Safari/iOS file export via Files. Native keyboard, OS lifecycle and notifications require physical hardware, not just responsive emulation.

For the real-IndexedDB concurrency smoke page, start the dev server and open `/test/browser/storage.html` on localhost. It uses a separate synthetic database and never opens the athlete database. It is a manual browser check, separate from `node --test`. Browser automation was disabled in the implementation session, so this page and physical-device checks were not executed there.

Further product work remains separate: flexible session scheduling/substitutions, personal coaching calibration, readiness tracking, a consolidated meet workflow, nutrition logging refinements and conflict-aware device sync. No training or nutrition formulas changed in this update.

When another tab changed training data and a stale action is refused, the app refreshes before reporting the conflict. Review values before retrying; reopen a changed set or recreate an import preview from the file. If the refresh fails, reload the page as the message instructs. Cross-tab notifications also refresh supported browsers automatically, but delivery is asynchronous.
