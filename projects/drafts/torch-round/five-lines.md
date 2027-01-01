# Nightjoist / Torch round

1. A NSW householder opens a phone, marks only signs they recognise, and takes one inspection enquiry. The operator gets observations and optional access/household details, not a pest diagnosis.
2. **Chosen:** You shine a torch through a cutaway house, and keep the signs you recognise in a message for an inspector.
3. The beam position sets the lit material, active location and sign. A separate explicit confirmation, not simply exploring or watching the example, changes the customer's list.
4. A finished moonlit model and a labelled sample sign appear immediately. One short sweep visits a second sign and returns; input cancels it, and reduced motion skips it. Nothing is selected by the example.
5. A sectioned corrugated roof, close-grained joists and the warm spill of a hand torch inspire the architectural field-guide layout.

Other sentences considered: “Touch a room and see where the marks appeared.” “Hold the beam over a timber joint and watch a field note form.”

## Sources and boundaries
- The commissioning brief supplies the required fields and NSW setting. All scene geometry, sign positions and material choices are invented illustrations, not a plan of a real building. No sizes or claims about a real home. The page does not collect contact details.
- [Australian Museum, Paper wasps](https://australian.museum/learn/animals/insects/paper-wasps/): papery, clustered cells may sit beneath eaves. No species is claimed by the interface.
- [City of Boroondara, Rats and mice](https://www.boroondara.vic.gov.au/services/environment-and-sustainability-and-climate-action/pests-and-weeds/rats-and-mice): droppings and gnawed wood are possible observations. These are not diagnostic.
- [Building and Plumbing Commission, Termites](https://www.bpc.vic.gov.au/resource-hub/safety-guides/termites): a mud-like tube on a footing or brickwork is an observable sign. No cause is asserted.
- Name check: an exact search for “Nightjoist” with pest control/inspections and NSW returned no results. A near-name search for “Night Joist” with pest inspection/Australia found no corresponding operator. Not trade mark clearance.
- No third-party art, fonts, runtime libraries, network requests, persistent state or treatment advice. Household questions ask for yes/no only and are optional. Users may edit a message in their own app; nothing is sent by this page.

## Verification
- Open `index.html` directly. Original two-pass Blender render, portably compressed to two local WebP images. Night lighting and the warm pass are registered on the same geometry.
- `node check.mjs`: 32 possible observation sets, reversible selection, measured hit-point arithmetic at three scales, missing-line behaviour and no demonstration leakage.
- Real entry-point captures at the eight specified viewport sizes and the two message sizes are in `shots/`. No horizontal overflow; all five spots and the complete cutaway remained in frame. Checked minimum 14 px visible type and 44 px control height. The smallest portrait showed the complete “Read my message” button.
- Tested mouse drag with native press/move/release, tap/click, keyboard arrows, add/remove, optional answers, back, copy into an actual local clipboard and recipient-free mail/SMS body generation. No message sent. Local test harness also exercised the packed HTML in an opaque-origin scripts-only iframe, the no-script first picture and a simulated reduced-motion preference with zero beam movement. No page JavaScript errors observed.
- Current Chromium was not available (system wrapper had no binary, no Playwright binary; team download check returned 403). Captures and interactions used Qt WebEngine 5.15.2 / Chromium 83. No current mobile Safari or Android device, real screen reader or external mail/SMS handler was tested. The small real-scale signs are easier to recognise in the specimen drawing than in the whole-house view.
- Independent phone review led to a visible optional-details link above sharing controls. Retested the link’s focus/scroll, field edits and return to the message, plus both refreshed message screenshots.
