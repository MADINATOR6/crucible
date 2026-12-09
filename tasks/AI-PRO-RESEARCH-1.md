# AI-PRO-RESEARCH-1: Audit Google AI Pro inclusions, probe `agy --remote-agent`, and rank Crucible integrations

Owner: gemini (`source-research`, class `normal`, risk `low`). Delegated by user (2026-12-09) while Claude Code was at 99% usage limit and Codex was at usage limit until 2026-12-10 19:45.

## Goal

1. Verify what Google AI Pro currently includes (as of 2026-12-09): Antigravity (`agy`), `--remote-agent`, `remote-control`, `usage`, Jules, Deep Research, NotebookLM (Gemini Notebook), Google Colab compute units, and Flow/Veo credits.
2. Safely probe `agy --remote-agent`, `agy usage`, and `agy remote-control status` on this machine (`agy 1.5.27`, no AI-credit purchases, throwaway temp directory, zero private data).
3. Produce a ranked, evidence-backed recommendation in `handoffs/AI-PRO-RESEARCH-1.md` specifying which AI Pro features to wire into Crucible next (each as its own follow-up task) and which to skip.

## Write allowlist

- `handoffs/AI-PRO-RESEARCH-1.md`
- `tasks/AI-PRO-RESEARCH-1.md`

## Out of scope

No edits to `ccx/`, `scripts/`, `AGENTS.md`, `CLAUDE.md`, or live integrations; each recommended integration becomes its own follow-up task.

## Done When

1. `handoffs/AI-PRO-RESEARCH-1.md` documents every evaluated AI Pro feature with `VERIFIED` / `UNVERIFIED` status, live CLI probe outputs (`agy 1.5.27`), and current 2026-12-09 web sources.
2. Clear recommendation on offloading heavy tests/builds to cloud vs. local PC (specifically addressing Crucible's Windows PowerShell 5.1 constraint).
3. Ranked list of concrete follow-up tasks + explicit skip list (e.g., Jules turndown).
4. `ccx verify -TaskId AI-PRO-RESEARCH-1` passes cleanly on branch `gemini/ai-pro-research-1`.

## Verify

- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId AI-PRO-RESEARCH-1 -Parallel`
