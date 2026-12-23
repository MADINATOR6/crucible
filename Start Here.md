# Start Here

Your project home. The live board below is rebuilt from ccx every time a run starts or ends and whenever Obsidian opens (or run **Crucible: Refresh board**).

![[Status/Board]]

## Suggestions from Dots and Duet
What they send you through the team connector waits here. Nothing runs by itself. Good idea: **Ctrl+P → Crucible: New brief** and copy what you need into it. Then set its **Status** to `done`, and it leaves the list.

![[Overview.base#Suggestions]]

## Changed lately

![[Overview.base#Changed lately]]

---

## Start a task
1. **Ctrl+P → Crucible: New brief.** Type the outcome, pick the owner: Automatic, Gemini, Claude or Codex. A brief opens in `tasks/`.
2. Fill in **Outcome**, **Inputs** and **Done When**, and the frontmatter `owns:` (the files the task may change) and `checks:` (permitted checks such as `sources`). One page on how: [[Reference/Writing a brief]].
3. **Launch:** the rocket icon in the left ribbon, or Ctrl+P → **Crucible: Launch this brief**. Only this starts work. Editing, saving or a second click never starts a second run of the same brief.

Each brief ends with its own live **Status**: owner, input version, outputs (links to the real files), evidence, every run and the latest report. You can close Obsidian; the run keeps going and the Status note is waiting when you come back.

## Switch owner, answer, resume
- **Switch owner:** change `owner:` in the brief and launch again. ccx records the handoff; the new agent reads the same brief, the previous report and the outputs.
- **Answer a question:** if an agent is blocked, its question is in Status → Latest report. Write your answer under `## Answers` in the brief and launch again.
- **An AI hits its limit:** launch the brief again. For Codex and Claude a stand-in then takes it; for Gemini first change `owner:` to `claude`. If a chat stops, open another AI in this folder and paste the sentence from [[Reference/Takeover]], section 4.
- **Stale results:** when you edit a brief after a run, its Status says STALE and the board lists it under *Needs you* until you launch again.
- **Stop:** Ctrl+P → **Crucible: Stop this brief's run**. Partial output stays in the run's capture.
- **Approvals** (push, paid actions, full access) stay in a terminal. The board prints the exact command; Obsidian never approves.

## Who leads what
| Owner | Leads | How it runs |
| --- | --- | --- |
| Gemini | research and source synthesis, creative development, storyboards, native multimodal visual or video analysis, UX review, and new code, refactors and documents when you pick no owner (`source-research`, `creative`, `ux-review`, `implement`, `refactor`, `docs`) | Antigravity CLI (`agy`) on your Google AI Pro plan, tiered by class (`gemini-4-neon-low` routine -> `gemini-4-neon-medium/high/xhigh`). Gemini uses its file tools and Crucible runs permitted follow-up checks. |
| Codex | plans for code, independent checks, debugging, tests, scripted migrations, making and editing video (`research`, `verify`, `debug`, `test-write`, `mechanical-migration`, `media-generate`, `media-edit`) | Codex CLI on your ChatGPT plan, in its workspace-write sandbox |
| Claude | ambiguous projects, planning, architecture, tradeoffs, consequential reviews (`plan`, `architecture`), and writing code when you name it as owner | headless `claude -p` on your Claude plan; interactive Claude Code for planning sessions |
| Automatic | ccx picks by the brief's `type:` | |

ChatGPT Dots, Claude Duet, and the Gemini app with its Agent work in the cloud and take no briefs: [[Reference/Team map]] says what to give them.

A brief's `owner:` wins over these defaults. Completion still follows ccx: `ccx verify`, a review by a different agent (normal class and up), then `ccx task done`. A routine-class brief needs no review round, except `implement`, `refactor` and `docs`: those are always reviewed.

## What leaves this computer
The vault is local. Launching sends the brief and whatever the agent reads to that agent's provider (Google, OpenAI or Anthropic). `nursing-a2/` and the athlete workbook are never sent: ccx refuses them as task paths and Gemini ignores them (`.geminiignore`). Put only shareable material in a brief's Inputs.

Notes and briefs in this vault go to a **public** GitHub repository when they are committed. Your own notes do not: a new note (Ctrl+N) lands in `My notes/`, which stays on this PC ([[My notes/Read me|what belongs there]]).

## Reference
- [[Reference/Playbooks]]: every guide by kind of job (pages, 3D, film, selling, study, checking, teamwork). Start here when you want to know how we do something.
- [[Reference/Takeover]]: what happens when an AI hits its usage limit, and the sentence to paste.
- [[Reference/Approved examples]]: work you approved and why, for agents to match.
- [[Reference/Decisions]]: decisions worth revisiting, with the condition that reopens each.
- [[Reference/Dots]]: give ChatGPT Dots the big building jobs, so your Codex allowance lasts. The lines to paste are in it.
- [[Reference/Skydive]]: control the PC by voice. What to say, what to paste into it, and what to always click yourself.
- [[HANDOFF]] (how agents hand work over), [[AGENTS]] (rules), `ccx/policy.json` (routing, checks).
