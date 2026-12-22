# Review: project context handoff

- **Project ID / current brief:** CONTEXT-PACKETS-REVIEW; `tasks/CONTEXT-PACKETS-REVIEW.md` is the original local registered review brief in the isolated worktree. It identifies the candidate below. It is not part of the implementation commit.
- **Branch / revision:** `dot/context-packets-dec22`; previous independently reviewed candidate `09fd66c49b206f954ae948e30584cdd742d300cc` against base `5b883370248a7df175fa38793824a68a8655ddb2`. The next revision addresses the HOLD; this note does not imply that the follow-up was reviewed or integrated.
- **Goal / scope:** one short shared entry route to the original project brief and matching specialist playbooks. Preserve source files, provider instructions, permissions, evidence and review gates. No deployment, paid run or permission change.
- **Decision:** Claude Code (Opus 5.5) returned **HOLD** on the previous candidate. See the [relayed decision receipt](<CONTEXT-PACKETS-DEC22-claude-decision.md>). Existing main changes belong to a different workstream; do not stage, stash or reset them.

## Routing change

The dispatcher explicitly requires following the HANDOFF preamble, role, overrides and required references. The original brief's Outcome, owns and Done When win over a mismatched subject tag. Flag disputed IDs rather than loading those modules; inferred IDs are labelled as inferred in the handoff, never written into supplied Inputs.

`Start Here.md` and `Reference/Project context handoff.md` link to the one [playbook directory](<../Reference/Project playbooks.md>). Four separate modules plus eight pre-existing specialist sources give 12 IDs; the optional offline CLI returns paths for the IDs it receives. Neither that CLI nor the dispatcher claims to classify a task's natural-language scope autonomously. Who can read or approve what has not changed. A standalone AI must receive an authorised brief it can actually open.

At the earlier measurement, HANDOFF.md was 49,513 bytes; the header plus Implementer, Report format, Briefs from Obsidian and Judge checklist were 9,593 source bytes. This is an example of text size, not measured tokens or guaranteed savings.

## Evidence and limitations

- **At the reviewed candidate:** 9/9 focused offline checks (five dispatcher, four directory); the full Windows fake-provider suite was **96/101**. The five failed test names were:
  1. `timeout removes fake process`
  2. `a silent run is stopped as stalled long before its deadline (STALL-GUARD-1)`
  3. `agent-run.ps1 stops a silent agent that never reads its 1 MiB brief, and keeps quotes (STALL-GUARD-1)`
  4. `A 503 before a timeout keeps exit 5 and spends the attempt (Gemini UPGRADE-1M note)`
  5. `capture streams readable during run`
- The five base/candidate case bodies matched. An isolated control trying to end its own test child with taskkill returned `ERROR: The user name or password is incorrect.` This makes a host issue plausible, **not proven**; no equivalent full green base or candidate run on a normal host exists in the evidence. Two permission requests for a normal-host full run timed out before launch. A partial older run is superseded by the complete 96/101 result.
- **Native synthetic handoffs, not deployments:** Dot, Claude Code (Opus 5.5), Antigravity (Gemini) and Codex (0.177.4, GPT-6.3 Astra) returned passing handoff evidence. Dot distinguished the r8 test from the old release/sibling approval and marked absent evidence unverified. After the reviewed snapshot, the coordinator received real Gemini Agent (job 8) and Claude Duet (job 9) replies. Both selected property + web, A/r8, not live, Casey next, no inherited approval, and reverify missing T8. That closes the synthetic behaviour check for **6/6 providers**, not continuous live adoption or an independent retest on this successor revision.
- **Encoding:** the previous candidate's changed Markdown Git blobs decode strictly as UTF-8. Quotation marks in Real estate.md and Browser games.md are U+201C/U+201D; the template separator is U+00B7. No replacement characters were present. Do not change correct source bytes to compensate for console rendering.
- **Follow-up verification: 10/10 offline checks passed** (6/6 focused dispatcher, 4/4 directory). Commands: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-codex-dispatch.ps1 -ContextRoutesOnly` and `node --test scripts/test-project-playbooks.mjs`. The conflicting-tag fixture verifies that the real generated instruction flags ID conflicts, does not preload either competing module, and leaves the original fixture bytes unchanged. It checks the prompt contract, not a live model's judgement.

**Next owner:** Claude as integrator: independently review the successor SHA and obtain a green full normal-host run through the normal permission gate. Only integrate against a clean target after the required checks. Release is a separate step. Nothing is merged, pushed or deployed by this follow-up.
