# Playbooks

Every guide this team has, sorted by the kind of job. Look here first when a job starts: choose with the table [From a project to its playbooks](#from-a-project-to-its-playbooks), read those, then build. Do not read them all.

- **Claude** starts a playbook marked with a slash by typing it, for example `/showpiece`.
- **Codex, Gemini and Antigravity** read the file by its path. **Dots** gets the file attached to its brief. **Claude Duet and the Gemini Agent** open this index by the link on the AI Team Desk and take the one guide that fits.
- **In Obsidian** the names open on GitHub, because Obsidian does not show folders that start with a dot.
- **Was this done before?** `node scripts/find-work.mjs <word> [word]` searches every task, report, guide, lesson and memory note. Without a word it lists all tasks by subject. Any AI can run it.
- A playbook is a method, not a permission. Spending, publishing, sending and full access keep their own approval ([AGENTS](../AGENTS.md)).

| You want | Category |
| --- | --- |
| A page, demo, small tool, dashboard or invitation | [1. Pages and demos](#1-pages-and-demos) |
| A 3D scene, a model, a rendered picture | [2. 3D and pictures](#2-3d-and-pictures) |
| A film, a clip, an animation, an edit | [3. Film and animation](#3-film-and-animation) |
| Clients, prices, first messages | [4. Selling](#4-selling) |
| Notes and questions from your course | [5. Study](#5-study) |
| To know whether something is really finished, or how a finished program works inside | [6. Checking](#6-checking) |
| To hand work to another AI, or to go on when one hits its limit | [7. Working as a team](#7-working-as-a-team) |

## From a project to its playbooks

Before the plan, the brief or the first file, by whoever writes it:

1. **Which:** one main playbook, the one for what the user or client holds in the end. Then at most two helpers, each for one named step. Three together is the limit: in [SkillsBench](https://arxiv.org/abs/2602.12670) (87 tasks) skills with at most three modules beat larger collections. That it holds for our guides too is our reading, not measured.
2. **Why:** read "Pick it when" and "Not for". `node scripts/check-playbooks.mjs --cards` prints both for every playbook on one page, `--cards <name> <name>` the steps too.
3. **Write it down** in the task file or brief: `Playbooks: video-ad (main: offer, script, openings), edit-video (cutting the talk). Not beat-edit: somebody speaks.`
4. **How:** read the main one whole before you start, a helper when its step comes. Where two disagree the main one wins, but rules on law, privacy, money and rights always win.
5. **Meant to earn money?** Add one line `Buyer:` from [Finding clients](Finding%20clients.md), section 4: who pays, the first step, the test price. Never a real name: this repository is public.
6. **When again:** the job changes its kind, for example a page gets a film. Another AI takes the job over: it reads the same ones.
7. **Afterwards:** say in the report what was wrong or missing in them. That is how they learn ([last section](#where-a-new-lesson-goes)).

| The project | Main | Helpers, each at its step | Not this one, and why |
| --- | --- | --- | --- |
| A sample page to win a client | `client-demos`, read first: trade, offer, facts | `showpiece` for building and checking the page | `scroll-site`: an owner wants to try something, not watch |
| A page, tool or invitation for guests or a paying client | `showpiece` | the picture part of `veo` if a photo is missing | `client-demos`: it is about winning somebody |
| A page where scrolling plays one change | `scroll-site` | `higgsfield` for the clips | `showpiece`: people do not work with this page |
| Anything about a home for sale or rent | the one for the page or film | `property-pages`, always and first; `client-demos` section 4 for a 3D walk in the browser | `blender`: it renders pictures, a visitor cannot walk in them |
| An advert | `video-ad` | `edit-video` if somebody speaks, or `beat-edit` if it is cut to music; `higgsfield` for missing shots | those alone: they cut well and sell nothing |
| A film from a recording | `edit-video` | none | `veo`: nothing new has to be made |
| Clips cut to music, nothing sold | `beat-edit` | none | `video-ad`: there is no offer |
| A made film: the same character or product in many shots | `higgsfield`, with the `playbook.md` beside it | `edit-video` for the cut | `veo`: it does not hold one exact character |
| A few made shots of up to 8 seconds | `veo`, on the Google plan | none | `higgsfield`: it spends credits |
| A drawn film | `animate-2d` | `creature-motion.md` beside it for a long body, `veo` for shots | `blender`: it is 3D |
| A 3D scene or a rendered picture | `blender` | none | `generate`: the camera must be exact |
| Single pictures | the picture part of `veo`, on the Google plan | `generate` only when the plan cannot do it: it costs money | `higgsfield`: it spends credits |
| An app that teaches with a model to turn, open and be asked about | `teaching-apps`: sources, views, checks | `showpiece` for the page itself | `nursing-notes`: it makes pages to read |
| Study notes | `nursing-notes` | none | anything that sends course text away |
| A bug, a script, a rule file | none | [Handoff](../HANDOFF.md) for the mode, [Review checklist](Review%20checklist.md) for the check | the security guides, unless security is the job |
| Finding a buyer for any kind above | `finding-clients`: section 4 for the kind, 3 and 5 for the way and the words | `client-demos` sections 1 and 2 for the trade and its facts | another demo, when nobody has been asked since the last one |
| Several large parts at once | the one for each part | [Dots](Dots.md) for the brief | one collection of guides for all helpers |

The short names are the ones `--cards` and a skill's `/name` take. No row fits: work without a playbook, and write one afterwards if the job will come back.

## 1. Pages and demos

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) `/showpiece` | Any page a client, customer or guest will see. The base for everything in this category | `.claude/skills/showpiece/SKILL.md` |
| [Model pages](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/MODELS.md) | Which good page to learn from for which job | `.claude/skills/showpiece/MODELS.md` |
| [Client demos](Client%20demos.md) | A demo for a trade, with an invented business: idea, facts, own look, 3D scene, one file for the phone | `Reference/Client demos.md` |
| [Teaching apps](Teaching%20apps.md) | An app that teaches: a 3D model to explore, how it works, what goes wrong, questions, each fact with a source | `Reference/Teaching apps.md` |
| [Property pages](Property%20pages.md) | What is allowed on a page or film about homes for sale or rent, New South Wales and the Philippines | `Reference/Property pages.md` |
| [Scroll site](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/scroll-site/SKILL.md) `/scroll-site` | A page that plays a film while you scroll | `.claude/skills/scroll-site/SKILL.md` |

## 2. 3D and pictures

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Client demos, section 4](Client%20demos.md#4-a-3d-scene-that-does-not-look-like-boxes) | Live 3D in the browser, without a download | `Reference/Client demos.md` |
| [Blender](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/blender/SKILL.md) `/blender` | Realistic scenes and rendered pictures | `.claude/skills/blender/SKILL.md` |
| [Generate](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/generate/SKILL.md) `/generate` | Paid pictures, cheapest provider first | `.claude/skills/generate/SKILL.md` |
| [Veo, picture part](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/veo/SKILL.md) `/veo` | Pictures on the Google plan, without Flow credits | `.claude/skills/veo/SKILL.md` |

## 3. Film and animation

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Veo](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/veo/SKILL.md) `/veo` | Moving shots that do not exist yet, Google plan | `.claude/skills/veo/SKILL.md` |
| [Higgsfield](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/higgsfield/SKILL.md) `/higgsfield` | Clips, ads, characters, paid credits | `.claude/skills/higgsfield/SKILL.md` |
| [Higgsfield, long version](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/higgsfield/playbook.md) | Jobs with several shots or a character that stays the same | `.claude/skills/higgsfield/playbook.md` |
| [2D animation](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/animate-2d/SKILL.md) `/animate-2d` | Animated shorts from idea to finished film | `.claude/skills/animate-2d/SKILL.md` |
| [Creature motion](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/animate-2d/creature-motion.md) | How a long body moves in 2D | `.claude/skills/animate-2d/creature-motion.md` |
| [Edit video](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/edit-video/SKILL.md) `/edit-video` | Films somebody recorded: talking head, screen, voice | `.claude/skills/edit-video/SKILL.md` |
| [Beat edit](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/beat-edit/SKILL.md) `/beat-edit` | Cutting clips to music: car, sport, travel, hype | `.claude/skills/beat-edit/SKILL.md` |
| [Client demos, section 6](Client%20demos.md#a-film-of-the-demo) | A smooth film of any web page of ours, with a real finger, on any computer: `projects/demos/tools/film.mjs` | `Reference/Client demos.md` |
| [Video ad](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/video-ad/SKILL.md) `/video-ad` | An advert for a product, shop, service or event: promise, first two seconds, proof, one request | `.claude/skills/video-ad/SKILL.md` |

## 4. Selling

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Finding clients](Finding%20clients.md) | A plan for every kind of project: who pays, where they are, the way to reach them, the words, test prices, when to stop | `Reference/Finding clients.md` |
| [Client demos, sections 1, 2, 7 and 8](Client%20demos.md) | Choosing the trade, checking the facts, the first contact, work for a real client | `Reference/Client demos.md` |
| [Income research](../handoffs/INCOME-1-report.md) | What sells online, at which price, with sources (December 2026) | `handoffs/INCOME-1-report.md` |
| [Video ad, section 1](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/video-ad/SKILL.md) | The offer in five lines, before any film or page | `.claude/skills/video-ad/SKILL.md` |

Real prospects, prices for a named client and messages to them never go into this repository, because it is public. They stay in the user's private page and Drive.

## 5. Study

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Nursing notes](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/nursing-notes/SKILL.md) `/nursing-notes` | Notes and practice questions from your own course text. Course files stay private | `.claude/skills/nursing-notes/SKILL.md` |

## 6. Checking

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Showpiece, section 7](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) | A page: `node scripts/page-check.mjs <page>`, seven questions, a judge who did not build it | `.claude/skills/showpiece/SKILL.md` |
| [Client demos, section 2](Client%20demos.md#2-check-the-facts-before-the-look) | Names, claims, numbers, sums, languages | `Reference/Client demos.md` |
| [Client demos, section 5](Client%20demos.md#5-test-look-judge) | Letting another AI use a page like a customer: the order to paste, step 7 | `Reference/Client demos.md` |
| [Fable judge](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/fable-judge/SKILL.md) `/fable-judge` | Whether a "done" report is true | `.claude/skills/fable-judge/SKILL.md` |
| [Review checklist](Review%20checklist.md) | A reviewer who has seen nothing of the work | `Reference/Review checklist.md` |
| [Rea](../EXTERNAL-TOOLS.md#rea-reverse-engineering) | How a finished program or app works when its source is not at hand. Only programs you own or may inspect, without running them first | `EXTERNAL-TOOLS.md`, Rea; when and how: `ccx/TOOL-RULES.md` |
| [Security bugs](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/offensive-bug-identification/SKILL.md), [security report](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/offensive-reporting/SKILL.md) | Our own code or work with written authorisation only | `.claude/skills/offensive-bug-identification/SKILL.md`, `.claude/skills/offensive-reporting/SKILL.md` |

## 7. Working as a team

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Team map](Team%20map.md) | Which AI gets which job, and what each plan allows | `Reference/Team map.md` |
| [Dots](Dots.md) | Giving ChatGPT Dots a big build | `Reference/Dots.md` |
| [Takeover](Takeover.md) | An AI hits its usage limit: who goes on, what it reads first, what it may not do, and when the first one gets the job back | `Reference/Takeover.md` |
| [Dots draft, team polish](Dots%20draft,%20team%20polish.md) | A big build where Dots makes the first version and the others improve it | `Reference/Dots draft, team polish.md` |
| [Writing a brief](Writing%20a%20brief.md) | A task that an AI can finish in one run | `Reference/Writing a brief.md` |
| [Handoff](../HANDOFF.md) | The contract when work changes hands | `HANDOFF.md` |
| [Skydive](Skydive.md) | Controlling the PC by voice | `Reference/Skydive.md` |

## Where a new lesson goes

1. **One line that helps any job:** [LESSONS](../LESSONS.md), at most 320 characters.
2. **It makes one kind of job better:** into the playbook of that category, at the step where it is needed. Say what was measured and when.
3. **A new kind of job, done at least once:** a new playbook, `Reference/<name>.md`, and a row in the table above. A playbook without a row here will not be found. With an "In short" block at its top (copy one, then run `node scripts/check-playbooks.mjs`) it also stands in the command centre's Playbooks tab.
4. **A tool or a limit:** [EXTERNAL-TOOLS](../EXTERNAL-TOOLS.md) or the Team map.

Never write private data, real client names or keys into a playbook. Replace what turned out to be wrong; do not add a second version beside it.
