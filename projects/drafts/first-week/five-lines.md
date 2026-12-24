# Splitwhistle Gym · First week

1. **Who / then what:** Someone who has never been to this gym builds a week out of their free hours on a phone and sends them to the front desk with what they have done so far and what they would like first.
2. **Sentence:** You turn the gym clock to a free hour and tap a day, and a plate drops onto that day: your first week stands there.
3. **Value:** The list of free hours. Each is a plate; its colour is the sample class that fits wholly into the hour, black means that none does. Count, words and message come from the same list.
4. **Five seconds:** A finished rack with a labelled example week. Once, the clock turns to 6 pm and Wednesday gets its red plate. The first own tap clears the example, which never enters the message.
5. **World:** Coloured bumper plates on loading pins, a big wall clock, a painted block wall over a rubber floor.

What changed against the first draft: a clock beside a form became a week that builds up; the days are the pins themselves; the coloured arcs on the clock show at which hours a class runs on some day; "rest" is gone, an empty pin says enough; roles at the door ("evening coach") are no longer shown.

## Three candidates

- **Chosen:** You put your free hours on the wall clock, and your first week of training falls into place.
- You turn the gym clock and the person on the door changes shift.
- You pin a free hour to the shift board and see which session fits inside it.

## Source and sample boundaries

- Source for the independent gym, required information, schedule behaviour and handoff: the owner's **email.txt**, section 3 and Quality Bar. Design guide and timing/interaction reference: [Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) and [its interaction kit](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/template/kit.js). The page adapts the first-input cancellation and pointer-capture patterns, not sound, storage or network loading.
- The business, mark, session names, timetable, session durations and staff **roles** are invented demonstration data, not claims about a real gym. No exercise prescription, prices, medical recommendations, promised availability, actual staff, or real booking. “Rest / unplanned” means no fitting session has been put on that calendar day; it is not advice about recovery.
- Name collision check before building: web searches for `"Splitwhistle" gym OR fitness OR "athletic club"` and `"Split Whistle" gym OR fitness OR training` found whistle products rather than a similarly named gym. This is a web search, not trademark clearance.
- Platform behaviour: [MDN: reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) and [MDN: writing text to the clipboard](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText). Nothing is submitted by the page; Copy and opening a draft are visitor actions.

## Parts and checks

- `three.min.js` (three.js 0.188.0, MIT, licence at the top of the file); Bowlby One and Work Sans (SIL Open Font License 1.1, `FONT-LICENCES.txt`, from Fontsource). `kit.js` and `stage.js` are Crucible's own. No storage, no sound, no outside host.
- `poster-*.webp` are pictures of this page's own scene, shown until the scene is drawn. Take them again after a change to `rack.js`.
- Check: `node projects/drafts/first-week/check.mjs`. It tries all 168 hours of the week against the timetable.
