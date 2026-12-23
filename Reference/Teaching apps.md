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
3. Claude: Take the model apart and measure every part against a textbook
4. Any AI: Write the texts, each fact with its source
5. Another AI: Check every text against the sources
6. Claude: Build the views, motion, stories and questions, and photograph each one
7. Another AI: Do seven tasks as a first-time user, without reading the project
8. Another AI: Judge before and after without being told which is which
9. You (approve): Publish it, and only after a person of the trade has read what could do harm

Written on Wed 23 Dec 2026 while a 3D anatomy app for nursing students was rebuilt: 3,327 named parts, 16 illnesses told step by step, 15 motion studies, 75 clinical cards, quizzes. It adds to [Showpiece](https://github.com/MADINATOR6/crucible/blob/main/.claude/skills/showpiece/SKILL.md) (`.claude/skills/showpiece/SKILL.md`).

The way: **one true model, one door per question, a source per fact, a picture of every view, a stranger who tries it.**

## 1. One model, four doors

Seven separate pictures teach seven lists. One registered model teaches connections. Four doors were enough: explore it, watch it work, see what goes wrong, be asked. All four use the same model, camera and labels, so a student learns the controls once.

- **What goes wrong** is the door people ask for first. Tell it in five to seven steps, always from healthy to what the person feels. Every sign gets one sentence with "because" that goes back to a part. Say in one line what the picture leaves out or draws too large.
- **Questions** come from checked sentences: leave a gap in one. Then no new claim is made. A wrong answer gets a reason ("this one bends the knee, the other straightens it"), never only "wrong" or a distance.
- **Search** must know what people say, not what the part is called: "blood draw", "swollen ankles", "collarbone". List the everyday words, and test that none of them points to nothing.

## 2. The model can be wrong

- **Compare each part's place with the textbook border, not only its name.** In a well-known open body the "sigmoid colon" was the rectum, the "thoracic" vena cava began behind the liver, the "insula" lay on the surface of the brain, and two pairs had left and right swapped. Every data test had passed.
- **Measure a part on its surface.** Recorded boxes were wrong by up to 456 mm because of loose points.
- **Shadows stored with the model closed stay black when it is opened.** Lift the sides that lay against a neighbour.
- **Look at the simplified copy too.** A phone shows it first, and there organs poked through each other.
- Changes to a licensed model are written down beside its licence. ShareAlike travels with the whole app: tell the owner before they plan to sell it.

## 3. Texts

1. The writer notes title, link and licence with each fact. "Not found" is an answer; the app says so.
2. An AI that did not write them reads all of them. Measured here: 9 findings in 684 texts on muscles and bones, 73 in 16 illness stories (6 of them unsafe: when to call for help). So **check stories about illness first and hardest**.
3. Corrections go into their own file, so the original and the reason stay visible.
4. Read a source's terms before you read the source with an AI. One free textbook forbids it on its web pages.
5. No doctor, nurse or engineer has checked it until one has. Name the lines a person of the trade must read first.

## 4. Views

- **Photograph every ready-made view and read the sentence beside it.** 75 cards, 12 sets, 111 steps: a lung hid behind its own skin, a label for the lung stood on the heart, the text said "behind the knee" and the camera stood in front.
- **Judge a view by the picture that will be.** While parts fade or are still loading, a check sees the old state. Wait for loading, or let the check run on the final state.
- **Try several sides and take the one where most of the part shows.** If none does, make the rest glass. A hand or foot must stay recognisable: show it from the palm, the back or the side. But come close enough for a ligament of 5 mm.
- A test that opens parts at random finds what no list does: 26 of 120 were hardly visible, after one repair 13 of 238.

## 5. A stranger's seven tasks

652 checks on controls were green. Then an AI that had never seen the app played a student, with the order not to read the project, and got seven tasks ("find the vein they take blood from", "practise the bones of the hand and get one wrong", "press Back"). It found 16 faults, among them: the bone it had to tap lay under another part, Back left the app, a reload lost the question, a cut showed the outside.

- Give tasks in the words of the user, not of the app.
- Ask for what was seen, what was expected and a picture; no praise, no advice on code.
- Turn each finding into a test that plays it again.
- Do it again with somebody new after the repairs.
- We did: the second one solved four of six tasks and found 15 more, such as "where do I give an injection" finding nothing and a leg that should swell but did not.
- Run each new check once on the build that had the fault. One of ours could never fail; another measured against the wrong edge of the screen.
- Time the start again after packing, with a link into the middle of the app. 729 checks were green while such a link took 14 seconds to show its first name: the drawing loop counted at most 0.05 s for each picture, so a slow computer saw everything in slow motion.
- Open such a link twenty times in a row. Something that arrives early or late left the body see-through in 5 of 12 openings, and one run of the test saw nothing.
- Freeze before the last full check. Every late repair costs another whole run; after the freeze repair only real faults and repeat the parts they touch, and say so in the report.

## 6. Small things that cost time

- Take the before-and-after pictures again from the last build; a judge once saw a page that had not finished drawing.
- Test the window widths between the usual ones; one panel broke only at 1100.
- Never put a `//` comment into a long line of code that a script edits: everything behind it is gone. It broke the build more than once.
