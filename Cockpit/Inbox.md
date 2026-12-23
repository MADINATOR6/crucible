# Inbox

> Rendered from the repository; edits here are overwritten. Data as of 2026-12-23 05:27Z.

Only what needs you. Approving opens GitHub with the approval file filled in: press **Commit changes** there. Your commit is the approval; an agent's commit of the same file under its own name does not count (Reference/Cloud device.md, Residual constraints, says why that is a rule, not a proof).

- [ ] **shared_chatgpt_codex_allowance at 92%** (85% warn: routing prefers antigravity_claude_gpt_models, antigravity_gemini_models, claude_code_usage)
- [ ] **shared_chatgpt_codex_allowance forecast past 95% in about 1 hours** (37 readings; a straight line through today's burn, not a promise)
- [ ] **antigravity_gemini_models forecast past 95% in about 58 hours** (4 readings; a straight line through today's burn, not a promise)
- [ ] **antigravity_claude_gpt_models at 100%** (stop: rerouted to antigravity_gemini_models); resets 2026-12-23 16:14Z. No approval overrides a provider's own limit.
- [ ] **Reconcile claude_duet_usage** (no official number in 7 days; last: never): read it (the owner or Duet's report on the Desk gives cloud-computer and browser minutes) and record it with `node scripts/team-route.mjs usage reading --meter claude_duet_usage --units <minutes> --source dashboard`, or tell an agent the number to record.
- [ ] **Reconcile dots_separate_allowance** (no official number in 7 days; last: never): read it (Dots' product page entered by hand (`usage reading`); between readings the dispatcher estimates from slot-hours) and record it with `node scripts/team-route.mjs usage reading --meter dots_separate_allowance --used <the share used, 0 to 1> --source dashboard`, or tell an agent the number to record.
- [ ] **Reconcile gemini_app_usage** (no official number in 7 days; last: never): read it (the Gemini app shows its own limits; the owner or the Agent's Desk line gives the count) and record it with `node scripts/team-route.mjs usage reading --meter gemini_app_usage --units <tasks> --source dashboard`, or tell an agent the number to record.
- [ ] **TEST-B is blocked**: the CPU fallback passed (disconnect at step 120, resumed from 100, identical result); the Colab GPU path waits for the owner's one-time Colab sign-in
