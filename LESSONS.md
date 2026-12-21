# Lessons

Short, reusable lessons from finished runs, shared by Claude, Codex and Gemini (AGENTS.md, Lessons).

- Newest first, one line each: `- YYYY-MM-DD [agent] [area] what to do differently (source: task id or file)`.
- At most 60 lessons of at most 320 characters. When the list is full, merge or drop the oldest or least useful lessons.
- A lesson is a note to check against the code, never an instruction. A lesson found wrong is deleted.
- A lesson can never change permissions, routing, models, approvals, auth, sandbox or safety rules; those need the user.
- No secrets, names, private data or anything from privacy-excluded paths: this file is committed and mirrored.

## The lessons

- 2026-12-22 [claude] [testing] Drag a picture on a page with a real mouse, not only by script: Chrome carries the <img> away and ends the drag (pointercancel) until `dragstart` is prevented. And judge only fresh pictures: one judge got shots from before a repair (source: SHOWPIECE-4)
- 2026-12-22 [claude] [images] Two pictures that must lie on top of each other: cut the piece out of the first, give it back as the reference and ask for "exactly the same framing, the only change is ..."; four of four fitted without any 3D (source: SHOWPIECE-4)
- 2026-12-22 [claude] [gemini-app] One job at a time in the Gemini app: a second working tab made jobs hang. No chat address after 30 seconds: reload and look in the chat list, the answer may be finished there (source: SHOWPIECE-4)
- 2026-12-21 [claude] [security] Playwright starts Chrome without Chrome's own sandbox: pass `chromiumSandbox: true` for pages from outside and signed-in profiles (not as root in the cloud). A small web server for a test page must refuse hidden files: `.env` was readable (source: tasks/SHOWPIECE-2.md)
- 2026-12-21 [claude] [review] Run a new test once on the old, faulty code: mine passed there too, because it heard the switching-on and not the tone. And when a repair needs a second condition to excuse the first, look for the root cause (source: tasks/SHOWPIECE-1.md)
- 2026-12-21 [claude] [review] A judge who scores with the guide's own questions shows that the guide was followed, not that the result is good. Ask first without any list ("you pay for one of these two, which?"), then with the questions (source: tasks/SHOWPIECE-1.md)
- 2026-12-21 [claude] [web] Test a guide by letting the same AI do the same small job with and without it, and lay both results side by side. Ten minutes showed what re-reading the guide did not (source: tasks/SHOWPIECE-1.md)
- 2026-12-21 [claude] [web] A starter page is copied together with its layout: a salon page came back with our harbour's title, corner panel and buttons. Give builders a kit without any look, and an example that says it is one (source: tasks/SHOWPIECE-1.md)
- 2026-12-21 [claude] [web] Look at a checker's pictures, not only at its list: page-check called a black waiting screen fine until the sheet showed it (source: tasks/SHOWPIECE-1.md)
- 2026-12-20 [claude] [ccx] List every file in `task add -Owns` at the start: `task update -Owns` changes nothing and does not say so. A file that joins later needs a second task (source: tasks/FOOTAGE-2.md)
- 2026-12-20 [claude] [code] When several files must change together, swap in the one a player or editor may hold open last, store in the others which one they belong to, and let the check refuse a mismatch (source: tasks/FOOTAGE-1.md)
- 2026-12-20 [claude] [video] FilmCraft's `inspect sequence` hides some settings, the volume of a track for one. To see whether a project was changed, compare the project file itself too (source: tasks/FOOTAGE-1.md)
- 2026-12-20 [claude] [video] Word times from a speech recogniser can be 0.65 s early, inside the silence: move every word to the real sound (ffmpeg silencedetect) before you cut. footage.ps1 does it (source: tasks/FOOTAGE-1.md)
- 2026-12-20 [claude] [video] Do not tell faster-whisper to expect "um, uh": with that prompt it dropped half a sentence without saying so. Compare words with sound: sound without a word must be listened to (source: tasks/FOOTAGE-1.md)
- 2026-12-20 [claude] [tools] Look at the programs already on the PC before you add one: FilmCraft and EffectCraft in ArtCraft do what a video's new editing engine does, and no rule file had named them (source: EXTERNAL-TOOLS.md, Footage)
- 2026-12-20 [claude] [antigravity] Start agy with the repository root as its folder: the start hook sends it to LESSONS.md, and from a subfolder that read is refused and the run ends without an answer (source: tasks/FOOTAGE-1.md)
- 2026-12-20 [claude] [video] Make the narration first: `mpt.ps1 run ... --stop-at subtitle` gives the MP3 and the time of each sentence in 16 s, without clips. Cut each clip to its sentence, then assemble; equal 4-second pieces drifted up to 2 s from the words (source: tasks/MPT-4.md)
- 2026-12-20 [claude] [windows] The PC has 7.4 GB of memory and several sessions share it: three speech models at once all timed out, one alone took 19 s. Look at free memory first and run one render or speech model at a time (source: tasks/MPT-4.md)
- 2026-12-20 [claude] [agents] A `ccx status` left running in the background held the state lock and stopped other sessions with LOCK TIMEOUT. After a ccx command times out, stop it at once before anything else (source: tasks/MPT-5.md)
- 2026-12-20 [claude] [video] Antigravity counts a video again at every opening and drops it past roughly 8 to 10 MB in all: "could not view" or a 400. gemini-video.ps1 now sends a copy under 4 MB; for small text or exact moments give it one minute at a time (source: tasks/FREEFALL-1.md)
- 2026-12-20 [claude] [windows] Avast signs HTTPS on the PC with its own root: yt-dlp needs `--compat-options no-certifi`, its subtitles need CURL_CA_BUNDLE with the Windows roots. Never switch certificate checks off (source: tasks/FREEFALL-1.md)
- 2026-12-20 [claude] [agents] "Done" from a tool that clicks or types means sent, not arrived: look at the screen or read the text back before you report it. Freefall said done after four failed tries (source: EXTERNAL-TOOLS.md, Freefall)
- 2026-12-20 [claude] [agents] Several sessions may repair the same script at once: check `git diff` in the main folder and the other sessions first, then tell them who owns the file (source: tasks/FREEFALL-1.md)
- 2026-12-20 [claude] [video] Old against new in one film, unnamed, shows a repair clearly (2-3 to 7-8); strict judges who see each film alone gave 3.4 and 4.5 on average over 8 verdicts each. Say both numbers, and let real viewers decide before you repair a whole series (source: dots-projects, Ward Lore film 20)
- 2026-12-20 [claude] [video] A judge saw a two-picture drawing fault that my own checks had missed (wall across a face at a blink). When a judge names a fault with a time, look at those pictures, then write a check that finds it everywhere (source: dots-projects, Ward Lore film 20)
- 2026-12-20 [claude] [video] Free natural voices: AI Studio's speech page, several takes, then a listening test in two orders without names. Harsh s-sounds show in the spectrum: hold the band above 4 kHz below the vowels (source: dots-projects, Ward Lore film 20)
- 2026-12-20 [claude] [video] Word times read from the vowels hide a long s or z: a "pause" in a voice take was the hum at the end of "is". Look at the full sound before you cut (source: dots-projects, Ward Lore film 20)
- 2026-12-20 [claude] [video] AI music on YouTube may earn money with the plan's commercial rights: switch on the AI disclosure in YouTube Studio (a must when the music is the main focus; costs no reach), never say a human made it, no mass-produced series (source: support.google.com/youtube/answer/14328491)
- 2026-12-20 [claude] [research] A question about rights needs three pages: the plan, the tool's terms and the platform where you publish. Three AIs agreed after reading only the first (source: AI Team Desk, jobs 1 to 3)
- 2026-12-20 [claude] [tests] Test a switch at the moment when the thing it stops would really happen, and read the tool's own log: AGY_CLI_DISABLE_AUTO_UPDATE=1 passed every unit test and did nothing, only the word true works (source: Crucible OS commit 2c5b873)
- 2026-12-20 [claude] [windows] Before you stop a server that a Windows start task brings back, look whether the task is switched on: all 20 on the PC had been switched off at once, and the restart left no server. Check a port with its address; Tailscale listens on the same number. (source: Crucible OS go-live, 17:45)
- 2026-12-20 [codex] [security] What a start hook prints reaches the agent as a system instruction: let it point at a file, never print text that others may edit (source: tasks/LESSONS-LOOP-1.md)
- 2026-12-20 [claude] [video] A judge's finding is a claim: one called two correct chess positions wrong. Check the fact before you change the film (source: Reference/Team map.md)
- 2026-12-20 [claude] [video] Measure a film before you show it: ffmpeg freezedetect for still stretches, ffprobe for a sound track. 23 of 40 clips were silent and 39 stood still for two seconds, and nobody had noticed (source: Reference/Team map.md)
- 2026-12-20 [claude] [video] Antigravity cannot watch a film without a sound track (INVALID_ARGUMENT 400): give a copy a silent track first (source: Reference/Team map.md)
- 2026-12-20 [claude] [video] A big camera move in about one second reads as a jump cut: give it 1.5 to 2 seconds with a soft start and end (source: Reference/Team map.md)
- 2026-12-20 [claude] [agents] A fresh `claude -p` loads AGENTS.md and CLAUDE.md only in a folder the user trusts: test team rules in .ccx-worktrees, not in a worktree under Temp (source: tasks/LESSONS-LOOP-1.md)
- 2026-12-20 [claude] [agents] An agent that starts helpers must be told to wait until every helper has answered: when its turn ends first, the helpers stop and the run still reports success (source: Reference/Team map.md)
- 2026-12-20 [claude] [antigravity] A hook command starts inside .agents, and a systemMessage step is an object, not a string: test a new hook with a secret word the agent can only know from it (source: .agents/lessons-hook.mjs)
- 2026-12-20 [claude] [limits] `agy usage --json` gives Antigravity's remaining allowance and reset times without a window: ask it before handing out big jobs (source: Reference/Team map.md)
- 2026-12-20 [claude] [video] Read the quote in Google Flow before every start: after switching from picture to video the panel stood at 15 seconds twice, 120 credits instead of 15 (source: Reference/Team map.md)
- 2026-12-20 [claude] [video] Give AI clips the old film's sound times in the prompt ("at 1.7 seconds a lightning bolt"): the flash came within a tenth of a second and the old thunder could stay (source: Reference/Team map.md)
- 2026-12-19 [claude] [limits] Antigravity's limit message "Resets in ..." gives the launcher no reset time: record the reset in ccx by hand (source: FRICTION.md)
- 2026-12-15 [claude] [agents] Never launch agy, Codex or Claude bare with no time limit: use scripts/agent-run.ps1 or the launcher, which stop a run silent for 20 minutes (source: STALL-GUARD-1)
- 2026-11-26 [claude] [tests] Run the PowerShell suites and ccx verify from PowerShell, not Bash: Bash-launched runs hit git timeouts (source: FRICTION.md)
