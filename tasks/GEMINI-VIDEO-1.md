---
crucible: brief
id: GEMINI-VIDEO-1
owner: claude
type: implement
class: normal
risk: low
owns: [scripts/gemini-video.ps1, scripts/test-gemini-video.ps1, EXTERNAL-TOOLS.md, AGENTS.md, CLAUDE.md]
checks: []
---
# GEMINI-VIDEO-1 headless video analysis on the Google AI Pro plan

## Why
User request 2026-12-01: "I want Gemini and Antigravity headless as well, just like Claude and Codex." Headless `agy` already runs Gemini tasks (codex-dispatch.ps1), but it cannot open YouTube links: given a URL it tries a shell download, which headless mode denies, or replies "CANNOT ACCESS VIDEO". The `gemini-api` wrapper does take YouTube URLs, but it runs on the free `GEMINI_API_KEY`, which hit its quota (429) the same day. Probe 2026-12-01: `agy -p ... --add-dir <dir> --mode plan` on a local 360p mp4 answered four checkable questions correctly (on-screen badge, first sentence, the 0:11 graphic, length 9:26), all matching an independent Gemini-web analysis. So, to stay on the Pro plan headless: download locally, then have agy watch the file.

## Change
New `scripts/gemini-video.ps1`, shared by Claude, Codex and Gemini:
`gemini-video.ps1 -Source <YouTube URL | local video file> -Out <file under media-out/> [-Question <text>] [-Model <agy model>]`
1. A YouTube URL (same pattern as gemini-api.ps1) is downloaded with yt-dlp at 360p or below into a new temp folder. A local file is refused if private (same rules as gemini-api.ps1), then copied into the temp folder, so agy only ever sees that folder.
2. Runs `agy -p <fixed prefix + question> --add-dir <temp> --mode plan --print-timeout 900s [--model m]` with the temp folder as the working directory. The fixed prefix says: view the file, no shell commands, reply `CANNOT VIEW VIDEO` if you can't. The default question is the timestamped breakdown used for reference videos.
3. Writes agy's stdout to `-Out`, which must resolve under this checkout's `media-out/`. Exit 3 if the answer is `CANNOT VIEW VIDEO` or empty.
4. Always deletes the temp folder.
Overrides for tests: `CRUCIBLE_AGY_EXE`, `CRUCIBLE_YTDLP_EXE`.

`scripts/test-gemini-video.ps1`: offline. Fake agy and yt-dlp log their arguments. Cases: URL path, local-file path, private file refused, bad -Out refused, CANNOT VIEW gives exit 3, temp folder removed, unknown option refused.

Docs: an EXTERNAL-TOOLS.md section, plus one matching table row in both AGENTS.md and CLAUDE.md (symmetry rule).

## Done When
- [x] `scripts/test-gemini-video.ps1` passes.
- [x] One live run on a public YouTube video writes a breakdown that matches the video.
- [x] `ccx verify -TaskId GEMINI-VIDEO-1` passes; Codex reviews the diff.

## Out of scope
ccx routing or policy changes; changes to gemini-api.ps1; any paid action.

## Review 2 (narrow re-check)
Codex review 1 found: uncapped /b format fallback; -Out written through an existing link; agy run without --sandbox and the dispatcher's settings. Claude fixed all three in scripts/gemini-video.ps1 and added tests (7/7 pass). A live rerun with the hardened settings answered 4 checkable questions correctly and left no temp folder. Re-check only those three fixes and their tests.
