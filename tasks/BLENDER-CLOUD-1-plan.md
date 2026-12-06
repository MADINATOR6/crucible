Follow HANDOFF.md, Planner instruction (it replaces the Researcher instruction for this task).

# BLENDER-CLOUD-1 plan brief: render a .blend on a Colab GPU from one command

## Goal
One shared command that renders a saved `.blend` on a Google Colab GPU and leaves a checked PNG sequence on the laptop, so scenes that do not fit the laptop (RTX 3050 Laptop, 4 GB VRAM, 7.4 GB RAM) still render. The user's Google AI Pro plan includes about 200 Colab compute units a month.

## User requirements (from chat, 2026-12-06)
- The user said "Yes, build it" for: pack the scene and audit it, start a GPU, upload, render in the background on the VM, resume if the session drops, download frames, run our frame check, always stop the GPU, show the expected compute units first and wait for the user's yes.
- The user asked how to make the L4 available. It is a capacity question, so the command must try the GPUs in order and fall back rather than fail.
- Both agents (and Gemini) must be able to run it, like `scripts/blender.ps1`.

## Facts measured today (evidence in chat; reproduce only if you doubt one)
- Official Colab CLI `google-colab-cli` 0.8.1 (`uv tool install google-colab-cli`). Its README says Linux/macOS only, but it ran on this Windows PC. The user installed it and signed in from their own terminal (OAuth). The agents' sandboxed shells may not see that install or its token at `~/.config/colab-cli/`, so the command must find `colab` itself and print a clear message when it cannot (UNKNOWN whether Codex's sandbox reaches the network at all; HANDOFF.md says it may not).
- Commands used: `colab new -s <name> --gpu T4|L4|G4|A100|H100`, `colab upload -s <n> <local> <remote>`, `colab exec -s <n> --timeout <s> -f <local.py>`, `colab download -s <n> <remote> <local>`, `colab stop -s <n>`, `colab sessions`, `colab usage` (prints `Current balance`, `Usage rate: X/hr`).
- `colab exec` aborts after 30 s of kernel silence, and a long call failed once from Windows with a 10 s HTTP ReadTimeout. What worked: start the job detached on the VM (`subprocess.Popen(..., start_new_session=True)`, logging to a file) with one short `exec`, then poll the log with short `exec` calls every 20 s.
- On the VM: official Blender 5.2.3 Linux from download.blender.org with SHA-256 `78486c018b4443efe5e75ab54c290ed8c15abafd249b862c2c9ce2530a918eec` installed in ~35 s. OptiX on the T4 (driver 580.82.07) rendered a 1920x1080, 512-sample frame in 46.1 s (laptop 58.0 s, same file).
- Rates seen: T4 1.32 units/h, L4 2.73 units/h. Capacity: L4 returned HTTP 503 once and worked 20 min later; G4 returned 503. A100/H100: see the probe result Claude adds below, or UNKNOWN.
- The test scripts that worked are in Claude's session scratchpad (temporary, not in the repo); Claude can paste the relevant parts if asked.

## Constraints
- `scripts/blender.ps1` promises "never opens a network connection" (line 19). Keep that promise: the cloud route is its own entry point.
- Reuse `.claude/skills/blender/scripts/render.py` on the VM if it fits (it resumes, writes `f_####.png`, refuses changed settings), and `check_frames.py` locally. Read them before deciding.
- Safety (SKILL.md, Untrusted files first): run `audit` before uploading; the render keeps auto-run off unless `-TrustedFile`. A scene must travel self-contained: Automatically Pack Resources packs images but not linked libraries; the plan must say how linked libraries are handled (make local, or refuse with a message).
- Never save over the user's `.blend`; a packed copy is a new file in the run's output folder.
- Compute units: before starting a VM, print GPU, rate, estimated hours and units, and require an explicit cap from the caller (like `--max-credits` in `scripts/flow.mjs`). Stop the VM when the cap would be exceeded. Never buy units.
- The VM is always stopped on success, failure and Ctrl-C (try/finally plus a `colab sessions` check).
- PowerShell 5.1 and stdlib Python only. No new dependencies in the repo. Windows encoding rules from AGENTS.md.
- Offline test: the existing `blender.ps1 test` / `test_blender.py` must keep passing. New logic needs a check that runs without network or the CLI (for example a stand-in `colab` selected by an environment variable).
- Docs: SKILL.md (Rendering, Cloud GPU bullet) and EXTERNAL-TOOLS.md (Blender section). `CLAUDE.md` is dirty from other work and must not be touched by this task; say if AGENTS.md/CLAUDE.md need a line and Claude will raise it separately.

## Relevant paths
`scripts/blender.ps1`, `scripts/invoke-external-tool.ps1`, `.claude/skills/blender/SKILL.md`, `.claude/skills/blender/scripts/{render.py,check_frames.py,crucible_blender.py,audit.py,test_blender.py}`, `scripts/flow.mjs` (credit-cap pattern, read-only reference; it is dirty from other work), `EXTERNAL-TOOLS.md`, `ccx/policy.json` (verify stages).

## Questions to answer in the plan
1. Where the frames live during a run (VM disk vs Drive) and how a lost VM resumes without re-rendering downloaded frames.
2. How the expected units are estimated before any frame has rendered.
3. GPU fallback order and when to give up.
