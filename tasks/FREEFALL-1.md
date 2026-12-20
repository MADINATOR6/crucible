# FREEFALL-1: what Freefall is worth here, and the video script that broke while finding out

Owner: claude. Type implement, class normal, risk low. User request, 2026-12-20: a video (https://www.youtube.com/watch?v=lgEmWeoLWzw) and a repository (https://github.com/walidboulanouar/freefall), "Analyze this and do whats best for to use this in the repo. Work with the AIs we have if necessary".

## Goal

The user and every agent know what Freefall can do on this Windows PC today, why it is not installed, what to use instead and when to look again. `scripts/gemini-video.ps1` can watch a YouTube video again: during this task it failed for two reasons that have nothing to do with the video.

## Write allowlist

`EXTERNAL-TOOLS.md` (a new Freefall section, the Gemini video section), `Reference/Skydive.md` (one section), `scripts/gemini-video.ps1`, `scripts/test-gemini-video.ps1`, `LESSONS.md` (lines at the top), this file.

## Decisions

- Freefall is not installed and gets no wrapper. Its Windows app is a preview that only shows what it would do, has no microphone, and can say "done" when nothing arrived. Claude already has computer use, so agents gain nothing from it.
- Freefall stays out of AGENTS.md and CLAUDE.md: every session loads those, and nothing here uses it.
- After Skydive's trial (2027-01-02) the user can press Windows + H in Claude's message box and let Claude do the clicks.
- The script's repair is one small copy made by ffmpeg, not cutting into pieces: one run per video, and no joining of answers.
- yt-dlp keeps checking certificates, now against the Windows store. The first version of that line came from another Claude session in the main folder (same day), which gave the file to this task.
- Codex's launcher stays as it is. Switching off its plugins and tools would save about 10% of each call (36,021 against 32,405 input tokens for a one-word answer, measured here), and reviews need some of them.

## Done When

- [x] Each claim about Freefall is in its repository at `67d3757`, in an issue the section links, in the video, or was checked on this PC (README lines, the five issues, BENCHMARKS.md and Google's terms read again, 2026-12-20 21:22).
- [x] A YouTube link goes through the script to a written answer on this PC, and the answer agrees with the video's own captions (the 12-minute video above, 277 seconds with the download, one 3.3 MB copy, nothing dropped; before the repair: no download, then exit 3).
- [x] A film without sound goes through as well (a 4-second test picture, 58 seconds, described correctly).
- [x] `scripts/test-gemini-video.ps1` passes (9 cases); the three new or changed ones fail on the old script.
- [x] `node .agents/lessons-hook.mjs --check` passes.
- [x] Reviewed by an agent that is not Claude, findings settled: Codex (read-only, on `0d8bb4f`) refuted it for two rare clips, 10 milliseconds long and one pixel high, and for one sentence about `freefall mcp`. All three reproduced and fixed; its sandbox could not run the suite, so Claude reran it.

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-gemini-video.ps1`

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId FREEFALL-1`

## For the reviewer

Read `git diff edd9053`. Three questions. Can the script now send a private file, leave a copy behind, or write outside `media-out/`? Is there a video that worked before and fails now? Is a sentence about Freefall false, or stronger than its evidence?

Second look (the first one, on `0d8bb4f`, found three things): read only `git diff 0d8bb4f`. Are the three settled, and does the new filter break a clip that worked before? Do not repeat the first look.

INTENT: the test that agy sees `video.mp4` now expects `small.mp4`, because agy gets the small copy and the original is deleted first.

TWINS: no other script in the active tree calls yt-dlp or gives agy a video. Antigravity's `film-judge` helpers (`.agents/agents/`, Gemini's own files, outside this list) open films directly and have the same size limit; they watched 92 short films without trouble, and the lesson in `LESSONS.md` covers longer ones.

Untested: Freefall clicking for real on this PC (it would take over the user's mouse; next owner: the user, if they want a trial in January). Windows + H into Claude's message box (next owner: the user, on first use).
