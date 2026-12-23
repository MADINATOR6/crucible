# ACCEPT-1: the user's yes to a task ends when its files change

User decision, 23 Dec 2026: an approval ends when files change again, in a pull request of its own after TAKEOVER-1.

Playbooks: none. This changes a script (the row "A bug, a script, a rule file").

## Goal

A `task-accept` counts only for the files the user was asked about. Before, it counted for 120 minutes, or for good once `ccx gate` had used it, also when an AI had changed the files since.

## Write allowlist

`scripts/ccx-core.ps1`, `scripts/test-ccx.ps1`, `ccx/ARCHITECTURE.md`, `tasks/ACCEPT-1.md`

## Decisions

- **The files are recorded when the question is asked, not when the yes comes.** Otherwise an AI could change them between the user's yes and the moment it records that yes.
- **A changed file means a new question with a new number.** A yes to the old number cannot count for the new files.
- **A yes recorded before this change does not count any more:** nothing says which files it was for. An open task that has one needs a new yes.
- **Only `task-accept` changes.** Push, paid work and full access keep their rules: they are tied to a target or a cap, not to files.

INTENT: the existing case for task TK8 expected an old yes to close the task after another AI had changed its file. It now expects a refusal, a new question, and only then done.

TWINS: `task done` read a `task-accept` in three places (review, verifier, human approval). All three now ask `Test-CcxTaskAccepted`. No other script reads it.

## Done When

- [x] New case on Linux, in a trial merge with pull request 20: a change before the yes, after it, after its use, a yes without a record of files, and a change to somebody else's file. The whole suite: 31 of 31. With the old `scripts/ccx-core.ps1` the case fails ("old question used for new files").
- [x] Other approvals as before: a push approval survives a file change and works once.
- [ ] On the PC: `scripts\test-ccx.ps1`, which holds the same case and the changed TK8.
- [ ] Review by Codex or the user. Not Gemini (`scripts/ccx-core.ps1` decides its access), not Claude (wrote it).

Untested: Windows PowerShell 5.1 (next: whoever runs the suite on the PC). Known limit: files in folders Git ignores, such as `media-out/`, are not seen, here as in the verification.
