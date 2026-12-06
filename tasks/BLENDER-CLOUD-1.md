# BLENDER-CLOUD-1: render a .blend on a Colab GPU from one command

Owner claude (implements); Codex planned (capture codex-ba22fe7adda54d45b0a132ce46748f1b) and reviews.

## Goal

`scripts/blender-cloud.ps1` renders a `.blend` on a Google Colab VM (L4, else T4) with a unit quote and hard cap, downloads frames as they finish, always stops the VM, and checks the frames. The laptop (4 GB VRAM, 7.4 GB RAM) cannot hold large scenes; Colab gives 15-24 GB VRAM.

## Plan critique (HANDOFF.md, seven checks) and what changed from Codex's plan

- Kept: frames on VM disk, downloaded one by one to `.part` then renamed after `is_complete`; durable state on the laptop; identity by SHA-256, not size/mtime; L4 then T4, one try each, G4/A100/H100 skipped until rates are measured; `colab sessions` after a failed `new` (a timeout can leave a billable VM); stop in `finally`; `check_frames` over the exact frame set; reuse of `render.py`, `crucible_blender.py`, `audit.safety()`.
- Simplified: no chunked upload (CLI 0.8.1 reads the whole file; documented as a limit); one VM script with modes via `colab exec --env` instead of three; the manifest binds the source `.blend` SHA-256 and settings (packing is not byte-stable), the job binds the packed SHA-256.
- Changed: `ccx task update` cannot change owns, so the Python/Blender finders are copied into `blender-cloud.ps1` (marked `ponytail:`) instead of a `cloud` command in `blender.ps1`; `blender.ps1` stays offline.
- Added: a VM-side deadline (render stops at the cap even if the laptop is gone); balance check from `colab usage`.

## Write allowlist

`scripts/blender-cloud.ps1`, `.claude/skills/blender/` (new `cloud_render.py`, `cloud_scene.py`, `cloud_vm.py`; tests in `test_blender.py`; `SKILL.md`), `EXTERNAL-TOOLS.md`, this file, the plan brief.

## Done When

1. Over-cap quote or low balance refuses before any VM starts. (test)
2. L4 failure falls back to T4; frames arrive complete; the VM is stopped and confirmed gone. (test)
3. Rerun renders only missing frames; a changed `.blend` with frames present refuses. (test)
4. A failed render still stops the VM and exits 6; no capacity exits 4. (test)
5. A missing texture refuses packing with exit 3; a good file packs and quotes. (run locally)
6. A live render of a synthetic 3-frame scene on Colab passes `check` and leaves no session. (live: passed twice on T4, 0.13 and 0.12 units; L4 had no capacity)

## Verify

`scripts\blender.ps1 test`; `ccx verify -TaskId BLENDER-CLOUD-1`; live: `scripts\blender-cloud.ps1 -Blend media-out\blender\cloud-smoke\smoke.blend -Out media-out\blender\cloud-smoke\frames -MaxUnits 0.5 -SecondsPerFrame 15`.

## Stop conditions

`colab new` succeeds but `sessions` cannot confirm a stop; a spend above the approved cap; any change needed outside the allowlist.
