# SHOWPIECE-2: the page checker in the cloud, and its two safety points

Owner: Claude. Type: implement. Class: normal. Risk: low. Reviewer: Gemini or Codex (no agent's own access is touched).

## Goal

1. User request, 2026-12-21: "MAKE SURE CLOUD GETS THE BENEFITS TOO!" The guide from SHOWPIECE-1 must work in a cloud session, and `cloud/README.md` must say how.
2. The automatic security check of the SHOWPIECE-1 push named two medium points in `scripts/page-check.mjs`. Both are real:
   - its small web server handed the page under test every file in the page's folder, `.env` included, and the page may talk to other hosts;
   - Playwright starts Chrome with `--no-sandbox` unless told otherwise, and the checker also opens addresses on the web.

## Write allowlist

`scripts/page-check.mjs`, `scripts/flow.mjs`, `cloud/README.md`, `EXTERNAL-TOOLS.md`, `LESSONS.md`, `tasks/SHOWPIECE-2.md`

## Decisions

- Refused inside the folder: every name that starts with a dot, `*.pem` and `*.key` (the same list `scripts/sync-mirror.ps1` skips). Judged on the real path, with `realpathSync.native`, so a short Windows name (`ENV~1`) does not slip through. No list of allowed endings: a page with an unusual asset would then fail the "no missing file" check.
- Refused with exit 2, judged on the real path: a folder that holds the home folder (home itself, a link to it, `C:\Users`, the drive), because well-known secrets lie there at names a page can guess; and a single page directly in a first-level folder of home (Downloads, the desktop), because its neighbours are private files. The same two rules hold for OneDrive, where Windows keeps the desktop and the documents on the user's PC. A folder given as the target is meant, so it passes.
- Not refused: a secret with an ordinary name (`credentials.json`) in the page's own folder. A list of such names would also hit `secret-garden.jpg`; a page from a stranger belongs in a folder of its own.
- `chromiumSandbox` is on everywhere except for root (a cloud container), where Chrome refuses to start with it. `--ignore-gpu-blocklist` is gone: the graphics card is used without it (measured: same card, 77 against 73 pictures a second).
- The self-test's clock is stopped at one minute instead of one second: on a busy PC more than a second passed between two calls, and the test died with "Cannot fast-forward to the past".

## Done When

- [x] New tests: hidden files and keys refused under their other Windows names too, sandbox on, loose pages refused. The first failed on the code from `main` (`.env` answered 200); the last failed on the first version of this repair (a link to home and a page in Downloads got through; found by the automatic check of the commit, and tried by hand). Its third point, a key read as `server.key::$DATA`, was already refused and is now part of the test.
- [x] `node scripts/page-check.mjs --test`: 29 of 29 in 32 seconds. The example page: 19 fine, 0 failed; 11 browser processes, none with `--no-sandbox`.
- [x] `flow.mjs credits` on an empty profile starts and ends as before (`{"credits":null}`), no process with `--no-sandbox`.
- [x] The checker from `main` ran in the kept cloud session without any setup: 26 of 26, example page 19 fine. The session's branch was brought up to `main`.
- [x] `cloud/README.md` corrected with what that session measured.
- [ ] `ccx verify`, and a review by another AI.

TWINS: `scripts/flow.mjs` started Chrome the same way, on a signed-in profile: repaired here too. `tools/codex-mcp/src/http.js` and `tools/crucible-cockpit/server.js` serve no folder of files to a page under test.
INTENT: no existing expectation was changed; three tests were added and one waiting time in the self-test was raised.
Untested: `flow.mjs` with the signed-in profile (the user's one-time sign-in is still open); the repaired checker in a cloud container as root (the version before the repair ran there).

## Reviews

First look, Gemini (gemini-4-neon-medium), 2026-12-21, on 8e0387c: all four questions passed, nothing refused that people really use. Two small points, both repaired: a link to the home folder got past the guard (the commit check had found it too), and a page directly on a drive would have shown empty (now a clear message).

Second look, Gemini, on 66baac8: the guard judges the folder the server serves (16 Windows and 12 Linux paths tried), nothing refused or let through against the Decisions, texts right. One small point, repaired: the test no longer checked the key rule on Linux. Found by the commit check meanwhile and repaired too: the desktop on this PC lies in OneDrive, one level deeper, so a loose page there got through (the new test failed on 66baac8).

## Question for the reviewer (third and last look)

Only what changed since 66baac8: `known()` (the function `loose`, home and OneDrive) and two test lines in `partsTest()` of `scripts/page-check.mjs`, one half sentence in `EXTERNAL-TOOLS.md`, and the texts above. The diff lies in `media-out/sp2-third-look.diff`.

1. Is `known()` right for: OneDrive unset, set but not there, inside home, outside home; a folder target directly in OneDrive; a page on the OneDrive desktop; Linux, where OneDrive does not exist?
2. Is anything else in the diff wrong?
