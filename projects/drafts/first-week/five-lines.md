# Splitwhistle Gym · First week

1. **Who / then what:** Someone considering an independent gym turns a wall clock on their phone and takes a first-visit enquiry to the front desk. The desk gets chosen free hours and only the background, worries and first-visit request the visitor actually supplies.
2. **Sentence:** You put your free hours on the wall clock, and your first week of training falls into place.
3. **Value:** One-hour availability windows, attached to weekdays. Moving the hand previews the exact matching sample session and door greeter; adding the window pins it to the week. Unfilled days stay unplanned, never prescribed rest.
4. **Five seconds:** A finished dial points to Monday morning in the delivered HTML. One short demonstration switches to the evening shift and back, with the face, session and door post changing together. First input cancels it. Nothing in the demo enters the enquiry.
5. **World:** The black bezel on a sports-hall wall clock, blue painted blockwork beside the gym floor, and the printed shift board behind the desk. The orange timing hand doubles as the selected-hour marker.

## Three candidates

- **Chosen:** You put your free hours on the wall clock, and your first week of training falls into place.
- You turn the gym clock and the person on the door changes shift.
- You pin a free hour to the shift board and see which session fits inside it.

## Source and sample boundaries

- Source for the independent gym, required information, schedule behaviour and handoff: the owner's **email.txt**, section 3 and Quality Bar. Design guide and timing/interaction reference: [Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) and [its interaction kit](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/template/kit.js). The page adapts the first-input cancellation and pointer-capture patterns, not sound, storage or network loading.
- The business, mark, session names, timetable, session durations and staff **roles** are invented demonstration data, not claims about a real gym. No exercise prescription, prices, medical recommendations, promised availability, actual staff, or real booking. “Rest / unplanned” means no fitting session has been put on that calendar day; it is not advice about recovery.
- Name collision check before building: web searches for `"Splitwhistle" gym OR fitness OR "athletic club"` and `"Split Whistle" gym OR fitness OR training` found whistle products rather than a similarly named gym. This is a web search, not trademark clearance.
- Platform behaviour: [MDN: reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) and [MDN: writing text to the clipboard](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText). Nothing is submitted by the page; Copy and opening a draft are visitor actions.

## Checks

- Opened the actual local index.html in the installed Chromium-based Qt WebEngine on the cloud computer. Inspected real captures at 360×740, 390×844, 720×900, 1440×900 and 844×390. The sideways view fits the entire clock, time, match, greeter and Add button. Measured main controls at 44 CSS px tall or more; no horizontal document overflow at the five widths.
- Checked the empty enquiry; pinning and merging adjacent hours; rest versus fit; changing days; removing hours; keyboard increment and wrapping; retained choices; message-to-planner focus; identical encoded email and SMS bodies. Actual Copy populated the test browser's clipboard. Separate logic checks exercised all 168 weekday/hour combinations and pointer-angle changes.
- With JavaScript disabled the static wall remained visible. With reduced motion on the wall held at Monday 07:00; with it off the demonstration showed Monday 18:00 with its own matching session, then returned. No page JavaScript console errors in the final browser runs.
- Not tested: physical devices, assistive technology, current standalone Chrome/Safari, native mail or messaging apps, or delivery. This directory sends no message and makes no booking. The repository's own checker was not run.
