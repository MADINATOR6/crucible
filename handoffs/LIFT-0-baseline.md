# LIFT-0 baseline (2026-12-07)

`git mv archive/lifting-tracker lifting-tracker`, no content changes. Node v24.21.0. Pages workflow still archived.

- `node --test` (in lifting-tracker/): 446 tests, 445 pass, 0 fail, 1 skipped (`opt-in real workbook structure`, skips without `LT_REAL_WORKBOOK`; by design).
- `npm.cmd install` then `npx.cmd playwright test`: 27 tests, 26 pass, 1 skipped (`[ios] the service worker installs and the app opens offline`: `test.skip` on WebKit, which cannot emulate offline; by design). Projects: chromium, android, ios.

No failing tests to fix. Step 4 of the master prompt (general fixes) therefore starts from a green suite; its bugs must be found by inspection and new tests.

Untested: iOS offline service worker (WebKit cannot emulate it; needs a real iPhone, user).
