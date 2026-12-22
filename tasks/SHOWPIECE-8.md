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
- The version is the UTC time of the build to the millisecond, or one more than the last one when the clock is behind it, so it always rises. An update is fetched only under a new version. Two branches with different copies give a Git conflict in `plugin.json`; then run `node plugins/sync.mjs`, which writes the file anew above both versions. Picking one side by hand would publish new files under a version that is already out, and no check can see that.
- `sync.mjs` reads and checks everything before it writes: a missing or empty skill, a link or a junction, an open Git conflict or a second checker inside the skill stops it with nothing changed. The new version is written before the files, and moved into place in one step, so an interrupted build is seen and done again and never loses the last version. The copy is built anew each time, so a file renamed only in upper and lower case is right on Windows too.
- No GitHub Actions workflow: the repository runs none. `node plugins/sync.mjs` is run by whoever changes the skill, and `page-check.mjs --test` fails until then.
- What is merged into `main` reaches the user's Claude account without another question, so the review before a merge is the safeguard.

## Done when

- [x] `claude plugin validate --strict` passes for the marketplace and the plugin.
- [x] `node --test plugins/sync.test.mjs`: an old, changed, extra and missing file, a broken and a conflicted manifest, an interrupted build, a manifest cut off while it is written, a clock that is behind, a missing, empty, conflicted or doubled source, and links.
- [x] With Claude Code and a stand-in Git remote: add the marketplace, install, change the skill, update; the change arrives. The installed checker passes `harbour.html` from a folder outside the repository.
- [x] `node scripts/page-check.mjs --test` passes.
- [ ] Codex reviews the change; its answers are recorded in the pull request. Round one on 69ed218: FAIL, four blocking findings, all in `sync.mjs`; all seven findings are repaired. Round two on ab574e8, joined with pull request 32: REQUEST_CHANGES, three high, two medium and one low; all six were reproduced or compared, and are repaired. Round three on 02d2d5a, repairs only: REQUEST_CHANGES; three of the six closed fully; a guide of one empty line and conflict marks longer than Git's usual seven still passed, and a linked template folder was refused later than it should be. All three are repaired with tests, together with a test that no longer tried what it said; nobody but the author has checked these last repairs.
- [ ] After the merge, on claude.ai: the user adds `MADINATOR6/crucible` with **Sync automatically** on, installs `crucible-showpiece` and removes the uploaded copy.

## Verify

`node --test plugins/sync.test.mjs`; `node plugins/sync.mjs --check`; `node scripts/page-check.mjs --test`; `claude plugin validate --strict .`; `scripts/test-external-tools.ps1` (on Windows).

INTENT: no existing expectation was changed; one self-test was added to `page-check.mjs`.
TWINS: no other script here copies a skill or writes a plugin manifest (searched for `plugin.json`, `SavePlugin` and the plugin's name).
Untested: claude.ai itself, both adding the marketplace and how soon an update arrives (the user, after the merge); Windows, its junctions and its upper and lower case included, and `ccx verify` (the user, on the PC).
