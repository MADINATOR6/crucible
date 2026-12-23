# TAKEOVER-1: choose the playbooks before a project, and keep the job going when an AI hits its limit

User request, 23 Dec 2026: every AI must know how, when, which, why and what playbooks a project needs, and what to do when another AI hits its usage limit, so that one takes up the work of the other and the job keeps going.

Playbooks: none. This changes rules and scripts (the row "A bug, a script, a rule file").

## Goal

Any AI that starts a project names its main playbook, its helpers and the reason before it plans. Any AI that finds a job stopped at a limit knows whether it may go on, what it reads first and who checks the result.

## Write allowlist

`AGENTS.md`, `CLAUDE.md`, `HANDOFF.md`, `LESSONS.md`, `FRICTION.md`, `Start Here.md`, `ccx/TEAM-RULES.md`, `ccx/ARCHITECTURE.md`, `Reference/Takeover.md`, `Reference/Playbooks.md`, `Reference/Dots.md`, `Reference/Writing a brief.md`, `scripts/ccx-core.ps1`, `scripts/codex-dispatch.ps1`, `scripts/crucible.ps1`, `scripts/check-playbooks.mjs`, `scripts/find-work.mjs`, `scripts/test-ccx.ps1`, `scripts/test-codex-dispatch.ps1`, `scripts/test-crucible.ps1`, `tasks/TAKEOVER-1.md`

## Decisions

- **The rule "ask the user before switching at a usage limit" is gone.** It was the user's own, and it stopped the job at night. Kept: paid work, risky changes, private files, publishing and merging still wait for the user.
- **One main playbook, at most two helpers.** The table in `Reference/Playbooks.md` also names the guide that looks right and is wrong, because that is the usual mistake.
- **An author never reviews, whoever owns the task now.** Before, `task review` refused only the present owner, so an AI that wrote half and handed the task on could approve it. ccx now compares the task's files, from `task add` on, at every change of owner, and refuses that agent as reviewer and as verifier. It sees that files changed, not who typed. A wrong hit costs one review by somebody else. When nobody else is free to verify, the user's `task-accept` stands in; without that, a complex task all three wrote could never be closed.
- **No automatic owner switch in the launcher.** It could not be tested without the PC. Codex and headless Claude already have an automatic stand-in; for a task owned by Gemini the leading AI, or the user with one line in the brief, switches.

## Done When

- [x] The same 16 cases, answers fixed beforehand, given to two fresh helpers with the old rules and two with the new ones. The writer of the change marked them, so read the marks as a guide:

  | | Old rules | New rules |
  | --- | --- | --- |
  | Which playbooks (8 cases, two helpers) | 14 of 16 | 16 of 16 |
  | What to do at a limit (8 cases, two helpers) | 7 of 16 | 16 of 16 |

  With the old rules both waited 26 hours for Antigravity, both found no rule for Dots or for handing work back, and one allowed Codex to review a task it had half written.
- [x] `node scripts/check-playbooks.mjs` (now also: every maker stands in the project table), its `--test`, `node scripts/find-work.mjs --test`, `node .agents/lessons-hook.mjs --check` and `node scripts/check-sources.mjs "Reference/Writing a brief.md"` pass.
- [x] AGENTS.md stays under 24,000 bytes: 23,605, and 23,918 when merged with pull request 20.
- [x] Takeover cases for ccx pass on Linux in a merge with pull request 20 (5 of 5), and fail with the old `scripts/ccx-core.ps1`. That branch's own Linux suite passes there too, 22 of 22.
- [x] Trial merges: pull request 35 and the command centre without a conflict. Pull request 20 conflicts in one place in AGENTS.md: it adds a line below the `Caps` line changed here. Keep the new `Caps` line and the added line.
- [x] Checked by a fresh Claude helper: 14 findings. 12 repaired, one of them only in the text (the router, below); two accepted: the deleted file (below) and the conflict with pull request 20. It counts as evidence, not as the review.
- [x] Codex (gpt-6.3-astra, high, read-only) reviewed `scripts/ccx-core.ps1` and `scripts/codex-dispatch.ps1` at 19bf2b2 on 23 December: REQUEST_CHANGES, below. Its second look at the repairs (bc78f04): REQUEST_CHANGES again, four code points and two statements here, all repaired. Its third look (a8a2d18): REQUEST_CHANGES, six points: four repaired, two left and named below. Nobody but the writer has read those last repairs (c060ebd); two review rounds are the cap, so the user decides whether they need another reader.
- [x] On the PC, at 19bf2b2, one after another: `scripts\test-codex-dispatch.ps1` 101 of 101, `scripts\test-crucible.ps1` 31 of 31, `scripts\test-ccx.ps1` 49 of 49. Side by side they gave false timeouts. With all repairs, at c060ebd: 102 of 102, 31 of 31 and 50 of 50.

