# AI-PRO-RESEARCH-1: Google AI Pro Audit & Crucible Integration Roadmap

**Date:** 2026-12-09 (AEDT)  
**Owner:** Gemini (Antigravity)  
**CLI Tested:** `agy.exe 1.5.27` (`%USERPROFILE%\.local\agy\bin\agy.exe`)  
**Start HEAD:** `99530cf`  

---

## Executive Summary

1. **You already have 100% unused Claude Opus 5.5 & Sonnet 5.5 quota inside Google AI Pro (`agy`) right now** (`agy usage` verified live: `Claude and GPT models: Weekly 100%, Five Hour 100%`, while `Gemini Models: Weekly 87%, Five Hour 59%`). Even while Claude Code is at 99% of Anthropic's quota, you can keep running Claude Opus/Sonnet through `agy` on Google AI Pro.
2. **Do NOT wire `agy --remote-agent` into `codex-dispatch.ps1` yet, and do NOT expect it to run Crucible's own test suites:**
   - Live probe on `agy 1.5.27`: `agy.exe --remote-agent -p ...` exits `2` with **`error: --remote-agent does not support --print yet`**. Headless dispatch is not supported yet.
   - Remote Agents run in **Linux** cloud sandboxes (connected via GitHub OAuth / Drive / uploads; no local filesystem access), so they **cannot** execute Crucible's Windows PowerShell 5.1 suites (`scripts/test-*.ps1`).
   - **Where `--remote-agent` IS immediately useful:** Interactive cloud sessions (`agy --remote-agent`) on **Linux / Node / Python / web app GitHub repos** that keep building, testing, and preparing PRs even when your PC is asleep.
3. **Do NOT wire Google Jules:** Official `jules.google` turndown — Jules entered **read-only mode on 2026-11-11** and **shuts down completely on 2026-12-31**. Google consolidated cloud coding agents into Antigravity Remote Agents.
4. **Biggest untapped AI Pro value to wire into Crucible next (in priority order):**
   1. **`AGY-USAGE-HEALTH-1`** (tiny, immediate): Wire `agy usage` into `ccx health` and `Status/Board.md` (replaces the stale "sign-in unknown" note and surfaces live 5-hour/weekly quotas for both the Gemini and Claude/GPT pools).
   2. **Interactive `agy --remote-agent` + `agy remote-control`** playbook: Use `--remote-agent` interactively for cloud Linux/Node/Python repos, and optionally enable `agy remote-control start` so you can drive local PC sessions and get push notifications from phone/iPad (upgrading beyond the read-only OneDrive mirror).
   3. **Google Colab GPU (`scripts/blender-cloud.ps1`) is ALREADY wired and live (`199.97` compute units verified via `colab.exe usage`):** No duplicate Blender-Colab notebook needed — use `scripts/blender-cloud.ps1 -Blend <f> -Out <dir> -MaxUnits <cap> -QuoteOnly` directly for heavy Cycles renders off your 4 GB GPU, and surface `colab.exe usage` alongside `agy.exe usage` on `Status/Board.md`.
   4. **NotebookLM Pro (Gemini Notebook) & Deep Research workflow convention**: Interactive-only research feeding cited Markdown deliverables into Crucible (`check-sources.mjs`), with strict privacy boundaries (never automate private workbooks or `nursing-a2/`).

---

## 1. Live Local CLI Evidence (`agy.exe 1.5.27`, 2026-12-09 — VERIFIED)

All probes ran in an isolated temp folder with `{"useG1Credits":false}` and zero repository edits:

