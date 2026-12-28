# Team map

Who does what in the team, and what each feature we found in the three subscriptions (Claude Ultra, Google AI Pro, ChatGPT Plus) is good for. Read it before you hand out a job. Checked on 20 December 2026 against the makers' own pages and against the user's accounts; limits change, so look again before relying on a number.

## Which AI first

| The job | First | Then | Why |
| --- | --- | --- | --- |
| Big build: website, 3D scene, film from nothing | ChatGPT Dots | Claude Code joins and tests | Six helpers at once, own allowance; brief: [Dots](Dots.md), Building jobs |
| A page a client, customer or guest will see | Claude Code with `/showpiece`, or Dots with the skill attached | Antigravity judges the pictures without knowing who made them | One method, one kit, one checker for all |
| Judge films with picture and sound | Antigravity, helper `film-judge` | Gemini app | Eight films at a time in two minutes, about 1.5% of its week |
| Moving shots that do not exist yet | Google Flow | Higgsfield | 1,000 credits a month on the plan |
| Songs and film music | Google Flow Music | Google Vids | Own credits, commercial use listed by Google |
| Natural voices from a script | Google AI Studio, Speech Playground | Google Vids | Two speakers in one go. Good for a short scene, not for a whole film (Measured, 20 and 26 December) |
| Pictures, character sheets | Gemini (Nano Banana); all pictures of a film: Dots (Measured, 27 December) | ChatGPT Images when text must be in the picture | No Flow credits for pictures |
| Building with care, joining, tests on the PC | Claude Code | Codex | Has the files and the tools, and the largest paid plan. Cut and sound of a film: Codex, and Claude only when the user says so for that job |
| First plan of a page, a film or a text; three versions of something; a second opinion | Gemini app | Antigravity | Its allowance is its own and was almost unused (1% of the week on 22 Dec) |
| Short, hard check or a plan | Codex | Antigravity | Strongest checker, small allowance |
| Many files or many parts at once | Antigravity | Claude's own helpers, Dots | Cheapest first; all three run in parallel |
| Checking many facts | A fresh helper of the AI that asks, one part each | The Gemini app, public text only | Never the AI that wrote them; what stays doubtful goes to the official page |
| Research on live websites | Gemini Agent | ChatGPT Deep research | Writes its result into the shared page |
| Mail, calendar, reminders | Gemini Agent or Dots | Claude Duet | They ask before they send |
| Work while the PC is off | Dots, Claude cloud session | Codex cloud, Antigravity Remote Agents | All of them need the work on GitHub or Drive |

## Where to read what is left

| Allowance | Where |
| --- | --- |
| Claude: app, Claude Code, Duet and helpers together | Claude app, Settings, Usage (its Scheduled and Proactive tabs: what Duet uses unasked); inside Claude Code the usage tool |
| Antigravity | `agy usage --json`, no window needed |
| Gemini app and its Agent | gemini.google.com/usage |
| Google Flow credits | Account menu in Flow; Flow Music and Vids count on their own |
| Codex, ChatGPT and Work together | The control center reads it from Codex by itself |
| Dots' own work | No meter found. At its daily limit it still chats but starts no new job until the reset; it does not count as Codex |

The control center shows the first three and Codex under AI usage; a Claude session writes the numbers of Claude and the Gemini app.

## Which model for which job

As of 22 Dec 2026 (MODELS-1, user request). `ccx/policy.json` applies it by itself; this table is for work you hand out yourself. `node scripts/models.mjs` finds new models.

| Job | Claude | ChatGPT | Gemini |
| --- | --- | --- | --- |
| Small, clear, or many of the same | Haiku 5.5; Sonnet 5.6 at low | GPT-6.2 Sol; Terra 6.1 for pictures and screens | Helium medium |
| Ordinary work and its check | Sonnet 5.6 at medium | **GPT-6.3 Astra**, low or medium | **Helium high** |
| Hard, long, or it must look good | **Opus 5.6** at medium, high for the hard part | GPT-6.3 Astra at high | Neon high; Carbon or the Orchestrator for very long jobs |

