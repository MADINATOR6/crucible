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
    shadedDepth: 1.18,
    boardWidth: 0.09,
    boardPitch: 0.095,
    boardThickness: 0.019
  };
  const questions = [
    { id: 'ground', label: 'Ground under the deck', missing: 'ground', options: ['Lawn or soil', 'Concrete or paving', 'Mixed surfaces', 'I’m unsure'] },
    { id: 'access', label: 'Way in for timber', missing: 'timber access', options: ['Side gate', 'Driveway', 'Through the house', 'Access is tight', 'I’m unsure'] },
    { id: 'roof', label: 'Roof over the deck', missing: 'roof preference', options: ['No roof wanted', 'A new roof wanted', 'An existing roof above', 'I’m unsure'] },
    { id: 'photos', label: 'Photos', missing: 'photos', options: ['I can share photos', 'I don’t have photos yet'] }
  ];
  function model(depth) {
    const drop = yard.initialDrop + depth * yard.fallPerMetre;
    return {
      depth,
      width: yard.width,
      drop,
      area: depth * yard.width,
      steps: Math.max(2, Math.ceil((drop - 0.000001) / yard.sampleRise)),
      rail: drop >= yard.railSketchAt - 0.000001,
      sunny: Math.round(100 * Math.max(0, depth - yard.shadedDepth) / depth)
    };
  }
  function snap(value) {
    const clamped = Math.max(yard.depthMin, Math.min(yard.depthMax, value));
    return Math.round(clamped / yard.depthStep) / 10;
  }
  return { yard, model, snap, questions };
})();
