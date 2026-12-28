# PILOT-A review, round 2 (Codex) and the decision on the evidence (Claude), commits aac56e7 and d34098d

## Codex, gpt-6.2-sol medium, read-only, commit aac56e7

Verbatim final message of the review run (correlation id cor-b91780a21cc5).

At `aac56e7`, the original malformed checkpoint cases exit 3 before any write. The trainer reports `device: "cpu"` and records the detected GPU separately. Both original divergence cases now exit 4 before writing a checkpoint. The five original tests remain, the device assertion is stricter, and the team gate passed all eight tests.

Findings: 1. `synthetic_train.py:297–305` lets `--fail-at-step` mask a non-finite loss at a step outside the checkpoint interval. With `--lr 1e200 --steps 1 --checkpoint-every 50 --fail-at-step 1`, an in-memory run returned 75 with no diagnostic. Removing `--fail-at-step` returned 4.
2. `PILOT-A-report.md:6` overstates the write guarantee. With `--lr 10 --steps 200 --checkpoint-every 50`, an in-memory run recorded checkpoint writes at steps 50 and 100 before exit 4 at step 150. Both earlier checkpoints passed the finite-loss check. The report should say that divergence prevents writing the failing step and preserves earlier valid checkpoints.
Untested: Real Colab GPU detection and crash-mid-write atomicity. `Reference/tasks/pilot.yaml` was absent, so I could not confirm its acceptance wording.
Verdict: REQUEST_CHANGES
## Claude, integrator, commit d34098d (Gemini's fix round 2)

Codex's review of aac56e7 was the second review cycle, the cap in AGENTS.md (Caps: at most two review cycles, then decide on evidence or ask the user). Gemini fixed both findings in d34098d. Instead of a third review cycle, Claude reran Codex's own repro commands on d34098d. Claude is a different maker from the builder and wrote none of the slice.

```text
--lr 1e200 --steps 1 --checkpoint-every 50 --fail-at-step 1   exit 4, "diverged: non-finite weights at step 1", no ckpt.json, no result.json
--lr 10 --steps 200 --checkpoint-every 50                     exit 4 at step 120, ckpt.json at step 100 (finite), no result.json
--steps 400 --checkpoint-every 50                             exit 0, w 2.9936555520898636, b 1.9979145314093012
--fail-at-step 120, then resume without it                    exit 75 (ckpt at step 100), then exit 0 resumed from 100: w, b and loss identical to the run above
python3 -B -m unittest colab/jobs/test_synthetic_train.py     Ran 9 tests, OK; the test diff deletes no line
```

Findings: 1. The loss is now computed at every step (one extra pass over the data per step). That is acceptable for this synthetic job; a real training job should check the loss it already computes. 2. The late-divergence checkpoint at step 100 is finite but far off (w about 3.7e127): the job promises finite checkpoints, not a converging run, and the report says so. 3. The report's phrase "round 1 (`fb185a9` fixes ...)" means the fixes to fb185a9, which landed in aac56e7; git history is the record.
Untested: real Colab GPU detection and a crash in the middle of a checkpoint replacement, as the report says. Next owner: the Colab runner (Test B).
Verdict: APPROVE