| Probe | Command | Observed Result | Status |
| --- | --- | --- | --- |
| CLI version | `agy.exe --version` | `1.5.27` | VERIFIED |
| Live quota & sign-in | `agy.exe usage` | `EXIT=0`: `Gemini Models` Weekly **87%** (resets `2026-12-13T05:28:59Z`), 5h **59%** (resets `2026-12-09T12:17:10Z`); `Claude and GPT models` Weekly **100%**, 5h **100%` | VERIFIED |
| Available models | `agy.exe models` | `gemini-4-neon-{low,medium,high,xhigh}`, `gemini-4-carbon-{low,medium,high}`, `gemini-4-hydrogen-{low,medium,high,xhigh}`, `gemini-pro-orchestrator{-neon,,-argon}`, `claude-opus-5-5-{low,medium,high}`, `claude-sonnet-5-5-{low,medium,high}` | VERIFIED |
| Headless `--remote-agent` | `agy.exe --remote-agent -p "Reply with OK only." --output-format json --print-timeout 30s --settings <file>` | `EXIT=2`: `error: --remote-agent does not support --print yet` | VERIFIED |
| Remote Control daemon | `agy.exe remote-control status` | `EXIT=0`: `Daemon status: not registered` | VERIFIED |
| Colab CLI balance | `colab.exe usage` (`%USERPROFILE%\.local\bin\colab.exe`) | `EXIT=0`: `Current balance: 199.97 compute units`, `Usage rate: 0.00/hr`, `Active assignments: 0` | VERIFIED |

---

## 2. Feature-by-Feature Audit of Google AI Pro (2026-12-09)

| Feature | Included in Google AI Pro? | Current Limits / Constraints | Crucible Fit & Recommendation |
| --- | --- | --- | --- |
| **Antigravity (`agy`) Gemini & Claude pools** | **Yes** (VERIFIED live via `agy usage` & `agy models`) | Two separate rolling 5h/weekly pools: Gemini models + Claude Opus/Sonnet 5.5 (`100%` unused right now). Pay-as-you-go credits stay off (`useG1Credits: false`). | **Already wired** for Gemini routes + Claude headless backup (`AGY-LANES-1`). **New win:** wire `agy usage` into `ccx health` / `Status/Board.md` so quota visibility and sign-in status are live instead of "unknown". |
| **Antigravity `--remote-agent` (Cloud Sandbox)** | **Yes** (VERIFIED in `agy 1.5.27` CLI + docs; personal AI Pro/Ultra accounts) | Runs in Google-managed **Linux** cloud sandbox; defaults to turbo mode; attaches GitHub repos (OAuth), Google Drive, or uploads (`/home/antigravity/upload`, max 8 MiB/file, 50 files/100 MiB per project). **No `--print` headless mode yet** (VERIFIED `EXIT=2`), no local filesystem/MCPs, no Windows PowerShell 5.1. | **Do NOT wire into `codex-dispatch.ps1` yet** (blocked by lack of `--print`). **Use interactively** (`agy --remote-agent`) for Linux/Node/Python/web repos when you want background cloud tests, builds, and PRs while your PC is offline. Re-check `--print` support after future `agy update` releases. |
| **Antigravity `remote-control` (Web/Mobile Control)** | **Yes** (VERIFIED in `agy 1.5.27`) | `agy remote-control start` registers a local daemon linking this PC to Antigravity web/mobile dashboard with push notifications for turn completion and approvals. | **Optional L3 user setup** (user decides whether to run `agy remote-control start` on their workstation). Better than OneDrive mirror when you want to monitor/approve runs from phone/iPad. |
| **Google Colab Compute Units** | **Yes** (VERIFIED live via `colab.exe usage`: **199.97 compute units** remaining) | **200 Colab Compute Units (CCUs)/month** bundled automatically on your Google AI Pro account; L4/T4 GPU VMs via `google-colab-cli`. | **Already wired** for Blender Cycles GPU rendering via `scripts/blender-cloud.ps1` (`.claude/skills/blender/SKILL.md` lines 120–122: `-QuoteOnly`, `-MaxUnits`, `paid-action` gate, L4->T4 fallback, guaranteed `colab stop`). **New win:** surface `colab.exe usage` alongside `agy.exe usage` on `Status/Board.md`. |
| **NotebookLM Pro (Gemini Notebook)** | **Yes** (VERIFIED via Google AI Pro plan docs) | Up to **500 notebooks**, **300 sources/notebook**, expanded daily queries & ~20 Audio/Video Overviews/day. | **Interactive research companion.** Great for synthesizing large technical docs or personal study materials interactively (do NOT automate uploads of private `nursing-a2/` or `*.xlsx` files from Crucible scripts). |
| **Deep Research** | **Yes** (VERIFIED via Google AI Pro plan docs) | Expanded daily Deep Research runs (~20/day in Gemini app & Search). | **Upstream research feeder.** Run broad web literature sweeps in Gemini Deep Research, export Markdown report into a task's source folder, then let Crucible `source-research` verify and synthesize with `check-sources.mjs`. |
| **Google Flow / Veo Credits** | **Yes** (VERIFIED) | **1,000 Flow credits/month** for Veo video, Nano Banana images, audio/music. | **Already wired** via `scripts/flow.mjs`, `scripts/gemini-image.ps1`, and `scripts/gemini-video.ps1` (keep per-job user approval and `--max-credits`). |
| **Google Jules** | **SHUTTING DOWN** (VERIFIED via `jules.google` changelog) | Entered **read-only mode 2026-11-11**; **full shutdown 2026-12-31**. | **SKIP — do not integrate.** Replaced by Antigravity Remote Agents. (Only relevant if you have old Jules session history to export before 2026-12-31.) |

---

## 3. Can We Offload Heavy Tests & Builds to Google's Cloud?

- **Crucible's own test suites (`scripts/test-*.ps1`):** **No (not via `--remote-agent`).** They test Windows PowerShell 5.1, Windows ACLs (`icacls`/NTFS rules), `cmd.exe`, and `taskkill.exe`, whereas Antigravity Remote Agents run Linux containers. Instead, local verification is now already 4×–6× faster after `FAST-VERIFY-1` (`99530cf`: full parallel verify down from ~16 min to ~4 min).
- **Linux / Node / Python / Web projects (e.g., web apps, Node tests, Python builds):** **Yes — interactively via `agy --remote-agent`** connected to a GitHub repo today, and headlessly once `agy` adds `--print` support for `--remote-agent`.
- **GPU-heavy workloads (Blender renders, Python ML/data jobs):** **Yes — via Google Colab's 200 CCUs/month** included in AI Pro.

---

## 4. Ranked Next Tasks (Proposed Follow-Ups)

Each item below should be its own bounded task if approved:

1. **`AGY-USAGE-BOARD-1` + `AGY-USAGE-HEALTH-1` (Small, immediate, `-Owner gemini`, reviewer Claude):**
   - `AGY-USAGE-BOARD-1` (`scripts/crucible.ps1`, `scripts/test-crucible.ps1`): parse `agy.exe usage` and `colab.exe usage` (read-only, bounded timeout, graceful offline fallback) to show live AI Pro quota (Gemini pool, Claude/GPT pool, and Colab compute units) on `Status/Board.md`.
   - `AGY-USAGE-HEALTH-1` (`scripts/ccx-ops.ps1`, `scripts/test-ccx-ops.ps1`, `AGENTS.md`, `CLAUDE.md`, depends on `WORKTREE-MATCH-1`): replace `"sign-in unknown"` in `ccx health` with live `agy.exe usage` status.
2. **`WORKTREE-MATCH-1` (Existing bugfix, `tasks/WORKTREE-MATCH-1.md`):**
   - Fixes `scripts/ccx-ops.ps1` so `ccx doctor` and `ccx worktree prune -Apply` never offer to delete a worktree still referenced by a live task.
3. **`AGY-REMOTE-AGENT-GUIDE-1` (Small docs task, `-Owner gemini`):**
   - Document when to use interactive `agy --remote-agent` (Linux/Node/Python GitHub repos, turbo default, no local files, GitHub OAuth setup) and `agy remote-control` (optional mobile/web monitoring) in `EXTERNAL-TOOLS.md` / `Reference/`, plus a watch note to wire headless `--remote-agent` into `codex-dispatch.ps1` once `agy` lifts the `--print` restriction.
4. **Colab GPU renders (`scripts/blender-cloud.ps1` — already live):**
   - No duplicate notebook needed; run `scripts/blender-cloud.ps1 -Blend <f> -Out media-out/blender/<project>/frames -MaxUnits <cap> -QuoteOnly` whenever a Cycles render exceeds the 4 GB local GPU.

---

## 5. UNKNOWN / CHECKED / NEEDED

- **CHECKED (current, 2026-12-09):** `agy.exe 1.5.27` (`--version`, `--help`, `models`, `usage`, `remote-control status`, `--remote-agent -p` error exit 2); `colab.exe usage` (`199.97 compute units`, `0 active assignments`); `scripts/blender-cloud.ps1` (already implemented); `jules.google` turndown timeline (read-only 2026-11-11, shutdown 2026-12-31); Google AI Pro bundle terms.
- **UNKNOWN / NEEDED (user decision):**
  1. Decide whether to connect GitHub OAuth to an interactive `agy --remote-agent` session for your next Linux/Node/Python project.
  2. Decide whether to run `agy remote-control start` on this workstation for phone/iPad monitoring and push notifications.
