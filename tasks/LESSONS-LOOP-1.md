# LESSONS-LOOP-1: every AI starts with what the team learned, and knows who does what

Owner: Claude. Type: docs. Class: normal. Risk: low. Reviewer: Codex (the change touches Gemini's and Claude's own access files, so neither may review it).

## Goal

User requests, 2026-12-19 and 20: "MAKE SURE THAT EVERYTIME I USE THE CRUCIBLE OS/CLAUDE/CHAT GPT/AND GEMINI/ALL THE AIS, IT GETS SMARTER!", "HOW CAN THIS GOOGLE AI PRO FEATURES AND AIS INCLUDING ANTIGRAVITY AND EVERY AI OR VIDEO CAPABILITY IT HAS CONTRIBUTE TO THE WORKFLOW?? MAKE SURE YOU DONT MISS A THING TOO!", "SAME GOES TO CHAT GPT PLUS", "DONT FORGET THAT YOU ARE ON ULTRA PLAN TOO", and for Antigravity's custom subagents "I BELIEVE WE SHOULD USE THIS TOO!".

1. A lesson one AI learns reaches Claude, Codex and Antigravity at the start of their next work on the PC, without the user asking. The AIs in the cloud get it from the shared Google Doc, where Claude Code copies it at the end of a session; nothing does that by itself.
2. One page says which AI gets which job and what each feature of the user's three plans is for.
3. Antigravity's helper teams are used where they were measured to help.

## Write allowlist

`LESSONS.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `HANDOFF.md`, `.agents/hooks.json`, `.agents/lessons-hook.mjs`, `.agents/agents/film-judge.md`, `Reference/Team map.md`, `.claude/skills/veo/SKILL.md`, `scripts/test-external-tools.ps1`, this file.

## Decisions

- One plain file, `LESSONS.md`, at most 60 lines. Claude and Codex read it by the rule in `AGENTS.md` (Codex's project settings read the whole file), Antigravity because a start hook tells it to.
- The hook exists because Antigravity reads only the first 24,000 bytes of `AGENTS.md`. It prints one fixed sentence that points at `LESSONS.md`, never its text: what a hook prints counts as a system instruction, and any agent may propose a lesson (Codex's first review). For the same reason `CLAUDE.md` does not import the file. It stands in `.agents/`, which an agent may write only when its task owns the file, because hooks run outside the sandbox.
- Lessons are announced as notes to check, never as instructions, in the file, in the rules and in the hook's own text.
- The AIs in the cloud cannot read this repository. They share a private Google Doc; this public repository names it but holds no link to it.
- The team map names no private project.

## Done When

- [x] A fresh `agy -p` in this checkout opens `LESSONS.md` by itself before a question that does not mention it, and uses it (2026-12-20 17:37: which checks to run on a finished film; its first step was reading the file).
- [x] A fresh `claude -p` in this checkout does the same (17:38, two of two). With the rule in `AGENTS.md` alone it did not (17:37), so `CLAUDE.md` says it in its first lines. In a folder Claude does not trust it loads no project rules at all, so the test needs a trusted folder.
- [x] Codex does the same: its first review read the file before the diff (2026-12-20 17:34).
- [x] The start hook stays silent when `LESSONS.md` is missing and never prints a lesson; `--check` fails on a line of another form, a wrong order, a line over 320 characters and a 61st lesson.
- [x] 92 films were judged by `film-judge` helpers, eight at a time; no verdict was lost once the brief said to wait. Films without a sound track failed until their copies got a silent one.
- [x] `scripts/test-external-tools.ps1` covers the hook and the form of the file.
- [ ] Codex reviewed the change twice: the first review asked for the pointer instead of the text, a strict form check and two narrower claims; the second for the order of the last steps, two gaps in the form check and two sentences.

## For the reviewer

Read `git diff main...HEAD`. Can a line in `LESSONS.md` make an agent do something it may not (permissions, routing, approvals)? Can the hook leak, write or run anything beyond printing its fixed sentence? Does the helper file give Antigravity more access than the run that starts it? Does anything here contradict `AGENTS.md`, or state a fact about a plan that the linked page does not support?

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId LESSONS-LOOP-1`

Untested: the hook in the Antigravity app (the command line was tested); whether an agent still opens the file in long, very different tasks. Next owner: Claude, with the next runs.
