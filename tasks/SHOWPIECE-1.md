# SHOWPIECE-1: pages that impress

Owner: Claude. Type: implement. Class: normal. Risk: low. Reviewer: Codex (the skill lies in `.claude/skills/`, which Claude and Gemini may not review).

## Goal

User request, 2026-12-21, with 27 public claude.ai pages: "LEARN FROM THIS SO WE CAN IMPLEMENT AND IMPROVE THE WAY WE MAKE THING TO IMPRESS OUR CLIENTS/CUSTOMERS/ME/OTHERS!"

All 27 were read in code and photographed (21 by Claude's helpers, six by Antigravity; the reports lie in gitignored `media-out/showpieces/`). The same camera then looked at our own five websites: four are one page under four names, and on three nothing answers the pointer or a press. The team has a method for films, Blender, 2D and recorded talks, but none for pages, and no check for them. This task adds one method, one kit and one checker, for all agents and Dots.

## Write allowlist

`.claude/skills/showpiece/`, `.claude/skills/scroll-site/SKILL.md`, `scripts/page-check.mjs`, `scripts/test-external-tools.ps1`, `AGENTS.md`, `CLAUDE.md`, `EXTERNAL-TOOLS.md`, `LESSONS.md`, `Reference/Team map.md`, `Reference/Dots.md`, `Reference/Approved examples.md`, `Reference/Skills reviewed.md`, this file.

## Decisions

- Own words and own code. The pages state no licence, so only ideas and measured numbers were taken; every number in the skill was looked up in the page's own source.
- One skill for all kinds of pages instead of one for each kind. `scroll-site` keeps its own method for scroll films and points here for the check.
- The kit has no look, and the page that shows its use is a tide in a harbour, no job of ours. The first version was one starter page; in the first trial the builder kept its layout and its buttons.
- `page-check.mjs` uses the installed Chrome and the Playwright copy that `flow.mjs` uses. No new dependency. FAIL is for what every guest would notice; LOOK is for a person or an AI to judge. It never scores beauty.
- Real HTML inside a canvas (Chrome 157) is an extra, never the only version: phones and other browsers do not have it.

## Done When

- [x] The method, the kit with its example, the list of the 27 models and the checker exist, and AGENTS.md, CLAUDE.md, EXTERNAL-TOOLS.md, Team map and the Dots brief point to them.
- [x] The checker passes a good page and finds each planted fault (`--test`), and finds the faults known from reading the model pages: no sound switch (Droste), sound in a hidden tab (Night Garden Path), movement in spite of "less motion" (Glass text editor), pale name tags (My family tree).
- [x] The example passes all checks, seen on desk and phone, light and dark.
- [x] The same client job built with and without the method, judged without names: two jobs, two judges each, both orders, all for the method (Reference/Team map.md, Measured). What the judges disliked in the guided pages went back into the guide: no next step, invented times, a self-show that moved a number without saying "Example".
- [x] `scripts/test-external-tools.ps1` passes with the new check (26 of 26, 35 seconds).
- [ ] Codex's review recorded, findings settled. First look (2026-12-21, gpt-6.2-sol): four findings, all real, all repaired, each with a test that fails on the old code.

## Codex's first look: what was found and what was done

- Two fingers: `drag()` now follows the pointer that started, ignores a second one, and lets go on `lostpointercapture`.
- The example showed "3.0 m" for two different answers: the rounded number that people read now decides about the boats too.
- Sound: `HEAR` reads the signal on its way to the loudspeaker (an analyser beside `destination`) and catches media that plays without a script's `play()`.
- A broken address is a usage error (exit 2), and so are a folder without `index.html` and an address nobody answers. A missing browser is now exit 3, so that the test suite can never take a failure for "not installed".
- Open question about the local server: it now resolves links and refuses everything outside its folder, and answers only requests to its own name (an automatic security check of the commit had also found its open CORS header, which is gone).

TWINS: the kit is the only place with pointer capture and `HEAR` the only place that listens; `scripts/flow.mjs` starts no server. INTENT: no existing expectation was weakened; the kit's tests run on a paused clock since a busy PC had made one of them fail, and the good test page's second button now does something, as the check "answers the guest" demands.

## For the reviewer

Second look, the last one. Read only `git diff 4c9a555...HEAD` (six files, about 110 lines) and the section above; the rest was reviewed in the first look. Two questions: is each of the four findings really repaired, and does a repair break something that worked? Look hardest at `HEAR` (does the wrapped `connect`/`disconnect` change what a page hears or throws?), at `serve` (can a path still leave the folder?) and at `drag` (can a lost pointer leave the thing stuck?). Verdict: VERIFIED, VERIFIED WITH CAVEATS or REFUTED.

What Claude ran after the repair: `page-check.mjs --test` 26 PASS, 0 FAIL; `test-external-tools.ps1` 26 passed, 0 failed; the five new tests against the old code: all five FAIL, as they should.

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId SHOWPIECE-1`

Untested: a real phone, other browsers than Chrome, a page built by Dots with the method. Next owner: Claude, with the first real client page.
