# Project playbooks: lookup by ID

**Choose in [Playbooks](Playbooks.md). Where the two pages differ, that page wins.** This page only turns the subject IDs that a brief or a dispatched run may name into a file. It gives no permission and starts nothing. From the repository root, `node scripts/project-playbooks.mjs property web` prints the links.

**Scope first.** **Outcome, owns and Done When** in the current brief decide the work ([project handoff](<Project context handoff.md>)); an ID is a reading hint. If an ID conflicts with them, say so in the handoff with the text of the brief, and clarify before you use that module. Never swap or combine competing subjects silently; go on only with what is clearly in scope. Example: Inputs say `web`, but Outcome asks for a game fix and forbids website changes. That is a conflict to report.

**No ID given:** take the fewest that clearly apply and record them **only as inferred in the handoff**, never as supplied Inputs or as a change to the brief. None fits: work from the original brief.

| ID | Canonical module | Use it when... |
| --- | --- | --- |
| `property` | [Real estate](<playbooks/Real estate.md>) | Representing a home. Read [Property pages](<Property pages.md>), the rules on law and pictures, first. |
| `web` | [Websites](<playbooks/Websites.md>) | A plain page or form. A page a client or guest will see: `showpiece`. |
| `game` | [Browser games](<playbooks/Browser games.md>) | Building or changing a playable loop, controls or game state. |
| `business` | [Business workflows](<playbooks/Business workflows.md>) | Designing how a real role handles cases, exceptions, approvals or handoffs. |
| `showpiece` | [Showpiece](<../.claude/skills/showpiece/SKILL.md>) | Any page, demo or tool a client, customer or guest will see. |
| `scroll-film` | [Scroll site](<../.claude/skills/scroll-site/SKILL.md>) | `scroll-site` in the index. A page driven by scrolling. |
| `blender` | [Blender](<../.claude/skills/blender/SKILL.md>) | Creating, editing, auditing or rendering a Blender scene. |
| `video-edit` | [Edit video](<../.claude/skills/edit-video/SKILL.md>) | `edit-video` in the index. Footage that already exists. |
| `animation-2d` | [2D animation](<../.claude/skills/animate-2d/SKILL.md>) | `animate-2d` in the index. Animated shots or an animatic. |
| `veo` | [Veo / Flow](<../.claude/skills/veo/SKILL.md>) | This provider is chosen and authorised for the task. |
| `higgsfield` | [Higgsfield](<../.claude/skills/higgsfield/SKILL.md>) | This provider is chosen and authorised for the task. |
| `generation-api` | [Generate](<../.claude/skills/generate/SKILL.md>) | `generate` in the index. A paid API is the approved route. |

One generation provider per run. Every other playbook (adverts, beat edits, client demos, teaching apps, selling, study) has no ID here: find it in the index. Lessons go where the [index's last section](Playbooks.md#where-a-new-lesson-goes) says, never with chat transcripts, client material or approvals.
