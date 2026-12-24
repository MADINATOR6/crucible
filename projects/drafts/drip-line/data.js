// Drawing coordinates belong to this example, not to a real building.
const LEAK_GUIDE = {
  stains: {
    wall: {
      badge: "A",
      name: "Outside wall",
      note: "near the outside wall",
      photo: "Frame the gutter above that wall.",
      detail: "Include the roof edge and the wall below in one ground-level photo.",
      source: [112, 204],
      waypoint: [119, 188],
      end: [126, 202]
    },
    middle: {
      badge: "B",
      name: "Mid-ceiling",
      note: "towards the middle of the ceiling",
      photo: "Pipe and roof slope",
      detail: "If visible from the ground, include the pipe base and nearby sheets.",
      source: [263, 144],
      waypoint: [240, 178],
      end: [259, 215]
    },
    corner: {
      badge: "C",
      name: "Far corner",
      note: "near a ceiling corner",
      photo: "Frame the ridge above that corner.",
      detail: "If the ridge is visible from the ground, include both sides of the roof peak.",
      source: [387, 137],
      waypoint: [394, 159],
      end: [395, 192]
    }
  },
  fields: [
    {
      id: "room",
      label: "Which room?",
      missing: "room",
      key: "Room",
      hint: "e.g. back bedroom"
    },
    {
      id: "duration",
      label: "How long has it been there?",
      missing: "how long",
      key: "First noticed",
      hint: "e.g. about two weeks ago"
    },
    {
      id: "weather",
      label: "When does it appear?",
      missing: "when it appears",
      key: "Pattern",
      choices: ["Only when it rains", "During and after rain", "Present even in dry weather", "Always present", "Not sure yet"]
    },
    {
      id: "roof",
      label: "Roof material",
      missing: "roof type",
      key: "Roof",
      choices: ["Metal", "Tile", "Mixed materials", "Other material", "Not sure"]
    },
    {
      id: "storeys",
      label: "Storeys",
      missing: "storeys",
      key: "Storeys",
      choices: ["One", "Two", "Three or more", "Split level", "Not sure"]
    },
    {
      id: "photos",
      label: "Photos from the ground",
      missing: "ground photos",
      key: "Ground photos",
      choices: ["I have a photo from the ground", "I can take one from the ground", "No safe ground-level view", "No photos available"]
    }
  ],
  greeting: "Hi, could you advise on a ceiling stain or arrange a roofing visit?"
};
