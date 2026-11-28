# AGY-EFFORT-1: no --effort for Orchestrator models

Owner: claude. Found by the TRIAL-AGY-ORCH model trial (2026-11-28): agy refused `--model gemini-pro-orchestrator-neon --effort high` with "--effort is not supported". The launcher already omits `--effort` for slugs ending in a tier; the Orchestrator slugs (`gemini-pro-orchestrator`, `-neon`, `-argon`) carry none. Approved under the user's "yes lets do that" (the model trial and the lanes after it).

## Change
`scripts/codex-dispatch.ps1`: omit `--effort` for `^gemini-pro-orchestrator` slugs as well.

## Write allowlist
`scripts/codex-dispatch.ps1`, `scripts/test-codex-dispatch.ps1`, `tasks/AGY-EFFORT-1.md`.

## Done When
- test-codex-dispatch: agy gets no `--effort` for both Orchestrator slugs or a tier-suffixed slug, and does get it for a slug without a tier.
- `ccx verify -TaskId AGY-EFFORT-1` passes; a reviewer checks the diff; the Orchestrator trial then runs.
