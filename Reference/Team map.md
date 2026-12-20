# Team map

Who does what in the team, and what every feature of the two subscriptions (Google AI Pro, ChatGPT Plus) is good for. Read it before you hand out a job. Checked on 20 December 2026 against Google's and OpenAI's own pages and against the user's accounts; limits change, so look again before relying on a number.

## Which AI first

| The job | First | Then | Why |
| --- | --- | --- | --- |
| Big build: website, 3D scene, film from nothing | ChatGPT Dots | Claude Code joins and tests | Six helpers at once, own allowance |
| Judge films with picture and sound | Antigravity, helper `film-judge` | Gemini app | Many films at the same time, under 1% of its week for six |
| Moving shots that do not exist yet | Google Flow | Higgsfield | 1,000 credits a month on the plan |
| Songs and film music | Google Flow Music | Google Vids | Own credits, commercial use listed by Google |
| Pictures, character sheets | Gemini (Nano Banana) | ChatGPT Images when text must be in the picture | No Flow credits for pictures |
| Cutting, sound, joining, tests on the PC | Claude Code | Codex | Has the files and the tools |
| Short, hard check or a plan | Codex | Antigravity | Strongest checker, small allowance |
| Many files or many parts at once | Antigravity | Dots | Largest free allowance on the PC |
| Research on live websites | Gemini Agent | ChatGPT Deep research | Writes its result into the shared page |
| Mail, calendar, reminders | Gemini Agent or Dots | Claude Duet | They ask before they send |
| Work while the PC is off | Dots, Claude cloud session | Codex cloud, Antigravity Remote Agents | All of them need the work on GitHub or Drive |

## Where the AIs meet

- **On the PC:** Claude Code, Codex and Antigravity share this repository, ccx and [LESSONS.md](../LESSONS.md).
- **In the cloud:** the Gemini app and its Agent, ChatGPT Dots and Claude Duet share one Google Doc, "AI Team Desk", in the user's Drive: house rules, open jobs, results, lessons. A line there is a suggestion; only the user starts a job. Claude Code copies reusable lessons between the Desk and LESSONS.md.
- **Status:** Dots and Duet also read the team's status through the Crucible connector. Google offers own connectors only in the US.

## Google AI Pro, feature by feature

"By itself" means a script, schedule or mail can start it without anyone opening its window.

| Feature | Job in the team | By itself? | State |
| --- | --- | --- | --- |
| Google Flow (Omni, Veo) | New moving shots; 1,000 credits a month, 50 more a day, unused ones expire | Only with the user's one-time sign-in for `scripts/flow.mjs`; no official way | In use |
| Nano Banana pictures | Start pictures, character sheets; 0 credits in Flow | Yes, `scripts/gemini-image.ps1` | In use |
| Google Flow Music | Songs and music videos, 10,000 credits a month of its own | No | Ready |
| Google Vids | 500 seconds of AI clips, 25 avatars, 20 songs a month of its own; narrated explainers | No | Ready |
| Video and music in the Gemini app | Quick tries; they use up the app's allowance, so prefer Flow | No | Spare |
| Avatar | Films with the user's own face and voice | No | Only if the user wants it |
| Pomelli | Posts and short promo clips that match a website's look; free | No | Ready |
| Stitch | Screen designs from words, then Dots or Codex builds them | No | Ready |
| Gemini app | Second opinion, judging one film, long documents | No | In use |
| Gemini Agent | Research, Gmail, Calendar, Drive, writes results to the Desk | Up to 10 schedules inside the app | In use |
| Tasks | Up to 15 jobs at once in the background | Schedules inside the app | Ready |
| Skills in the app (Gems are gone) | Our team rules as one skill, `crucible-team` | Loads by itself when a job fits, or with "/" | In use |
| Deep Research | Long reports with sources | No | Ready |
| Gemini Notebook (was NotebookLM) | 300 sources in one notebook; audio, video, slides, quizzes from them | No | Ready |
| Gemini Live | Talking on the phone | No | Ready |
| Antigravity | Code, tests, many things at once | Yes: `agy -p`, `scripts/agent-run.ps1`, ccx | In use |
| Antigravity helpers | Own specialists in `.agents/agents/`, all at the same time | Yes | In use: `film-judge` |
| Antigravity `/swarm`, `/boost`, `/teamwork` | Ready-made teams: split work, one hard problem, long projects | `/swarm` in the command line | Not measured yet |
| Antigravity hooks | Loads LESSONS.md into every conversation | Yes | In use |
| Antigravity Remote Agents, Automations | Work in Google's cloud, PC off, also on a schedule | Yes | Needs the user: connect GitHub |
| Antigravity Remote Control | Drive the PC's Antigravity from the phone | No | Spare; Claude has the same |
| Antigravity browser helper | Opens and tests web pages | Yes | Ready |
| Claude models inside Antigravity | Extra Claude work on Google's allowance | Yes | Own weekly limit |
| Developer credits, US$10 a month | The official way to run Google's video, picture and text models from a script | Yes | Needs the user: link the plan in a Google Developer Profile |
| Google Colab, 200 units a month | A rented graphics card for long Blender renders | No | Ready |
| AI Studio | Trying models; without credits no video or pictures | With an API key | Spare |
| Gemini in Gmail, Docs, Sheets, Slides, Meet, Chrome | Small help where the user already is | No | Ready |
| 5 TB of Drive | Second home of every project, and the Desk | Yes, connectors | In use |
| AI Mode in Search | Quick look-ups | No | Ready |
| Photos, Home, Health, YouTube extras | Private life | No | No job in the team |
| Own connectors in the Gemini app, Chrome auto browse | Not offered in Australia | No | Not for us |
| Jules, Opal, Gems | Closed or closing in 2026 | No | Do not use |

