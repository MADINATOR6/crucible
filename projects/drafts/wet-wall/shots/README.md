# Viewport checks

The five size-labelled images are actual screenshots of the local `index.html` at 360 × 740, 390 × 844, 720 × 900, 1440 × 900 and 844 × 390. Qt WebEngine (Chromium 83) opened each as a file, without a server or build. The WebP conversion is lossless; decoded pixels were compared with the original captures.

- **At rest:** every viewport held the finished drawing, with no horizontal overflow and no visible button or link shorter than 44 px. At 844 × 390 the room, fixture selector, slider, counters and enquiry action all fit above the fold. The desktop scrollbar in the captures belongs to the test engine.
- **First frame:** disabled JavaScript in the browser settings at 360 × 740. Page pixels excluding the scrollbar were identical to the settled interactive first view. A separate normal-motion visit sampled the live demonstration mid-move (one changed run) and at rest (none).
- **Moved room:** `moved-844x390.webp` follows an actual pointer drag of the shower (about 41 cm) and a keyboard nudge of the toilet (about 2 cm), compared with the sample. Both the pipe tally and the generated enquiry changed. Page error listener saw no errors.
- **Enquiry:** `enquiry-390x844.webp` shows a real room-size change, one move, one explicitly retained fitting and one undecided fitting. Checked blank and partial wording, keep/undo, editing and returning, recipient-free mail/SMS body contents, successful copy into the test browser's clipboard, and Escape/back. No composer was launched and nothing was sent.
- **Geometry:** 1,920 moves across 16 room sizes preserved fixture bounds, non-overlap and the largest clear rectangle. Local paths, baked SVG equality and no-network/no-storage code checks passed.
- **Not tested:** physical phones, screen readers, current Chrome/Safari, opening real mail or SMS applications, or an OS reduced-motion setting. The bundled engine did not expose the reduced-motion override; the reduced-motion code path was checked separately.
