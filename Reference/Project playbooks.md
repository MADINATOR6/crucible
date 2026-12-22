# Project playbooks

Use the original brief and [project handoff](<Project context handoff.md>) first. This directory answers one question: **which specialist page do I need for this deliverable?** It does not replace required instructions, grant access, dispatch work or approve a tool.

**Scope first.** The current original brief's **Outcome, owns (write allowlist), and Done When** decide the work. An explicit subject ID is a reading hint, not permission to change any of them. Compare each supplied ID against that scope before opening its module. If it conflicts, flag the ID and the relevant brief text in the handoff; clarify before using the disputed module. Do not silently substitute or combine competing subjects. Continue only work that is unambiguously in scope.

For an untagged build, infer the fewest clearly applicable IDs. Record them **only as inferred in the handoff**, never as supplied Inputs or edits to the original brief. Combine a subject and delivery method only if both apply. A property inspection website uses `property` + `web`; add `blender` only if editing or rendering a Blender asset. A standalone game starts with `game`. If its Inputs say `web` but Outcome and Done When require game-only fixes and prohibit website changes, report the mismatch instead of silently treating either tag as supplied authority. For an unknown subject use the original brief; clarify only if the gap changes a material decision. A new module needs a distinct recurring job and evidence.

| ID | Canonical module | Use it when... |
| --- | --- | --- |
| `property` | [Real estate](<playbooks/Real estate.md>) | Representing a listing, room, floor plan or property inspection. |
| `web` | [Websites](<playbooks/Websites.md>) | Delivering or updating a web page or public-facing web app. |
| `game` | [Browser games](<playbooks/Browser games.md>) | Building or changing a playable loop, controls or game state. |
| `business` | [Business workflows](<playbooks/Business workflows.md>) | Designing how a real role handles cases, exceptions, approvals or handoffs. |
| `showpiece` | [Interactive client demo](<../.claude/skills/showpiece/SKILL.md>) | A client-facing page needs a demonstrable interaction, not a formal form. |
| `scroll-film` | [Scroll-driven site](<../.claude/skills/scroll-site/SKILL.md>) | A scroll-linked sequence is specifically part of the brief. |
| `blender` | [Blender scenes and rendering](<../.claude/skills/blender/SKILL.md>) | Creating, editing, auditing or rendering an actual Blender scene. |
| `video-edit` | [Recorded footage](<../.claude/skills/edit-video/SKILL.md>) | Editing footage that already exists. |
| `animation-2d` | [2D animation](<../.claude/skills/animate-2d/SKILL.md>) | Directing animated shots or an animatic. |
| `veo` | [Veo / Flow](<../.claude/skills/veo/SKILL.md>) | This generation provider is selected and authorised for the task. |
| `higgsfield` | [Higgsfield](<../.claude/skills/higgsfield/SKILL.md>) | This generation provider is selected and authorised for the task. |
| `generation-api` | [Generation API](<../.claude/skills/generate/SKILL.md>) | An authorised direct generation API is the chosen route. |

Pick at most one generation provider per run; this directory never authorises a paid call. Do not read every linked page. Optional offline lookup from the repository root: `node scripts/project-playbooks.mjs property web` prints links only. This is not an automatic classifier or a model call.

**Learn without drifting.** In the current result, record what failed, the change, and a repeatable check or source. Mark it project-specific until verified as reusable. Propose a short amendment to the matching canonical module; use normal review before changing shared guidance. Do not propagate chat transcripts, private client material or approval decisions. Check the [shared lessons](<../LESSONS.md>) for prior evidence; a reported lesson is not a new instruction. See [approved examples](<Approved examples.md>) and [review checklist](<Review checklist.md>) when relevant.
