# Teaching apps

## In short

<!-- The command centre reads this block. Where it and the text below differ, the text below wins: correct this block, then run: node scripts/check-playbooks.mjs -->

- Name: Teaching app
- Type: app
- Makes: An app that teaches something you can turn, open, watch and be asked about, with a source for every fact.
- Pick it when: The subject has parts, places and causes: the body, a machine, a building, a city.
- Not for: A page of notes, or facts nobody can check.
- Cost: Free. The time goes into sources, pictures and checks.

1. You (approve): The five lines and the quality bar
2. Claude: Audit what is there, and photograph it before anything changes
3. Claude: Find a 3D model whose licence allows the use, take it apart and measure every part against a textbook
4. Any AI: Write the texts, each fact with its source
5. Another AI: Check every text against the sources
6. Claude: Build the views, motion, stories and questions, and photograph each one
7. Another AI: Do seven tasks as a first-time user, without reading the project
8. Another AI: Judge before and after without being told which is which
9. You (approve): Publish it, and only after a person of the trade has read what could do harm

Written on 23 Dec 2026 while a 3D anatomy app for nursing students was rebuilt: 3,327 named parts, 16 illnesses, 75 clinical cards, quizzes. "(atlas)" marks lines from a second app, 28 and 29 December. It adds to [Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) (`.claude/skills/showpiece/SKILL.md`).

The way: **one true model, one door per question, a source per fact, a picture of every view, a stranger who tries it.** The five lines of step 1 are in Showpiece, section 1; the quality bar is [here](Dots%20draft,%20team%20polish.md#the-quality-bar-paste-after-the-five-lines).

## 1. One model, four doors

Separate pictures teach lists, one model teaches connections. Four doors were enough: explore it, watch it work, see what goes wrong, be asked. All four use the same model, camera and labels. **What is too small for the model** (a filter in the kidney, a gap between nerves): mark the piece on the real organ, zoom in, and go on in a drawing checked against a textbook, with a scale bar at each step (10 cm, 2 mm, 0.2 mm).

- **What goes wrong** is the door people ask for first. Five to seven steps, from healthy to what the person feels. Every sign gets one sentence with "because" that goes back to a part. Say in one line what the picture leaves out or draws too large.
- **Questions** come from checked sentences: leave a gap in one. Then no new claim is made. A wrong answer gets a reason ("this one bends the knee, the other straightens it"), never only "wrong" or a distance.
- **Search** must know what people say, not what the part is called: "blood draw", "swollen ankles", "collarbone". List the everyday words, and test that none of them points to nothing.

## 2. The model can be wrong

- **Compare each part's place with the textbook border, not only its name.** In a well-known open body the "sigmoid colon" was the rectum, the "thoracic" vena cava began behind the liver, the "insula" lay on the surface of the brain, and two pairs had left and right swapped. Every data test had passed.
- **Measure a part on its surface.** Recorded boxes were wrong by up to 456 mm because of loose points.
- **Shadows stored with the model closed stay black when it is opened.** Lift the sides that lay against a neighbour.
- **Look at the simplified copy too.** A phone shows it first, and there organs poked through each other.
- Changes to a licensed model are written down beside its licence. "ShareAlike" in a licence can mean that others may reuse the whole app on the same terms: tell the owner before they plan to sell it.

## 3. Texts

1. The writer notes title, link and licence with each fact. "Not found" is an answer; the app says so. A number says for whom it holds ("healthy adults at rest", "in one study"), and "always", "none" and "all others" are read twice: the heart page had several such faults.
2. An AI that did not write them reads all of them. Measured here: 9 findings in 684 texts on muscles and bones, 73 in 16 illness stories (6 of them unsafe: when to call for help). So **check stories about illness first and hardest**.
3. Corrections go into their own file, so the original and the reason stay visible.
4. Read a source's terms before you read the source with an AI. One free textbook forbids it on its web pages.
5. **Explain in brackets, then check the brackets** (atlas): after the facts, ask the checker about the short meanings in brackets alone. Most faults were there.
6. **Simple words** (atlas): each text gets one twin in simple words, and one switch changes the whole app.
7. No doctor, nurse or engineer has checked it until one has. Name the lines a person of the trade must read first.

## 4. Views

- **Photograph every ready-made view and read the sentence beside it.** 75 cards, 12 sets, 111 steps: a lung hid behind its own skin, a label for the lung stood on the heart, the text said "behind the knee" and the camera stood in front.
- **Judge the finished view.** While parts fade or load, a check sees the old state.
- **Try several sides and take the one where most of the part shows.** If none does, make the rest glass. A hand or foot must stay recognisable: show it from the palm, the back or the side.
- **A model cut open turns only as far as its cut side shows** (atlas). Further round, the names point at closed backs.
- **The dot of a label** is checked in the picture, at rest and turned. 
- **What moves is a statement** (heart). The subject checker gets the pictures and the numbers of the movement, at the slowest and the fastest setting, not only the words: ours found blood passing closed valves. More: [comes-apart.md](../.claude/skills/showpiece/comes-apart.md).
- A test that opens parts at random finds what no list does: 26 of 120 were hardly visible, after one repair 13 of 238.

## 5. A stranger's seven tasks

652 checks on controls were green. Then an AI that had never seen the app, and might not read the project, got seven tasks ("find the vein they take blood from", "practise the bones of the hand and get one wrong", "press Back"). It found 16 faults, among them: the bone it had to tap lay under another part, Back left the app, a reload lost the question, a cut showed the outside.

- Tasks in the words of the user, not of the app. Ask for what was seen, what was expected and a picture; no advice on code.
- Turn each finding into a test that plays it again.
- Do it again with somebody new after the repairs: ours solved four of six tasks and found 15 more faults.
- Run each new check once on the build that had the fault. One of ours could never fail.
- Time the start again after packing, with a link into the middle of the app, twenty times in a row. 729 checks were green while such a link took 14 seconds: the drawing loop counted at most 0.05 s for each picture, so a slow computer saw slow motion. In 5 of 12 openings the body stayed see-through.
- Freeze before the last full check. After that repair only real faults, repeat the parts they touch, and say so in the report.

## 6. Fast and sharp (atlas)

- Draw at double pixel ratio when the picture rests: much sharper, and turning costs nothing more.
- Let the graphics card prepare a still scene's programs (shaders) together, not one after another: opening fell from 6 to 12 s to 1.6 to 5 s.
- The stand-in picture must be sharp: people look at it for seconds.

## 7. Small things that cost time

- Take before-and-after pictures from the last build.
- Test window widths between the usual ones; one panel broke at 1100.
- No `//` comment in a long line of code that a script edits: everything behind it is gone.
