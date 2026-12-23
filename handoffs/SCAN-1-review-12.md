# SCAN-1 review 12: Codex's check of the SCAN-1 slice (Codex, gpt-6.3-astra, effort high, workspace-write sandbox in a scratch clone)

Slice branch claude/scan-google-tokens at da97d7e (commit da97d7e763d87fa8bc088a7b5b936d261c0f799b), built by Claude (claude-code-cloud). Run through the run hook as job SCAN-1-review12 (correlation id cor-a9328be0cf43, 66.7 s). Review cycle 12, past the cap of two review cycles (AGENTS.md, Caps): the owner approved this extra cycle on Wed 23 Dec 2026 ("Fix what needs to be fixed"). Claude reproduced finding 1 and fixed both findings afterwards, in fix round 10 (not yet checked by Codex). Codex's text is unedited.

Findings:
1. **Medium — ccx/policy.json:218.** The cap counts continuations, including ordinary fields. I reproduced valid JSON with two secret fields separated by 1,000 ordinary fields whose values start on the next line. HEAD exposes the second secret in JavaScript and .NET. `d8c7855` hides it. This extends exposure beyond the documented Known limit of over 1,000 secret fields. Correct the scope for owner acceptance or preserve redaction in this case.
2. **Low — handoffs/SCAN-1-report.md:152.** The claim that one value remains visible after every 1,001 fields is unsupported. My chained-field probe exposed values 1,002 and 2,004. The reported 1,500-field example cannot establish the interval.

Untested: I did not rerun the full suites or end-to-end `ccx verify`. All three review-11 findings are fixed. The four-million-character probe reproduced both original RangeErrors and passed at HEAD. The report now distinguishes file detection from line reporting and accurately describes the synthetic PowerShell file-scan test.

Verdict for SCAN-1: REQUEST_CHANGES