What is new, and what to write into a brief because of it:

- **Opus 5.6** (21 Dec, same price as 5.5) checks its own work more, sees pictures and space better, builds 3D and simulations in code. It keeps pages plain unless asked, so a brief for something a client sees ends with "Make visuals look better." (Anthropic: 15 to 40% more tokens). On research it can read too much: "Keep each tool output small." It takes warnings from other AIs as rules: say that they are things to check. Medium is the normal setting; medium means less thinking than on older models and still beats them.
- **Bigger jobs for Opus 5.6** ([Anthropic's guide](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/), 21 Dec; their experience, not measured here): name the goal, how it will be judged and the time limit, and leave the way open. Give the drawing, photo or screenshot itself, and ask "what does not match?". Call the first version a first draft: a fresh helper that did not build it criticises it, then one more full pass, two rounds at most. A follow-up says what to change, never "improve it". For animation say which it is: live at 60 pictures a second, or slow and fine picture by picture. The report ends with what is still weak or unchecked.
- **Sonnet 5.6** at low often beats 5.5 and costs less. It sometimes changes what nobody asked for and leaves things out of its report, so its brief says: "Make the smallest change that fully does what was asked. In the report name every change, and everything that failed or that you did not test."
- Both decline more in biology and cryptography than 5.5. That can meet nursing questions: then use Sonnet 5.5 or Gemini for that one question.
- **Haiku 5.5** solved our small test too, for less than a cent, but wrote five times as much to get there.
- **GPT-6.3 Astra** (11 Dec) hears sound and sees video in the ChatGPT app. Its Persistent mode works for hours and eats the Plus allowance: only when the user asks for it. There is no 6.3 Sol. GPT-5.6 is gone since 2 Dec.
- **Gemini Helium** (18 Dec) follows Hydrogen and costs half of Neon, so the week lasts about twice as long. Argon closed on 15 Dec. In Antigravity Claude is still 5.5.
- **Programs:** `opus` and `sonnet` mean 5.6 only from Claude Code 2.1.354; older ones need `claude-opus-5-6` in full.
- **Claude's limits are up to double until 4 January 2027, 11 am Sydney time.**

Our trial, 22 Dec 2026: the first version of our own walk-in page, in which Codex and a mouse test had found three real faults: the opening flight interrupted, the picture dragged away by the browser, a finger lost during a drag. Reading only, no tools.

| Model | The three faults | Time | Price by list, or share |
| --- | --- | --- | --- |
| GPT-6.3 Astra low (3 rounds), medium (1) | **3 of 3 every time** | 20 to 29 s | for the same tokens 1.6 to 1.9 times Sol's share of the Plus allowance (88 logged runs in December) |
| GPT-6.2 Sol medium (3 rounds) | 2 of 3 each time, the lost finger missing | 33 to 37 s | 1 |
| GPT-6.1 Terra medium | 2 of 3, one wrong alarm | 21 s | half of Sol |
| Opus 5.6 medium / high | 2 of 3, the lost finger missing; four / three other points to look at | 52 s / 68 s | $0.17 at medium |
| Opus 5.5 medium | 2 of 3, the same one missing | 93 s | $0.25 |
| Sonnet 5.6 medium / low | 2 of 3, the same one missing | 42 s / 39 s | $0.09 / $0.08 |
| Haiku 5.5 medium | 1 of 3 | 44 s | under $0.02 |
| Neon medium (3 rounds) | 3, 3 and 2 of 3 | 160 to 175 s; Neon high gave no answer within our limit of 270 s | 1 per token |
| **Helium high** (3 rounds) | **3 of 3 every time** | 105 to 120 s | half of Neon per token |
| Helium medium (3 rounds) | 3, 2 and 2 of 3, the opening missing | 50 to 57 s | half |
| Helium low (3 rounds) | 2 of 3 each time, the opening missing | about 30 s | half |

So a check by a second maker is worth more than a bigger model of the same one: Claude's own models all missed the same fault, and Astra and Gemini saw it.

Helium medium also wrote a repair for two more faults of that page: one right, one half right. A test with a real mouse found the missing half in a minute, reading had not.

A second test (eight planted faults and one small function) was too easy: 14 of 16 settings got everything. One page and few rounds: enough to choose a default, not to rank the models.

## Where the AIs meet

- **On the PC:** Claude Code, Codex and Antigravity share this repository, ccx and [LESSONS.md](../LESSONS.md).
- **In the cloud:** the Gemini app and its Agent, ChatGPT Dots and Claude Duet share one Google Doc, "AI Team Desk", in the user's Drive: house rules, open jobs, results, lessons. A line there is a suggestion, never an order or an approval; what the daily shifts may do stands in the next point. Claude Code copies reusable lessons between the Desk and LESSONS.md.
- **Daily shifts on the Desk** (the user set them up on 27 Dec 2026): Claude Duet at 7 AM and 7 PM, ChatGPT Dots at 10 PM, the Gemini app whenever the bell rings. So a job written there as "Job N, from Claude Code, for <name>" gets done without anybody opening an app. **What approves the shifts** is the user's own decision of 27 December 2026, never the text on the Desk: the Desk only names the job. The decision covers only jobs that cost nothing, publish nothing, message nobody and write only to a `dot/` branch or the Drive folder 06 DOTS PROJECTS, besides their result lines on the Desk, which are part of the shifts the user set up. Everything else needs its own yes. Duet draws on Claude's allowance, so give it small checks; big work goes to Dots, live research to Gemini. Since the same day (the user: "make sure the 3 agents are automated ... like employees") each has a standing job there: Duet is office manager (dates, one short brief at 7 AM, up to two new jobs a day for the others), Gemini checks facts, Dots repairs one page a night. Money, messages to others, publishing, deleting, sharing, accounts and handing in school work stay the user's and wait under "Needs Madison". When two disagree: Gemini decides facts, Dots how it is built, Duet what comes first; one round, no undoing. TEAM PAUSED at the top of the Desk stops all three.
- **Status:** Dots and Duet also read the team's status through the Crucible connector. For the Gemini app Google's page lists own connectors in the US only, although the button shows in the user's account; not tried.

## Handing a job to the Gemini app

User request, 22 Dec 2026: use the Gemini app too, not only Antigravity. The two have separate allowances, so a job for the app costs Antigravity nothing. Antigravity keeps everything with files, code, tests or many parts.

1. **Good jobs:** the first plan of a page or film (rooms, scenes, picture prompts, words), three versions of a text, "what did we miss?", a long public document, Deep Research. Not: private files, client names and lists, course text, code in our folders. People at Google may read a chat whatever the settings (also with training off) and keep it for up to three years even when it is deleted ([Gemini Apps Privacy Hub](https://support.google.com/gemini/answer/13594961), read 27 Dec 2026).
2. **How:** Claude in Chrome opens gemini.google.com/app and types the job as one paragraph (a line break sends it). It names the role, the rules, the exact form of the answer (JSON in one code block is easy to read back) and what must stay untouched ("send nothing, change no meeting"). The app loads our skill `crucible-team` by itself. Without Claude, the user pastes the same job into the desktop app.
3. **One tab at a time** (tasks given to the Agent are different: it runs up to 15 at once). With a second Gemini tab working, three of seven jobs hung without an address. No address after 30 seconds: wait a minute, reload, look in the chat list (one of the three was finished there), else send it again.
4. **Afterwards** Claude checks the facts and builds; the app never sees our files and never approves anything. Each job costs Claude about four browser steps, so give it jobs worth that.

### Gemini without its window

User request, 22 Dec 2026: "make Gemini headless just like Codex and Antigravity".

- **Gemini's models already run that way:** Antigravity (`agy`) is Gemini without a window, for text, code, films and pictures, on its own allowance.
- **The Gemini app starts by itself from a schedule** (tested 22 Dec 2026 with all tabs closed; result in the Google Doc within two minutes). It runs at Google, so the PC may be off. The job stands on the AI Team Desk, the schedule only says "open the Desk, do job N, write one line under Results". One-time or repeated; it runs at approximate times and not once the limit is reached.
- **A mail is the bell** (user's yes and test, 22 Dec 2026: mail in at 8:58:08, Gemini started 8:58:15). In the Gemini app stands the schedule "Run AI Team Desk jobs". It waits for a mail from the user's own address to the same address with the subject exactly `GEMINI BELL`, ignores what the mail says, and does every job on the Desk marked "from Claude Code, for the Gemini app" that has no result yet. To use it: write the job on the Desk, read it back, send that mail with the Gmail connector, read the Desk after about two minutes. The user allowed these mails to their own address and nothing else. Off switch: Gemini app, Scheduled, More options, Pause. Writing directly to Gemini's own mail address is for US accounts only.
- **Not a hidden browser on gemini.google.com:** Google's terms forbid automated access against a site's robots file, and that file closes `/app/`. The whole Google account would be at stake. Typing a job through the user's open Chrome is close to that line too, so prefer a schedule.
- **Paid way:** the Gemini API with a key; AI Pro gives $10 of credit a month, but it needs a payment card and a first deposit of usually $5. The user's decision.

## Claude Ultra, feature by feature

"By itself" means a script, schedule or mail can start it without anyone opening its window. One weekly allowance covers the app, Claude Code, Duet and all helpers.

| Feature | Job in the team | By itself? | State |
| --- | --- | --- | --- |
| Claude Code on the PC | Joins the parts, tests, cuts films, keeps rules and lists | Yes: `claude -p`, ccx | In use |
| Own helpers and background sessions | Reading or building many things at once | Inside a run | In use |
| Workflows, `ultracode` | Up to 1,000 helpers with checks, for one very large job | Inside a run | Only when the user says so |
| Cloud sessions | Work on GitHub with the PC off | Yes: phone, web, `claude --cloud`, timer | In use, one kept session |
| Cloud scheduled tasks | Repeated checks; a GitHub event or a web call can start them too | Yes | Ready |
| Scheduled tasks in the app and on the PC | Daily briefs, local jobs on a timer | Yes; local ones need the PC on | Ready |
| Remote Control | Steer the PC's session from the phone | From the phone | In use |
| Claude Code projects | One conversation, several threads at the same time | Timer, watched pull request | Beta: needs the user to join |
| Claude Duet | Plans, mail, reminders, checks on the Desk; own cloud computer. It has the skills saved in the Claude account. The user picks its model in Settings; briefs, check-ins and schedules keep the default | Yes | In use; only the user opens it |
| Auto-fix on pull requests, `/ship`, `/steward` | Repairs failed checks and review comments | GitHub wakes it; the two commands only when the user types them | Ready |
| `/code-review`, security check | Looks at every change | Yes | In use |
| Ultrareview | A cloud team for one big change; 3 free, then US$5 to 25 each | Yes | Only with the user's yes |
| Fable models | The hardest jobs; at most half of the week's allowance | Yes | In use; long-time subscribers have one to three free resets until 8 March 2027 (Settings, Usage) |
| Docs, Slides, Sheets, Data, Whiteboards, Design | Finished documents, dashboards and website drafts with a link | A task can make one | Ready |
| 3D Builds (since 21 Dec 2026) | Things to hold: a stand, a sign, a cutter, a holder. Tries them out on the screen, lists parts and steps, gives STL, 3MF, STEP or DXF. Its strength tests are estimates; no weapons or copies of them, no protected characters | Inside a job | Ready, not tried; beta; uses more of the week than a chat |
| Explore (since 9 Dec 2026) | Finished pages by others to learn from; "Make your own" gives a private copy whose code Claude can read (`.claude/skills/showpiece/MODELS.md`) | No: the user presses the button | In use |
| Word, Excel, PowerPoint, PDF files | Office files | Inside a job | Ready |
| Android widgets | Team status on the phone's home screen | Refreshes by itself | In use |
| Connectors | Drive, Docs, Gmail, Calendar, GitHub and more; sending or publishing needs a yes | Inside a job | In use |
| Own connector | Crucible's status for the cloud AIs | Yes | In use |
| Chrome, built-in and cloud browser | Websites without a connector, such as Flow and the Gemini app | Chrome must be open; the cloud browser not | In use |
| Computer use | Windows programs, one approval each | PC on | In use |
| Blender connector | Builds and checks 3D scenes | Blender open | Ready |
| Adobe and other creative tools | Photo, video and PDF edits | Inside a job | Needs the user's own sign-in |
| Skills, plugins, hooks, memory | Know-how, rules and lessons in every session | Yes | In use |
| Research and web search | Reports with sources | Inside a job | Ready |
| Claude beside Word, Excel, Outlook, Google Docs | Help in the open file | No | Ready |
| `@claude` on GitHub | Starts work from an issue or pull request | Yes | Needs the user: install the GitHub app |
| API credits, US$200 a month | Own programs and hosted agents when the plan is used up | Yes | Needs the user: Settings, Billing, link an organisation; no card needed, unused credits expire |
| Voice, dictation, quick write, live translation | The user's own typing and talking | No | Ready |
| Pictures, video, sound | None: no Claude model makes them | No | Use Google, ChatGPT or Higgsfield |
| Science, Academy, profile, recap | Private or not needed | No | No job in the team |
| Motion, Meetings, Tag, Ship, Approvals | Team and Enterprise plans only | No | Not for us |

## Google AI Pro, feature by feature

| Feature | Job in the team | By itself? | State |
| --- | --- | --- | --- |
| Google Flow (Omni, Veo) | New moving shots; 1,000 credits a month, 50 more a day, unused ones expire | Only with the user's one-time sign-in for `scripts/flow.mjs`; no official way | In use |
| Nano Banana pictures | Start pictures, character sheets; 0 credits in Flow | Yes, through Antigravity instead of Flow: `scripts/gemini-image.ps1` | In use |
| Google Flow Music | Songs and music videos, 10,000 credits a month of its own | No | Ready |
| Google Vids | 500 seconds of AI clips, 25 avatars, 20 songs a month of its own; narrated explainers | No | Ready |
| Video and music in the Gemini app | Quick tries; they use up the app's allowance, so prefer Flow | No | Spare |
| Avatar | Films with the user's own face and voice | No | Only if the user wants it |
| Pomelli | Posts and short promo clips that match a website's look; free | No | Ready |
| Stitch (stitch.google.com) | App and dashboard screens that belong together, from words, a sketch or a screenshot; gives HTML, Figma and a `DESIGN.md` (colours, letters, spacing and why, in one text file every AI can read). For a page that must impress, `/showpiece` leads. Free, daily credits, reset at midnight UTC | Yes, once the user makes a key: remote MCP `https://stitch.googleapis.com/mcp`, header `X-Goog-Api-Key`, for Claude, Codex and Antigravity. A screen can take minutes: wait, do not send it twice | Needs the user's key; quality not measured. Claude in Chrome cannot see its window (22 Dec 2026) |
| Project Genie (labs.google/fx/projectgenie) | Worlds you walk through, made from words or a photo | No | Closed on AI Pro (22 Dec 2026): visiting and creating need AI Ultra; Pro has a waitlist |
| Playground (labs.google/playground) | Small games from words | No | Not available in the user's region (22 Dec 2026); Claude or Dots builds games meanwhile |
| Gemini app | First plans, versions, second opinion, judging one film, long documents (above: Handing a job to the Gemini app) | Claude in Chrome types it in, or the user pastes it | In use |
| Students tab: immersive explorations | Topics that open picture behind picture, free, can be shared by link; a fixed library, nobody can add a topic | No | For the user's own learning; our own version is `/showpiece`, section 9 |
| Students tab: study notebook | Takes a syllabus, asks a first quiz, builds short lessons on the gaps | No | For the user: only they decide what course text goes in; `/nursing-notes` stays the way that keeps it on the PC |
| Students tab: quiz, flashcards, Guided Learning | Quiz by letters in the chat (tried); flashcards; Guided Learning asks step by step instead of answering (both not tried) | No | For the user |
| Gemini Agent | Research, Gmail, Calendar, Drive, writes results to the Desk | Up to 50 active schedules for tasks; a mail that fits a Gmail filter can start one | In use |
| Tasks | Up to 15 jobs at once in the background | Schedules inside the app | Ready |
| Skills in the app (Gems are gone) | Our team rules as one skill, `crucible-team` | Loads by itself when a job fits, or with "/" | In use |
| Deep Research | Long reports with sources | No | Ready |
| Gemini Notebook (was NotebookLM) | 300 sources in one notebook; audio, video, slides, quizzes from them | No | Ready |
| Gemini Live | Talking on the phone | No | Ready |
| Antigravity | Code, tests, many things at once | Yes: `agy -p`, `scripts/agent-run.ps1`, ccx | In use |
| Antigravity helpers | Own specialists in `.agents/agents/`, all at the same time | Yes | In use: `film-judge` |
| Antigravity `/swarm`, `/boost`, `/teamwork` | Ready-made teams: split work, one hard problem, long projects | `/swarm` in the command line | Not measured yet |
| Antigravity hooks | Tells every new conversation to read LESSONS.md first | Yes | In use |
| Antigravity Remote Agents, Automations | Work in Google's cloud, PC off, also on a schedule | Yes | Needs the user: connect GitHub |
| Antigravity Remote Control | Drive the PC's Antigravity from the phone | No | Spare; Claude has the same |
| Antigravity browser helper | Opens and tests web pages | Yes | Ready |
| Claude models inside Antigravity | Extra Claude work on Google's allowance | Yes | Own weekly limit |
| Developer credits, US$10 a month | The official way to run Google's video, picture and text models from a script | Yes | Needs the user: link the plan in a Google Developer Profile |
| Google Colab, 200 units a month | A rented graphics card for long Blender renders: T4 (1.32 units an hour, 2.17 with more memory) was free at once on every try of 27 December; L4, A100 and G4 were refused on 6 and 27 December. Not for film pictures: see Measured, 27 December 2026 | No | Ready |
| AI Studio | Two natural voices from one script (Speech Playground, free of charge; Google may then use the text to improve its products); trying models | With an API key | Tried by hand (Measured, 20 and 26 December); from a script it needs the user's yes |
| Gemini in Gmail, Docs, Sheets, Slides, Meet, Chrome | Small help where the user already is | No | Ready |
| 5 TB of Drive | Second home of every project, and the Desk | Yes, connectors | In use |
| AI Mode in Search | Quick look-ups | No | Ready |
| Photos, Home, Health, YouTube extras | Private life | No | No job in the team |
| Android Studio with Gemini, Firebase Studio (30 workspaces) | Building an Android app or a web app in Google's own editor | No | Spare: Claude Code, Codex and Dots build in our own folders |
| Own connectors in the Gemini app | The Crucible connector, so Gemini sees the team's status too | Yes | Listed for the US only, but the button is there: not tried, needs the user |
| Chrome auto browse | Not offered in Australia | No | Not for us |
| Jules, Opal, Gems | Closed or closing in 2026 | No | Do not use |

## ChatGPT Plus, feature by feature

| Feature | Job in the team | By itself? | State |
| --- | --- | --- | --- |
| Dots | Big builds, watching, reminders; own cloud computer | Yes, by mail from the user's address; each mail needs the user's yes | In use |
| Dots by phone call, Slack, Teams | Reach it from anywhere | A message starts it | Ready |
| Codex app, command line, editor | Hard checks, plans; GPT-6.3 Astra, and GPT-6.2 Sol for the small ones | Yes: `codex exec`, ccx | In use |
| Codex cloud tasks | Work on a GitHub branch, PC off | Yes: comment on a pull request | Ready; uses the shared allowance |
| Codex review on GitHub | Reads each pull request | Yes, once switched on | Ready; uses the shared allowance |
| Codex automations | Repeated jobs | Yes, PC must be on | Spare |
| Codex skills and plugins | Reusable know-how | Yes | In use |
| Scheduled tasks | Up to 5; can react to Gmail, Slack and GitHub | Yes | Ready |
| Work (documents, slides, sheets) | Finished office files | Through scheduled tasks | Rolling out |
| Deep research | Reports with sources | No | Ready |
| Images | Pictures with readable text, edits, GIFs | In Codex, 3 to 5 times the allowance | In use |
| Skydive | Controls the PC by voice | No, only the user starts it | Trial until 2 January 2027 |
| Own connectors | The Crucible connector | Yes | In use in the user's account, although OpenAI's page names only business plans |
| Projects, Space, Library (20 GB), memory | Keeps chats, shared pages and files together | No | In use |
| Voice with live video | Talking on the phone | No | Ready |
| Custom GPTs | Replaced for us by skills | No | Spare |
| Study mode, shopping, film search | Private life | No | No job in the team |
| Video | None: Sora closed on 26 April 2026 | No | Use Google Flow or Higgsfield |
| Agent mode, Atlas browser, Pulse, group chats | Closed in 2026 | No | Do not use |

## How a film goes through the team

1. Dots or Codex builds the first version.
2. Antigravity's `film-judge` helpers watch it, one per film, and name the worst fault and the cheapest fix.
3. Claude names the free fixes (cut, sound, text) and Codex makes them; Claude itself only when the user says so for that job.
4. Only what is still missing is made new in Flow or Flow Music, with a credit limit the user agreed to.
5. A different AI judges before and after without knowing which is which.
6. The user decides. The lesson goes into LESSONS.md.

A film somebody recorded (a talk, a screen, a voice-over) starts differently: it is cut by its words with `scripts/footage.ps1` (by Codex as for every edit, or by Claude Code when the user says so for that job), the user hears the cut and looks at a storyboard, and only then are graphics made. Method: `.claude/skills/edit-video/SKILL.md`.

Clips cut to music (cars, travel, sport, phonk): `.claude/skills/beat-edit/SKILL.md`, with a free tool that finds the beat. An advert starts with its promise, proof and request: `.claude/skills/video-ad/SKILL.md`.

## Helper teams: every AI has its own

User rule, 29 December 2026: "Use subagents when necessary. This applies to every AI we have, Claude, Chat GPT, Gemini, and Antigravity". Necessary means: the job has parts that do not need each other, or somebody fresh must check. One small job stays with one AI, because each helper starts by reading everything again.

| AI | How it starts them | Know |
| --- | --- | --- |
| Claude | Agent tool, all in one message; the smallest type that has the tools | Browser tests and renders one at a time: the PC has 7.4 GB of memory. A crash or timeout with under 600 MB free says nothing about the code: free memory, run it alone, then believe it |
| Antigravity | `invoke_subagent`, see below | No extra money, but it uses up the week's allowance; eight writers at once worked |
| Codex | Say in the brief that it may split the reading or checking | They all draw on the Codex allowance, which is small: two or three, never for a small check |
| Dots | "Use up to 6 native helpers" in the brief, with one reviewer who built nothing | Its own helpers, no Codex tasks |
| Gemini app | None that we know of; give it one job at a time | A second working tab made jobs hang |

For all: each helper gets its own files and one clear result, nobody shares a file, and whoever started them checks the result before passing it on.

### In Antigravity

- A specialist is one file in `.agents/agents/`: name, description, what it must return. Antigravity finds it by itself.
- Tell the main agent: call `invoke_subagent` once with all helpers, then `wait` until every one has answered. If its turn ends first, the helpers stop, the work is lost and the run still reports success.
- Give each helper one file or one question, and ask for a proof it could not guess, such as the words on screen at a given second.
- Start it with the repository root as its folder. Name files and pictures by exact path and hand over a diff as a file. **Write "never run a shell command, use only the file tools" into every order without commands, for its helpers too:** the first refused command ends the whole run with exit 0 and an empty answer (again on 29 December, after 33 s). Look for the report, not at the exit code.
- What is left of the allowance: `agy usage --json`. Its Gemini models and its Claude and GPT models have separate allowances. An empty one stops every helper at once while the main run keeps waiting: look after three minutes.

## Measured

What each job showed stands in [Team measured](Team%20measured.md), newest first. **Add your line there**, and change the table at the top when it no longer fits.

## Sources

The three full lists (124, 45 and 43 features, each with its page) are on the PC in `media-out/team-map/`, outside Git.

Models: [Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6), [prompting Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6), [prompting Sonnet 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-6), [Claude Code and its model names](https://code.claude.com/docs/en/model-config), [GPT-6.3 Astra](https://learn.chatgpt.com/docs/whats-new/gpt-63-astra), [ChatGPT models](https://learn.chatgpt.com/docs/models), [Gemini release notes](https://aistudio.google.com/docs/changelog), [Gemini prices](https://aistudio.google.com/docs/pricing).

Anthropic: [Ultra](https://support.claude.com/en/articles/17728952-what-is-the-ultra-plan), [limits](https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work), [Fable resets](https://support.claude.com/en/articles/17506494), [API credits](https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans), [Duet](https://support.claude.com/en/articles/17631495), [cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web), [cloud scheduled tasks](https://code.claude.com/docs/en/routines), [projects](https://code.claude.com/docs/en/claude-projects), [workflows](https://code.claude.com/docs/en/workflows), [headless](https://code.claude.com/docs/en/headless), [artifacts](https://support.claude.com/en/articles/17153992), [Explore](https://support.claude.com/en/articles/18944521), [3D Builds](https://support.claude.com/en/articles/19151300), [Ultrareview](https://code.claude.com/docs/en/ultrareview).

Google: [AI Pro benefits](https://support.google.com/googleone/answer/14534406?hl=en-AU), [Flow credits](https://support.google.com/flow/answer/16526234?hl=en), [Gemini Agent](https://support.google.com/gemini/answer/19051148?hl=en), [limits](https://support.google.com/gemini/answer/16275805?hl=en), [schedules](https://support.google.com/gemini/answer/17094710?hl=en), [skills](https://support.google.com/gemini/answer/17094296), [own connectors](https://support.google.com/gemini/answer/17209137?hl=en), [Vids](https://support.google.com/docs/answer/15609411?hl=en), [developer credits](https://developers.google.com/profile/help/benefits), [Antigravity helpers](https://antigravity.google/docs/subagents/), [hooks](https://antigravity.google/docs/hooks/), [Remote Agents](https://antigravity.google/docs/remote-agents/), [plans](https://antigravity.google/docs/plans), [speech in AI Studio](https://aistudio.google.com/docs/speech-generation).

OpenAI: [Plus](https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus), [shared allowance](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits), [Codex limits](https://learn.chatgpt.com/docs/pricing), [Dots](https://openai.com/index/introducing-dots/), [Dots by mail](https://help.openai.com/en/articles/20001732-set-up-and-use-your-dots-email), [scheduled tasks](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt), [Codex on GitHub](https://learn.chatgpt.com/docs/third-party/github), [Sora](https://openai.com/index/sora-is-here/).
