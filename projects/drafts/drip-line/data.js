// An invented room, metres. x runs from the outside wall (left) to the inside wall (right); the roof rises the same way.
// Nothing here says where water gets in: a place on the ceiling only chooses words and a photo to take from the ground.
const LEAK = {
  room: { left: -2.5, right: 2.5, back: -2.4, ceiling: 2.6 },
  reach: { x: [-1.85, 1.85], z: [-1.75, -0.35] },     // where the mark can be dragged
  roof: { eave: 2.78, pitch: 22 },
  start: [0.05, -0.75],
  places: [
    { id: "wall", upTo: -0.6, name: "Near an outside wall", say: "near an outside wall", photo: "the gutter above that wall", frame: [48, 78] },
    { id: "middle", upTo: 0.6, name: "In the middle", say: "in the middle", photo: "the roof slope, with any pipe that comes through it", frame: [128, 62] },
    { id: "inside", upTo: 9, name: "Near an inside wall", say: "near an inside wall", photo: "the top line of the roof", frame: [92, 26] }
  ],
  questions: [
    { id: "room", kind: "text", label: "Which room?", say: "Room", miss: "room", hint: "e.g. back bedroom" },
    { id: "since", label: "When did you first see it?", say: "First seen", miss: "since when", options: ["This week", "This month", "Longer ago"] },
    { id: "when", label: "When does it get wet?", say: "Gets wet", miss: "when it gets wet", options: ["Only when it rains", "Also in dry weather", "It is dry now"] },
    { id: "roof", label: "What is the roof made of?", say: "Roof", miss: "roof material", options: ["Metal", "Tiles", "I do not know"] },
    { id: "storeys", label: "How many storeys?", say: "Storeys", miss: "storeys", options: ["One", "Two", "Three or more"] },
    { id: "photos", label: "Photos?", say: "Photos", miss: "photos", options: ["Of the ceiling", "Of the roof, from the ground", "None yet"], kind: "many", alone: "None yet" }
  ]
};
const DRIP = {
  place: x => LEAK.places.find(p => x <= p.upTo),
  hold: (x, z) => [Math.min(LEAK.reach.x[1], Math.max(LEAK.reach.x[0], x)), Math.min(LEAK.reach.z[1], Math.max(LEAK.reach.z[0], z))],
  roofAt: x => LEAK.roof.eave + (x - LEAK.room.left) * Math.tan(LEAK.roof.pitch * Math.PI / 180),
  line: x => "Place of the mark on the ceiling: " + DRIP.place(x).say
};
if (typeof module !== "undefined") module.exports = { LEAK, DRIP };
