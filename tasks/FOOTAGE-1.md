# FOOTAGE-1: edit recorded footage by its words

Owner: Claude. Type: implement. Class: normal. Risk: low. Reviewer: Codex (the skill lies in `.claude/skills/`, which Claude and Gemini may not review).

## Goal

User request, 2026-12-20, with four YouTube videos about AI video editing: "Analyze this and do whats best for to use this in the workflow. Work with the AIs we have if necessary", then "EXTRA EFFORT".

The workflow can make footage (Flow, Higgsfield, Blender, 2D) but had no method for footage that somebody recorded. Add one method and the one missing tool, with what is already on the PC: faster-whisper, ffmpeg, FilmCraft, EffectCraft. No new dependency, no paid step.

## Write allowlist

`.claude/skills/edit-video/`, `scripts/footage.ps1`, `scripts/footage.py`, `scripts/test-external-tools.ps1`, `AGENTS.md`, `CLAUDE.md`, `Reference/Team map.md`, this file. `EXTERNAL-TOOLS.md` and `LESSONS.md` belong to MPT-5 for now: the installation notes, four lessons and one row of `Reference/Skills reviewed.md` follow as FOOTAGE-2 after its merge (their text is in commit f9d827d).

## Decisions

- Cuts are decided by an agent from a word list, never by the script: it only hints. The script does the arithmetic, the render and the check.
- Word times are moved to the real sound, because the recogniser's own times were up to 0.65 s off.
- The FilmCraft project is checked against the cut each time it is written; a wrong one is renamed and reported.
- Beats are tied to word numbers, which survive a trim.
- Gemini read the four transcripts and corrected my first summary: the storyboard is made while the user listens to the cut, not after it; the sound numbers are ours, not the videos'. It ran from the wrong folder first and gave no answer (lesson).
- HyperFrames was not installed: EffectCraft does the job without a download.

## Done When

- [x] A recording with known mistakes is cut without losing a word that should stay, and picture and sound keep the same frame.
- [x] `check` fails on a cut that lost words.
- [x] A cut made by hand in FilmCraft comes back with `pull`.
- [x] One see-through beat from EffectCraft lies over the cut at the right word.
- [x] 75 seconds of a real talk and a phone-like file (upright, uneven picture rate, late sound) go through `words`, `cut` and `check`.
- [x] `scripts/test-external-tools.ps1` runs the self-test and checks that both rule files name the tool.
- [x] A cut that would lose a word stops; a failed render leaves the last film and its lists; `pull` refuses what it cannot carry over; `check` measures picture and sound apart.
- [x] Ten minutes with 300 cuts render.
- [x] Of nine edits made in FilmCraft (ripple delete, speed, gap, clip volume, mute, track volume, position, dissolve, moved piece) `pull` takes over the first and refuses the other eight. A film held open by a player keeps the last cut and its lists. Without a graphics card the processor makes the film.
- [x] The film is swapped in after its lists, so nothing that can fail follows it; `check` refuses a film and lists that do not belong together. A trim in FilmCraft through the word "workshop" is named by `pull` and again by `check`.
- [x] The user accepted the change on 2026-12-20 (`task-accept`), knowing that only Claude tested the last two fixes. First review (2026-12-20, commit 1f5a0e9): refuted, three high, three medium, one low finding, all confirmed and fixed; Claude found the 300-cut fault at the same time. Second review (commit 48b5a9d): two high and four medium findings, all confirmed and fixed; the real-file tests then found two more (track volume, a busy graphics card), fixed too. Third check (commit 4d46d19): five of the six repairs confirmed, the swap of film and lists refuted (high), and one older fault (a hand cut through a word was silent). Both are fixed and tested by Claude on real files, but no other model has seen these last two fixes: the review cap is reached, so the user decides.

## For the reviewer

Confirmation only, after two full cycles. Read `git diff 48b5a9d HEAD -- scripts/footage.py` and check your six findings on 48b5a9d, each by its self-test or a fixture of your own: (1) reordered or repeated pieces, (2) a kept word clipped at a cut, (3) edits other than cuts and another recording, (4) a missing picture or a late start in `check`, (5) the hand-made project's backup and the order of `cut.made.json`, (6) film and lists published together. Pass when all six are fixed and the repairs add no new way to lose a word, a file of the user's or a warning. Anything else goes under Out-of-scope findings. Your sandbox cannot start ffmpeg, FilmCraft or `ccx verify`; Claude's real-file results are in Done When, so count those checks as Claude's, not as blocked.

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId FOOTAGE-1`

Untested: speech longer than 75 seconds, a file from a real phone (HDR included), two separate recordings lined up by a clap, a whole film through all seven steps. Next owner: Claude, with the user's first recording.
