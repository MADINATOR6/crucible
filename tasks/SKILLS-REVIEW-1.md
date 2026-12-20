# SKILLS-REVIEW-1: two working methods and a verdict list from three videos

Owner: claude. Type: docs. Class: normal. Risk: low.

## Goal

The user sent three videos (two about popular agent skills, one with 33 ways to use Claude) and asked to analyse them and use what is best in the workflow, with the other AIs where needed. Keep what improves our way of working, in our own words; write down the verdict on the rest so nobody repeats the research.

## Write allowlist

- `HANDOFF.md`
- `Reference/Skills reviewed.md`
- `tasks/SKILLS-REVIEW-1.md`

## Out of scope

- Installing or running any of the skills or tools (needs the user's yes, by name).
- `LESSONS.md`, `EXTERNAL-TOOLS.md`, `scripts/gemini-video.ps1`: owned by FREEFALL-1 while this task runs.
- AGENTS.md, CLAUDE.md, routing, permissions, models.

## Done When

1. HANDOFF.md has "Questions to the user": facts are looked up, at most five independent questions a round, each with a recommended answer, at most two rounds, approvals never assumed.
2. HANDOFF.md's Judge checklist has "Second check of findings": a fresh agent tries to disprove high and medium findings; it does not replace the non-author review.
3. `Reference/Skills reviewed.md` gives a verdict for each of the 19 different skills named in the two skills videos, with a link, and says that nothing was installed.
4. HANDOFF.md, "Choosing a video generator", says how to make an explainer with words, numbers or diagrams, taken from Gemini's report on the ByteByteGo video and checked against its pictures and sound.
5. The new text contradicts no rule in AGENTS.md or the rest of HANDOFF.md.
6. `ccx verify -TaskId SKILLS-REVIEW-1` passes and an agent other than Claude has reviewed the change.

## Verify

- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId SKILLS-REVIEW-1`
- Every link in `Reference/Skills reviewed.md` answers, and all 19 names are there.

## Stop conditions

A rule in AGENTS.md or an approval rule would have to change: stop and ask the user.

## Evidence

- Gemini watched the ByteByteGo video: `media-out/ref-7M4JuxdWwc.md` in the main checkout (not committed). Claude checked nine of its moments against the pictures, and the pauses in the sound are digital silence, so there is no music.
- HyperFrames' usage reporting and how to switch it off: `docs/packages/cli.mdx` in its repository. The PC's memory: `Win32_OperatingSystem`, 7.4 GB in total, 0.4 GB free while several sessions ran.
- First Codex check (2026-12-20, commit 413c764): fail, three medium and one low finding, all confirmed against the text and fixed: the user's choice of generator, the stop conditions after two rounds, no free checker for a finding, and the HyperFrames row.
- Second Codex check (2026-12-20, commit b43c423): the four fixes confirmed; fail on one medium and one low finding, both fixed: a read-only agent was told to write the task file, and the Impeccable example used `npx` where Windows needs `npx.cmd`.
- Still pictures in the ByteByteGo video: ffmpeg's freezedetect (-55 dB, 2 s or longer) found one, 2.2 s long.
- Transcripts of all three videos read in full; picture sheets looked at (one picture every 7 to 8 seconds); READMEs or skill files read on GitHub on 2026-12-20.
- Skills in the ByteByteGo video: Superpowers, Matt Pocock, ECC, Karpathy-inspired, Anthropic, Ponytail, UI UX Pro Max, Graphify, Caveman, Agent Skills, Understand Anything, Impeccable.
- Skills in The AI Way video: find-skills, claude-mem, Ponytail, Superpowers, Matt Pocock, Cloudflare security audit, Archify, HyperFrames, UI UX Pro Max, Hallmark, Unslop, Impeccable. Five are in both, so 19 different ones.

## Review brief (Codex, read-only, one short check)

Confirmation only, after two full cycles: the user's order is to merge once Codex passes. Read `git diff b43c423 HEAD` and the paragraphs it touches. Pass if both findings on b43c423 are fixed and the fixes add no new contradiction; anything else you notice goes under Out-of-scope findings. The points below were judged in the first two cycles. Try to disprove these, each with the line you read:

1. "Questions to the user", "Second check of findings" and "Explainer with words, numbers or diagrams" in HANDOFF.md contradict no rule in AGENTS.md or the rest of HANDOFF.md (approvals, review caps, who may review, media intake, video generators).
2. An agent that reads only those paragraphs knows what to do: no step is unclear or impossible in a headless run.
3. No sentence in `Reference/Skills reviewed.md` claims a check that the Evidence section here does not support, and nothing reads as permission to install something.

No network is needed; do not check the links again (all answered on 2026-12-20). Report findings by severity with file and line, then the verdict pass or fail.
