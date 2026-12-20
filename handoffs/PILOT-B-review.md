# PILOT-B review (Gemini, gemini-4-neon-medium, read-only plan mode), commit c4a348c

Verbatim final message of the review run (correlation id cor-d4ca2e2a89d4, 116 s, 87,488 input and 13,089 output tokens). Line numbers are Gemini's.

Findings:
1. Reference/Setup.md:75 — Claims "The ccx control plane runs only on Windows .NET (task CLOUD-CCX-1 has the port), so approvals recorded with ccx gate happen on the PC." In this checkout, CLOUD-CCX-1 is already implemented: scripts/ccx-core.ps1:1 reads "Windows PowerShell 5.1 / .NET Framework, or PowerShell 7 on Linux (CLOUD-CCX-1)" and tasks/CLOUD-CCX-1.md:49-50 reports 22/22 Linux tests and ccx health passing under pwsh. Only real-task registration (per-device .git/ccx state) and Windows-only commands/stages stay on the PC (tasks/CLOUD-CCX-1.md:22-25).
2. Reference/Setup.md:64 — Writes "--owns <its paths>" without stating comma separation. In scripts/team-route.mjs:18,41-46, HELP specifies "--owns a,b" and parse() reads only one token after --owns, splitting on commas; space-separated paths silently drop every path after the first and stay write-denied in the generated settings file.
3. Reference/Setup.md:68-72 — Section 5 omits the cold-start steps for a new laptop or phone: cloning MADINATOR6/crucible, checking out claude/kind-carson-52cd6z until PR 20 merges, and opening the repo root as the Obsidian vault before installing plugins.
4. Reference/Setup.md:75 — Section 6 omits the PowerShell invocation prefix for scripts\test-crucible.ps1 and, for a new PC, omits prerequisites (Git, Node, codex, agy, and adding %USERPROFILE%\.local\agy\bin to Windows user PATH per AGENTS.md:23).
5. Reference/Setup.md:17-27 — Section 2's table accurately matches all six parts of the stored setup script, but neither includes nor links the script, so an operator cannot recreate the container environment from this file alone.

Checks 3 and 6 hold (table matches stored script; no secrets, tokens, private emails, or private data in either file). Reading scripts/team-route.mjs and running agy --help, agy login --help, and agy usage --help confirmed all named team-route and agy subcommands and flags.

Untested:
- timeout 60 node scripts/team-route.mjs check-doc Reference/Setup.md (exited 127: /usr/local/bin/node -> /opt/node22/bin/node missing in sandbox) and timeout 60 git diff 172924b..c4a348c --stat (exited 128: /home/user/crucible/.git/worktrees/wt-pilot-b outside sandbox) — integrator should run both outside this sandbox.
- codex login --device-auth, codex login status, and colab --auth adc (codex and colab unavailable in sandbox) — integrator should verify in the container.
- PC commands in section 6 and headless Colab sign-in — owner on the PC and before the first GPU job.

Verdict: REQUEST_CHANGES
