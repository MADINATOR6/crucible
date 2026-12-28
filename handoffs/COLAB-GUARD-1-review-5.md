# COLAB-GUARD-1 review 5: Codex's check of the COLAB-GUARD-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/colab-guard at 7ba271d (commit 7ba271d3e35fdcfef8d121032992bdecf6827a0c), built by Claude (claude-code-cloud). Run through the run hook as job COLAB-GUARD-1-review5. Review cycle 5, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Mon 21 Dec 2026 ("Fix and recheck all"). Not yet fixed. Codex's text is unedited.

Findings:
1. **High — `scripts/team/colab.mjs:59–65,103,114`.** In-memory probes confirmed that blocking the registry or recording a 100% meter during driver creation still reaches `colab new`. Only the kill switch is rechecked. The report’s guarantee at `handoffs/COLAB-GUARD-1-report.md:12` is too broad.
2. **High — `scripts/team/colab.mjs:39,101–103`.** A live CLI balance of zero still reaches `new` with an empty ledger. The parsed balance is ignored.
3. **Medium — `scripts/team/colab.mjs:44,75,135`.** Injected output-directory failures on either backend and a 301-character allocation error rejected by `usage.mjs:46` escaped `runJob`, leaving `running` as the final event.
4. **Medium — `scripts/team/colab.mjs:44–47,122–130`.** A drain arriving during CPU fallback directory creation still permits Python to start. No observed kill itself selected CPU.
5. **Scope — `Reference/tasks/practical10.yaml:33`.** The changed `scripts/team/route.mjs:57` is outside the slice’s allowlist. The ownership gate rejects it.
6. **Cycle 4 — all four findings fixed.** `colab.mjs:59–65,82,133–134`, `test-team-route.mjs:14–16,592–607`, and report lines 8,21 address them. In-memory comparisons reproduced both new regressions on `bab53ce` and confirmed their fixes. The inherited environment variables are isolated. Report lines 39–40 still show 53 tests.

Untested: Six targeted CLI tests received empty child output here. Five in-process tests passed. Full suite, registry check and real Colab execution were not independently rerun.

Verdict for COLAB-GUARD-1: REQUEST_CHANGES
