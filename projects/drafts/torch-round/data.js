// Facts and arithmetic of the page. Nothing in here touches the screen.
(function (scope) {
  // Where each sign sits, as a share of the picture (0 to 1). Measured with the
  // camera of the 3D scene, once for the wide picture and once for the tall one.
  const spots = [
    {
      room: 'Roof space', sign: 'Chewed timber edge', short: 'Chewed edge',
      phrase: 'a chewed timber edge in the roof space',
      wide: [0.6212, 0.4393], tall: [0.5389, 0.5683]
    },
    {
      room: 'Kitchen', sign: 'Small dark droppings', short: 'Droppings',
      phrase: 'small dark droppings on the kitchen floor',
      wide: [0.3678, 0.7401], tall: [0.3044, 0.7149]
    },
    {
      room: 'Wall', sign: 'Notched skirting', short: 'Notches',
      phrase: 'a notched edge on the skirting near the wall',
      wide: [0.7941, 0.7180], tall: [0.7231, 0.6970]
    },
    {
      room: 'Under the floor', sign: 'Mud-like tube', short: 'Mud tube',
      phrase: 'a mud-like tube on an underfloor pier',
      wide: [0.4357, 0.8531], tall: [0.4557, 0.7750]
    },
    {
      room: 'Eave', sign: 'Papery nest', short: 'Nest',
      phrase: 'a papery nest beneath the eave',
      wide: [0.8345, 0.4954], tall: [0.7470, 0.5973]
    }
  ];

  // key, words in the message, words in the line of missing things
  const fields = [
    ['since', 'First noticed', 'when it started'],
    ['children', 'Children in the house', 'children'],
    ['pets', 'Pets in the house', 'pets'],
    ['pregnancy', 'Pregnancy in the house', 'pregnancy'],
    ['roof', 'Way into the roof space', 'roof access'],
    ['floor', 'Way in under the floor', 'underfloor access'],
    ['day', 'Day that suits', 'preferred day'],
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

  // Distance in real pixels from a point (shares of the picture) to a sign.
  function distance(id, x, y, width, height, layout) {
    const at = spots[id][layout || 'wide'];
    return Math.hypot((x - at[0]) * width, (y - at[1]) * height);
  }

  function closest(x, y, width, height, layout) {
    let best = 0;
    spots.forEach((spot, id) => {
      if (distance(id, x, y, width, height, layout) < distance(best, x, y, width, height, layout)) best = id;
    });
    return best;
  }

  // The beam counts as resting on a sign within this many pixels.
  function reach(width) {
    return Math.max(38, width * 0.042);
  }

  // The sign the beam rests on, or -1.
  function resting(x, y, width, height, layout) {
    const id = closest(x, y, width, height, layout);
    return distance(id, x, y, width, height, layout) <= reach(width) ? id : -1;
  }

  // One full stop at the end, however the visitor typed it.
  function closed(text) {
    return /[.!?]$/.test(text) ? text : text + '.';
  }

  function message(list, answers) {
    const parts = ['Hello, could you arrange a pest inspection?'];
    const chosen = list.filter((id, index) => spots[id] && list.indexOf(id) === index);
    const seen = chosen.map(id => spots[id].phrase);
    const custom = (answers.other || '').trim();
    if (seen.length) parts.push('I noticed ' + seen.join('; ') + '.');
    if (custom) parts.push('I also saw: ' + closed(custom));
    const missing = seen.length || custom ? [] : ['signs and where they are'];
    const details = [];
    fields.forEach(([key, label, short]) => {
      const answer = (answers[key] || '').trim();
      if (answer) details.push(label + ': ' + closed(answer));
      else missing.push(short);
    });
    if (details.length) parts.push(details.join('\n'));
    if (missing.length) parts.push('Not said yet: ' + missing.join(', ') + '.');
    return parts.join('\n\n');
  }

  const api = { spots, fields, toggle, closest, resting, reach, message };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else scope.TorchData = api;
})(typeof window !== 'undefined' ? window : globalThis);