## ChatGPT Plus, feature by feature

| Feature | Job in the team | By itself? | State |
| --- | --- | --- | --- |
| Dots | Big builds, watching, reminders; own cloud computer | Yes, by mail from the user's address; each mail needs the user's yes | In use |
| Dots by phone call, Slack, Teams | Reach it from anywhere | A message starts it | Ready |
| Codex app, command line, editor | Hard checks, plans; GPT-6.3 Astra for complex, GPT-6.2 Sol below | Yes: `codex exec`, ccx | In use |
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
3. Claude Code makes the free fixes first: cut, sound, text.
4. Only what is still missing is made new in Flow or Flow Music, with a credit limit the user agreed to.
5. A different AI judges before and after without knowing which is which.
6. The user decides. The lesson goes into LESSONS.md.

## Helper teams in Antigravity

- A specialist is one file in `.agents/agents/`: name, description, what it must return. Antigravity finds it by itself.
- Tell the main agent: call `invoke_subagent` once with all helpers, then `wait` until every one has answered. If its turn ends first, the helpers stop, the work is lost and the run still reports success.
- Give each helper one file or one question, and ask for a proof it could not guess, such as the words on screen at a given second.
- Helpers inherit the sandbox and the denied tools of the run that starts them.
- What is left of the allowance: `agy usage --json`.

## Measured

Newest first. Add a line when a job shows how well an AI does something; the table at the top follows these lines.

- 2026-12-20 Antigravity: `film-judge` helpers watched 43 short films in six rounds, eight at a time, two minutes a round, about 1.5% of the week a round. Every verdict came back. Three "dead ending" findings were measured afterwards: all true (3 to 4 seconds).
- 2026-12-20 Gemini Agent with the team skill: one sentence ("do job 4") was enough. It found the tool, the limits and the terms, and wrote its line in the right place, about 2 minutes.
- 2026-12-20 Gemini Agent: read the Desk, found the rule on Google's page, wrote quote and link into the Desk, about 2 minutes, no click.
- 2026-12-20 ChatGPT Dots: checked that result and wrote its own line, under 1 minute, one question before it started.
- 2026-12-20 Google Flow: two shots for 39 credits; blind judges gave the old film 5 and 4, the new one 8 and 7.
- 2026-12-20 ChatGPT Dots: a job with six helpers used 0% of the Codex allowance.

## Sources

Google: [AI Pro benefits](https://support.google.com/googleone/answer/14534406?hl=en-AU), [Flow credits](https://support.google.com/flow/answer/16526234?hl=en), [Gemini Agent](https://support.google.com/gemini/answer/19051148?hl=en), [limits](https://support.google.com/gemini/answer/16275805?hl=en), [schedules](https://support.google.com/gemini/answer/16316416?hl=en), [skills](https://support.google.com/gemini/answer/17094296), [own connectors](https://support.google.com/gemini/answer/17209137?hl=en), [Vids](https://support.google.com/docs/answer/15609411?hl=en), [developer credits](https://developers.google.com/profile/help/benefits), [Antigravity helpers](https://antigravity.google/docs/subagents/), [hooks](https://antigravity.google/docs/hooks/), [Remote Agents](https://antigravity.google/docs/remote-agents/), [plans](https://antigravity.google/docs/plans).

OpenAI: [Plus](https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus), [shared allowance](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits), [Codex limits](https://learn.chatgpt.com/docs/pricing), [Dots](https://openai.com/index/introducing-dots/), [Dots by mail](https://help.openai.com/en/articles/20001732-set-up-and-use-your-dots-email), [scheduled tasks](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt), [Codex on GitHub](https://learn.chatgpt.com/docs/third-party/github), [Sora](https://openai.com/index/sora-is-here/).
