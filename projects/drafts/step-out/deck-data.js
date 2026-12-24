// Dimensions are metres. These are demonstration values for one invented yard.
const DECK = (() => {
  const yard = {
    width: 4.8,
    depthMin: 1.2,
    depthMax: 4.2,
    initialDepth: 2.4,
    depthStep: 0.1,
    initialDrop: 0.22,
    fallPerMetre: 0.20,
    sampleRise: 0.18,
    railSketchAt: 0.9,
    boardWidth: 0.09,
    boardPitch: 0.095,
    boardThickness: 0.019
  };
  const questions = [
    { id: 'width', kind: 'text', label: 'Width along the house', say: 'Width along the house', miss: 'width', hint: 'e.g. 4.8 m' },
    { id: 'height', kind: 'text', label: 'Height above the ground at the far edge', say: 'Height at the far edge', miss: 'height at the far edge', hint: 'a guess is fine, e.g. knee high' },
    { id: 'ground', label: 'What is on the ground now?', say: 'Ground', miss: 'ground', options: ['Lawn or soil', 'Concrete or paving', 'A bit of both'] },
    { id: 'access', label: 'How can timber get in?', say: 'Way in for timber', miss: 'way in for timber', options: ['Side gate', 'Driveway', 'Through the house', 'It is tight'] },
    { id: 'roof', label: 'A roof over the deck?', say: 'Roof', miss: 'roof', options: ['No roof', 'A new roof', 'There is one already'] },
    { id: 'photos', label: 'Photos of the spot?', say: 'Photos', miss: 'photos', options: ['I can send some', 'Not yet'] }
  ];
  // What the picture shows standing on the deck. Real furniture sizes, a rough guide and not a rule:
  // a table 0.8 m deep with a chair pulled out on both sides (0.6 m each) takes 2.0 m.
  const furniture = [
    { from: 1.2, name: 'a bench by the wall' },
    { from: 1.8, name: 'two easy chairs' },
    { from: 2.4, name: 'a table for four' },
    { from: 3.4, name: 'a table and a barbecue' }
  ];
  function fits(depth) {
    let i = 0;
    while (i + 1 < furniture.length && depth >= furniture[i + 1].from - 0.000001) i += 1;
    return i;
  }
  function model(depth) {
    const drop = yard.initialDrop + depth * yard.fallPerMetre;
    return {
      depth,
      width: yard.width,
      drop,
      area: depth * yard.width,
      steps: Math.max(2, Math.ceil((drop - 0.000001) / yard.sampleRise)),
      rail: drop >= yard.railSketchAt - 0.000001,
      fits: fits(depth)
    };
  }
  function snap(value) {
    const clamped = Math.max(yard.depthMin, Math.min(yard.depthMax, value));
    return Math.round(clamped / yard.depthStep) / 10;
  }
  return { yard, model, snap, questions, furniture };
})();
if (typeof module !== 'undefined') module.exports = DECK;
