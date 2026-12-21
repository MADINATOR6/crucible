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
- A page whose folder holds the home folder (home itself, `C:\Users`, the drive) is refused with exit 2: well-known secrets lie there at names a page can guess.
- `chromiumSandbox` is on everywhere except for root (a cloud container), where Chrome refuses to start with it. `--ignore-gpu-blocklist` is gone: the graphics card is used without it (measured: same card, 77 against 73 pictures a second).
- The self-test's clock is stopped at one minute instead of one second: on a busy PC more than a second passed between two calls, and the test died with "Cannot fast-forward to the past".

## Done When

- [x] New tests: hidden files and keys refused, sandbox on, a loose page refused. The first failed on the old code (`.env` answered 200).
- [x] `node scripts/page-check.mjs --test`: 29 of 29 in 32 seconds. The example page: 19 fine, 0 failed; 11 browser processes, none with `--no-sandbox`.
- [x] `flow.mjs credits` on an empty profile starts and ends as before (`{"credits":null}`), no process with `--no-sandbox`.
- [x] The checker from `main` ran in the kept cloud session without any setup: 26 of 26, example page 19 fine. The session's branch was brought up to `main`.
- [x] `cloud/README.md` corrected with what that session measured.
- [ ] `ccx verify`, and a review by another AI.

TWINS: `scripts/flow.mjs` started Chrome the same way, on a signed-in profile: repaired here too. `tools/codex-mcp/src/http.js` and `tools/crucible-cockpit/server.js` serve no folder of files to a page under test.
INTENT: no existing expectation was changed; three tests were added and one waiting time in the self-test was raised.
Untested: `flow.mjs` with the signed-in profile (the user's one-time sign-in is still open); the repaired checker in a cloud container as root (the version before the repair ran there).

## Question for the reviewer

Read `git diff 6c49071..HEAD` and try to break it; report only what is really wrong, with file and line.

1. Can the page under test still read `.env`, something in `.git`, or a key through `serve()` in `scripts/page-check.mjs` (letter case, encoded characters, a link, a short Windows name, an alternate data stream)?
2. Does `known()` now refuse a target that people really use (a project folder under the home folder, a page on another drive, a relative path, a cloud session under `/home/user` whose home is `/root`)?
3. Is the sandbox condition right on Windows, on Linux as root and as a normal user, and does `flow.mjs` still behave as before?
4. Does every sentence added to `cloud/README.md` and `EXTERNAL-TOOLS.md` agree with the code and with the measurements above?
