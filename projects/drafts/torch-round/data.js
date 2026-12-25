// The five spots are measured on the original rendered section, in percentages.
(function (scope) {
  const spots = [
    { room: 'Roof space', sign: 'Chewed timber edge', phrase: 'a chewed timber edge in the roof space', x: 61.12, y: 40.21, glyph: 'timber' },
    { room: 'Kitchen', sign: 'Small dark droppings', phrase: 'small dark droppings on the kitchen floor', x: 24.29, y: 69.88, glyph: 'pellets' },
    { room: 'Wall', sign: 'Notched skirting', phrase: 'a notched edge on the skirting near the wall', x: 78.42, y: 65.72, glyph: 'timber' },
    { room: 'Underfloor', sign: 'Mud-like tube', phrase: 'a mud-like tube on an underfloor pier', x: 47.56, y: 84.51, glyph: 'tube' },
    { room: 'Eave', sign: 'Papery nest', phrase: 'a papery nest beneath the eave', x: 86.57, y: 46.32, glyph: 'nest' }
  ];
  const fields = [
    ['since', 'First noticed', 'when it started'],
    ['children', 'Children in the house', 'children'],
    ['pets', 'Pets in the house', 'pets'],
    ['pregnancy', 'Pregnancy in the house', 'pregnancy'],
    ['roof', 'Roof access', 'roof access'],
    ['floor', 'Underfloor access', 'underfloor access'],
    ['day', 'Preferred day', 'preferred day'],
    ['photos', 'Photos', 'photos']
  ];
  function hasSelection(list, id) {
    return list.indexOf(id) >= 0;
  }
  function toggle(list, id) {
    if (!Number.isInteger(id) || !spots[id]) return list.slice();
    if (hasSelection(list, id)) return list.filter(value => value !== id);
    return list.concat(id);
  }
  // Compare real pixel distances, including in the non-square source plate.
  function closest(x, y, width, height) {
    let best = 0;
    let distance = Infinity;
    spots.forEach((spot, id) => {
      const dx = (x - spot.x) * width / 100;
      const dy = (y - spot.y) * height / 100;
      const current = dx * dx + dy * dy;
      if (current < distance) {
        distance = current;
        best = id;
      }
    });
    return best;
  }
  function message(list, answers) {
    const lines = ['Hello, could you arrange a pest inspection?'];
    const chosen = list.filter((id, index) => spots[id] && list.indexOf(id) === index);
    const seen = chosen.map(id => spots[id].phrase);
    const custom = (answers.other || '').trim();
    if (seen.length) lines.push('I noticed ' + seen.join('; ') + '.');
    if (custom) lines.push('Other observation: ' + custom);
    const missing = seen.length || custom ? [] : ['signs and locations'];
    fields.forEach(([key, label, short]) => {
      const answer = (answers[key] || '').trim();
      if (answer) lines.push(label + ': ' + answer + '.');
      else missing.push(short);
    });
    if (missing.length) lines.push('Not said yet: ' + missing.join(', ') + '.');
    return lines.join('\n\n');
  }
  const api = { spots, fields, toggle, closest, message };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else scope.TorchData = api;
})(typeof window !== 'undefined' ? window : globalThis);
