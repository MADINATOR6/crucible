---
crucible: brief
id: FOLK-8
owner: codex
type: creative
class: normal
risk: low
owns: [projects/bakunawa/FOLK-8-prompts.md]
checks: []
---
# FOLK-8 Image and Veo prompts for the vertical Bakunawa short

Write the prompts now. Claude pastes them into Google Flow (Nano Banana Pro for images, Veo for video) in the user's browser; you do not generate anything.

## Read first
- `projects/bakunawa/FOLK-7.md`: format, style, folklore rules, the 10 shots and narration. It wins over everything else.
- `projects/bakunawa/research.md`: creature, village and noise-making sections, for detail.
- `.claude/skills/veo/SKILL.md`: playbook (reference sheets first, keyframe per shot, timed beats, one camera move, keep clean spans).

## Write `projects/bakunawa/FOLK-8-prompts.md` with
1. **Style line**: one paragraph, reused word for word at the start of every prompt below.
2. **Reference images** (Nano Banana Pro, 9:16 unless said):
   - R1 Bakunawa sheet (16:9): the serpent in the paper-cut style, side view full body, head close-up front, head close-up side, fin-wing and looped tail details; plain dark backdrop, even backlight.
   - R2 Villager sheet (16:9): 5 silhouette figures holding a torch, a long pestle at a lusung, a hand drum, arms raised shouting, walking; one woman and one elder among them.
   - R3 Location plate: the empty village shore at night, stilt houses, outrigger boats, palms, sea; no moons, no people, no serpent.
3. **Keyframes K1-K10** (one per shot, 9:16): the opening frame of each shot, naming which references to attach (R1/R2/R3, and earlier keyframes when the scene continues). For shots that must land on a state (4: one moon left, 6: black sky, 8: moon back), also an end frame E4, E6, E8.
4. **Veo shot prompts V1-V10**: style line, then timed beats (`0-2s: ...`) for the shot's length in FOLK-7, one camera move, what stays still, and an "Avoid:" list (legs, claws, fangs, dragon scales, feathered wings, metal pots, text or letters, logos, photoreal or 3D-render look, extra moons, a second serpent). Say the frame is 9:16 and Veo's audio will be muted.
5. **Pass rule per shot**: the minimum clean span the edit needs (shot length minus 0.5 s, cut from anywhere in an 8 s clip), and the folklore checks that fail it.
6. **Fallback note per shot**: if Veo fails twice, how the shot could be animated in code from its keyframe (which layers move, how).

## Rules
- Never name a studio, artist or franchise. No real people.
- Keep each prompt under 1,200 characters (Flow's box); put long detail in the reference images, not the prompt.
- Stop with BLOCKED if FOLK-7.md is missing or contradicts research.md; say where.

## Done When
- [Codex] `FOLK-8-prompts.md` with sections 1-6 for all shots; report with an `Untested:` line (the prompts are untested until Flow runs them).
- [Claude] review against FOLK-7's folklore rules; task review; task done.
