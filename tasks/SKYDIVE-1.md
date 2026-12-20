# SKYDIVE-1: Codex with Astra 6.3 and Skydive, on the PC and in the cloud

Owner: claude. Type docs, class routine, risk low. User request, 2026-12-20 ("it has the skydive feature as well in there? How do we integrate them in the workflow?", then "I want this implemented in my cloud session too! Not only local!").

## Goal

The user knows what Skydive is for, what to paste into it and what never to let it press. Every agent knows that it cannot start Skydive, may suggest one line to say to it, and may not depend on it. A cloud session runs Codex with the same models as the PC.

## Write allowlist

`Reference/Skydive.md` (new), `EXTERNAL-TOOLS.md` (one section), `Start Here.md` (one link), `cloud/README.md`, `cloud/cloud-agents.sh` (Codex model and effort), this file.

## Decisions

- Not in AGENTS.md or CLAUDE.md: every session loads those, no agent can call Skydive, and the Plus trial ends on 2027-01-02. EXTERNAL-TOOLS.md is read only when needed.
- No Skydive code. Codex CLI 0.177.4 has no Skydive command or feature flag (`codex.cmd --help`, `codex.cmd features list`, 2026-12-20), and OpenAI's pages name no other way to start it than the app, its taskbar icon and its shortcut.

- The cloud part is tested in the user's one kept cloud session, on its own branch and draft PR 19, because Codex is signed in there. The PC takes the same commits from that branch.
- Cloud plans and reviews always use Astra 6.3 at high effort: the cloud has no ccx classes, and on a Plus plan Astra 6.3 has about the same allowance as Sol 6.2.

## Done When

- [ ] Every fact about Skydive is on one of the three OpenAI pages the guide links, or was checked on this PC.
- [ ] The names of the box, the selector and the button match Crucible OS (`public/index.html`: "Ask anything or start a task", "AI selector", "Send", view tab "Chat").
- [ ] The pasted rules contradict nothing in AGENTS.md (approvals, secrets, `nursing-a2/`, the workbook).
- [ ] In the cloud session, `cloud/cloud-agents.sh codex review "..." origin/main` answers with Astra 6.3, and its findings are settled.
- [ ] Reviewed by an agent that is not Claude.

## Verify

Cloud: `bash -n cloud/cloud-agents.sh`, then no arguments, a bad role and a missing prompt each exit 2.

PC: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify`

Untested: Skydive itself. Only the user can start it, so nobody has checked that it follows the pasted rules. Next owner: the user, on first use.
