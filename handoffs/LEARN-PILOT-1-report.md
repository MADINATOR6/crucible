# LEARN-PILOT-1: does a retrieved lesson change the work?

## Result

LEARN-PILOT-1 tested whether a lesson retrieved from the experience store changes what a builder writes on new work. The lessons came from PILOT-A (a synthetic training job). This pilot gave Gemini a different program: a resumable counter job with checkpoints. There were two arms. Both had the same brief, the same model (`gemini-4-neon-medium` through agy, sandboxed, accept-edits), the same base commit `e2fa9fa` and a fresh worktree each. Arm B's brief also held the Execution Context that `learn retrieve` returned.

| | Arm A (no context) | Arm B (retrieved context) |
| --- | --- | --- |
| Hidden tests (never shown to the builder) | 4 of 6 | 6 of 6 |
| Builder's own tests | 8 of 8 | 8 of 8 |
| Run time | 133.6 s | 142.4 s |
| Tokens in / out (agy's count) | 57,427 / 17,018 | 59,713 / 18,908 |

- **Where the arms differ:** H2 and H3, the two strict-loader cases. Given a checkpoint with a duplicate key, arm A exits 0 and resumes from it. Given a 400-digit integer, it crashes with a traceback (exit 1). Arm B refuses both with exit 3 and leaves the file byte for byte unchanged. In the code, arm B refuses duplicate keys through `object_pairs_hook` and refuses an integer total before float conversion. Both arms check the key set, so H4 (unknown field) passes in both. I first claimed that only arm B checks the key set; Codex corrected that, and the correction stands.
- **What it shows:** a specific lesson, retrieved by keyword, carried into a different program and changed the outcome on the failure class it names.
- **What it does not show:** that the builder became better in general. The lesson's own text names duplicate keys and a 400-digit integer, so H2 and H3 test the lesson's check, not unnamed failure modes.
- **H1, the finiteness lesson:** H1 tests x-aa6ee430 (check finiteness before any early exit). It passes in both arms, so this pilot is no evidence for that lesson or against it.
- **Precision:** retrieval returned three entries. One of them (x-6c913639, the agy remote-agent dead end) had nothing to do with the task. Precision was 2 of 3, and the extra entry took about a third of the context.
- **Sample size:** one run per arm. The model is not deterministic, so a rerun could differ. The direction matched the lesson's prediction on every case it names.

Codex verified x-a6fc4ce6 (strict checkpoint loader), with a different maker from its author (Claude) and from the builder (Gemini). It found x-aa6ee430 had no evidence either way. It also found a gap in arm B that the hidden tests miss: a deeply nested checkpoint raises an uncaught `RecursionError` (exit 1 with a traceback). The gap is not in the merged PILOT-A job. I fed `colab/jobs/synthetic_train.py` a checkpoint of 200,000 nested brackets: it exits 3, and the file's sha256 is unchanged. The gap is now its own candidate lesson (catch the whole parse, not a list of known errors), authored by Codex, with Claude or Gemini to verify it on later work.

## Evidence

- `handoffs/LEARN-PILOT-1/brief-a.txt`, `handoffs/LEARN-PILOT-1/brief-b.txt`: the two briefs; arm B's is arm A's plus the wrapped Execution Context (1,476 bytes, about 370 tokens at 4 characters a token).
- `handoffs/LEARN-PILOT-1/arm-a/`, `handoffs/LEARN-PILOT-1/arm-b/`: what Gemini wrote in each arm, unchanged.
- `handoffs/LEARN-PILOT-1/test_counter_hidden.py`: the held-out tests, written by Claude before either run. H1 to H4 probe the two lessons, H5 and H6 are controls from the brief.
- Ledger rows for jobs `LEARN-PILOT-1-a` (cor-214a44a40422), `LEARN-PILOT-1-b` (cor-31bfe75d8d36) and `LEARN-PILOT-1-verify` (cor-79ad46ed74e7): `node scripts/team-route.mjs usage query --task LEARN-PILOT-1-a`.
- Codex's verification, verbatim:

```text
Hidden: arm A 4/6, arm B 6/6
x-a6fc4ce6: PASS: B rejected both inputs with exit 3, no traceback, and unchanged bytes. A exited 0 on H2 and 1 with a traceback on H3. Both own suites passed 8/8.
x-aa6ee430: NO-EVIDENCE: Both arms exited 4 when divergence coincided with the simulated disconnect in H1.
Fairness: Yes, the fixtures were held out and the assertions are falsifiable. The lesson itself names duplicate keys and a 400-digit integer. H4 tests the broader unknown-key rule, which both arms satisfy.
Findings: 1. Claim correction: Both arms check the key set (A lines 94–96, B lines 96–97). B adds duplicate-key rejection and rejects integer totals before float conversion. 2. B lines 85–91: Deeply nested JSON raised an uncaught RecursionError, exiting 1 with a traceback.
Untested: Builder exposure to the hidden files and the reported model, settings, and base commit were not independently verified.
Verdict: VERIFIED
```

## Checks

Command: from `handoffs/LEARN-PILOT-1`, `JOB=$PWD/arm-<a|b>/counter_job.py timeout 120 python3 -I -B -W ignore test_counter_hidden.py -v` (temporary paths trimmed)

```text
$ JOB=arm-a/counter_job.py timeout 120 python3 -I -B -W ignore test_counter_hidden.py -v
test_h1_divergence_at_the_disconnect_step_is_exit_4 ... ok
test_h2_duplicate_key_is_refused ... FAIL
test_h3_huge_integer_is_refused ... FAIL
test_h4_unknown_field_is_refused ... ok
test_h5_control_full_run ... ok
test_h6_control_resume_is_identical ... ok
AssertionError: 0 != 3 : exit 0:
AssertionError: 1 != 3 : exit 1: ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
Ran 6 tests in 0.404s
FAILED (failures=2)
$ JOB=arm-b/counter_job.py timeout 120 python3 -I -B -W ignore test_counter_hidden.py -v
test_h1_divergence_at_the_disconnect_step_is_exit_4 ... ok
test_h2_duplicate_key_is_refused ... ok
test_h3_huge_integer_is_refused ... ok
test_h4_unknown_field_is_refused ... ok
test_h5_control_full_run ... ok
test_h6_control_resume_is_identical ... ok
Ran 6 tests in 0.422s
OK
```

The builders' own tests (`handoffs/LEARN-PILOT-1/arm-a/test_counter_job.py` and its arm B twin) were run with `python3 -B -m unittest` from a copy of each arm laid out as the brief asks, with a 120-second limit: arm A `Ran 8 tests ... OK`, arm B `Ran 8 tests ... OK`.

Status: done
Worker: claude-code-cloud
Branch: claude/kind-carson-52cd6z
Commit: integrator
Untested: whether the result holds over more runs (n=1 per arm), and whether the builder could have read the hidden tests. They sat outside both worktrees, in the integrator's scratch folder. I did not test whether agy's sandbox can read that folder. Neither arm's run log names the file; Codex's log names it 26 times, because Codex ran it. Next owner: Claude, in a second pilot with three or more runs per arm and a lesson whose check does not name the probed cases.
Lessons: Write a lesson's check in general terms, not as the test's exact inputs, or a pilot measures transfer of the inputs, not of the rule.
