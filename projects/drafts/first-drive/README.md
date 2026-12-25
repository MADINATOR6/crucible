# Kerbfolio · First drive atlas

Open `index.html` directly. No server, install, fonts, dependencies or internet required. All art is original vector work. Kerbfolio is a fictional NSW driving school, not a real booking service.

Drag the yellow car onto a stop, tap its sign, or focus the car and use the arrows followed by Enter/Space. Home and End aim at the first/last stop. Selecting a stop again removes it. Pick places in the order you want to discuss them. “Write my note” opens optional details and the complete draft. Copy, Email draft and Text draft do not send; the links have no recipient. Back retains the current session’s choices; reloading starts fresh.

## Checks
- `node check.mjs` tests forward track wrap, independent route data, ordered selection/removal, optional hours including zero, omitted fields, one missing-information line, and identical encoded draft texts.
- Opened the actual file URL in Qt WebEngine 5.15.2 / Chromium 83. The current Chromium launcher on the cloud computer had no browser binary. All seven PNGs are actual browser viewport captures, indexed for size. Checked at full size for clipping, target overlaps and the visibility of the controls. The five stop controls meet 44 × 44 CSS pixels on every requested viewport.
- Checked native pointer tap, pointer drag, a Qt-emulated touchscreen drag, keyboard aim/commit, once-only example interruption, open/back focus, remove, six visitor-supplied fields, invalid hours, recipient-free links and exact clipboard contents. A browser reload cleared the draft. The page loaded only local assets.
- Opened with JavaScript genuinely disabled: the printed town, labels, car and static-preview notice were visible. In a browser reporting reduced motion the car stayed still during the entire example window. No page-script errors observed.
- Review fixes: old-engine label backgrounds and header spacing; landscape and tablet composition, map details and note controls. Drag release now still works if the browser coalesces movement events.

## Limits
The town is a schematic, not a route or an assessment of driving ability. Its leafy blocks are deliberately flat and the car reads smallest in the short landscape view. Not tested on a physical handset, with a screen reader, in current Safari or current Chrome, or in device-specific email/SMS composers. Their recipient-free links were inspected, not launched. No instructor received anything.
