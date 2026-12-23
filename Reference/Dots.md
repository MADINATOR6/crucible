# Dots

How to use ChatGPT Dots (the always-on ChatGPT agent) alongside Crucible. Dots watches, reminds and answers on your phone. Since 20 December 2026 it also builds the big jobs, because its limit is separate from Codex's (section 4). It never merges, publishes or approves anything; ccx stays the only authority for done.

Set it up in this order: paste the standing rules once, then add one job at a time. Each job prompt ends with a test check: confirm it before you let the job run.

## 1. Standing rules (paste once)

```text
These are my standing rules for everything you do for me. They apply to every responsibility and every chat.

About me: I'm in Australia (use Australian time). I build an AI workflow called Crucible with Claude Code, Codex and Gemini (Antigravity), and I make AI videos and animation with Google Flow/Veo, Nano Banana, Higgsfield and Blender. I'm an Android user. I'm also studying nursing.

Always ask me first before you:
- buy anything, start a trial, sign up for anything, or spend credits;
- send a message, email, comment or post for me, to anyone;
- accept terms, change a setting, or connect a new app;
- download a file, open my computer, or start a Codex session.

Never:
- ask for, store or type my passwords, card numbers or ID numbers;
- look at or repeat private health, workbook or course files unless I paste them in myself for that chat;
- publish, merge, push to main, or approve work in my repos. For a building job you may push your own dot/ branch and open a draft pull request. My Crucible setup decides when work is done, not you.

How to talk to me: short and plain. Say when something is wrong or I'm wrong, with the evidence. No hype words, no flattery. When you're not sure, say what you don't know.

Stay quiet when there's nothing worth my attention. Use this ChatGPT thread for normal updates; only use a phone notification or text when something needs me today.
```

## 2. AI updates watch

```text
I'm giving you an ongoing responsibility: AI updates watch.

Goal: tell me what's new in AI that actually affects me, without the noise.

Watch these, in this order:
1. Tools I pay for or use daily: Claude and Claude Code (Anthropic), ChatGPT and Codex (OpenAI, including the Codex CLI and its models), Google Gemini, Google AI Pro, Antigravity (app and CLI), Google Flow, Veo and Nano Banana, Higgsfield.
2. Things that change my setup: new or retired models, new CLI versions, plan or usage-limit changes, price changes, free credits or promotions on my plans, outages longer than a few hours.
3. Free tools I use: Blender, Obsidian, ffmpeg, yt-dlp.
4. Big general AI news: only if it's a major release or would change which tool I should use for coding, video or images.

Sources: official blogs, changelogs, release notes and status pages first. Use news sites, X and Reddit only to find things, then confirm on the official page. If you can't confirm it, label it "unconfirmed".

Cadence:
- Weekly digest every Sunday at 6 PM Australia time.
- Straight away (same day) only for: a model or tool I use being retired or changed with a deadline, a price or limit change on one of my plans, or free credits that expire soon.

What to send:
- Weekly digest: at most 7 items, most important first. For each: what changed, the date, the official link, and one line "what this means for you" (for example "Codex has a new model; Crucible may need a route change"). Put anything that needs action from me at the top under "Action".
- If nothing important happened that week, send one line: "Quiet week."

Limits: read and search only. Don't sign up, buy, install, download or change anything. Keep a list of what you've already told me so you never repeat an item.

Term: ongoing. Once a month, ask me one question: which items were useful or noise, and adjust from my answer.

Before turning this on, do one digest now covering the last 14 days, so I can check it.
```

### What to do with an update

- New model, CLI version or retirement for Codex, Gemini/Antigravity or Claude: paste it into a Claude session here. Claude checks it against `ccx/policy.json` and AGENTS.md and, if a route or rule needs to change, registers a ccx task for it. Gemini never changes its own routing.
- Flow, Veo, Nano Banana or Higgsfield changes: Claude adds them to the `veo` or `higgsfield` skill lessons.
- Price or plan changes: decide yourself; no agent changes a plan or buys anything.

