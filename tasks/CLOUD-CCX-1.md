# CLOUD-CCX-1: ccx on Linux (PowerShell 7) for the cloud device

Owner: claude (implementer). Planner and reviewer: codex. Plan: [handoffs/CLOUD-CCX-1-plan-report.md](../handoffs/CLOUD-CCX-1-plan-report.md). Type implement, class complex, risk high (control plane, state files).

## Goal

The control plane runs in a Linux cloud container under PowerShell 7, so tasks there go through the same gates (verify, review by a non-owner, done, L4/L5 gates) as on the PC. Windows behaviour stays exactly as it was. Dispatch (`scripts/codex-dispatch.ps1`) stays Windows-only; that is CLOUD-CCX-2.

## Write allowlist

`scripts/ccx-core.ps1`, `scripts/ccx-ops.ps1`, `scripts/ccx.ps1`, `scripts/test-ccx.ps1`, `scripts/test-ccx-linux.ps1` (new), `tasks/CLOUD-CCX-1.md` (new). Out of scope: `ccx/policy.json`, AGENTS.md, CLAUDE.md, dispatch, state sync between devices.

## Plan critique (Claude, against the code)

Codex's plan was checked against `ccx-core.ps1:531` (Sort-Object -Unique folds case), `ccx-ops.ps1:276` (the cmd.exe stage runner) and `policy.json:237-244` (the Windows test commands); all three claims held. Decisions taken while implementing:

1. JSON: Windows PowerShell keeps JavaScriptSerializer unchanged. PowerShell 7 gets an adapter with the same two methods (`ConvertFrom-Json -AsHashtable -DateKind String -NoEnumerate`, `ConvertTo-Json -Depth 100 -Compress`): case-sensitive dictionaries, object[] arrays, dates kept as text, nulls kept. Escaping and the key order of plain hashtables differ (PowerShell 7 seeds string hashes per process); nothing hashes serialised JSON (fingerprints hash file bytes, ccx-core.ps1 lines 587-626; line 740 serialises a fixed-order array).
2. Paths: case-sensitive on Linux (`Select-CcxUniquePath`, `Get-CcxRootKey`, `Test-CcxSamePath`); Windows keeps `-ieq` and OrdinalIgnoreCase. Ownership overlap (`Test-CcxPathOverlap`) stays case-insensitive everywhere on purpose: more overlap means more conflicts and protected-access refusals, never fewer.
3. Every command verify stage FAILs on Linux ("needs Windows: run ccx verify on the PC for this stage"), serial and parallel; none may SKIP, so a Linux verify can never pass a task whose checks only run on Windows.
4. `worktree` (all but `list`), `merge-check` and `doctor` refuse on Linux with exit 2 before changing anything.
5. Tool names: `git.exe`, `codex.cmd`, `agy.exe`, `claude.exe`, `powershell.exe` in policy resolve to their Linux names; health still labels Gemini `agy.exe` (cosmetic).
6. Registration of real tasks stays on the PC; the cloud device's state lives in its own clone's `.git/ccx` and is lost with the container (known limit until a sync task exists).

## Review round 1 (Codex, REQUEST_CHANGES, 7 findings)

Report: Codex's read-only review of `e93d51f` plus the working tree. Each fix has a Linux case, and each case was shown to fail on the code without its fix (all fixes reverted: 11/18; the ledger fix and the changed-path fix were also reverted one at a time, and the changed-path fix needed its own case, `docs\x.md` at the root).

