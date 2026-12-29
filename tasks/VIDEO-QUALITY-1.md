# VIDEO-QUALITY-1: make our edited films look and sound professional

Asked by the user on 29 December 2026: "also do a research on the side to improve our video editing playbooks to make it high quality. improve that prompt and execute it. Make suggestions and implement them. Make no mistakes. Do whats best. Make sure everyone gets benefitted from this not only claude but all the AIs. Deploy subagents if necessary and this applies to all AIs not only claude."

Playbooks: `edit-video` (main: it is what gets improved), `shorts` and `beat-edit` as helpers (they share the checks). Not `veo` or `higgsfield`: they make footage, this is about editing it.

## The improved prompt

> Find out what separates a professionally edited video from an amateur one in the five places our guides are silent about, prove it, and put it where every AI on the team will use it.
>
> **The five gaps** (checked in the guides on 29 December 2026; openings, captions, word cuts, safe areas and hooks are covered, do not repeat them):
> 1. **Picture:** exposure, white balance, matching one shot to the next, skin, phone HDR to normal video, colour tags, shake, noise, sharpening.
> 2. **Speech:** hum, hiss, echo, harsh S, uneven volume, clicks at joints, room tone, music under a voice.
> 3. **Joining shots:** sound before or after the picture (J and L cuts), cutting on movement, cover shots, hiding a jump, direction and eyeline, rhythm, when to leave a shot alone.
> 4. **Delivery:** what to export for YouTube, Shorts, TikTok, Instagram and Facebook, what they do to the file, caption files.
> 5. **Filming on a phone** (the user has an Android phone): the few settings and habits that no edit can repair afterwards.
>
> **For every rule:** the exact value or action, the ffmpeg filter or step that does it (free, on a weak Windows PC, no new installation), how to measure or see that it worked, when it does harm, and the source you opened yourself. Order of trust: the platform's or maker's own page, a standard (EBU, ITU, Netflix, BBC), a controlled study, a working professional who shows it, everything else. Say "opinion" where it is one. A search result is not a source.
>
> **Leave out:** anything that needs money, a download, a subscription or a strong graphics card; anything our guides already say; tricks without a reason.
>
> **Then:** test every command on a real file before it is written down. Let a program check what a program can measure. Another AI than the writer checks the facts. Compare films made with and without the new part blind.

## Who does what

| Part | AI |
| --- | --- |
| Gaps 1 and 5, picture and filming | Claude helper |
| Gaps 2 and 4, speech and delivery | Claude helper |
| Gap 3, joining shots, seen in films by professionals | Gemini |
| Second reading of the findings and the program, tries to break them | Codex |
| Brief, test on real files, program, guide, blind comparison | Claude |

## Files

Write: `Reference/Video quality.md` (new, for every AI), `scripts/video-check.py` with its test, one pointer each in `edit-video`, `beat-edit`, `video-ad`, `shorts`, rows in `Reference/Playbooks.md`, this file. Raw findings: `media-out/video-quality/` (not in Git).

## Done When

- [x] Every rule in the new guide has a value, a way to do it, a check and a source or the word "opinion"
- [x] Every command in it has run here (picture filters on made-up clips, the rest on real files of ours)
- [x] `video-check.py` finds planted faults and passes a clean film; its test is green
- [x] The four video playbooks point to it at the right step, and the index has a row
- [x] Another AI than the writer has checked facts and program
- [x] One blind comparison, result written down even if it is bad
- [x] `check-playbooks`, `test-project-playbooks`, `lessons-hook --check` green

Stop and ask: costs, downloads, uploads of anything private, publishing.

## Result, 29 December 2026

`video-check.py` 44 of 44, `film.mjs` 58 of 58, shorts engine green, guides 24 of 24, lessons 60. Checked by Gemini (12 points) and Codex (8 points), all judged against the code; what was right is repaired. The repairs after Codex' reading were tested, not read again by another AI. The blind comparison went against the new guide with one judge and gave nothing with the other; causes repaired, colours judged again: first of three.

Untested: a real phone HDR clip, a real person's voice, listening, an upload (next: the user's first recording); full renders of `beat.py`, because OpenCV is missing on the PC (next: a cloud session).
