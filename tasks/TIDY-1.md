# TIDY-1: remove what gets in the way, and make earlier work findable

User request, 23 Dec 2026: use helpers to make the workflow convenient, better, smarter, cleaner and sorted for all AIs; install what is necessary and delete what is useless.

## Goal

Every AI starts with less that does not concern it, reads guides that agree with the rules, and finds in one command what was already done.

## Write allowlist

`.claude/settings.json`, `.codex/config.toml`, `ccx/TOOL-RULES.md`, `ccx/TEAM-RULES.md`, `Start Here.md`, `Reference/Writing a brief.md`, `Reference/Three-agent team.md`, `Reference/Playbooks.md`, `MEMORY.md`, `MEMORY-ARCHIVE.md`, `EXTERNAL-TOOLS.md`, `ccx/ARCHITECTURE.md`, `scripts/find-work.mjs`, `scripts/test-external-tools.ps1`, `tasks/TIDY-1.md`, and the 14 deleted files in `handoffs/`

## Decisions

- **Plugins:** 14 of the 21 on the account have no use in this repository. They are switched off here, not removed from the account, so other work keeps them. Measured with `claude -p` in a copy of this repository: 34,266 tokens at the start before, 32,064 after, 2,202 fewer. The larger gain: before, the descriptions of `showpiece`, `veo`, `fable-judge` and `animate-2d` were cut off before their "Use for" part; after, all four are complete.
- **Rea in Codex:** no real job is recorded, only tests. With the real Codex program (0.179.0) a stand-in server started in a run with `enabled = true` and did not start with `false`. Price: a Codex run that ccx starts cannot switch it on. User decision, 23 Dec 2026: use Rea when it is necessary, so `ccx/TOOL-RULES.md` says when and the playbook index has a row for it.
- **Nothing new installed:** six read-only audits found no recorded need without a tool.
- **The finder reads the files each time.** A stored list would be out of date after the next task. File names stay as they are, because ccx and other notes point at them.
- **MEMORY.md** went from 44,541 to about 2,000 bytes. "Read first every session" was mostly finished work of September to November.
- **Deleted on the user's yes (23 Dec 2026):** eight patches (`handoffs/*.diff`) and six notes (`handoffs/2026-09-25-*.md`), 120 KB. No code, setting or test names them. 557 of the 566 lines the patches add are in the history of the files they change; nine lines are not. Old UPGRADE reports still name them; to read one: `git show 4f1f07d:handoffs/UPGRADE-1.diff`.

## Done When

- [x] `node scripts/find-work.mjs --test` passes; without a word it sorts all task files, and none is left without a group.
- [x] Every line of the old MEMORY.md stands in MEMORY.md or MEMORY-ARCHIVE.md, word for word, except two lines where a personal file name and a Windows user folder were made neutral.
- [x] Trial merges with the three running branches (pull requests 20 and 35, and the command centre): no conflict. `ccx memory lint` passes in the merge with pull request 20.
- [x] `scripts/test-external-tools.ps1` on Linux: every line as before the change, plus one new PASS. Its Windows parts fail here before and after.
- [x] Checked by a fresh Claude helper: 12 findings, three of them against claims made here, all 12 repaired and their reproductions run again. It counts as evidence, not as the review.
- [ ] Review by Codex or the user of `.claude/settings.json` (Claude may not review it), and by Gemini or the user of `.codex/config.toml` (Codex may not).

INTENT: no old test changed.
Untested: a Codex run on the PC with Rea off; `ccx verify` and the Windows suites - next owner: Codex or the user, on the PC.
