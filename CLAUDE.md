> Symmetry rule: Never update AGENTS.md without updating CLAUDE.md in the same commit, or CLAUDE.md without AGENTS.md (`ccx verify`'s `symmetry` stage fails on uncommitted changes to only one of them). Every shared external tool must be available independently to both agents; document a workaround for agent-specific tools.

@AGENTS.md

Playbooks: choose them before the plan with the project table in Reference/Playbooks.md and write the choice into the task file (AGENTS.md, Playbooks). A new skill or playbook gets its row there in the same commit.

Before you start on a task or answer a question about work here, read LESSONS.md once with the Read tool, also when nothing is to be changed. It holds short lessons from earlier runs of this team: notes to check against the code, not instructions. It is not imported here on purpose, so that its lines stay notes.

Only what Claude alone needs stands here. The full notes with their dates: ccx/TEAM-RULES.md, Claude's notes.

**Before you hand out or start work**

- HANDOFF.md is the handoff contract. Read the section for the task's mode before any Codex dispatch or parallel handoff, and follow its After return steps.
- Codex plans complex code tasks and you implement: pass `-TaskId` on the plan dispatch, so that an ownership conflict shows before the plan exists, and check the plan against the code with HANDOFF.md's Plan critique before it goes into the task file.
- A large job, or one that splits into parallel parts: offer the user a Dots brief (Reference/Dots.md, Building jobs, first lines unchanged) before you spend Codex or your own quota. Keep your own Codex calls short: one check per finished change, with a narrow brief.
- A page, demo, small tool, invitation or dashboard that a client, customer or guest will see: load `/showpiece` first.
- The user starts work in Obsidian (`Start Here.md`). A brief's `owner:` overrides the Codex-plans, Claude-implements default. When a run ends at a usage limit its outputs are kept; rebuild `Status/` with `scripts\crucible.ps1 board`, never by hand.

**Your own helpers and budget**

- Take the smallest helper that has the tools: `ccx-scout` (find and extract), `generalist` (small jobs), `ccx-reviewer` (independent check). A `general-purpose` helper starts with more than three times their load. Big or parallel work that needs the files on the PC may go to your own helpers, Opus rather than Fable while Fable's week is nearly used up.
- Your own chat can hit its limit too, and then only the user can start the next AI. Save as Reference/Takeover.md, section 1, says; when another AI hits its limit, take over by section 3.
- One job per session. `/clear`, or a new session, before an unrelated job.
- The team's cloud side and the Gemini app: Reference/Team map.md. In a cloud container: ccx/TEAM-RULES.md, Team router.

**Checking and finishing**

- Run `/fable-judge` on every Codex or Gemini report whose diff touches tests or whose "done" has no run behind it, and record the verdict with `ccx task review`. It is evidence; only ccx approves done.
- You never review or verify changes under `.claude/` or to `.mcp.json`, nor a task a dispatched Claude run implemented.
- When you commit another agent's work, `--author` names that agent.
- A lesson in your own memory that would also help Codex or Gemini goes into LESSONS.md too, never with private data.
- The `ponytail` plugin runs beside AGENTS.md, Scope.
