# Blender on our PC

Commands, roles, folders and the full safety steps for files somebody else made. Moved here word for word from [SKILL.md](SKILL.md) on 22 December 2026, so that a builder reads the craft and not our wiring.

## On our PC: commands

Shared method for both agents. Codex does not read `.claude/skills`, so it prints this file with `blender.ps1 show`. Sources and licences: [NOTICE.md](NOTICE.md).

```powershell
.\scripts\blender.ps1 show                                   # this method
.\scripts\blender.ps1 version                                # which Blender the wrapper found
.\scripts\blender.ps1 audit  -Blend <file> -Out <new.json> [-Match "Chair|Sofa"]   # exit 3 = safety findings to read
.\scripts\blender.ps1 render -Blend <file> -Out <dir> -Frames 1-240 [-Samples 128] [-Percent 50] [-Engine CYCLES] [-Device GPU] [-Camera <name>] [-PersistentData] [-TrustedFile]
.\scripts\blender.ps1 check  -Out <dir> -Frames 1-240 [-Cuts 61,121]
.\scripts\blender.ps1 test                                   # offline self-test
```

Blender is found through `CRUCIBLE_BLENDER_EXE`, then `blender` on PATH, then the newest `Program Files\Blender Foundation\Blender *\blender.exe`. Python for `check`/`test`: `CRUCIBLE_PYTHON_EXE`, else `python` or `python3` on PATH (skipping the Microsoft Store stubs in `WindowsApps`), else the newest `%LOCALAPPDATA%\Programs\Python\Python3*\python.exe`. The scripts run in Blender 4.4 or newer; they were tested on Blender 5.3. The wrapper never installs anything, never goes online and never saves a `.blend`.

## Roles and gates

- **Claude** builds (scene scripts), runs Blender, looks at the renders and reports. **Codex** plans pipeline code under the usual Roles, reviews scene scripts and checks the evidence read-only (audit JSON, `check` output, stills). If Codex's sandbox cannot start Blender (as with the WinGet ffmpeg in FRICTION.md), Claude runs it and Codex works from the saved files.
- **The user decides**: the brief or storyboard before anything is built; every download (asset, add-on, texture pack); any render estimated over 30 minutes; any live control of their open Blender window.
- **Never**: install an add-on or run a script nobody has read; sleep or shut down the PC after a render; commit `.blend` files, renders or downloaded assets; put private data (the workbook, `nursing-a2/`, personal photos) into a scene or a third-party tool; present a 2D generated or retouched image as a fixed 3D model.
- Blender is free and local, so there is no paid-action gate. Paid assets or generators (`/generate`, Higgsfield) keep their own L4 rules.

## Project layout

Everything under gitignored `media-out/blender/<project>/`:

| Path | Holds |
| --- | --- |
| `scene/<name>-v001.blend`, `-v002` ... | Never overwrite a version; save the next one. A low-res test copy never replaces the delivery file. |
| `scripts/NN_<stage>.py` | Scene-specific build scripts, one per stage. Promote one into the repo only when the user asks. |
| `assets/` + `ASSETS.md` | Each asset: source URL, author, licence, date, audit result. |
| `review/` | Audit JSONs, `ISSUES.md`, test stills, before/after pairs. |
| `renders/<run>/f_####.png` | One folder per run and settings; `render-manifest.json` and `status.json` sit beside the frames. |

## Untrusted files first

A `.blend` can carry Python that runs on open when auto-run is on. Before using anything you did not make:

1. List each archive before unpacking. Any `.exe .dll .bat .cmd .ps1 .vbs .js .py .pyc .sh` inside: stop and tell the user. Before unpacking, ask the user to scan the download folder with Windows Security (Defender).
2. Run `blender.ps1 audit` (factory settings, auto-run off). Exit 3 means text blocks, scripted drivers, OSL script nodes or linked libraries exist: read each one and record the result in `ASSETS.md` before the file is ever opened with auto-run on.
3. Add-ons: read the source first. Compiled-only (`.pyc`) code cannot be read, so it is not installed. A small script of our own usually replaces an add-on (a scatter, a car rig, a camera shake).
4. Renders keep auto-run off. `-TrustedFile` is for the user's own file whose scripted drivers need Python.

Live control: some public Blender skills run a socket listener inside Blender that executes any code sent to it. Any program on the machine can then run code as the user. Do not set one up by default; background scripts do the same work. If the user wants to watch changes live, make it a separate task: bind 127.0.0.1 only, require a per-session token, and stop it afterwards. Claude may also see a `Blender` MCP connector (`mcp__Blender__*`) that drives the user's open window; it is still live control of their file, so use it only when the user asks for that session, inspect before changing, and never save over their file.
