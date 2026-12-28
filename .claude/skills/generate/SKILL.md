---
name: generate
description: Generate images (and, when the user asks for it by name, short videos) with pay-as-you-go model providers (kie.ai, fal.ai, WaveSpeed) instead of a Higgsfield-style subscription. Routes to the cheapest provider that has a key, quotes the cost first, enforces a budget, saves files and prompts locally, and builds a gallery. Use for /generate, "make N image ads/variants of ...", or comparing models; for video only when the user names it.
---

# /generate

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Generate
- Type: image
- Makes: Images and short clips from pay-as-you-go models.
- Pick it when: You want many versions at once, to compare models, or your free Google pictures are used up.
- Not for: Video (veo, higgsfield), or pictures your Google plan already makes for nothing.
- Cost: Real money, quoted first. At most US$1.00 a run unless you approve more, a dearer stand-in provider and failed tries included.

1. Claude: Write a separate prompt for each version
2. Claude: Get the price without spending anything
3. You (approve): The price
4. Claude (money): Make them within that limit
5. You: Choose from the gallery

Pictures come free with the Google plan (`scripts\gemini-image.ps1`, see [veo](../veo/SKILL.md)). Use this page when the user names it, wants many versions at once, or that quota is used up; for video only when the user asks for it by name.

Run everything through the shared wrapper, from the repo root (Codex uses the same command):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate.ps1 list
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate.ps1 run <model> "<prompt>" [--aspect 16:9] [-n 3] [--budget 3] [--provider fal] [--dry-run]
# video models (seedance-2-fast, kling-2.6): add --duration <seconds> and optionally --image <public URL | local file> as the first frame
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate.ps1 run seedance-2-fast "<motion prompt>" --aspect 16:9 --duration 5 --image <url> --budget 2
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate.ps1 gallery
```

## Rules

1. **Spending is a paid action (L4 in AGENTS.md): get the user's approval first.** Run `--dry-run`, show the quote (it is printed also when it is above the budget and the program then refuses), and proceed only after the user approves that amount in chat (a budget the user already stated for this request counts). Never raise `--budget` above what they approved. With a ccx task: `ccx gate -Action paid-action -Target "<model> <n> <quote>"` only asks (exit 10); after the yes `ccx approve -Id <A-n> -Chat -Quote "<their words>"`, then the same gate again, and spend only on `APPROVED`.
2. `run` prints `quote: ... = $X` and refuses above `--budget` (default $1.00). **Give the approved amount as `--budget`, always:** when the cheapest provider fails, the next, dearer one is asked, but only inside the budget, and a failed try counts as spent. One provider only: `--provider`.
3. **Prompts are yours to write.** One distinct prompt per variant, each its own `run` with its share of the approved budget (`-n 3` repeats one prompt); it goes to a third-party provider exactly as written. Never put private data in a prompt (the lifting workbook or anything derived from it, secrets, personal files). For video, write a motion/camera prompt (with `--image`, describe what moves, not what is already in the frame). Reference images are not wired for image models; describe styles in words. Chain image to video: generate the still first (`run gpt-image-2 ...`), then pass its saved path or URL as `--image`. A local file works on fal only; kie and WaveSpeed need a public URL, so say so rather than uploading anywhere yourself.
4. **Comparing models:** call `run` once per model, splitting the approved budget. Report which provider served each.
5. **Missing key:** the script names the env var (`KIE_API_KEY`, `FAL_KEY`, `WAVESPEED_API_KEY`). Tell the user to set it in their environment or the repo-root `.env` (gitignored; also read from the main checkout when in a worktree). Never ask for, read, print or paste a key or the `.env` file.
6. **Outputs** land in `media-out/generations/` (gitignored, never commit) with `log.jsonl` recording prompt, model, provider and cost per file. After generating, run `gallery` and give the user the `index.html` path and file paths.
7. Costs marked `?` in `list` are estimates; say so when quoting them. Video quotes are per second times `--duration` and a clip is tens of cents to a few dollars, so always quote video first. Video takes minutes; the call blocks up to 15 minutes.
8. **Codex sandbox:** Codex's default sandbox may block network. `list`, `--dry-run` and `gallery` work offline; if a real `run` fails on network, Claude runs the generation and Codex works from the saved files.

## Add a model

Copy an entry in `models.json`, set the provider's model id from its docs, the per-image USD cost, and any fixed `extra` input fields. Routing picks it up automatically. For video set `"type": "video"`, per-second `cost_s`, the model's `dur_min`/`dur_max` or `dur_in`, and `aspects`; see the `_note` in `models.json` for the per-provider fields. Not wired: end frames, reference images/video/audio, video edit or extend.

## Check

`python -I .claude/skills/generate/test_generate.py` (offline: routing, budget guard, fallback, log, gallery). `scripts/test-external-tools.ps1` also covers the wrapper and docs symmetry.
