---
crucible: brief
id: FOLK-1
owner: gemini
type: source-research
class: normal
risk: low
owns: [projects/bakunawa/research.md]
checks: [sources]
---
# FOLK-1 Bakunawa folklore research

## Outcome
One file, `projects/bakunawa/research.md`, that the storyboard (FOLK-2) and the Blender build will work from. It is the factual base for a 60-second, 16:9, all-ages, epic-and-a-little-eerie animated short about the Bakunawa, in a stylised "Pixar-lite" 3D look with painterly moonlight. English narration with a few Tagalog/Visayan words.

Research only. No story writing beyond what the questions ask, no images, no building.

## Inputs
- **Source pack (built by Claude 2026-12-01):** `projects/bakunawa/sources/`. Each file states its URL, capture date and what kind of source it is (encyclopedia, annotated translation, mythology site, news feature, children's retelling). This is your only web evidence: your sandbox is offline. If the pack lacks a fact, write UNKNOWN, CHECKED and NEEDED; never fill it from memory.
  - `wikipedia-bakunawa.md`, `aswangproject-buyser-eugenio.md` (Buyser 1913 translation with his footnotes, Eugenio retelling), `godsandmonsters-bakunawa.md` (Panay appearance, variants), `ditosapilipinas-bakunawa.md` (Alcina, Méntrida, Basilan 1886), `esplanade-retelling.md` (modern family retelling only, never evidence of tradition).
- Known gap: no primary text of Alcina or Ortiz; both are known only through these secondary summaries. Say so where it matters.

## Questions
1. **Which telling do we follow?** Compare the Buyser 1913 seven-moons version, the Eugenio/Roa retelling, and the Panay "bit the seventh moon" variant. Say what is old belief (eclipse-eating serpent, noise-making) and what is a 1913+ literary addition (seven moons, Christian framing, bamboo). Recommend one telling for an all-ages short and say what we must not present as "ancient".
2. **Region and names.** Which regions and languages the sources tie it to (Cebuano, Hiligaynon/Panay, Bicol, Tagalog Laho). Which words we can safely use on screen and in narration, with meaning: e.g. Bakunawa, Bathala, bulan/buwan, lusung.
3. **Appearance for modelling.** List every visual trait the sources give (body shape, mouth, tongue, whiskers, gills, wings, horn, tail, colour, size), each tagged by source and by "traditional account" or "modern illustration". Recommend one consistent design for a stylised 3D serpent and flag any trait that is only modern.
4. **The people's response.** What objects and actions the sources record (pots, pans, gongs, drums, bells, rice mortars and house floors, shouting, praying, soothing music), by source and period. Which are safe to show for a pre-colonial-feeling Visayan coastal village, and which are anachronistic.
5. **Setting.** Anything the sources say about where it lives (sea floor, cavern, coiled around the world) and the village side (coast, mountains). Name what is UNKNOWN about architecture, clothing and boats, so Claude knows what still needs a source before modelling.
6. **Sensitivities.** Anything a Filipino viewer would see as wrong or disrespectful (mixing it up with Laho or Rahu as "the same", Christianising it, calling invented moon names traditional).

## Output format
- `projects/bakunawa/research.md`: one section per question. Every finding is one line followed by its quote line: `> "exact passage" — [file](sources/<file>.md)`. Keep each quote short (one sentence or less where possible).
- End with: Recommended telling (5 lines max), Recommended creature design (bullet list), UNKNOWN / CHECKED / NEEDED, and `Next owner: claude - verify, then FOLK-2 storyboard`.

## Done When
- `research.md` answers all six questions with cited passages, or marks a question UNKNOWN with what was checked.
- `node scripts/check-sources.mjs projects/bakunawa/research.md` passes (Crucible reruns it).
- No file other than `research.md` is changed.

## Stop conditions
- If the source pack cannot answer a question, mark it UNKNOWN / CHECKED / NEEDED and continue with the others; do not stop the whole run.
