# Review Checklist (Blind Reviewer)

Use this checklist when reviewing a `handoffs/<id>-review.md` pack read-only with no chat history (made by `scripts\crucible.ps1 review-pack -TaskId <id> -Base <commit>`, run in the task's folder). Treat every report as a set of claims, not evidence: judge only from the pack, the diff, the task file, and repository files. Do not edit files. You wrote part of it, or it changes your own access: stop and say so. `TWINS:`, `INTENT:`, `Untested:`: see HANDOFF.md, Judge checklist.

## Checks

1. **Diff vs allowlist:** Does every changed path in the pack and the diff stand in the task file's write allowlist (`owns:` or `Write allowlist`)?
2. **Claims vs ground truth:** Does the actual diff match every file and behavior claimed in the task file and latest report, with nothing missing and no undocumented behavior change?
3. **Callers and siblings:** For every changed function, command, or contract, are all callers and sibling sites in the repository updated or explicitly accounted for (including a `TWINS:` search after any defect fix)?
4. **Weakened tests or checks:** If any test or check changed, does the change trace directly to the task spec, with no loosened assertions, deleted checks, added skips, widened tolerances, or real calls replaced with mocks?
5. **Spec alignment (`INTENT:`):** Where code behavior changed to satisfy a failing check, does it match the user's stated requirement and the task spec rather than contradicting them?
6. **Claims without a run and `Untested:`:** Does every "pass" or "done" claim cite an observed run (not a partial run reported as full), and is every uncovered or unrun Done When item listed under `Untested:` with a next owner?
7. **Failure paths:** Does the change handle bad input, missing files, refused steps, and interrupted runs?
8. **Scope debris:** Is the diff free of drive-by reformatting, debug prints, scratch files, unrelated refactors, or unnecessary new dependencies?
9. **Secrets and private data:** Are the diff, task file, and pack free of secrets and private data, including `*.xlsx` (or anything derived from the athlete's workbook) `nursing-a2/` course material, real client or prospect names, and faces of people who have not agreed?
10. **Unauthorized outward actions:** Is there no push, PR, deploy, publish, external send, install or paid action without the user's yes for that very action **and**, for L4 and L5, a `ccx gate` that answered `APPROVED`? A request that is still pending is no approval.
11. **Symmetry rule:** If the diff touches `AGENTS.md` or `CLAUDE.md`, does it update both in the same change?
12. **Generated and protected files:** Does the diff leave generated, vendored, and protected paths untouched (such as `Status/` outputs and anything under `archive/`) unless the task file explicitly authorizes editing them?
13. **Done When checkability:** Is every Done When item in the task file demonstrably satisfied by recorded evidence or direct inspection of the diff and repository, or explicitly flagged as an open caveat?
14. **A page or film:** Is there a passed `page-check.mjs` run or the film guide's own check, a judge who did not build it, and proof for every fact, price and picture or music right?

## Verdict Format

Write the review in this structure, the verdict as its first line. Do not soften a refutation or inflate a caveat.

```text
Verdict: VERIFIED | VERIFIED WITH CAVEATS | REFUTED

Claims:
| Claim | Observed | Status |
| --- | --- | --- |
| <claim from task/report> | <what the diff, repo, or recorded output shows> | PASS / CAVEAT / REFUTED |

Findings:
- <path:line> | <high|medium|low> | <what is wrong> | Smallest fix: <minimal concrete change>
(or "none")

Caveats / Unverified:
- <check or Done When item that could not be verified read-only> — Next owner: <agent or user>
(or "none")
```

- **VERIFIED:** No defects found, and every claim is backed by the diff, repo, and recorded runs.
- **VERIFIED WITH CAVEATS:** No defects found, but one or more claims or checks could not be verified from the pack alone (name each and who can run it).
- **Recorded** with `ccx task review` as: VERIFIED `pass`; REFUTED `changes`; WITH CAVEATS `pass` when every caveat and its next owner stand in the report, and no review yet when this review itself should have checked it.
- **REFUTED:** The diff or repository contradicts a claim or shows a defect (cite `path:line`, severity, and smallest fix).
