# Writing a brief

A brief is one page that tells an AI what to finish. A clear one is done in one run, without questions back. The steps below need Obsidian on the PC. From the phone, tell Claude the job: with the Crucible connector it can leave a suggested brief in your Obsidian Inbox.

## 1. Create it

`Ctrl+P → Crucible: New brief` makes a file in `tasks/`. At its top stand the settings, one per line:

| Setting | What to write |
| --- | --- |
| `owner` | `auto` (Crucible picks by type), or a name. `gemini`: research, creative work, looking at pictures and films, new code and documents. `codex`: plans for code, checks, debugging, tests, editing video. `claude`: code or a text you want from Claude |
| `type` | The kind of work: `source-research`, `creative`, `ux-review`, `implement`, `refactor`, `debug`, `docs`, `media-edit`; only for Codex: `research` |
| `class` | `routine` (small and clear), `normal` or `complex` |
| `risk` | `low`, unless it touches money, sign-in, private data or deleting |
| `owns` | The files the AI may change, and no others: `[Reference/My note.md]`. Not `AGENTS.md`, `scripts/` or `ccx/` |
| `checks` | `[sources]` when the result quotes sources: it proves that each quote stands in the file. Else `[]` |
| `playbooks` | One main guide, at most two helpers, from [Playbooks](Playbooks.md): `[video-ad, edit-video]`. Empty: the AI chooses and says why |

**Not from a brief:** `plan`, `architecture` and `review` are refused here, ask Claude in a chat. Making new video or pictures for credits is refused too: it needs a price and your yes first. A big build goes to [Dots](Dots.md).

## 2. Say what you want

- **Outcome:** what exists when it is done, and who it is for.
- **Inputs:** only the files the AI needs. They go to its company, so nothing private: no training workbook, nothing from `nursing-a2/`, no client names.
- **Done When:** a list somebody else could tick. Not "works correctly" but "the page opens at 360 px wide and nothing is cut off".

One brief, one change. An example:

```text
owner: gemini
type: docs
owns: [Reference/Packing list.md]
checks: []

Outcome: a one-page packing list for a weekend film shoot, for me, to read on the phone.
Inputs: none.
Done When:
- at most 25 lines, in the order I pack
- every battery and card has a number
```

## 3. Start it and answer

- **Start:** the rocket icon, or `Ctrl+P → Crucible: Launch this brief`. Saving starts nothing.
- **It says BLOCKED:** the question stands under **Status → Latest report**. Write your answer under `## Answers` and launch again.
- **It says STALE:** you changed the brief after the run. Launch again. That takes over new words, answers and the owner, not a changed `owns`, `type`, `class` or `risk`: for those save it under a new id.
- **Another AI should go on:** change `owner:` and launch again. It reads the brief, the last report and the results.
- **An AI hit its limit:** for Codex and Claude just launch again, a stand-in takes over; for Gemini set `owner: claude` first ([Takeover](Takeover.md)).
