# Finish a page: proposed additional check

Use this on a **local, invented-data demo only**. Do not use a live site, signed-in profile, private workbook, or a folder containing client records. This is an experimental check, not a demonstrated release gate. The original showpiece check and independent judge still stand.

From this directory, with Node 20+ and the team's existing Playwright/current Chromium:

```sh
node finish.mjs ./fixture --out ./lamp-review
```

Replace `./fixture` with the finished folder. The folder needs an `index.html`. The output folder **must not exist**. Nothing is installed, served, published, or sent. It does not call an AI. On Windows it also tries the existing user-profile mcp-stack Playwright and standard Chrome install. For a nonstandard **existing** installation use the team's `CRUCIBLE_PLAYWRIGHT_DIR` / `CRUCIBLE_CHROME_EXE`. A browser without its normal sandbox is not accepted.

**Read the outcome:** 0 passed; 1 page, contract or pack faults; 2 usage/output error; 3 browser unavailable; 4 time budget expired. See the bullet list on stderr and `result.json`. A timeout explicitly fails and saves partial counts, not a pass. New runs use fresh output folders. An acceptance run is budgeted at 110 seconds, leaving headroom under two minutes; successful runtime on the target PC has **not** been demonstrated.

## Tell the checker what should happen

Copy the fixture's `page-test.json` beside a finished page (or pass `--plan /another/folder/page-test.json`). This is data, not an executable test script. Without it, the command takes visual inventory but exits nonzero; it cannot know whether a button did the right thing from pixels alone.

- **scene** identifies the actual illustration or result, not the surrounding page. **message** identifies the visitor's draft text or textarea, not the button that opens it.
- A **state** specifies a name and `open`, the sequence of tap selectors that reveals it. The untouched initial view (with `open: []`) is required. Include drawers, changed selections that reveal more controls, and the message state (`message: true`). Controls made available only by non-tap setup need an already-prepared local demonstration state; they are not silently counted as tested.
- Give each enabled control a unique CSS **target** in its state. Each needs both a tap and a keyboard action; ranges, draggable elements and ARIA sliders need a drag. For any canvas/drawing whose gestures are not exposed in the DOM, explicitly declare the surface and its keyboard equivalent. Native/ARIA controls and visible focusable/click/drag markup not declared in a visited state are faults. This is not a proof about undeclared states, shadow trees or arbitrary JavaScript event listeners.
- Each gesture begins from a fresh isolated copy of the packed page, replays the state's opening steps, then must change the specified outcome to its expected value. Assertions must start false. A sound, banner, spinner, or pixel change elsewhere cannot satisfy a specific text/value assertion. Entering text can be tested with optional `type` after tap/key, using invented text only.
- Outcome fields: `text` (whitespace-normalised), `value`, `visible`, `checked`, `aria-…` or `handoff`. A mail, SMS or telephone **anchor** can assert a trusted activation such as `{"target":"#mail","field":"handoff","equals":"mailto:unaddressed"}`. It records only scheme and presence/absence of a recipient, prevents native handoff and sends nothing. This is not recipient/body validation. Use separate assertions for the visible message. Do not use real recipients.
- `at`, `from` and `to` are fractions of target width/height, each strictly between zero and one. Keyboard tests Tab to the target; they do not force focus. Drags use a touch sequence on phones/short landscape, a mouse on the larger screens.

## What the judge gets

Eight CSS viewports: **360×740, 390×844, 720×900, 1440×900, 1200×560, 1920×940, 844×390, 320×568**. A completed run with a valid plan writes a labelled `judge.jpg` with 24 slots (pre-script, running, message for each size), individual JPEGs, `packed.html` and the JSON result. Missing shots are labelled, not replaced with another size. A run that cannot start writes only the result. A timed-out run may have individual shots but no final sheet.

The first scene is photographed with scripting disabled and without sandbox script permission. A second, script-enabled copy has an opaque origin and an independent content policy. The checker verifies that both ordinary browser storage objects are inaccessible. The sandbox omits form, navigation, popup, download and same-origin grants; inline scripts only, inline styles, data fonts, data/blob images. Browser context is offline, service workers are blocked, HTTP requests aborted, WebSockets denied. No wildcard host exception for the test. Page errors, console errors, missing assets, clipped or tiny message text and measurable low solid-background contrast are faults. The dark/light complexity of a real scene and message backgrounds under pictures still need the judge.

**Packing scope:** classic local scripts (including defer), embedded scripts/styles, ordinary CSS URLs, local pictures and data fonts. Deferred classic scripts are appended in document order at the end of the body. A page depending on exact script location, special script timing, asynchronous asset construction, a module graph, responsive srcset or CSS imports requires a prebundled index or a page repair. Do not change a policy to make a pack pass. Only referenced presentation assets are read. No crawling directories or executing the project's Node scripts. Size caps: 20 MiB per linked asset, 60 MiB cumulative linked assets, 32 MiB entry HTML. Use only trusted project files, not attacker-controlled bundles.

## Regression

```sh
node --test test.mjs
```

Runs the real entry point against the invented lamp plus a broken twin on a supported browser. Expected good run: 8 rows, 56 successful gestures, 24 pictures, verified storage denial, under 110 seconds. Expected broken twin: a blank scene, a no-op keyboard action, an unmapped button and a vertically clipped note are reported. No browser: the browser comparison is **skipped** and the actual page command exits **3**. See [REPORT.md](REPORT.md) for what really ran.