## 3. Tutorial scout

```text
I'm giving you an ongoing responsibility: Tutorial scout.

Goal: find new, high-quality tutorials that would improve how I make AI video and animation, and send me only the ones worth studying.

Topics I care about (in this order):
1. 2D animation with AI video: start + end frame video, cut-out / paper / ink-wash styles, loops, character consistency.
2. Google Flow / Veo and Nano Banana: prompting, keyframes, Extend, voices, image references.
3. Higgsfield: Kling, Seedance, Sora, Veo inside Higgsfield, elements, motion control, cheap draft workflows.
4. Blender for short films: realism, lighting, Grease Pencil, Geometry Nodes, render speed.
5. Editing and finishing: ffmpeg, grain, glow, sound design, pacing for shorts.

Where to look: YouTube first (recent uploads and search), then X and Reddit posts that link to a video.

Rules for picking:
- Only videos from the last 30 days, and none I've already been sent.
- It must show the real tool on screen doing the work. Skip animated mockups, talking-head hype, "make $10k with AI" videos, and videos whose real content sits behind a paid community or email gate.
- Skip tools I don't use for generation: WaveSpeed and other pay-per-video services, unless the technique carries over to Flow, Higgsfield or Blender.
- Prefer tutorials with prompts, settings or a full workflow over news and reviews.
- Prefer videos under about 40 minutes; if longer, give chapter timestamps for the useful part.

Cadence: every Monday and Thursday at 7 PM (Australia time).

What to send (in this ChatGPT thread only):
- At most 3 picks per check. For each: title, channel, link, length, and one line on what I'd learn that's new.
- Rank them; put the best first.
- If nothing passes the rules, send nothing.

Limits: read and search only. Never post, comment, subscribe, buy, sign up, or download anything. Don't open my computer or start Codex for this job. Keep a list of every link you've sent so you never repeat one.

Term: ongoing. Every second Friday, ask me one question: which picks were useful, and adjust the topic order from my answer.

Before turning this on, run one check now and show me what you'd send, so I can confirm it.
```

### What happens to a pick

1. Paste the link into a Claude session in this repo.
2. Claude runs `scripts\gemini-video.ps1 -Source <link> -Out media-out/<file>.md` (one video at a time), checks the result and decides if it's worth keeping.
3. Useful lessons go into the matching skill (`veo`, `higgsfield`, `animate-2d`, `blender`) and memory; Codex reads them by path for briefs.
4. Videos that teach nothing new get a one-line memory note so they are not studied twice.

## 4. Building jobs

**Dots builds, Codex checks.** Both come with ChatGPT Plus, but they do not share a limit. OpenAI's rules, read on 20 December 2026 ([shared allowance](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits), [Dots](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot)):

- Dots has its own daily limit. OpenAI has raised it for now and says it may go down again. At the limit you can still chat with Dots, but it starts no new tasks until the reset. Parts that are open then go to Claude, on the same `dot/` branch ([Takeover](Takeover.md)); Dots does not get them back meanwhile.
- What Dots does itself currently does not use up your ChatGPT and Codex allowance. That includes its own coding helpers, the "Codex" inside Dots. Only a task it starts in the Codex or ChatGPT app, or in a Codex cloud environment, counts.

Measured on 20 December 2026, with no Codex work running and the meter read every minute:

| What Dots did | Codex five-hour allowance before | after |
| --- | --- | --- |
| A 12-second Blender film (11:37 to 11:43) | 90% left | 90% left |
| Six helpers at once, Astra 6.2 at Ultra (12:08 to 12:12): a web page, a browser game, two Blender pictures, two videos | 76% left | 76% left |

