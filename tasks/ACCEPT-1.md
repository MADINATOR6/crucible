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
- **Films count too.** What a task owns in a folder Git ignores (`media-out/`), and an ignored folder inside a folder it owns (`projects/x/sources/`), is compared by content up to 512 MB per task, above that by size and time. Caches (`node_modules`, `__pycache__`, `.venv`) are left out only inside a normal owned folder, never in one the task owns in an ignored place.
- **`approve` refuses when the files changed since the question,** so the user hears it at once and not at `task done`.
- **Two versions became one (23 Dec).** This one and commits 4aa27f2 and 5c45103 on `claude/pr38-review-fixes` were written at the same time. Codex (gpt-6.3-astra) compared them read-only: neither as it was. This one stays, with the two points above and the single read in `task done` from the other.
- **A deletion counts once.** Before, a deleted file changed the record a second time when the deletion was committed.
- **A Git repository inside an owned folder is refused.** Git shows only the folder, so nobody would see its files change.
- **Only `task-accept` changes.** Push, paid work and full access keep their rules: they are tied to a target or a cap, not to files.

INTENT: the existing case for task TK8 expected an old yes to close the task after another AI had changed its file. It now expects a refusal, a new question, and only then done.

TWINS: `task done` read a `task-accept` in three places (review, verifier, human approval). All three now ask `Test-CcxTaskAccepted`. No other script reads it.

## Done When

- [x] Two new cases: a change before the yes, after it, after its use, a yes without a record of files, a change to somebody else's file, an unknown task, a new film, a deletion. Whole Linux suite in a trial merge with pull request 20: 31 of 31.
- [x] Counter-check: the first case fails with the old `scripts/ccx-core.ps1`, the second with the first version of this change.
- [x] A fresh Claude helper tried to break the first version: seven findings, six repaired. It does not replace the review below.
- [x] Other approvals as before: a push approval survives a file change and works once.
- [x] On the PC (Windows PowerShell 5.1, 23 Dec), one suite at a time, at 3e82b4a: `test-ccx` 54 of 54, `test-ccx-ops` 26 of 26, `test-codex-dispatch` 102 of 102, `test-crucible` 31 of 31. Pull request 40 as it was (0197666): `test-ccx` 52 of 52.
- [x] Codex (gpt-6.3-astra) read the joined version: REQUEST_CHANGES, seven points. Repaired: a folder in the place of a tracked file was refused as a repository, equal-sorting names in ignored folders, two missing assertions. The other four stand under Known limits. It read those repairs too, and the trial merge with `claude/join-github-main-2`: the merge lost nothing, one point left (files in a submodule folder without its `.git` marker went unseen), repaired with a test. Only the writer has read that last repair; the two review rounds are used up.
- [ ] Accepted by Codex or the user. Not Gemini (`scripts/ccx-core.ps1` decides its access), not Claude (wrote it).

Untested: the last repair (submodule folder) has been read by nobody but the writer (next: the user). Known limits:

- From Codex's review of the joined version, left as they are: a link inside an ignored folder is followed (only a checksum is made of what it points to); Git's warning about an unreadable folder is not heard (older than this change); a worktree path written in other capitals asks again; two names that differ only in how an accent is stored count as one in `Get-CcxFingerprint` (older); and very many small ignored files can hold the lock long (measured on the PC: 1.6 s for 454 MB).
- Above 512 MB in ignored folders, a program that gives a changed file its old size and time is not noticed.
- A single ignored file inside a normal owned folder is not seen, here as in the verification.
- `task done` from another checkout of a task without a worktree judges that checkout's files (finding 3, older than this change). Next: a task of its own, if it ever happens.
