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

- [ ] A real run with the free voice passes through `mpt.ps1` with Avast's scanning on, certificate checks on.
- [ ] A real run with a supplied narration file has captions, offline.
- [ ] `--stop-at subtitle` without clips saves the MP3 and the SRT.
- [ ] The allowlist still refuses stock footage, paid sources, paid voices, bundled and AI music, LLM scripts, batch files and shortened option names.
- [ ] The installed copy is 1.3.13 and can go back (`git checkout 86e45a2`, `uv sync --frozen --no-dev`).
- [ ] `scripts/test-mpt.ps1` covers all of the above without a network.
- [ ] Codex or Gemini reviewed the diff.

## For the reviewer

Read `git diff main...HEAD`. Can any accepted command line reach an LLM, a paid service, stock footage or a download? Does `mpt-launch.py` weaken certificate checks in any way? Can `--video-script-file` be used to slip an option past the allowlist? Is there a case where captions are missing and the run still reports success?

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-mpt.ps1`
