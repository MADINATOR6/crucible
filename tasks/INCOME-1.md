---
crucible: brief
id: INCOME-1
owner: gemini          # gemini | claude | codex | auto (ccx picks by type)
type: source-research      # implement, debug, docs, source-research, creative, ux-review, ...
class: complex       # routine (one agent, deterministic checks) | normal | complex
risk: low
owns: [handoffs/INCOME-1-report.md]            # files or folders this task may change, e.g. [Reference/My note.md]
checks: [sources]          # permitted checks from ccx/policy.json, e.g. sources
---
# INCOME-1 income options research

## Outcome
One report, `handoffs/INCOME-1-report.md`, for the user and Claude: a sourced comparison of four ways the user could earn a first online income within about 30 days, using what Crucible already has (Claude, Codex, Gemini, Higgsfield, Blender, the scroll-site template, local scripts) and near-zero fixed cost. The user picks one; Claude then turns the pick into build tasks.

This run is research only. No building, no accounts, no spending.

## Inputs
- **Source pack (built by Claude 2026-12-01):** `ext/income-1-sources/`. Each file gives the capture date, and each section gives its URL and whether it is the source's own page or a third party. Lines marked "Claude's note" are not quotes; never cite them as evidence.
  - `reel-transcript.md`: the reel, plus on-screen notes.
  - `tiktok-shop-eligibility.md`: live TikTok Shop markets, US and Philippines affiliate rules, unverified Australia launch claims, creator scoring.
  - `tiktok-ai-content-rules.md`: TikTok's own AI-labelling rules.
  - `australia-rules.md`: ABN and withholding, influencer ad disclosure.
  - `service-prices.md`: website prices for Australia, the US and the Philippines, and short product video prices.
  - `payments-and-marketplaces.md`: Upwork fees and Stripe card fees.
  - Known gaps: the ACCC's own wording, current Australian Stripe fees, how buyers in each market are actually reached, and any first-party TikTok statement on Australia. Mark these NEEDED rather than guessing.
  - Early finding to test, not assume: the market list does not include Australia, and the US affiliate rules require US residence. If the pack bears that out, candidate 1 is not available to the user today; say so plainly and rank it last or drop it.

  This is your only web evidence: your sandbox is offline, and the source checker verifies quotes against local files only. If the pack lacks a fact you need, write UNKNOWN, CHECKED and NEEDED; do not fill it from memory.
- **The reference that started this:** an Instagram reel by @oogwaybusiness (captured 2026-12-01, transcript in `ext/income-1-sources/reel-transcript.md`). It claims $20-30k a month in TikTok Shop affiliate commission from automated AI product videos, with Claude writing Python scripts (an "engine") so repeated runs use no model usage. The income figures are unverified marketing; the engine idea is sound and already a Crucible rule (AGENTS.md Routing: deterministic work goes to the tool).
- **What was tried before (read-only):** `archive/finance-shorts/README.md`, `archive/instagram/README.md`, `archive/social-studio/README.md`. Say for each candidate how it differs from these, and what their README says (if anything) about why they stopped.
- **What Crucible can do today (read-only):** `AGENTS.md` (External Tools, Roles), `.claude/skills/scroll-site/SKILL.md`, `.claude/skills/higgsfield/playbook.md`.
- **User's market:** see Answers. If it is still blank, treat the market as UNKNOWN and say which findings depend on it.

## Candidates to compare
1. **TikTok Shop affiliate videos** made with AI (the reel's model).
2. **Done-for-you scroll-driven websites** for local businesses (Higgsfield clip + `scroll-site` template), sold as a fixed-price service.
3. **Short-form video or 3D product visuals as a service** for small brands (Higgsfield, Blender), sold per batch.
4. **One option the sources support better than the three above**, if the pack shows one. Otherwise say none was found.

For each: target customer and their problem, the offer and price range seen in the sources, how the first customer is reached, platform rules and AI-disclosure rules that apply, what the user must do personally (accounts, identity checks, payments, posting, calls), cost before first income, realistic days to first income, and the single biggest way it fails.

## Rules
- Write only `handoffs/INCOME-1-report.md`. No installs, downloads, sign-ins, paid actions, or network beyond what your sandbox allows.
- Never read private data (`nursing-a2/`, `*.xlsx`, `.env*`, `Status/.runs/`).
- Reject any model that relies on spam, fake reviews, undisclosed AI content where disclosure is required, impersonation, or breaking a platform's terms. Say so if a candidate only works that way.
- Every market or income claim carries a quote in the form `> "exact passage" — [label](../ext/income-1-sources/<file>.md)` (paths relative to `handoffs/`), or is marked UNKNOWN. Creator income screenshots and course pitches are not evidence of typical results; label them as claims.
- Do not rank by best-case income. Rank by how likely the user is to see a first real payment in 30 days, then by effort.

## Done When
- The report has: a one-paragraph summary; a table comparing the four candidates on the fields above; a ranking with the reason for each place; for the top pick, the first five concrete steps, with who does each (user, Claude, Codex, Gemini) and which steps need the user's approval (accounts, spend, publishing, payments); a revenue ledger layout (date, channel, offer, attempts, replies, sales, amount, evidence link); and a closing `Untested:` line.
- `node scripts/check-sources.mjs handoffs/INCOME-1-report.md` passes.
- Codex (or Claude while Codex is out) reviews the report before `task done`.

## Answers
Replies to an agent's question go here; launching again sends them.

User's markets (user, 2026-12-01): Australia, United States, Philippines. Treat them in two ways:
- **Selling services (candidates 2 and 3):** compare all three as places to find buyers. The work is delivered remotely, so compare prices, how buyers are reached, and how payment crosses borders.
- **TikTok Shop affiliate (candidate 1):** eligibility usually depends on where the creator lives and banks (UNKNOWN until the source pack confirms it per market). Assess it for the market where the user lives and banks: **Australia** (user, 2026-12-01). For the other two markets, report only whether a non-resident can join.

## Status
![[Status/INCOME-1]]
