# Review: project context handoff

Base: shared Crucible workflow `5b88337` (local branch `dot/context-packets-dec22`). This change is not deployed.

- Replaces a blanket HANDOFF.md read in the existing shared dispatcher with an explicit route to the current original brief, applicable role/mode, judge/report/Obsidian sections, their required dependencies and task-specific evidence. No permission, ownership, policy, shell, approval or knowledge-source changes.
- The existing handoff template points to `Reference/Project context handoff.md`. Standalone Dots, Duet and Gemini web must be given access to the same authorised source; the change does not connect a private source or replace native instructions.
- Actual HANDOFF.md is 49,513 bytes. Its header plus Implementer instruction, Report format, Briefs from Obsidian and Judge checklist total 9,593 bytes at this revision. Other jobs can require more. These are source sizes, not measured token consumption or guaranteed savings. The 58,797-byte AGENTS.md is untouched.
- Focused Windows fake-provider checks: five routes/argv cases passed, including stale/sibling isolation, role sections, paths with spaces and preserved legacy flags. Run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-codex-dispatch.ps1 -ContextRoutesOnly`. Test fixtures operate offline and do not invoke model accounts.
- In a separate cold-read exercise, a fresh Dot correctly identified the current r8 test and Casey's review, rejected the historical release/sibling approval, and treated absent T8 evidence as unverified. This was a synthetic exercise, not a new Claude/Gemini/Duet live run.
- The first broader dispatcher run caught two draft defects (heading-only test input, displaced filename at end of prompt); the focused rerun covers both fixes. No complete cross-provider live run, release, or production telemetry.
- Next: reviewer inspects this patch against current main, runs the full fake-provider dispatcher regression if desired, then integrates only via the normal review path. Rollback needs no migration: revert this commit; existing briefs and historical evidence remain unchanged.
