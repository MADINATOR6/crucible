# SHOWPIECE-8: the showpiece plugin follows the repository

Owner: claude. Type: implement. Class: normal. Risk: low (a copy of files that are already public; no permission, no route changes).
Reviewer: Codex or the user (`.claude/skills/` may not be reviewed by Claude or Gemini).

User request, 22 Dec 2026: "Set up auto-updates", so that nobody has to save the skill in the claude.ai account by hand after each change.

## Goal

- This repository is a plugin marketplace with one plugin, `crucible-showpiece`. The user adds it once on claude.ai with **Sync automatically** on; from then on the account follows `main`.
- The copy in `plugins/` can never be old without a test saying so.
- Codex's three minor findings on pull request 24 are repaired, since the skill changes anyway.

## Write allowlist

`.claude-plugin/marketplace.json`, `plugins/`, `scripts/page-check.mjs` (one self-test), `.claude/skills/showpiece/SKILL.md`, `.claude/skills/showpiece/MODELS.md`, `cloud/README.md`, `tasks/SHOWPIECE-5.md`, `tasks/SHOWPIECE-8.md`

## Decisions

- A copy in `plugins/crucible-showpiece/`, not the skill's own folder as the plugin: that folder lacks the checker, and a `plugin.json` inside `.claude/skills/` would turn `/showpiece` into a plugin skill here.
- The copy is exact. The guide's text now works in both places, so nothing is rewritten on the way.
- The version is the UTC time of the copy. An update is fetched only under a new version, and two branches with different copies give a Git conflict instead of one version for two contents. On such a conflict run `node plugins/sync.mjs` again.
- No GitHub Actions workflow: the repository runs none. `node plugins/sync.mjs` is run by whoever changes the skill, and `page-check.mjs --test` fails until then.
- What is merged into `main` reaches the user's Claude account without another question, so the review before a merge is the safeguard.

## Done when

- [x] `claude plugin validate --strict` passes for the marketplace and the plugin.
- [x] `node plugins/sync.mjs --check` fails for an old, a changed, an extra and a missing file, and passes after `node plugins/sync.mjs`.
- [x] With Claude Code and a stand-in Git remote: add the marketplace, install, change the skill, update; the change arrives. The installed checker passes `harbour.html` from a folder outside the repository.
- [x] `node scripts/page-check.mjs --test` passes.
- [ ] Codex reviews the change; its answer is recorded in the pull request.
- [ ] After the merge, on claude.ai: the user adds `MADINATOR6/crucible` with **Sync automatically** on, installs `crucible-showpiece` and removes the uploaded copy.

## Verify

`node plugins/sync.mjs --check`; `node scripts/page-check.mjs --test`; `claude plugin validate --strict .`; `scripts/test-external-tools.ps1` (on Windows).

INTENT: no existing expectation was changed; one self-test was added to `page-check.mjs`.
TWINS: no other skill of this repository has a copy in the account (searched for `SavePlugin` and the plugin's name).
Untested: claude.ai itself, both adding the marketplace and how soon an update arrives (the user, after the merge); Windows and `ccx verify` (the user, on the PC).
