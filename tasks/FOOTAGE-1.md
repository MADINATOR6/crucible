# FOOTAGE-1: edit recorded footage by its words

Owner: Claude. Type: implement. Class: normal. Risk: low. Reviewer: Codex (the skill lies in `.claude/skills/`, which Claude and Gemini may not review).

## Goal

User request, 2026-12-20, with four YouTube videos about AI video editing: "Analyze this and do whats best for to use this in the workflow. Work with the AIs we have if necessary", then "EXTRA EFFORT".

The workflow can make footage (Flow, Higgsfield, Blender, 2D) but had no method for footage that somebody recorded. Add one method and the one missing tool, with what is already on the PC: faster-whisper, ffmpeg, FilmCraft, EffectCraft. No new dependency, no paid step.

## Write allowlist

`.claude/skills/edit-video/`, `scripts/footage.ps1`, `scripts/footage.py`, `scripts/test-external-tools.ps1`, `AGENTS.md`, `CLAUDE.md`, `Reference/Team map.md`, this file. `EXTERNAL-TOOLS.md` and `LESSONS.md` belong to MPT-5 for now: the installation notes, four lessons and one row of `Reference/Skills reviewed.md` follow as FOOTAGE-2 after its merge.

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
- [ ] Codex reviewed the change. First review (2026-12-20, commit 1f5a0e9): refuted, three high, three medium, one low finding, all confirmed and fixed; Claude found the 300-cut fault at the same time.

## For the reviewer

Second review: the repairs of your first one (`git diff 1f5a0e9 HEAD -- scripts/footage.py`) and the texts changed with them; nothing else needs a new look. The real-media results are in Done When; your sandbox cannot repeat them. Read `git diff main...HEAD`. Can `footage.py` write outside the folder it is given, or change the recording? Can a file name or a word from a transcript reach a shell, an ffmpeg filter or FilmCraft as an instruction? Where can it lose a word without saying so (`snap`, `keep_list`, `to_frames`, `moved`, `compare`)? Does any line in the skill contradict AGENTS.md or HANDOFF.md, Media task?

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId FOOTAGE-1`

Untested: speech longer than 75 seconds, a file from a real phone (HDR included), two separate recordings lined up by a clap, a whole film through all seven steps. Next owner: Claude, with the user's first recording.