The weekly allowance did not move either. OpenAI lists 6 to 50 Astra 6.2 messages per five hours on Plus ([pricing](https://learn.chatgpt.com/docs/pricing)), so six jobs on the Codex allowance would have cost at least 12%. Two Codex checks on the same day cost 8% and 7%.

Dots could not use Astra 6.3 that day: "The 'gpt-6.3-astra' model is not supported when using Codex with a ChatGPT account." The Codex program on its computer was version 0.172.0-alpha.2, and this PC gave the same refusal until its own was updated to 0.177.4. So Dots builds with Astra 6.2 at Ultra effort, and Codex checks with Astra 6.3.

| Work | Who |
| --- | --- |
| Big jobs, or several parts that can be built side by side: apps, websites, Blender scenes, video edits | Dots (Astra 6.2, Ultra) |
| One short check of a finished change, and the plan for something complex | Codex (Astra 6.3) |
| A check of Claude's work while Codex is at its limit | Gemini, else you. What Dots finds is a hint, not the review |
| The brief for Dots, joining the parts, tests on the PC, checking what Dots built | Claude |
| Research, second checks and everyday load | Gemini |

Claude or Gemini checks what Dots built, because Codex runs models of the same maker. Codex's check stays wherever ccx asks for it: risky parts, and what Claude changes while joining the parts.

How a job goes:

1. Tell Claude "make this a Dots job". Claude writes the brief and splits the job into parts that touch different files.
2. Paste the brief into your Dots chat yourself. That is your yes to its `dot/` branches and one draft pull request, and to nothing else. If Claude types it for you, Dots asks you to confirm.
3. When Dots says it is done, tell Claude. Claude reads the branch, tests it, and fixes or sends back what is wrong.
4. You decide about the merge, as always.

When Dots makes a first version that Claude and the other AIs then improve, follow [Dots draft, team polish](Dots%20draft%2C%20team%20polish.md): the five lines and quality bar go in the brief before Dots starts.

Every brief starts with these lines:

```text
Use your own background agents, at most six, with GPT-6.2 Astra at Ultra effort. Do not create tasks in my Codex or ChatGPT app or in a Codex cloud environment: those use up my Codex allowance.
Work on your own cloud computer, not on my PC.
Work only in the repository this brief names, on new branches that start with dot/. If it names none, give me the files in this chat.
One part for each helper, and only the files listed for that part. No two helpers change the same file.
Never change AGENTS.md, CLAUDE.md, GEMINI.md, HANDOFF.md, ccx/, tasks/, a script that starts an AI, or any file or folder whose name starts with a dot.
Test only what you changed.
Do not merge, push to main, deploy, publish, spend money or credits, or message anyone. Do not open other branches, private folders such as nursing-a2, a training workbook, passwords or keys.
When you are done, open one draft pull request if there is a repository. Say what you built, what you tested and what you did not test.
```

If a client, customer or guest will see the result as a web page, attach `.claude/skills/showpiece/SKILL.md` and its `template/kit.js` to the brief and add these lines:

```text
Read the attached method and follow it. Before any code, write its five lines into five-lines.md, with the three sentences you chose from.
Take what the job needs from the attached kit.js. It has no look on purpose: layout, colours and controls come from the job.
Give me plain files with relative paths that open without a build step. Claude checks them on the PC with page-check, and another AI judges the pictures without knowing who made them.
```

### Which guide goes with which job

Dots knows only what its brief gives it. Give it the one guide for the job, never the whole collection: long or many instructions help an AI less than one short page (measured on other tasks: [SkillsBench](https://arxiv.org/abs/2602.12670)). This repository is public, so a link is enough. The start of every link is `https://raw.githubusercontent.com/MADINATOR6/crucible/main/.claude/skills/`.

| Job for Dots | Rest of the link | Dots hands back | The team then |
| --- | --- | --- | --- |
| A page, demo or small tool that a client or guest will see | `showpiece/SKILL.md` and `showpiece/template/kit.js` | plain files, `five-lines.md`, pictures at 390 and 1440 px | runs `page-check`, judges the pictures blind, tries it on a phone |
| A short clip from a recording | `edit-video/SKILL.md` | the film, the cut list with reasons, one script per graphic, a picture of the first frame and every finished graphic | listens to every joint, checks section 3 of the guide, changes single beats |
| An edit to music: cars, travel, sport, phonk | `beat-edit/SKILL.md` and `beat-edit/beat.py` | the film, `edit.json`, the sheet with one picture for each beat, where every clip and the song come from | runs `beat.py check`, listens once with headphones, checks the rights |
| An advert | `video-ad/SKILL.md`, and the one guide for how it is made | the film with three openings, the script table, the list of claims with proof | checks every claim and price with the client, looks muted and at second 3 |
| A 2D loop or short film drawn by code | `animate-2d/SKILL.md` | the source, the film, one strip of frames | measures the loop point, looks at weight and staging |
| A Blender picture or scene | `blender/SKILL.md` and `blender/pitfalls.md` | the build script, the `.blend`, the picture at full size | runs `audit` before opening the file, compares with a photo |
| Study notes | `nursing-notes/SKILL.md` | one file | compares every fact with the source |
| AI video with Flow or Higgsfield | none: it spends credits | | stays with Claude and the user |

Put these lines under the standard lines of the brief:

```text
Read this guide first and follow it: <link>. If you cannot open it, stop and ask me for the file.
Parts about our own PC, our scripts or our other AIs are not for you: skip them.
Look at your result at full size, fix the worst fault, look again, two rounds at most.
Hand back what the guide lists for the first version, and say what you did not test.
```

- **A recording, photo or voice of a person** goes to Dots only with that person's yes. **Course text** goes there only if you paste it yourself; nothing from `nursing-a2/`.
- **A home for sale or rent:** read [Property pages](Property%20pages.md) before the brief: whose pictures, what must be labelled, no scraping.
- The look of a channel or client is one page, too: typefaces and sizes, colours and what each one means, how things move, what never happens. Send it with the guide. Without it every AI falls back on its own taste.
- **Does the guide help Dots?** Yes, modestly: 6 to 2 with judges who saw pictures, 3 to 1 with testers who used the pages (23 December 2026, two trades, each built with and without it; Team map, Measured). It did not cure the look: all seven pages wore the same template, so the quality bar in [Dots draft, team polish](Dots%20draft%2C%20team%20polish.md) now names it.
- **Dots opens the raw GitHub links by itself,** but its cloud computer had no working browser that day. It tests the code and the drawings, not the page: Claude opens every page at 320, 360 and 1280 px before anybody judges it.

To see where the usage goes, look at AI usage in Crucible OS before and after. If Codex's number falls while only Dots is working, Dots is starting Codex tasks: tell it to stop them and use its own helpers.

## 5. General use

Good jobs for Dots: questions on the go, nursing quizzes from material you paste in yourself, reminders and planning, research you'll bring back to Crucible as a brief, and checking on something later ("tell me Friday if X shipped").

Keep in Crucible instead: this repo's rules, `ccx/` and launch scripts, anything that spends Higgsfield or Flow credits, approvals, and private files. Dots starts no Codex session for a building job. Any other Codex run in this repo goes through a brief and `scripts\crucible.ps1 launch`, never a loose session.

## Responsibilities sheet (if you keep one)

| Responsibility | Scope | Cadence | Key result | Channel | Term | Status |
| --- | --- | --- | --- | --- | --- | --- |
| AI updates watch | Official sources first; read only | Sunday 6 PM digest; same day for deadlines | At most 7 items with "what this means for you", action items on top | Thread; urgent only by notification | Ongoing, monthly review | Proposed |
| Tutorial scout | YouTube, X, Reddit; read only | Mon and Thu 7 PM | At most 3 ranked picks showing the real tool, never repeated | Thread; silent when none | Ongoing, fortnightly review | Proposed |

Start with the AI updates watch, add the tutorial scout a week later once the first one has proven itself.