## What the check found

It refuted the first version of the review rule: an AI that wrote before `task start` could still approve its own work, one could still act as verifier, and work in `media-out/` had no author. All three are repaired, and the first version fails the new cases. Also repaired: a long limit of the Claude models inside Antigravity would have switched off Gemini's own models for days.

Accepted, with the reason:

- Committing a deleted file counts as a change, so an innocent owner may be barred from one review. That is the safe side.
- The router lets a stand-in begin a high-risk task (it did before). Reference/Takeover.md says to ask first; ccx does not enforce it. `task done` still needs the reviews and, for critical work, the user.
- The present owner may record a verifier row on its own task. That exception is older and has its own test (`verifier exception`); this change leaves it alone.

A second, narrow look at the repairs held, with four small points: one repaired (headless Claude keeps its own reset time), two written into the comment of `Add-CcxFormerAuthor`, and one older gap left for a decision by Codex or the user: a complex task that was never properly started (`task update -Status active` instead of `task start`) and never changed hands can close on nobody's verifier and not on the user's yes either. The way out today is `ccx task start` at the beginning.

## What Codex found

Repaired, each with a check that fails on the old code:

- Whoever started a write run that is still going at the handover now counts as an author, also when it has not written anything yet, and also when a read-only check started meanwhile. Each write run has a mark of its own with the name of its owner.
- A run whose owner changed between the start of the dispatch and its record, also there and back, is refused (exit 7). Without that, Codex could write under Claude's name and then review it.
- The mark stays when a run could not be stopped for sure, because part of it may still write. A write run started by a version without marks counts too.
- Antigravity's "Individual quota reached" and "Third-party quota reached" are limits also without the word RESOURCE_EXHAUSTED. A wait of seconds only is read, "600ms" is no longer 600 minutes, and a number too big for a clock keeps the default hour instead of stopping the bookkeeping.
- The long reset time of a third-party limit in Antigravity is never taken over for Gemini's own models, whichever words it uses. They still wait the default hour.

For the user, because it changes what a yes is worth:

- A `task-accept` still counts after the files changed again: for 120 minutes, or for good once `ccx gate` has used it. That is older than this task, but the new way past the verifier uses it too. Codex would tie the yes to the files as they were.
- An agent can record the user's yes itself (`approve -Chat -Quote`). That is how chat approvals have always worked here; the quote stands in the record.

Left as they are, already named in the comment of `Add-CcxFormerAuthor` or older than this task: a run whose launcher crashed or was killed keeps its mark, so its owner counts as an author even if it wrote nothing (one review by somebody else, or a task-accept); an approval for full access is used up when the owner changes in that same second; work in a second checkout that the task does not know, single ignored files inside a normal folder, tasks handed over before this change, and the list of ignored files that is read without a time limit.

INTENT: no old test changed, except that the brief test now also looks for `playbooks:`.
TWINS: searched every place that decides on a reviewer by the present owner alone (`$Task.owner -eq`, `$task.owner` in `scripts/ccx-core.ps1` and `scripts/codex-dispatch.ps1`) - found 1 other site: the guard the launcher asks before a review by Antigravity (`Get-CcxReviewBlockCore`). Repaired too.
Untested: a real run at a limit - next owner: whoever meets the next one.
