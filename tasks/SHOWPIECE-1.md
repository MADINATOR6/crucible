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
- [x] Codex's review recorded, findings settled. Three looks (2026-12-21, gpt-6.2-sol): four, three and one findings; all real, all repaired, each with a test that fails on the old code. Accepted by the user on 2026-12-21 ("ACCEPT AND PUSH!").

## Codex's first look: what was found and what was done

- Two fingers: `drag()` now follows the pointer that started, ignores a second one, and lets go on `lostpointercapture`.
- The example showed "3.0 m" for two different answers: the rounded number that people read now decides about the boats too.
- Sound: `HEAR` reads the signal on its way to the loudspeaker (an analyser beside `destination`) and catches media that plays without a script's `play()`.
- A broken address is a usage error (exit 2), and so are a folder without `index.html` and an address nobody answers. A missing browser is now exit 3, so that the test suite can never take a failure for "not installed".
- Open question about the local server: it now resolves links and refuses everything outside its folder, and answers only requests to its own name (an automatic security check of the commit had also found its open CORS header, which is gone).

TWINS: the kit is the only place with pointer capture and `HEAR` the only place that listens; `scripts/flow.mjs` starts no server. INTENT: no existing expectation was weakened; the kit's tests run on a paused clock since a busy PC had made one of them fail, and the good test page's second button now does something, as the check "answers the guest" demands.

## Codex's second look (b70f0e5): what was found and what was done

- The drag, the tide number and the server held. Three small findings, all real: the sound listener dropped both wires when a page unplugged one, and listened to a connection the browser had refused; a broken address gave exit 3 when Playwright was missing.
- Now the page's own `connect` and `disconnect` run first and the listener mirrors what happened, wire by wire; the target is judged before Playwright is loaded.
- Found while testing it: an analyser that is unplugged keeps its last wave, so a page that goes silent properly was still "heard". Only sound that moves between two readings counts now.
- Two tests cover it; both fail on b70f0e5.

## Codex's third look (1704fa2): what was found and what was done

- The three repairs held. One finding, real: "only sound that moves" (my patch for the unplugged analyser) took a tone that repeats itself exactly, such as 375 Hz at 48 kHz, for silence. Measured in Chrome: eight of eight readings equal.
- The patch is gone. The listener now hangs on the loudspeaker through a mute, so the browser always feeds it and it forgets what was unplugged by itself. The test plays five steps (nothing, a tone, one of two wires, nothing, a repeating tone); on 1704fa2 the fifth fails.
- INTENT: the self-test's good page may run slowly on a busy PC ("smooth" is a LOOK about the PC, not a fault of the checker); every other line about it still has to be clean.
- Three rounds used, the cap is two: the repair after the third look is checked by its test, not by a fourth look. Acceptance is the user's (`task-accept`), as with FOOTAGE-1 and MPT-4.

## Verify

`powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId SHOWPIECE-1`

Untested: a real phone, other browsers than Chrome, a page built by Dots with the method. Next owner: Claude, with the first real client page.
