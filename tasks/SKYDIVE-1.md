# SKYDIVE-1: Codex with Astra 6.3 and Skydive, on the PC and in the cloud

Owner: claude. Type docs, class routine, risk low. ccx task CLOUD-TEAM-1 (SKYDIVE-1 was registered with a shorter file list and is abandoned). User request, 2026-12-20 ("it has the skydive feature as well in there? How do we integrate them in the workflow?", then "I want this implemented in my cloud session too! Not only local!").

## Goal

The user knows what Skydive is for, what to paste into it and what never to let it press. Every agent knows that it cannot start Skydive, may suggest one line to say to it, and may not depend on it. A cloud session runs Codex with the same models as the PC.

Added the same day: the user saw that Dots and Codex have different limits, gets a lot done in Dots and little in Codex on the Plus plan, and answered "BRILLIANT!!!" to "Dots builds the big jobs, Codex only checks". Every agent knows that split, and the user has the lines to paste. The user then asked for a test that Dots' own helpers do not use the Codex allowance, and confirmed it in the Dots chat.

## Write allowlist

`Reference/Skydive.md` (new), `EXTERNAL-TOOLS.md` (one section), `Start Here.md` (one link), `cloud/README.md`, `cloud/cloud-agents.sh` (Codex model and effort, a 30-minute limit per run), `Reference/Dots.md`, `AGENTS.md` (one bullet in Roles), `CLAUDE.md` (one paragraph), this file.

## Decisions

- Skydive is not in AGENTS.md or CLAUDE.md: every session loads those, no agent can call Skydive, and the Plus trial ends on 2027-01-02. EXTERNAL-TOOLS.md is read only when needed.
- The Dots split is in both, because it decides who gets a job. `Reference/Dots.md` still said that Dots never builds; that part was out of date.
- No Skydive code. Codex CLI 0.177.4 has no Skydive command or feature flag (`codex.cmd --help`, `codex.cmd features list`, 2026-12-20), and OpenAI's pages name no other way to start it than the app, its taskbar icon and its shortcut.
- The cloud part is tested in the user's one kept cloud session, on its own branch and draft PR 19, because Codex is signed in there. The PC takes the same commits from that branch.
- Cloud plans and reviews always use Astra 6.3 at high effort: the cloud has no ccx classes, and on a Plus plan Astra 6.3 has about the same allowance as Sol 6.2.

## Done When

- [x] Every fact about Skydive is on one of the OpenAI pages the guide links, or was checked on this PC (pages read again and compared by script, 2026-12-20 12:15).
- [x] The names of the box, the selector and the button match Crucible OS (`public/index.html`: "Ask anything or start a task", "AI selector", "Send", view tab "Chat").
- [x] The pasted rules contradict nothing in AGENTS.md (approvals, secrets, `nursing-a2/`, the workbook). Codex found gaps in both reviews and they are closed. One is left open on purpose: in other apps Skydive may still do the step the user asks for.
- [x] In the cloud session, `cloud/cloud-agents.sh codex review "..." origin/main` answers with Astra 6.3, and its findings are settled (f1cd7fc, 78c9594, and the Dots findings in the commit after that).
- [x] The two limits in `Reference/Dots.md` are on the OpenAI pages it links, and nothing in it gives Dots a right to merge, publish, spend or approve.
- [x] Six Dots helpers at once leave the Codex meter unchanged (76% before, 76% until four minutes after the last helper ended; weekly 96% and 96%).
- [x] Reviewed by an agent that is not Claude. Codex reviewed 792b99d and 05e91c1. Gemini (gemini-4-neon-low, read-only, 2026-12-20 17:02) reviewed the final text at 75d9b66: VERIFIED WITH CAVEATS, no defect. The caveats were commands its sandbox blocks; Claude ran them the same day: only allowlisted files changed, the script's syntax and its three exit-2 cases, and `ccx verify`.

## For the reviewer

Read `git diff main...HEAD`. Check three things. Does anything let Dots or Skydive approve, merge, publish, spend, or open private files? Does anything contradict AGENTS.md's approval levels or the rule that nobody reviews their own access? Is a sentence false, or a rule impossible to follow?

## Verify

Cloud: `bash -n cloud/cloud-agents.sh`, then no arguments, a bad role and a missing prompt each exit 2.

PC: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify`

Untested: Skydive itself. Only the user can start it, so nobody has checked that it follows the pasted rules. Next owner: the user, on first use. The Dots brief with its new first lines has not been used for a job yet, and the measurement used small jobs of 23 seconds to 3 minutes per helper. Next owner: Claude, on the next large job.
