# Browser and screenshot checks

Actual file-URL viewport captures in Qt WebEngine 5.15.2 (Chromium 83), using the Dot cloud computer's installed browser runtime and an isolated offscreen profile. The usual Playwright/Chromium executable was missing; this alternate browser made actual rendering possible.

## Captures

- 360x740.png — small portrait
- 390x844.png — portrait
- 720x900.png — medium
- 1440x900.png — desktop
- 844x390.png — sideways phone-sized viewport
- 360x740-no-script.png — same local entry with only its script references temporarily omitted, demonstrating the HTML first picture
- 1440x900-message.png — actual message view, three site details still unsaid

The five required captures were viewed in full. After the second visual repair, all five were re-captured and viewed. The first repair fixed the full-size illustration roof edge; the second tightened the portrait and sideways layouts, supplied older-browser ruler positioning, and substituted a drawn arrow for an unsupported glyph. At 360 × 740, a short scroll reveals the bottom of the message button; no fixed overlays.

## Tests

- In the actual browser at all five dimensions: all 31 projection values agree with the drawn deck, readouts and control; Home on the grip resets to the minimum; enquiry back navigation; all six explicitly chosen details; blank enquiry has one omissions line; sketch height is distinguished from measured height; identical encoded text in email and SMS draft links.
- Browser DOM measurements at all five dimensions: drawing and range fully visible; no horizontal overflow; visible text at least 13 px; visible controls at least 44 px tall in workshop and message. At 844 × 390 the CTA and safety line fit too.
- One-shot returns to 2.4 m; an event at 3.6 m freezes the show there; real browser reduced-motion preference is respected at the mid-show checkpoint (still 2.4 m).
- No page JavaScript error was observed in those runs. The offscreen engine emits its own missing-locale and restricted netlink/udev environment diagnostics; these are not page JavaScript errors.
- Additional test-DOM harness covered pointer projection/cancellation and copy via a clipboard mock. Static check confirmed inline SVG equals the initial renderer output, local relative dependencies only, and no network/storage interfaces.
- Not verified: real finger dragging on a physical phone, Safari/current Chrome or native clipboard/mail/SMS apps. Illustration and shade are not surveyed geometry or construction/approval advice.
