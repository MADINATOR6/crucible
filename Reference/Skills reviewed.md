# Skills Reviewed

Popular agent skills we have already looked at, so nobody does the work twice. Look here before you suggest one, and add a row when you review another. Nothing on this page is approved for installing: each install needs the user's yes, by name.

Reviewed on 2026-12-20 by Claude, from three videos the user sent: [12 skills for AI agents](https://www.youtube.com/watch?v=-7M4JuxdWwc) (ByteByteGo), [12 Claude skills](https://www.youtube.com/watch?v=abiyz0XiLVs) (The AI Way) and [33 ways to use Claude](https://www.youtube.com/watch?v=KDyPHt4lW60) (Nick Saraev). Read from GitHub as text; nothing was installed or run, so every line about what a tool does is its maker's claim. The one exception is Impeccable, tried the same day with the user's yes (its row says what happened). Stars are no proof of quality.

## Worth a trial, each after the user's yes

| Skill | What it would add | Know before installing |
| --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) | A design check without any AI: 63 fixed rules for weak contrast, cramped spacing, tiny text and the usual "made by AI" look. **Tried on Crucible OS, 2026-12-20 (4.13.16):** 42 remarks on its 43 screen files in 2 seconds, then six screens in a browser at 33 to 62 seconds each. Real: labels of 7 to 8.5 px on the phone home screen, and two grey texts at 3.8:1 where 4.5:1 is needed. False alarm: a "broken image" that a script fills in later. Taste, not faults: glows, side stripes, small headings above titles. | Apache-2.0. Worth using now and then, command line check only; not installed, each new download needs a yes. Leave out its installer, its hook and `--fix --write`. Switch its reporting off first (`IMPECCABLE_NO_TELEMETRY=1`, `DO_NOT_TRACK=1`, `IMPECCABLE_OFFLINE=1`; the README did not mention it). A page with a live connection never finishes loading for it: scan a copy that closes the connection, with invented records. Check that it saw the right screen, since "0 findings" first came from the wrong one. Run one browser at a time. Since 2026-12-21 our own `scripts/page-check.mjs` finds tiny and pale lettering, phone faults and dead controls without a download; what Impeccable still adds are its rules for the "made by AI" look. |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Turns a web page into an MP4, the same every time. Fits explainers with words, numbers and diagrams, which AI video models draw badly. Our code animation option covers those today by moving still pictures with ffmpeg; this would let an AI write the scene as a web page, with real text, charts and code that type and count. | Apache-2.0, local rendering free. Needs Node 22.19 or later, ffmpeg and its own Chrome; this PC has 7.4 GB of memory (read from Windows on 2026-12-20), so try a clip of a few seconds first. It reports usage to its maker unless `HYPERFRAMES_NO_TELEMETRY=1` is set ([its own manual](https://github.com/heygen-com/hyperframes/blob/main/docs/packages/cli.mdx)). Not proven on Windows. Use the local command, not the paid cloud. **Try EffectCraft first (measured 2026-12-20):** the user already has it, it makes titles and beats from a script with a see-through background, 2 s of 720p in 2 to 6 s ([edit-video](../.claude/skills/edit-video/SKILL.md)). HyperFrames is worth the install only for live charts or code on screen. |

## Method taken over in our own words

| Skill | What we took | Where |
| --- | --- | --- |
| [Matt Pocock's skills](https://github.com/mattpocock/skills) (MIT), `grilling` | Questions in rounds, each with a recommended answer, so that "yes" is enough | HANDOFF.md, Questions to the user |
| [Cloudflare security audit](https://github.com/cloudflare/security-audit-skill) (MIT) | A fresh agent tries to disprove each finding | HANDOFF.md, Second check of findings |

The full Cloudflare audit is an option for one important project: its maker gives 1 to 2.5 hours and US$17 to 51 for a medium one, and wants it run in a container.

## Already covered

| Skill | Covered by |
| --- | --- |
| [Ponytail](https://github.com/DietrichGebert/ponytail) | In use since 2026-11-27 (AGENTS.md, Scope) |
| [Caveman](https://github.com/JuliusBrussee/caveman) | Rules in AGENTS.md, Scope. Its command line tool and proxy stay out; the tool sends usage numbers by default |
| [Superpowers](https://github.com/obra/superpowers) | Plan, tests first, check by another agent: HANDOFF.md has all three. It also loads itself at every start, a second set of rules beside ours |
| [Karpathy-inspired rules](https://github.com/multica-ai/andrej-karpathy-skills) | Ask when unsure, keep it simple, change only what was asked, a goal you can check: AGENTS.md, Scope and Definition of Done |
| [Addy Osmani's agent skills](https://github.com/addyosmani/agent-skills) | Same steps as our routing. Its lists of excuses ("I'll add tests later") match the hunt list in the Judge checklist |
| [Anthropic's skills](https://github.com/anthropics/skills) | Word, Excel, PowerPoint and PDF skills are already in the Claude app |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [Hallmark](https://github.com/Nutlope/hallmark), [Unslop](https://github.com/heydamir/unslop) | Design plugins we already have (Superdesign, Dashboard Design, Figma). If Impeccable passes its trial, one design tool is enough |

## Not for us

| Skill | Why | Look again when |
| --- | --- | --- |
| [claude-mem](https://github.com/thedotmack/claude-mem) | Records every session through hooks and a background program. We have memory files, LESSONS.md and the vault, and some folders here must never be recorded | Our own notes stop being enough |
| [find-skills](https://github.com/vercel-labs/skills) | Searches a public list of skills, mostly from strangers, and after a yes installs one for every project with the confirmation questions switched off. It judges by installs and stars, not by reading the skill, and a skill can run programs on this PC. Looking on GitHub and reading the files does the same job more safely | We need to search for skills every week |
| [ECC](https://github.com/affaan-m/ECC) | 72 agents, 329 skills, hooks and a memory at once: it would replace our workflow, not add to it | We start a new setup from nothing |
| [Graphify](https://github.com/Graphify-Labs/graphify), [Understand Anything](https://github.com/KnowifyLab/Understand-Anything), [Archify](https://github.com/tt-a1i/archify) | Maps of large code. This repository is small enough to search | An AI has to learn a large code base it does not know |
| [Awesome Claude Code subagents](https://github.com/VoltAgent/awesome-claude-code-subagents) (MIT), 172 role texts for helpers | **Tested 2026-12-23.** Page testing, three pages, one Claude helper each, a judge who did not know who had which text: 18 serious faults to find; no role text 17, our own 17, the collection's `ui-ux-tester` 14. Code reading, 12 runs: no role text 8.5 of 45 points, the collection's `code-reviewer` 15, which can still be luck (about 1 in 9). All 172 installed would cost every session about 11,500 tokens. What helps is the order: what the thing is for, who gets hurt, the exact steps | A helper keeps missing the same kind of fault although its order names it |

## What the "33 ways" video is worth

A list of ideas, not of methods. Most examples are one person's own post on X, and the prompts sit behind a sign-up. Two claims we checked:

- Agents that trade for people: [Anthropic's own test](https://www.anthropic.com/features/project-deal), 69 of its own employees, 186 deals in one week. True, but a pilot inside one company, not proof that it works on a real marketplace.
- An AI found a new enzyme like CRISPR: [Anthropic's own report](https://www.anthropic.com/research/claude-discovers-novel-enzyme-system) says roughly 950 agents searched for 21 hours and one of them spotted it. These are early results from the company itself; the personal vaccines the video speaks of are a hope, not a result.

Ideas from it that fit the user's projects: list every subscription and cancel the unused ones; turn a whole podcast or video series into one playbook; map an existing market and look for the gaps; walk through a room in 3D before buying furniture. Leave out the automated dating app and the jailbreaks: they can cost an account or a device.
