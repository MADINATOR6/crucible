---
name: higgsfield
description: Generate images, video, audio and ads with the Higgsfield MCP (Kling, Seedance, GPT Image and more) using the user's Higgsfield credits. Use for /higgsfield, "make a video/ad/image with Higgsfield", animating a still, character sheets, upscaling, or comparing Higgsfield models.
---

# /higgsfield

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Higgsfield
- Type: video
- Makes: Ads, character films and other multi-shot video with Higgsfield models.
- Pick it when: You need the same character or product in many shots, an ad, or a model or effect only Higgsfield has.
- Not for: Single images or video on your Google plan (veo), which cost nothing extra.
- Cost: Higgsfield credits. You approve the model and a credit limit first.

1. You: Choose the models, shape, length and quality once
2. Claude: Offer four story ideas and write the brief
3. You: Pick the story
4. You (approve): The model, its quote and the credit limit
5. Codex (credits): Make the main image and reference sheets
6. Codex (credits): Draft cheaply and redo only the failed shots
7. Codex: Edit, with music and captions
8. Claude: Review the draft against the brief
9. You (approve): The draft, and the credits for the final
10. Codex (credits): Make the final, and upscale last of all
11. Claude: Check it and deliver

Server `higgsfield` is declared in `.mcp.json` (tools `mcp__higgsfield__*`). First use: approve the project server, then sign in once with `/mcp` -> higgsfield -> Authenticate (browser OAuth; no key is stored in the repo). Codex: `codex.cmd mcp login higgsfield`, or the `higgsfield` CLI (`@higgsfield/cli`, same account; its commands: [playbook.md](playbook.md)).

**Roles.** The user picks the generator for each project; this page is for Higgsfield. Codex makes and edits media in ccx media tasks (HANDOFF.md, Media task), through the `higgsfield` CLI. Claude is the producer and reviewer: intake, brief, quotes, the user's spend approval, review and delivery, using these MCP tools for quotes and read-only checks. Claude generates only when the user says so for that job.

## Rules

1. **Credits are a paid action (L4 in AGENTS.md).** Before any `generate_*`, `ai_influencer_generate`, `upscale_*`, `execute_preset`, `ads_studio_generate` or other call that spends credits: run `balance` and the free `estimate_image_cost`, `estimate_video_cost` or `estimate_audio_cost`, state model, count and cost, and get the user's approval in chat (a budget they already stated counts, but not for `ads_studio_generate`: quote it with `ads_studio_quote`, show the exact products, numbers and cost, get a yes to exactly that, and pass the cost as `expected_credits`). Pass the approved amount as the cap where the tool takes one. For a ccx media task, set the cap with `ccx task add -CreditCap <cap>` and record the approval with `ccx gate -Action paid-action -Target <ID>` (HANDOFF.md, Media task).
2. **Pick the model, do not guess.** `auto` is Higgsfield's own choice; `models_explore` (`list`, `search`, `get`) shows the others. Videos in several steps, recipes and effects: `get_preset_instructions` first. Browsing a preset never authorizes running it.
3. **Batch, then wait.** Independent variants go through `generate_image_batch` / `generate_video_batch`; poll with `jobs_wait` (timeout 15 s or less), then show once with `show_generation_by_ids`. Do not poll in a tight loop.
4. **Privacy.** Prompts and uploaded media go to Higgsfield and its model providers. Never upload or describe private data: the athlete's workbook or anything derived from it, nursing-a2 course material, secrets, personal files or faces of people who have not agreed. Upload only files the user named.
5. **Save locally.** Download finished media into gitignored `media-out/higgsfield/<project>/` with one ledger line per generation: `scripts/higgsfield.ps1 log -Project <p> [-Task <ID>] -Kind image|video|audio|upscale -Model .. -Credits .. -Job .. -File .. -Prompt ..`. `summary -Project <p> -Budget <n> [-Task <ID>] [-Next <quote>]` totals credits and exits 1 over budget, or when the next call would exceed it; run it before each new paid step. In a ccx task `-Task <ID>` belongs to every line, or the task's cap does not see it; run `summary` twice, with it against the task's cap and without it against the project's. Never commit media. Report file paths and job ids.
6. **No publishing.** `publish_project`, `publish_website`, `deploy_website`, `tiktok_*` publish calls, `participate_in_contest` and anything that posts publicly need an explicit user request for that exact action. Never triggered by a generation task.
7. **Failures.** On a credit, auth or rate error, report it and stop; do not retry with other models to burn credits. Auth errors: re-run `/mcp` authenticate.
8. **Codex access.** If Codex lacks the login, the network or an approval, or the next call would exceed the cap, the media task stops with a report. Claude does not take the generation over; it asks the user who should run it.

## Next

Read [playbook.md](playbook.md) (`scripts\higgsfield.ps1 show`) before any job with several shots, an advert or a returning character: sections 1 to 5 are the order of work, 8 is the rule for real places and products, 9 holds what was paid and learned. A single clip needs only the rules above and section 4.
