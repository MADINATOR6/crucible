# AGENT-AUTHOR-1: agent worktrees commit as their agent

Owner: claude (implements). Type implement, class normal, risk low. User request 2026-12-09.

## Problem

Every Gemini commit on 2026-12-09 (FAST-VERIFY-1, AI-PRO-RESEARCH-1, AGY-USAGE-BOARD-1, WORKTREE-MATCH-1) was authored as the user, because a `ccx worktree add` worktree inherits the repository's `user.name`/`user.email`. AGENTS.md (Git and Working Tree) wants the writing agent as author and the user as committer; Claude rewrote each unpushed commit by hand.

## Change

`ccx worktree add` sets the agent's identity in that worktree's own config (`git config --worktree author.name|author.email`, git 2.22+), after making sure `extensions.worktreeConfig` is on, so it never lands in the shared config. `author.*` sets the author only; the committer stays `user.*` (the user). Identities are AGENTS.md's.

## Write allowlist

- `scripts/ccx-ops.ps1`
- `scripts/test-ccx-ops.ps1`
- `AGENTS.md`, `CLAUDE.md` (one sentence each, same commit)
- `tasks/AGENT-AUTHOR-1.md`

## Done When

1. A commit made in a worktree from `ccx worktree add -Agent gemini` has author `Gemini <176961590+gemini-code-assist[bot]@users.noreply.github.com>` and the repository's own committer (test in a synthetic repo).
2. The main checkout's config gains no `author.*` setting.
3. `test-ccx-ops.ps1` and `ccx verify -TaskId AGENT-AUTHOR-1` pass.

## Out of scope

Worktrees made by hand, the base checkout, and commits Gemini makes outside a ccx worktree. Existing worktrees are not changed.

## Stop if

Git writes the setting to the shared config, or the change needs `ccx/policy.json` or `scripts/codex-dispatch.ps1`.
