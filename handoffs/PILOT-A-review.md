# PILOT-A review (Codex, gpt-6.2-sol medium, read-only), commit fb185a9

Verbatim final message of the review run (correlation id cor-56567ab9f4f5). Links point into the reviewer's temporary worktree.

The team gate’s five tests passed at `fb185a9`. They confirm that resuming from step 100 after a simulated disconnect at step 130 produces exactly the same `w`, `b`, and loss as an uninterrupted run. The writer flushes and fsyncs a temporary file in the destination directory before replacing the checkpoint. The report correctly identifies the limits of that evidence.

Findings: 1. [`synthetic_train.py`](/tmp/claude-0/s/889348188539/scratchpad/wt-pilot-a/colab/jobs/synthetic_train.py:119) can exit with a traceback and status 1 for corrupt checkpoints. A non-ASCII `sha256` raises `TypeError`, and a 401-digit integer in `w` raises `OverflowError`. Both escape the `ValueError` handler that returns 3. The loader also accepts extra fields and silently collapses duplicate keys, so some edited checkpoints pass validation. Add regression cases that assert exit 3 and byte-for-byte preservation.
2. The accepted learning rate `--lr 1e308` makes the first bias update infinite with the default seed. Training can then write non-finite values into both JSON files and exit 0, leaving a checkpoint the next run refuses. Guard against non-finite weights and loss before publishing either file.
3. On a GPU runtime, `device` reports the GPU exposed by `nvidia-smi` while training runs on the CPU. Clarify whether the field describes the runtime accelerator or the device doing the training. Resume across Colab sessions also requires retaining the checkpoint directory.

Untested: Live Colab execution, GPU detection, and an actual interruption during checkpoint replacement remain untested, as the report states. I relied on the team gate for the suite. `Reference/tasks/pilot.yaml` was absent from the checkout and reviewed commit, so I used the supplied slice text.

Verdict: REQUEST_CHANGES
