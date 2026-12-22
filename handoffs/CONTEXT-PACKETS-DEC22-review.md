# Review: project context handoff

Base: shared Crucible workflow `5b88337` (local branch `dot/context-packets-dec22`). This change is not deployed.

- Replaces a blanket HANDOFF.md read in the existing shared dispatcher with an explicit route to the current original brief, applicable role/mode, judge/report/Obsidian sections, their required dependencies and task-specific evidence. No permission, ownership, policy, shell, approval or knowledge-source changes.
- The existing handoff template points to `Reference/Project context handoff.md`. Standalone Dots, Duet and Gemini web must be given access to the same authorised source; the change does not connect a private source or replace native instructions.
- Actual HANDOFF.md is 49,513 bytes. Its header plus Implementer instruction, Report format, Briefs from Obsidian and Judge checklist total 9,593 bytes at this revision. Other jobs can require more. These are source sizes, not measured token consumption or guaranteed savings. The 58,797-byte AGENTS.md is untouched.
- Focused Windows fake-provider checks: five routes/argv cases passed, including stale/sibling isolation, role sections, paths with spaces and preserved legacy flags. Run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-codex-dispatch.ps1 -ContextRoutesOnly`. Test fixtures operate offline and do not invoke model accounts.
- In a separate cold-read exercise, a fresh Dot correctly identified the current r8 test and Casey's review, rejected the historical release/sibling approval, and treated absent T8 evidence as unverified. This was a synthetic exercise, not a new Claude/Gemini/Duet live run.
- The first broader dispatcher run caught two draft defects (heading-only test input, displaced filename at end of prompt); the focused rerun covers both fixes. No complete cross-provider live run, release, or production telemetry.
- Next: reviewer inspects this patch against current main, runs the full fake-provider dispatcher regression if desired, then integrates only via the normal review path. Rollback needs no migration: revert this commit; existing briefs and historical evidence remain unchanged.

## Modular subject routing

`Start Here.md` and the context guide link to `Reference/Project playbooks.md`, with 12 stable subject IDs. Four new short modules cover unmatched subject needs; eight routes point to existing canonical specialist skills. Universal rules, historical work, provider settings and original assets were not copied or edited. Optional CLI input is explicit subject IDs: it prints only the selected paths and starts no agent or paid provider.

`node --test scripts/test-project-playbooks.mjs`: 4/4 passed, covering stable/unique entries, duplicate canonical targets, source/entry links, mixed selected IDs vs game, missing/unknown selection and competing providers. The lookup deals in paths, not semantic classification or real-provider enforcement. Normal task scope and review remain authoritative.

Independent review found that a cold worker could miss the new directory. The shared production prompt now names it directly: use only requested subject IDs, select the minimum clear fit for an untagged build, and fall back to the task when nothing fits. This is a read route, not a new approval or automatic provider call. Final local targeted checks: 5/5 fake dispatch cases plus 4/4 directory tests passed. The broad draft run was stopped after a mock worker stopped progressing (73 passed, two issues subsequently repaired and retested); no complete broad or live-provider pass is claimed.
