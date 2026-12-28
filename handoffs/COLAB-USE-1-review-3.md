# COLAB-USE-1 review 3: Codex's check of the COLAB-USE-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice at commit 9ac526c22aef9f30a308f9724a20c65af5835abc, built by Claude (claude-code-cloud). Run through the run hook as job COLAB-USE-1-review3. Past the cap of two review cycles (AGENTS.md, Caps): the owner approved this cycle on Wed 23 Dec 2026 ("Do what needs to be done to finish it and make it work"). Claude fixes both findings in fix round 3. Codex's text is unedited.

Findings:
1. **#1 fixed.** `scripts/team/colab.mjs:139,164–165,215` — Only checkpoints fetched from Colab for the same job are trusted.
2. **#2 fixed.** `scripts/team/colab.mjs:175–176,206` — Packing and unpacking execute the checked helper copy.
3. **Medium — #4 partially fixed.** `scripts/team/colab.mjs:227–229`, `colab/vm.py:114–118,132–142` — Settlement now counts elapsed time and guards uncertain starts. However, `release_seconds` is calculated before uploading `job.json` and unpacking, while its countdown starts afterward. With 420 seconds remaining and 30 seconds spent starting, killing the runner lets a deadline-length job release 30 seconds past its allowance. Use an absolute release deadline.
4. **#10 fixed.** `scripts/team/colab.mjs:192,272` — Another job cannot settle or remove a newly written session note.
5. **#11 fixed.** `scripts/team/colab.mjs:72` — Changing `maxAttempts` changes the approval hash, confirmed in memory.
6. **Medium — `scripts/team/colab.mjs:82,204,310`** — After settlement leaves 0.16 units on a T4, a 20-second allocation produces an upload timeout of 296363.636 milliseconds. Node rejects fractional timeouts. An in-memory attempt reproduced exit 1 after allocation, wasting units. Round down to integer milliseconds.

Untested: Real Colab, GPU execution, billing and release. No independent suite rerun. Reviewed the diff, both prior reviews, report and tests, with in-memory timing probes.

Verdict for COLAB-USE-1: REQUEST_CHANGES
