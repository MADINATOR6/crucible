# COLAB-USE-1 review 2: Codex's second check of the COLAB-USE-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/colab-use at c9e54a9 (commit c9e54a973b9db6388c0e65f241f1d0f5d22de175), built by Claude (claude-code-cloud). Run through the run hook as job COLAB-USE-1-review2. Review cycle 2 of 2, the cap in AGENTS.md. Six of review 1's ten findings are confirmed fixed; four are open in part and one is new. Codex's text is unedited.

Findings:
1. **High — #1 partially fixed.** `scripts/team/colab.mjs:140,164,185` — Extra inputs are excluded, but `noteSaved` trusts every existing checkpoint file after a local attempt, even a failed one. Place `private.txt` there, run locally with CPU fallback enabled, then rerun on Colab. The unrelated file uploads.
2. **High — #2 partially fixed.** `scripts/team/colab.mjs:175,182,187` — The copied script and inputs are checked, but packing executes the live helper. Change `vm.py` after hashing while a large input copies. The unapproved helper controls the archive.
3. **#3 fixed.** `scripts/team/colab.mjs:417-418` — Failed audio extraction aborts.
4. **High — #4 unresolved.** `scripts/team/colab.mjs:191,269-270`, `colab/vm.py:135` — Kill the runner after launch. A job reaching its deadline waits another 15 minutes before release, but settlement counts only five extra minutes. Death before remote startup leaves no remote release timer. Settlement also accepts zero active assignments after an uncertain start.
5. **#5 fixed.** `scripts/team/colab.mjs:32` — Redacted IDs are refused.
6. **#6 fixed.** `scripts/team/colab.mjs:196` — Ambiguous starts accrue units.
7. **#7 fixed for CLI transfers.** `scripts/team/colab.mjs:200-202,220` — Calls are bounded and expired losses terminate.
8. **#8 fixed.** `scripts/team/colab.mjs:322-323` — Changed caps prevent launch.
9. **#9 fixed.** `colab/vm.py:72-74` — Archive links are rejected.
10. **High — #10 partially fixed.** `scripts/team/colab.mjs:37-38,270` — Approved job B can reuse A’s folder. After A dies, B settles A’s session against B’s ledger and removes the note. A retains its allowance.
11. **High — `scripts/team/colab.mjs:72-73,339`** — Changing `maxAttempts` from 1 to 10 preserves the approval hash and permits additional paid retries.

Untested: Real Colab and independent suite execution. In-memory probes confirmed checkpoint trust, cross-job settlement and unchanged approval hashes.

Verdict for COLAB-USE-1: REQUEST_CHANGES
