---
crucible: brief
id: PILOT-C
owner: auto          # the cloud team router plans it; slices in Reference/tasks/pilot_c.yaml
type: implement
class: complex
risk: high
owns: [scripts/team/signin.mjs, scripts/team-route.mjs, scripts/team/route.mjs, scripts/team/cockpit.mjs, scripts/team/colab.mjs, scripts/team/usage.mjs, scripts/test-team-route.mjs, Reference/quotas.yaml, Reference/Re-auth.md, Reference/Setup.md, Reference/Cloud device.md]
checks: []
---
# PILOT-C: a sign-in check before every run, a re-auth checklist, and capped dispatch to the agents nobody can meter

Source: the owner's request of Mon 21 Dec 2026 ("move from 5.5 to the practical 10/10"), items 3 to 7. Claude wrote this brief from that message; the owner did not type it here. It runs in the cloud through the team router and its gate, so do not launch it from Obsidian.

## Outcome

1. **Sign-in check (AUTH-1).** Before the run hook starts Codex, Antigravity or a Colab job in a container, it checks that the agent is signed in there. A missing sign-in never fails the task: the job waits in the queue, an `auth` event records it, the Cockpit Inbox shows one "re-auth needed" line that links to the steps, and `route` stops choosing that agent in that container until it is signed in again.
2. **Re-auth checklist (DOCS-1).** `Reference/Re-auth.md`: for every agent and container, the sign-in command, the check that proves it, what done looks like and what runs meanwhile. `Reference/Setup.md` section 7 gains the same "done looks like" and "fallback" for each one-time owner action.
3. **Capped dispatch (CAPS-1).** Dots, Claude Duet and the Gemini Agent show no live usage. Their meters say `manual_reconcile`, each has a per-session and a per-day dispatch cap, a dispatch past the cap is refused, and Usage shows "unknown, capped at N dispatches a day" with a weekly place for the official number.

## Done When

- Each slice passes the team gate: its report, owned paths only, its verify at the slice's commit, failing on the old code where it adds tests, the secret scan, a review by another maker that says APPROVE, and, for a high-risk slice, the owner's approval file.
- At least two makers build at the same time on separate branches, and each slice is reviewed by a maker other than its builder.
- A GPU job runs on the CPU fallback path while Colab is not signed in, and the Inbox shows "re-auth needed: colab".
- The stop switch halts one running slice in a planned abort, and that slice resumes from what it left and finishes.
- Every recovery, failure and human step is in the event log and the report.

## Stop

Any change that would let a run start without its sign-in check, show an unmetered agent's usage as live, or weaken a gate check, a review requirement or the secret scan.

## Answers

## Status
![[Status/PILOT-C]]
