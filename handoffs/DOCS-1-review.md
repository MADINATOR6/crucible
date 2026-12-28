# DOCS-1 review 1: Codex's check of Gemini's docs slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch gemini/reauth-docs at 232e7f7, built by Gemini (antigravity-cli). Run through the run hook as job DOCS-1-review (correlation id cor-7d033ef39ae6, 60.7 s). First review cycle. Most of the findings trace to facts in the brief Claude gave Gemini, not to Gemini's own reading. Codex's answer follows unchanged.

Findings:
1. `Reference/Re-auth.md:10,17,24,52` — Routing is incomplete. Cloud builds fall back to Antigravity before PC. Reviews also have PC as a fallback and require a different maker. Research also falls back to Gemini Agent. PC orchestration and integration fall back to cloud Claude. The registry and `scripts/team/route.mjs:102–127` also make availability and ranking conditional.
2. `Reference/Re-auth.md:29–30`, `Reference/Setup.md:122` — GPU types in `colab usage` output are unsupported. `scripts/team/usage.mjs:282–288` parses balance and rate only.
3. `Reference/Re-auth.md:50–51` — `ccx health` cannot establish Claude authentication. `scripts/ccx-ops.ps1:829` explicitly checks CLI presence only.
4. `Reference/Re-auth.md:45` — Missing scheduled-task connectors disable that task’s email step. Interactive Claude can still email Dots (`Reference/Cloud device.md:37`).
5. `Reference/Re-auth.md:59`, `Reference/Setup.md:124` — Repeated Dots confirmations are UNKNOWN, according to `Reference/Cloud device.md:49`.
6. `Reference/Re-auth.md:70` — Distinguish `run` from `colab run`, mention the `auth` event and container-specific routing exclusion, and reconcile the blanket queue claim with CPU fallback.
7. `Reference/Setup.md:131` — “Nothing else stops” contradicts `Reference/tasks/pilot_c.yaml:4`. AUTH-1’s gate depends on STALE-1 merging.

Untested: Live authentication, scheduled tasks, external services, Windows and AUTH-1 implementation. Both `check-doc` checks and `check-report` passed. No new instruction requests pasting a code to an agent. Existing `Reference/Cloud device.md:25` does.

Verdict for DOCS-1: REQUEST_CHANGES