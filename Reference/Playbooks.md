# Playbooks

Every guide this team has, sorted by the kind of job. This is the one place to choose: take the table [From a project to its playbooks](#from-a-project-to-its-playbooks), read what it names, then build. Do not read them all. If another list says something else, this page wins.

- **Claude** starts a playbook marked with a slash by typing it, for example `/showpiece`.
- **Codex and Antigravity** read the file by its path. **Dots** gets a link in its brief ([how](Dots.md#which-guide-goes-with-which-job)). The **Gemini app** sees no files: put the few lines it needs into the job. **Claude Duet** and the **Gemini Agent** open this index by its link on the AI Team Desk and take the one guide that fits.
- **In Obsidian** names from `.claude/` open on GitHub: Obsidian hides such folders.
- **Was this done before?** `node scripts/find-work.mjs <word> [word]` searches every task, report, guide and lesson; it sees only this checkout, so also `git fetch` and look at the open pull requests: a cloud session may be building the same thing.
- A playbook is a method, not a permission: spending, publishing, sending and full access keep their own approval ([AGENTS](../AGENTS.md)).

All guides by kind: [1. Pages](#1-pages-and-demos), [2. 3D and pictures](#2-3d-and-pictures), [3. Film](#3-film-and-animation), [4. Selling](#4-selling), [5. Study](#5-study), [6. Checking](#6-checking), [7. Teamwork](#7-working-as-a-team).

## From a project to its playbooks

Before the plan, the brief or the first file, by whoever writes it:

1. **Which:** one main playbook, the one for what the user or client holds in the end. Then at most two helpers, each for one named step. Three is the limit: in [SkillsBench](https://arxiv.org/abs/2602.12670) (87 tasks) small sets beat large ones; for our guides that is not measured.
2. **Why:** read "Pick it when" and "Not for". `node scripts/check-playbooks.mjs --cards` prints both for every playbook on one page, `--cards <name>` the steps too.
3. **Write it down** in the task file or brief: `Playbooks: video-ad (main: offer, script, openings), edit-video (cutting the talk). Not beat-edit: somebody speaks.` A brief from Obsidian also has a field for the names: `playbooks: [video-ad, edit-video]`.
4. **How:** read the main one whole before you start, a helper when its step comes. Where two disagree the main one wins, but rules on law, privacy, money and rights always win.
5. **Meant to earn money?** Add one line `Buyer:` from [Finding clients](Finding%20clients.md), section 4: who pays, the first step, the test price. Never a real name: this repository is public.
6. **When again:** the job changes its kind (a page gets a film). An AI that takes the job over reads the same ones.
7. **Afterwards:** say in the report what was wrong or missing in them. That is how they learn ([last section](#where-a-new-lesson-goes)).

| The project | Main | Helpers, each at its step | Not this one, and why |
| --- | --- | --- | --- |
| A sample page to win a client, invented or the shop down the road (its real name never goes into this repository) | `client-demos`: trade, offer, facts | `showpiece` for building and checking | `scroll-site`: an owner wants to try, not watch |
| A page, tool or invitation for guests or a paying client | `showpiece` | `client-demos`, only sections 2 (rules and sums), 6 (how it is sent) and 8 (their real facts); `veo` for invented scenes, never for a real business's work | the rest of `client-demos`: it is about winning somebody |
| A plain web page or an ordinary form | [Websites](playbooks/Websites.md), one page long | none | `showpiece`: nobody has to remember a form |
| Our tool, page or a booking link in the website a client already has, or an old site exchanged | `existing-sites`: the way in, the way back, their mail | the playbook of the thing itself, from the rows above | `showpiece` alone: it builds a page and touches nobody's site |
| A business's Google listing and a card for reviews | `google-listing` | none | `finding-clients`: that is about your own customers |
| A game in the browser | `showpiece` | [Browser games](playbooks/Browser%20games.md) for the rules and the restart test | `animate-2d`: nobody plays a film |
| A tool for how a business handles its cases | `showpiece` | [Business workflows](playbooks/Business%20workflows.md) for who decides and what may go wrong. A live phone line or message service costs money: price and yes first | `client-demos`, unless it is a sample to win them |
| A page that takes one thing apart while people read (product, machine, how it works) | `showpiece`, its page [comes-apart](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/comes-apart.md) | `blender` when the model is not drawn by code | `scroll-site`: it plays a film, the guest cannot turn it |
| A page where scrolling plays one change | `scroll-site` | the clip decides: none for your own recording, `blender`, `veo`, or `higgsfield` (credits: price and yes first) | `showpiece`: people do not work with this page |
| A 3D walk-through: gym, shop, studio, home | `showpiece` | `client-demos` section 4 for the walk in the browser; for a home `property-pages`, always and first | `blender`: it renders pictures, a visitor cannot walk in them |
| A page about a home for sale or rent | `showpiece` | `property-pages`, always and first | `client-demos`, unless it is a sample to win the agent |
| Anything else about homes for sale or rent: a mail assistant, a form, a text | the one for that thing | `property-pages`, always and first | going without it: an assistant may only draft, never send |
| A film of a home for sale or rent, from photos or clips | `video-ad`: the film sells the home | `property-pages`, always and first; `edit-video` if somebody speaks | `veo`, `higgsfield`: they invent rooms that are not there |
| An advert | `video-ad` | `edit-video` if somebody speaks, or `beat-edit` if it is fast and cut to music; `higgsfield` for missing shots | those alone: they cut well and sell nothing |
| A film from a recording | `edit-video` | [Video quality](Video%20quality.md) for light, voice, joins and the file to post | `veo`: nothing new has to be made |
| Clips cut to music, nothing sold | `beat-edit` | none | `video-ad`: there is no offer |
| Your own short video for YouTube Shorts, TikTok, Instagram or Facebook | `shorts`: kind, script, pictures, sound, labels | `animate-2d` when code draws the pictures | `video-ad`: it sells something; `edit-video`: only for recorded speech |
| A film that shows one thing getting better step by step, or how it is made | `shorts`, section 6D and its [upgrade.md](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/shorts/upgrade.md) | `blender` when code cannot build the object; `video-ad` when it sells something | a drawn "before" for a real client: take their photos |
| A made film: the same character or product in many shots | `higgsfield`, with the `playbook.md` beside it | `edit-video` for the cut | `veo`: it does not hold one exact character |
| A few made shots of up to 8 seconds | `veo`, on the Google plan | none | `higgsfield`: it spends credits |
| A drawn film | `animate-2d` | `creature-motion.md` beside it for a long body, `veo` for shots | `blender`: it is 3D |
| A house to be built: plans, CAD or SketchUp file, pictures, cost range | `house-design`: money, code, model, checks | `blender` for the pictures | `property-pages`: nothing is for sale yet; a real permit set: licensed people only |
| A 3D scene or a rendered picture | `blender` | none | `generate`: the camera must be exact |
| Single pictures, a logo or channel pictures | the picture part of `veo`, on the Google plan; all pictures of a film: [Dots](Dots.md) paints first ([Team measured](Team%20measured.md), 27 December) | `generate` only when the plan cannot do it: it costs money | `higgsfield`: it spends credits |
| An app that teaches with a model to turn, open and be asked about, such as the Living Atlas | `teaching-apps`: sources, views, checks | `showpiece` for the page itself | `nursing-notes`: it makes pages to read |
| Study notes | `nursing-notes` | none | anything that sends course text away |
| A bug, a script, a rule file | none | [Handoff](../HANDOFF.md) for the mode, [Review checklist](Review%20checklist.md) for the check | the security guides, unless security is the job |
| Finding a buyer for any kind above | `finding-clients`: section 4 for the kind, 3 and 5 for the way and the words | `client-demos` sections 1 and 2 for the trade and its facts | another demo, when nobody has been asked since the last one |
| A client said yes: quote, agreement, invoice, going online, handover | `after-the-yes` | the playbook for the thing itself, from the rows above; `client-demos` section 8 for the real facts | `finding-clients`: that person is found |
| Several large parts at once | the one for each part | [Dots](Dots.md) for the brief | one collection of guides for all helpers |

**Asked for, but no new project:**

| The request | Do this |
| --- | --- |
| "Improve X", and X exists | `node scripts/find-work.mjs <X>` finds its task and reports; read the newest, keep its playbook. None named: the row above for its kind. Show before and after, and keep the old version |
| "Is it really finished?" | A page: the page check in `showpiece` section 7 first. Then `fable-judge`, by an AI that did not build it |
| "Learn from this video" | `scripts\gemini-video.ps1` ([Video Analysis](../AGENTS.md#video-analysis)); if YouTube refuses the download, open the film in the user's Chrome, "Show transcript", read that, then look at the seconds that matter. Check its claims, then [where a new lesson goes](#where-a-new-lesson-goes). Copy the method, never the film or its words |
| "Put it online", "show it to my partner" | Page check, then the user's yes for this page and this place. Private things stay behind a sign-in. Before: press Send in the packed file where no storage and no other host is allowed; card picture under 80 KB (webp); keep the old file. After: same checksum from outside, opened at phone size, a sample shows none of our own prices or plans and no real prospect's name; a client's own site shows the name and prices they approved |
| "How much should I ask?" | `finding-clients`, section 4: test prices, not promises |
| "Send it to the client" | Say what goes to whom, show the exact words, wait for the yes. Mostly the user sends it |
| "They want yet another change" | [After the yes](After%20the%20yes.md), section 5: what the quote covers, then a price for the rest |
| "Codex has run out", "Gemini stopped halfway" | [Takeover](Takeover.md): first what it left behind, then who goes on |

**The request leaves something open** (which project, sample or real client, own clips or none)? Look for it in the chat and with `find-work.mjs`. Then take the likely reading and say it in one line; ask only when the other reading would cost money or a day.

The short names are the ones `--cards` takes. Those with a slash in the lists below are commands in Claude too; `client-demos`, `property-pages`, `teaching-apps`, `finding-clients`, `after-the-yes`, `existing-sites`, `google-listing` and `house-design` are files only. No row fits: work without a playbook, and write one afterwards if the job will come back.

## 1. Pages and demos

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) `/showpiece` | Any page a client, customer or guest will see. The base for everything in this category | `.claude/skills/showpiece/SKILL.md` |
| [Model pages](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/MODELS.md) | Which good page to learn from for which job | `.claude/skills/showpiece/MODELS.md` |
| [Client demos](Client%20demos.md) | A demo for a trade, with an invented business: idea, facts, look, 3D, one file for the phone | `Reference/Client demos.md` |
| [Teaching apps](Teaching%20apps.md) | An app that teaches with a 3D model and sources | `Reference/Teaching apps.md` |
| [Existing sites](Existing%20sites.md) | Putting our work into a client's Wix, Squarespace, WordPress or Shopify site, or exchanging an old site, without losing mail. Not tried yet | `Reference/Existing sites.md` |
| [Google listing](Google%20listing.md) | A client's free Google Business Profile, put right by Google's rules. Not tried yet | `Reference/Google listing.md` |
| [Property pages](Property%20pages.md) | What is allowed on a page or film about homes for sale or rent, New South Wales and the Philippines | `Reference/Property pages.md` |
| [Real estate, inspection](playbooks/Real%20estate.md) | One real home: rooms, plan and model must agree with the listing | `Reference/playbooks/Real estate.md` |
| [Websites](playbooks/Websites.md) | A plain page or form | `Reference/playbooks/Websites.md` |
| [Browser games](playbooks/Browser%20games.md) | A game: controls, score, end and a clean restart | `Reference/playbooks/Browser games.md` |
| [Business workflows](playbooks/Business%20workflows.md) | A tool for cases that pass from one person to the next | `Reference/playbooks/Business workflows.md` |
| [Scroll site](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/scroll-site/SKILL.md) `/scroll-site` | A page that plays a film while you scroll | `.claude/skills/scroll-site/SKILL.md` |

## 2. 3D and pictures

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Client demos, section 4](Client%20demos.md#4-a-3d-scene-that-does-not-look-like-boxes) | Live 3D in the browser, without a download | `Reference/Client demos.md` |
| [Blender](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/blender/SKILL.md) `/blender` | Realistic scenes and rendered pictures | `.claude/skills/blender/SKILL.md` |
| [House design](House%20design.md) | A concept for a real house: plans, CAD and SketchUp files, code table, cost range, pictures and a page to walk through | `Reference/House design.md`; start from `Reference/house-kit/example.py` |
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
| [Shorts](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/shorts/SKILL.md) `/shorts` | Your own upright shorts, from an idea to the pack you post: explainer, painted story, essay film | `.claude/skills/shorts/SKILL.md` |

## 4. Selling

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Finding clients](Finding%20clients.md) | A plan for every kind of project: who pays, where they are, the way to reach them, the words, test prices, when to stop | `Reference/Finding clients.md` |
| [After the yes](After%20the%20yes.md) | From the yes to the paid, handed-over job and the month after: first talk, quote, agreement, invoice, hosting, handover | `Reference/After the yes.md` |
| [Client demos, sections 1, 2, 7 and 8](Client%20demos.md) | Choosing the trade, checking the facts (for any page), the first contact, work for a real client | `Reference/Client demos.md` |
| [Income research](../handoffs/INCOME-1-report.md) | What sells online, at which price (Dec 2026) | `handoffs/INCOME-1-report.md` |

Real prospects, prices for a named client and messages to them stay in the user's private page and Drive.

## 5. Study

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Nursing notes](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/nursing-notes/SKILL.md) `/nursing-notes` | Notes and practice questions from your own course text. Course files stay private | `.claude/skills/nursing-notes/SKILL.md` |

## 6. Checking

| Playbook | Use it for | Path |
| --- | --- | --- |
| [Showpiece, section 7](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) | A page: `node scripts/page-check.mjs <page>`, seven questions, a judge who did not build it | `.claude/skills/showpiece/SKILL.md` |
| [Video quality](Video%20quality.md) | Any film: phone filming, light, colour, voice, joins, export. `python scripts/video-check.py <film>` | `Reference/Video quality.md` |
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
2. **It makes one kind of job better:** into that playbook, at the step where it is needed, with what was measured and when.
3. **A new kind of job, done at least once:** a new playbook, `Reference/<name>.md`, and two rows here: in the project table and in its category. A playbook without a row here will not be found. With an "In short" block (copy one, then run `node scripts/check-playbooks.mjs`) it also stands in the command centre.
4. **A tool or a limit:** [EXTERNAL-TOOLS](../EXTERNAL-TOOLS.md) or the Team map.

Never write private data, real client names or keys into a playbook: this repository is public. Replace what turned out to be wrong; do not add a second version beside it.
