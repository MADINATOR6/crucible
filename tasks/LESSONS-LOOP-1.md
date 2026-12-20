# LESSONS-LOOP-1: every AI starts with what the team learned, and knows who does what

Owner: Claude. Type: docs. Class: normal. Risk: low. Reviewer: Codex (the change touches Gemini's and Claude's own access files, so neither may review it).

## Goal

User requests, 2026-12-19 and 20: "MAKE SURE THAT EVERYTIME I USE THE CRUCIBLE OS/CLAUDE/CHAT GPT/AND GEMINI/ALL THE AIS, IT GETS SMARTER!", "HOW CAN THIS GOOGLE AI PRO FEATURES AND AIS INCLUDING ANTIGRAVITY AND EVERY AI OR VIDEO CAPABILITY IT HAS CONTRIBUTE TO THE WORKFLOW?? MAKE SURE YOU DONT MISS A THING TOO!", "SAME GOES TO CHAT GPT PLUS", "DONT FORGET THAT YOU ARE ON ULTRA PLAN TOO", and for Antigravity's custom subagents "I BELIEVE WE SHOULD USE THIS TOO!".

1. A lesson one AI learns reaches the others at the start of their next run, without anyone asking.
2. One page says which AI gets which job and what each feature of the user's three plans is for.
3. Antigravity's helper teams are used where they were measured to help.

## Write allowlist

`LESSONS.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `HANDOFF.md`, `.agents/hooks.json`, `.agents/lessons-hook.mjs`, `.agents/agents/film-judge.md`, `Reference/Team map.md`, `.claude/skills/veo/SKILL.md`, `scripts/test-external-tools.ps1`, this file.

## Decisions

- One plain file, `LESSONS.md`, at most 60 lines. Claude gets it by an import in `CLAUDE.md`, Antigravity by a start hook, Codex by the rule in `AGENTS.md` (its project settings read the whole file).
- The hook exists because Antigravity reads only the first 24,000 bytes of `AGENTS.md`. It prints `LESSONS.md` and nothing else. It stands in `.agents/`, which agents may not write, because hooks run outside the sandbox.
- Lessons are announced as notes to check, never as instructions, in the file, in the rules and in the hook's own text.
- The AIs in the cloud cannot read this repository. They share a private Google Doc; this public repository names it but holds no link to it.
- The team map names no private project.

## Done When

- [x] A fresh `agy -p` in this checkout quotes the newest lesson without opening a file (2026-12-20 16:59).
- [x] A fresh `claude -p` in this checkout does the same (2026-12-20 17:02). In a folder Claude does not trust it loads no project rules at all, so the test needs a trusted folder.
- [x] The start hook stays silent when `LESSONS.md` is missing, and `--check` fails on a wrong form.
- [x] 92 films were judged by `film-judge` helpers, eight at a time; no verdict was lost once the brief said to wait. Films without a sound track failed until their copies got a silent one.
- [x] `scripts/test-external-tools.ps1` covers the hook and the form of the file.
- [ ] Codex reviewed the change.

## For the reviewer

Read `git diff main...HEAD`. Can a line in `LESSONS.md` make an agent do something it may not (permissions, routing, approvals)? Can the hook leak, write or run anything beyond printing that file? Does the helper file give Antigravity more access than the run that starts it? Does anything here contradict `AGENTS.md`, or state a fact about a plan that the linked page does not support?

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId LESSONS-LOOP-1`

Untested: whether Codex reads `LESSONS.md` before real work (the review run shows it); the hook in the Antigravity app (the command line was tested). Next owner: Claude, with the next runs.
