# Brindlewick Bathpress · run notes

**Scope:** An offline example for a fictional Australian mobile dog groomer. Open `index.html` directly. There is no build, server, submission or booking. The owner sets the price.

**Start:** Tue 22 Dec 2026, 23:59:16 UTC (Wed 23 Dec 2026, 10:59:16 am AEDT).
**Finish:** Wed 23 Dec 2026, 00:06:52 UTC (Wed 23 Dec 2026, 11:06:52 AM AEDT).
**Files in this folder:** `index.html` (the complete app), `RUN-NOTES.md` (this record).

## What the customer does

Slide the dog up or down to change its size, swipe its coat, mark how tangled four parts are, pat it to show its handling behaviour, then choose grooming stamps and press them onto the dog. Tapping is an alternative to swiping; the controls also accept the keyboard. The opening portrait and its filled-in slip are labelled as an example. After checking all five parts, the customer reviews and copies a plain-text enquiry. The message is not sent.

## Name check

Before building, I searched the web for `"Brindlewick Bathpress"` and `Australian mobile dog groomer "Brindlewick" "Bathpress" business`. The search returned “No results were found for the provided queries”. No exact business match surfaced. The Australian Business Register domain was blocked by robots.txt in the search tool; no register or trade-mark clearance is claimed. The page calls the business fictional.

## Checks performed

- Loaded the checked-in HTML in a parser: 47 unique IDs, internal fragment references only, and one embedded script. No forms, external scripts/assets, storage calls, or code to send information.
- Ran the actual embedded JavaScript from the entry file with simulated browser elements. Exercised size drag with live update and upper bound, arrow keys, taps, coat swipes, four numbered knot spots, severity cycling and unknown/clear. Confirmed changes survive back/forward. Checked multiple grooming stamps, removal, advice as an exclusive option, and prevention of an empty final request.
- Checked the assembled wording and read-only preview against an edited sample: small dog, long and silky coat, heavy body matting, nervous during handling, face and paw tidy. Tested the success, fallback and manual-selection copy branches with clipboard stand-ins, and returned to editing without losing the dog.
- Inspected the actual rasterised dog artwork in two rounds. After the first, made size dragging continuous and bounded, gave handling reactions a more visible illustrated mark, made keyboard instructions explicit, and moved the privacy promise into the introduction. The second check included a 304-pixel portrait with a reaction and a 570-pixel portrait with multiple service stamps. These are artwork inspections, not page screenshots.
- Read the layout rules at **360 px** (single column, 332 px content) and **1280 px** (two columns, 1136 px content). Motion effects are gated by `prefers-reduced-motion: no-preference`.

## Limits

Native whole-page screenshots, real touch/keyboard focus behaviour, operating-system clipboard writes, screen-reader announcements, and an operating-system reduced-motion setting were not verified. The Dot cloud browser blocked direct `file:` navigation and could not connect to a temporary loopback-only preview; the installed Chromium launcher had no executable. The temporary preview was stopped. No PC browser, deployment, external dependencies or paid services were used.
