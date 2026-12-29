---
name: scroll-site
description: Build a scroll-driven website (the page plays a video as you scroll, e.g. a car that gets washed, a house that gets built) from a clip and a no-build canvas template. Use for "scroll website", "scroll to reveal", "interactive landing page from a video", or a client-style one-page site with a hero clip.
---

# /scroll-site

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Scroll site
- Type: site
- Makes: A page that plays a film as you scroll.
- Pick it when: One change tells the story: a car gets washed, a house gets built.
- Not for: A page people work with or touch (showpiece).
- Cost: Free with your own recording or a Blender render on your PC; a cloud render uses paid Colab units. AI clips cost credits, quoted first.

1. Claude: Plan three to five beats with a caption each
2. You (approve): Where the clips come from, with the quote and credit limit
3. Any AI (credits): Make the clips, Claude in Flow, Codex in Higgsfield
4. Codex: Turn the clips into frames light enough for a phone
5. Claude: Build the page
6. Claude: Check it on a computer, a phone and with less motion
7. Another AI: Judge the pictures without knowing who made them
8. You (approve): The film and the page. Making it public is a yes of its own

A scroll-scrubbed page is a frame sequence drawn to a `<canvas>` by scroll position. No framework, no build step, no dependency. Template: [template/index.html](template/index.html). Everything lies in one gitignored folder, below `<job>`: `media-out/higgsfield/<project>/`, or `media-out/veo/<project>/` for Flow.

## Pipeline

1. **Storyboard in Claude (free).** 3-5 beats, one caption each, one clip per beat or one clip for the whole page. Decide aspect for the device that matters: portrait 9:16 for phones, 16:9 for desktop. Both Android and iOS must work (user rule), so test a narrow viewport.
2. **Get the clip(s).** The user picks the way (HANDOFF.md, "Choosing a video generator"): own recording, [Blender](../blender/SKILL.md), [Flow](../veo/SKILL.md) or [Higgsfield](../higgsfield/SKILL.md). For AI clips: quote, credit cap and yes first (Higgsfield: a ccx `media-generate` task with `-CreditCap`; Flow: `--max-credits`), start and end picture as references, cheap draft, only the failed beat again. When the camera path must be exact, use the grey-box step in the [Higgsfield playbook](../higgsfield/playbook.md), 4b. No faces of real people without their agreement; no private data in prompts.
3. **Extract frames (local, free; a `media-edit` task when Codex does it).** In `<job>`, with the clip there (Codex uses the ffmpeg path its brief names, HANDOFF.md, Media task step 5). Pictures drawn by code go straight to `site/frames/f0001.webp` and on:

   ```powershell
   New-Item -ItemType Directory -Force site/frames | Out-Null
   ffmpeg -i clip.mp4 -vf "fps=12,scale=960:-2" -c:v libwebp -quality 70 site/frames/f%04d.webp
   ```

   Two budgets, both for a phone: download under about 8 MB, and **decoded memory** (frames x width x height x 4 bytes, because every frame stays resident as a bitmap) under about 150 MB. A 5 s clip at 12 fps is 60 frames, at 960x540 about 125 MB; 15 fps goes over. Over budget: lower fps, then width, before anything else. For a portrait clip swap to `scale=540:-2`.
4. **Wire the template (Claude, plain files).** Copy `template/index.html` to `site/index.html`; set `FRAMES` to the number of files, look at the other aspect too (the picture is cropped to fill the screen: a wide window shows only the middle third of a portrait clip), the caption texts and `data-at` values, and the `#track` height (taller = slower scrub). Serve statically (`python -m http.server` in `site/`); `fetch` needs http, not file://.
5. **Verify.** Run it in the browser pane: resize to a phone width, scroll to 0, 50 and 100 percent and check the canvas draws and the right caption shows; check the console is clean. `prefers-reduced-motion` users still get working scroll.
6. **Review.** The video-expert agent checks the clip against the brief. The page is judged by an AI that did not build it.

## Before you show it

A client will see this page, so it also gets the five lines, the check and the unnamed judgement of [showpiece](../showpiece/SKILL.md): `node scripts/page-check.mjs <job>/site`. Frames and clips are never committed, the page only after the user has approved the media; the user's yes to the page is not yet a yes to publish.

## Not included (ask before building)

Booking form, lead capture, SMS or email, a dashboard: those need a backend and third-party accounts. They are separate work with their own task and approval, never part of the template. Publishing or deploying the site needs the user's explicit request for that exact action.
