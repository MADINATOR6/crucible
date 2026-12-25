# F. Where does a job handoff stall?

**Provisional result: two decisions are harder than they need to be.** The general return checklist names Claude as reviewer even on a route where Claude wrote the change. The media checklist asks for account evidence even when all the editor did was cut existing local files. Both can be fixed in the handoff guide without changing an approval or adding a new process.

**What was tested.** One helper walked three invented briefs through the public rules, then replayed the two ambiguous decisions with the wording below. This is a desk rehearsal, not three isolated helper runs or a live workflow test. The latest workflow archive was unavailable. No worker was launched, account opened, owner contacted, film rendered, site built or repair applied. Times, live failure rates and actual owner interruptions were not measured. See [the three read/decide/hand-off traces and counterexamples](REHEARSAL.md).

## 1. Record the reviewer who did the review

**Evidence and cost.** In [HANDOFF.md lines 7–14](../../../HANDOFF.md#L7-L14) Claude implements, then verification records the eligible reviewer that actually ran. [CLAUDE.md lines 13–14](../../../CLAUDE.md#L13-L14) also directs Claude to the After return steps when dispatching Codex. But [HANDOFF.md lines 121–128](../../../HANDOFF.md#L121-L128) names Claude in the review-recording step. In the mock repair these gave **two different names for one review record**. Following the second literally could produce a rejected self-review or a misleading attribution. No rejection or write was observed. The safe answer already exists at line 14 and in [AGENTS.md lines 93–96](../../../AGENTS.md#L93-L96); the owner need not choose between names.

**Proposed text** for `HANDOFF.md`, **After return**, replace step 2 (public line 126):

> 2. Record the review under the eligible reviewer who actually performed it, with the actual result and the verifier kind when applicable. If Claude is coordinating a review of work Claude wrote, follow the review-recording step under “Codex plans, Claude implements”; do not enter Claude as reviewer. If Claude independently reviewed someone else's work and is eligible, record Claude. No independent review yet? Leave it pending and use the existing review or explicit user-acceptance procedure. A handoff, an automated check and silence are not acceptance.

**Test and risk.** Replayed three paper cases: Claude writes/Codex verifies → Codex; Gemini writes/eligible Claude independently reviews → Claude; no eligible reviewer → pending, not a pass. This only resolves attribution. The normal checks, reviewer eligibility, self-access restrictions, acceptance rules and gates still apply. Risk: copying the word “verifies” from a brief instead of checking who ran. Match the actual run and its evidence before recording anything. **Undo:** restore the former step 2. No state or code needs migration.

## 2. Do not turn a local edit into a credit-approval conversation

**Evidence and cost.** [HANDOFF.md lines 264–275](../../../HANDOFF.md#L264-L275) separates paid generation from a local edit, and [lines 317–322](../../../HANDOFF.md#L317-L322) forbid Higgsfield calls for an edit. Nevertheless, the shared brief asks for a credit cap and paid approval ID (line 311), the shared report asks for opening and closing balances (line 338), and review asks for account transactions (line 346). The mock film used only supplied synthetic clips and zero provider activity: **three paid-account prompts had no valid evidence to supply**. That is not three observed user questions. The correct choice was to consult the edit exception, not ask for a budget, invent an ID or open an account.

**Proposed text** for `HANDOFF.md`, **Media task**, replace the edit exception at public line 275:

> For a local-only media-edit using existing authorised files, skip the quote, paid gate and credit cap as before. In the shared brief, report and review below, mark generation-only fields “N/A: local edit”; do not query provider balances or transactions just to fill them. Check the source files, output, timing, image and sound against the brief; keep all applicable independent review and ccx checks. This exception does not cover any generation, upload or spend. Keep the normal ledger and review for any originating paid generation task. If the requested edit now needs generation, stop that step and return it to the producer for the normal quote and explicit approval; draft and final approvals stay separate.

**Test and risk.** The local edit reaches the reviewer with supplied inputs and no account access. A second case requesting a paid shot cannot use the local exception; an approved paid draft still does not authorise a final. No account or provider was used to check this wording. Risk: treating prior paid assets as if their original generation required no reconciliation. The text explicitly keeps the originating task's ledger and review. **Undo:** restore the former one-sentence edit exception.

**Leave alone:** the task owner persists answers in the brief, an independent reviewer checks the actual evidence, and the rules distinguish an unanswered question from approval. Those already prevent repeat intake and false completion.

**Not ready to apply.** Anchors are for the public baseline (blob identifiers in the rehearsal), not the current workflow archive. Recheck both findings against the actual archive; drop any already-fixed item. An independent non-author challenge and a fresh-helper run with the actual startup bundle are still outstanding for this provisional report. No patch is represented as applicable to the archive.
