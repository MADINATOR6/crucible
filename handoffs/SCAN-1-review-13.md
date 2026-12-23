# SCAN-1 review 13: Codex's check of the SCAN-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice at commit 382d205eb21846a15e81ebb72434d995159467b3, built by Claude (claude-code-cloud). Run through the run hook as job SCAN-1-review13. Past the cap of two review cycles (AGENTS.md, Caps): the owner approved this cycle on Wed 23 Dec 2026 ("Do what needs to be done to finish it and make it work"). The Low note is left as it is: a change would need another check. Codex's text is unedited.

Findings:
1. **Low — handoffs/SCAN-1-report.md:159.** The documented “100,000 or more” limit is inaccurate. With two quoted secrets separated by ordinary multiline fields, JavaScript and .NET expose the second value at exactly 100,000 fields but hide it again at 100,001. The previous 1,000-field finding is fixed. The exposure at 100,000 is a documented tradeoff and a regression relative to `da97d7e`.

Untested: Full suites were not rerun. In-memory probes confirmed the 1,000, 20,000 and 99,999-field cases pass, and the four-million-character JavaScript redaction and scan complete without error. Windows PowerShell 5.1 remains unverified.

Verdict for SCAN-1: APPROVE
