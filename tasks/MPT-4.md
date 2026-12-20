# MPT-4: MoneyPrinterTurbo works again, is up to date, and gives voice and captions on their own

Owner: Claude. Type: implement. Class: normal. Risk: low. Reviewer: Codex (Gemini while Codex is out).

## Goal

User request, 2026-12-20: "Analyze this and do whats best for to use this in the repo", with four tutorial videos (`yBehoUSH7JA`, `ri1e1ktD6zE`, `Qp73G0MPZ2c`, `XlVLFGFZKhM`) and github.com/harry0703/MoneyPrinterTurbo.

The tool was already installed (1.3.10) behind `scripts/mpt.ps1`. What the videos and a real run showed:

1. The free voice failed on this PC: Avast signs HTTPS with its own root, Windows trusts it, the voice library (`edge_tts`) trusts only its built-in list.
2. Version 1.3.13 is out: videos no longer end before the narration, long Edge voices no longer time out, security updates of three libraries.
3. `--stop-at subtitle` gives a narration and timed captions in under a minute without any clip, which every other film project here can use. The wrapper refused it, and saved only the MP4.
4. With your own narration file (`--custom-audio-file`) captions were skipped with one log line, and the run still reported success.
5. Upstream's defaults are wrong for us: clips in random order, random bundled music, a Microsoft font.

## Not done, on purpose

- Topic in, video out (an LLM key and stock footage): the finished sample in `Qp73G0MPZ2c` shows generic clips that repeat and do not match the words. Our agents write the script, and the clips are our own.
- Free stock footage (Pexels) needs a key only the user can create. Their decision.
- Batch files: the allowlist cannot see options inside the file; agents call `run` once per video.
- The web page, the API server, its posting to social platforms.

## Write allowlist

`scripts/mpt.ps1`, `scripts/mpt-launch.py`, `scripts/test-mpt.ps1`, this file. Outside the repo: the install folder (`git checkout v1.3.13`, `uv sync --frozen --no-dev`).
`EXTERNAL-TOOLS.md` and `LESSONS.md` belong to the running task FREEFALL-1; their lines follow when it is finished.

## Done When

- [x] A real run with the free voice passes through `mpt.ps1` with Avast's scanning on, certificate checks on. (2026-12-20, 1.3.13: `bakunawa-sample2`, 22 s, 1080x1920, six of our own clips, exit 0; before the fix: exit 1, certificate error.)
- [x] A real run with a supplied narration file has captions, offline. (`trial2`, exit 0, two cues with the right words and times.)
- [x] `--stop-at subtitle` without clips saves the MP3 and the SRT. (`voice-only`, exit 0 in 16 s.)
- [x] The allowlist still refuses stock footage, paid sources, paid voices, bundled and AI music, LLM scripts, batch files and shortened option names.
- [x] The installed copy is 1.3.13 and can go back (`git checkout 86e45a2`, `uv sync --frozen --no-dev`; the old commit is present, going back was not exercised).
- [x] `scripts/test-mpt.ps1` covers the wrapper and launcher without a network (29 cases; the real voice, speech model and render are the three runs above).
- [ ] Codex or Gemini reviewed the diff. Round 1, Codex: two medium findings (contradicting caption flags could hide missing captions; an audio-only run with a volume saved the unadjusted MP3). Both fixed with a test. Round 2, Gemini: verified with caveats; a voice name was accepted next to your own audio file (1.3.13 itself refuses a blank file name, so no paid voice was reachable; now refused here too), an empty captions file counted as captions, model downloads were only forbidden with your own audio. All three closed with a test. Round 3, Codex, the last lines only: one finding, an audio path with a leading space was refused (fixed, test case added, real run exit 0 in 19 s); its open question on a tokenizer download is answered: `tokenizer.json` is in the cached model, so that path is never taken. The review cap is reached, so the user decides on the acceptance.

## For the reviewer

Round 3 is one short check of `git diff 743577b a65d48a -- scripts` only: are Gemini's three points closed, and did closing them break an accepted command line? The questions below were answered in rounds 1 and 2.

Read `git diff main...HEAD`. Can any accepted command line reach an LLM, a paid service, stock footage or a download? Does `mpt-launch.py` weaken certificate checks in any way? Can `--video-script-file` be used to slip an option past the allowlist? Is there a case where captions are missing and the run still reports success?

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-mpt.ps1`
