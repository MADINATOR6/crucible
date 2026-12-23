# COLAB-USE-1 review 1: Codex's check of the COLAB-USE-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/colab-use at f093164 (commit f093164f90e5815019381d0e338ead31610cd997), built by Claude (claude-code-cloud). Run through the run hook as job COLAB-USE-1-review1. Review cycle 1 of 2. Claude fixed all ten findings in fix round 1. Codex's text is unedited, except that the made-up job id in finding 5 is written in words, because it reads like a phone number.

Findings:
1. **High** `scripts/team/colab.mjs:170` — Add an unlisted file to `in/` or `ckpt/` after approval. Packing uploads both directories recursively, bypassing input hashes, file types and the upload limit.
2. **High** `scripts/team/colab.mjs:244,200` — Replace the script or an input during preflight or retry backoff. Approval checks reuse the original hash, while packing and uploading read changed files.
3. **High** `scripts/team/colab.mjs:383-384` — If FFmpeg fails or is absent, captions uploads the original video, including faces, contradicting `Reference/Colab jobs.md:18`.
4. **High** `scripts/team/colab.mjs:75,271` — Crash after consuming units but before recording usage. Follow the prescribed stop-and-delete recovery. The next run receives the full cap again.
5. **High** `scripts/team/colab.mjs:75` — Valid ID `[job-04 and eight zeros]` is redacted in the ledger. `spentOn` searches the original ID and misses every previous charge. Confirmed in memory.
6. **High** `scripts/team/colab.mjs:178,325` — A timed-out `new` followed by successful cleanup records zero units even if allocation succeeded and consumed minutes.
7. **High** `scripts/team/colab.mjs:181-201` — After the deadline, every remaining transfer still gets five seconds. Numerous parts can exceed the reserve. A kill during uploads also goes unchecked until after remote execution starts.
8. **High** `scripts/team/colab.mjs:273,291` — Reduce the committed cap during the final usage check. The last approval check accepts any positive cap while retaining the earlier, larger time allowance.
9. **High** `colab/vm.py:72-78` — `filter='data'` permits `out/result.json` linking to `../names.json`. Relocation makes that link resolve to the local private filename mapping, which the runner reads as its result.
10. **High** `scripts/team/colab.mjs:35,191` — An accepted `outDir` of `media-out/colab/` causes recursive deletion of every job during result replacement.

Untested: Real Colab, GPU models, billing, shutdown and transfer timing. Read-only inspection and in-memory probes only. No suite rerun.

Verdict for COLAB-USE-1: REQUEST_CHANGES
