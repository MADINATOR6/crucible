# Gemini Context Pointer

`AGENTS.md` is the authority for this repository. Antigravity's rule loader caps each rule file at 24,000 bytes. `AGENTS.md` stays under that, so you have all of it (`scripts/test-external-tools.ps1` checks the size). If your copy breaks off before `# Definition of Done`, read the rest of the file with your file-reading tool before any work.

Two files hold the rules `AGENTS.md` only names. They bind just as much, and your loader does not open them for you. Before doing any work in this repository, read with your file-reading tool:

1. In `ccx/TEAM-RULES.md` the section `## Gemini as primary worker, in full`: your lanes, your sandbox, what you may review.
2. In `ccx/TOOL-RULES.md` the part on each external tool your task uses.
3. The section of `HANDOFF.md` that matches the task's mode or brief.
4. `LESSONS.md` (a start hook, `.agents/hooks.json`, tells you to).

This file is a pointer only. It does not restate, override, or soften any rule in `AGENTS.md`, the two files above or `HANDOFF.md`, and it grants no permission, role, or route. If anything here conflicts with `AGENTS.md`, `AGENTS.md` wins.
