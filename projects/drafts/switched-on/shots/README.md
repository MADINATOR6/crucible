# Browser checks

These are unaltered viewport pixels from the local files, rendered in the installed Qt WebEngine 5.15.2 browser (Chromium 83.0.4103.122). The PNGs were losslessly compressed. No web server or outside asset was used.

- **360 × 740:** JavaScript disabled. The initial example drawing, count, fitting controls and next step are already present.
- **390 × 844:** Native pointer input added a living-room light, changed the rocker and marked a study power point. The marks remained after the demo’s original end time.
- **720 × 900 and 844 × 390:** Edited plan, including two room lights and two study power points. On the sideways phone the whole plan, fitting switch, counts, placement hint and message button are onscreen together. Content below can scroll; there are no fixed bars.
- **1440 × 900:** The one-time example has added a bedroom light. Checked separately that it ends on zero real marks after three seconds.
- **Reduced motion, 390 × 844:** With the browser’s reduced-motion flag, the page starts at zero without running the preview.
- **Enquiry, 720 × 900:** Message after selecting two rooms and two storeys. Unprovided details remain in one last line.

The functional checks ran at all five requested sizes: exact tap placement, per-room marks/quantities, tool change, undo, missing and filled details, optional values cleared, back with choices intact, and unaddressed email/SMS payloads matching the preview. Checked visible copy sizes (at least 13 CSS px), button/link heights (at least 44 CSS px), no horizontal overflow and local resource loads only. A native Enter key added a bedroom light. Copy was activated with a key and its exact result compared with the temporary test clipboard. No page JavaScript errors in final runs. The browser host logged unavailable system facilities, separately from the page.

Not tested: a physical phone, Safari/iOS, current Chrome, a real email/SMS app opening or delivering a message, or an electrician’s on-site assessment. No messages were sent. The usual Chrome launcher was present without its browser executable, so the installed Qt browser was used instead.
