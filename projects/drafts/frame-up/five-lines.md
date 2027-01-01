# Finch Notch • framing bench

1. **Who:** Someone on a phone with something to frame. Explore a physical mock-up, then read one editable-through-the-controls enquiry a framer could answer. An owner gets the piece type, measurements, finish and timing, with explicit gaps instead of guessed specifications.
2. **Sentence:** You slide the corner of the frame around your picture, and the wall shows what it becomes.
3. **One value:** The current framing specification. The mount grip changes a single border in centimetres; the mitres, window, two outside dimensions, scaled room and message follow the same calculation.
4. **First five seconds:** A complete walnut frame and commissioned-for-this-demo finch drawing sit in left daylight. A labelled preview opens the mount slightly and returns to its start; any input stops it. Reduced motion skips the demonstration. Example settings do not become customer requests unless chosen.
5. **World:** An oxblood plaster wall, a low sawn timber bench and a finch relief print in a mitred walnut frame. Four frame samples and a brass corner grip are the furniture of this workbench.

## Three possible sentences
- You hold a corner over a bird print and watch the mount open around it.
- **Selected:** You slide the corner of the frame around your picture, and the wall shows what it becomes.
- You carry the frame from the workbench to the sofa wall without changing its measurements.

## Sources and limits
- Trade, materials, piece categories, glass choices and visitor workflow: owner's Six Trades brief, Frame-up. No business, product, gallery, credential or inventory claim is made. The finch illustration, grain, logo, room, moulding profiles and example measurements were made for this prototype.
- [Frame It Easy, How to Measure a Picture Frame](https://www.frameiteasy.com/learn/how-to-measure-a-picture-frame/) — artwork is measured width by height; visible mount on both sides affects each outside dimension; frame style affects outside size. The page previews a flat-front layout, not fabrication dimensions. Rebates, mount overlap, clearance and depth are not modelled; no fitting or conservation claims.
- Name check: searched **"Finch Notch" frames framing framer picture Australia** and **"Finch Notch" framing shop picture framer studio worldwide** on 25 Dec 2026 UTC. No matching or closely named framing business surfaced. Search is not trademark clearance.
- Sofa width is an explicit fictional comparison measurement, not an assumed size of the visitor's sofa. Picture, mount and sofa use one coordinate system; the screen is a scaled view, not a 1:1 ruler.
- Interface maths/options: data.js. Artwork, controls and textures are original; no external libraries, fonts, imagery or runtime services. Adapted only the ideas of interruptible demonstration, reduced motion and pointer capture from the supplied showpiece guide/kit, using fresh implementation.

## Verification
- Opened the actual file in Qt WebEngine (Chromium 83, software rendering). Current Playwright Chromium was unavailable in this environment. All eight requested viewport captures contain the entire frame/handle with no horizontal overflow. The other two captures are the read-before-sharing screen after choosing a print and oak frame.
- Ran Node checks; ordinary file and packed HTML in an opaque-origin, scripts-only iframe passed the same interaction checks. Tested a real pointer drag followed by a tap, keyboard adjustment, mount and material changes, scaled sofa, valid and invalid size input, local raster loading/removal and disguised-file rejection, message completeness and draft-link encoding. Reduced motion held still; the no-script first view contained the drawing. No page JavaScript errors observed.
- No external email or SMS was sent. Native device handoff, a physical handset, system share/clipboard behaviour on iOS, current Chromium/WebKit and the repository's Playwright page-check were not verified. The small sofa is an intentionally scaled comparison, not a photorealistic room or a fabrication proof.