1. HIGH, scope false PASS: a dirty baseline file `outside/a.md` hid a new `outside/A.md`, because `-notin` folds case. Fixed with `Test-CcxPathIn` (case-sensitive on Linux) in the scope stage and the symmetry stage (`agents.md` is not `AGENTS.md`).
2. HIGH, a staged deletion of an owned script dropped that script's test stages, because `ls-files` no longer lists it. Fixed in `ccx-ops.ps1`: owned changed paths join the applicability list. Windows had the same gap.
3. HIGH, a Linux file named `docs/sub\bad.json` was read as `docs/sub/bad.json`. Fixed: Linux keeps backslashes in changed paths and protected-file names, and `task add` or verify refuses an owned path with one (exit 2).
4. HIGH, permissive JSON: PowerShell 7 read `NaN`, comments and trailing commas, so a NaN credit passed the credit cap and `{"v":1,}` passed the json stage. Fixed: the adapter checks strict JSON with `System.Text.Json` first. The ledger sum also refuses a credit that reads as NaN, infinity or a negative number (`"credits":"NaN"` is valid JSON); Windows had that gap too.
5. MEDIUM, redaction merged keys that differ only by case (two checkouts `/tmp/W` and `/tmp/w`). Fixed: an ordinal dictionary on Linux.
6. MEDIUM, symlinks: (b) `Test-CcxBrief` read a linked brief. Fixed: a link is never a brief. (a) A symlinked checkout root is declined: the root is where the user chose to work, and refusing it would break worktrees under linked home folders without stopping anything a user could not already do.
7. MEDIUM, weak assertions: health now checks that the exit code matches the FAIL lines, the case-distinct file check is case-sensitive, every applicable command stage must FAIL with no `SKIP tests-` line, and the concurrent-writers case checks event ids and that `state.json.bak` parses.

## Review round 2 (Codex, REQUEST_CHANGES, 6 findings; the second and last cycle)

Codex reviewed `71ef273`. The cycle cap is reached, so these were decided on evidence: each fix has a case, and each case fails with only its fix reverted (22/22 with all fixes; the link, ordinal, committed-deletion and backslash-refusal fixes were each reverted alone).

1. HIGH, 6a again: `task start -Worktree /proc/<pid>/cwd` named the same checkout through a link and took a fresh baseline, so an out-of-scope change passed. Codex was right and the decline is withdrawn. Fixed: on Linux `Get-CcxRootKey` follows every link in the path (`Resolve-CcxRealPath`), so a link to a checkout is that checkout.
2. HIGH, a file named `tasks/.\B.md` was read as the brief `tasks/B.md` through `Join-Path`. Fixed at the one place every caller goes through: on Linux `Get-CcxChangedPaths` refuses (exit 2) any changed name with a backslash, naming it, so `task add`, verify and the review range all stop; `Test-CcxBrief` also returns false for such a name.
3. HIGH, a composed `é` (U+00E9) in a dirty baseline hid a new name spelt `e` + U+0301, because PowerShell's comparison follows culture rules. Fixed: Linux path comparison and de-duplication are ordinal.
4. HIGH, a deletion committed before verify left both git status and `ls-files`, so the test stages went N/A again. Fixed: owned paths changed since the task's review base (else its `addHead`) count for applicability.
5. MEDIUM, the linked-brief refusal changed Windows. Fixed: it now applies on Linux only; Windows reads linked briefs as before (unchanged, out of scope).
6. MEDIUM, weak assertions: the backslash cases require exit 2 and the file's name in the message; the concurrent-writers case also checks four distinct event ids.

TWINS: the deleted-path applicability fix and the ledger credit check change Windows behaviour as well: a Windows verify now runs the test stages of a deleted owned script (staged or committed), and `task done` refuses a ledger row whose credits are NaN, infinite or negative. Both are stricter only.

## Done When

- [x] `pwsh -NoProfile -File scripts/test-ccx-linux.ps1` passes every case (lifecycle, stale fingerprint, case-distinct files and baselines, symmetry case, staged deletion, backslash refusal, strict JSON and NaN credits, case-distinct redaction keys, linked brief, Windows-only stages fail serial and parallel, Windows-only commands refuse, L4 gate, concurrent writers, symlink refusal, agy found/missing routing, a root `docs\x.md` and `tasks/.\B.md` refused by name, accent forms kept apart, a restart through a link keeps its baseline, a committed deletion): 22/22.
- [x] `ccx health` on Linux passes its applicable checks (no JSON error).
- [ ] Windows regression on the PC: `scripts\test-ccx.ps1` (includes the new JavaScriptSerializer guard), `scripts\test-ccx-ops.ps1`, `scripts\test-doctor.ps1`, `scripts\test-codex-dispatch.ps1`, `scripts\test-crucible.ps1`, then `ccx verify -TaskId CLOUD-CCX-1`. Owner: the user's PC; not runnable in the cloud container.
- [ ] Codex review of the diff recorded with `ccx task review -By codex` on the PC.

## Stop conditions

Any Windows suite failure on the PC, or a Linux case that can only pass by weakening a gate: stop and report; do not loosen a check.
