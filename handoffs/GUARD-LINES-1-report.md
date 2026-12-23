## Result

GUARD-LINES-1 of PRACTICAL-10, a change to the merge gate that the owner approved on Tue 22 Dec 2026: `guard diff` now also reads lines added next to each other together. Before, it read each added line on its own, so a key on one line and its value on the next passed it (Codex's second review of SCAN-1, finding 3).

- `scripts/team/guard.mjs`, `scanDiff`: each unbroken run of added lines in one file is joined with line breaks and scanned once more, for secrets only, unless one of its lines already holds one. A hit says "added lines, read together, hold a secret-like value". The check of each line on its own is unchanged, so nothing that failed before passes now.
- Lines from two files, or from two places in one file, are not joined: neither follows the other in the file.
- The gate (`scripts/team/gate.mjs`) and the `guard diff` command call the same function, so both change.

INTENT: `guard diff` and the gate now fail a change that adds a secret split over neighbouring lines, because whole-file scans caught it and the merge gate did not. The owner approved it ("DO 1 2 and 3").

TWINS: `git grep scanDiff` finds one definition and two callers, both covered. Whole-text scans (`guard scan`, briefs, ccx's secrets stage) already read across lines.

Known limits, named in a `ponytail:` comment:
- a value added under a key that was already in the file passes, because only added lines are read. The upgrade reads the file at the tip and reports a match that touches an added line;
- a split secret with an unchanged line inside it passes.

## Evidence

- `scripts/team/guard.mjs`
- `scripts/test-team-route.mjs`: "guard diff: a secret split over added lines is caught; lines that were not added together are not joined": a YAML key and value on two lines, the same with a blank line between and no line break at the end, the command's exit code, two files, two places in one file, and one whole secret reported once.
- `handoffs/GUARD-LINES-1-report.md`

False alarms: none on this branch's whole diff against main, which is the real history at hand. With SCAN-1's patterns added, the only hits there are the two saved SCAN-1 reviews that quote Codex's synthetic examples, each on a single line.

## Checks

Command: `node --test --test-timeout=120000 scripts/test-team-route.mjs && node scripts/team-route.mjs check`

```text
# tests 47
# pass 47
# fail 0
ok   registry: 12 workers, 8 steps
ok   quotas: 35 meters, 20 task classes
ok   policy: prefixes and limits name known workers
ok   golden.yaml: 0 slice(s)
ok   pilot.yaml: 2 slice(s)
ok   pilot_c.yaml: 3 slice(s)
ok   pilot_c_gpu.yaml: 0 slice(s)
ok   pilot_gpu.yaml: 0 slice(s)
ok   practical10.yaml: 3 slice(s)
ok   ledger: 317 rows
ok   experience store: 9 entries, 1 verified
```

The new test fails on the integration branch's guard.mjs.

Status: done
Worker: claude-code-cloud
Branch: claude/guard-joined-lines
Commit: integrator
Untested: a run of added lines near the 64 MiB limit, where the joined text is scanned once more (next owner: Codex, the reviewer); how often the joined reading raises a false alarm on other repositories' text (next owner: the integrator, on the first alarm).
