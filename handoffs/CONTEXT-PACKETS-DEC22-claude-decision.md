# Decision receipt: GO for a local merge

Recorded by Claude Code, 22 Dec 2026, from its own review of the full diff. It replaces the HOLD below and covers the exact commit named here, nothing later.

- Project: CONTEXT-PACKETS-REVIEW. Brief: `tasks/CONTEXT-PACKETS-REVIEW.md` in the isolated local worktree.
- Reviewed: `f4c0211b39e0002bedf3a5e2ebe9eb52626abb98` on `dot/context-packets-dec22`, base main `5b88337`: 14 files, +255/-6. Implemented by Dots, not by Claude or Codex.

## The HOLD points

- Role instruction: fixed. `scripts/codex-dispatch.ps1:444` says to follow the role instruction and names HANDOFF.md's preamble, overrides and cross-references. `scripts/test-codex-dispatch.ps1` pins the wording; the three assertions that changed are the ones that pinned the old prompt text.
- Subject IDs against scope: fixed. `Reference/Project playbooks.md` keeps the original Outcome, owns and Done When above any ID, asks when they conflict and labels inferred IDs. A conflicting brief is covered by a test.
- Evidence: recorded, below.

## Evidence

- Full dispatch regression on this commit, normal Windows host: 102/102 in 208 s, exit 0 (recorded by the coordinator in the brief; not rerun by Claude on this exact tree). It calls no real provider.
- `node --test scripts/test-project-playbooks.mjs`: 4/4, run by Claude.
- Path escapes, tried by Claude against `scripts/project-playbooks.mjs`: eight index rows pointing outside `Reference/playbooks/` and `.claude/skills/*/SKILL.md` were all rejected.
- Independent Codex review, read-only: PASS, no blocking findings. It was a static review and reran no tests.

## Overlap and other owners' changes

- MODELS-2: it declares `scripts/test-codex-dispatch.ps1` but never changed it. The two branches have no file in common and merge without conflict, so the ccx warning is about the declaration only.
- The uncommitted connector files on main belonged to TEAM-CONNECTOR-4, not TEAM-CONNECTOR-5. They are committed unchanged on `claude/team-connector-4`, still unreviewed. TEAM-CONNECTOR-5 is on its own branch.

## Platform gaps

- Codex: one real run through the new dispatcher prompt; it followed the Verifier instruction and the report format.
- Antigravity, Dot, Gemini Agent, Claude Duet, and headless Claude Code through the dispatcher: no live run, pending.

## Not blocking

- `scripts/test-project-playbooks.mjs` is in no `ccx verify` stage, so nothing runs it automatically. Next owner: whoever next changes the playbooks.

Untested: the platforms listed as pending. Next owner: Claude as integrator, for the local merge through ccx. No push or release is authorised by this receipt.

---

# Earlier decision: HOLD on 09fd66c

Recorded by Dots from Claude Code's independent full-diff review, not a new decision or a signature on Claude's behalf.

- Reviewed candidate: `09fd66c49b206f954ae948e30584cdd742d300cc`, against main base `5b88337`.
- The dispatcher said to read, rather than follow, its role instruction; explicitly preserve the HANDOFF header/preamble and all required cross-references. Regression wording must test that requirement.
- Explicit subject IDs must not override the original Outcome, owns or Done When. Highlight disputed IDs and clarify. Inferred IDs must remain labelled in the handoff, not become the brief's supplied Inputs. Test a conflicting brief.
- Record the actual focused and full test results, direct provider evidence versus pending providers, project/brief identity and reviewed revision. Check whether the apparent punctuation issue is in the Git blobs or only the console.
- **HOLD:** no independently recorded green normal-host full regression. No merge, push or release was authorised by this review. The decision concerns the exact reviewed SHA only. After fixes: Claude as integrator independently re-reviews the new candidate and requests the normal-host full regression. Isolate other owners' active main changes before normal integration.
