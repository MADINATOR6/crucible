/* Original sample blanks. Inches in the workshop; centimetres on the docket. */
(function (root) {
  'use strict';
  const shapes = [
    {key: 'soft', wave: 'Small & soft', name: 'Soft shoulder', nose: 'Full', tail: 'Swallow', length: 68, width: 21.25, thickness: 2.625, foil: 0.58},
    {key: 'clean', wave: 'Clean & medium', name: 'Open face', nose: 'Balanced', tail: 'Squash', length: 72, width: 20, thickness: 2.5, foil: 0.56},
    {key: 'steep', wave: 'Steep', name: 'Hollow face', nose: 'Pulled-in', tail: 'Round pin', length: 76, width: 19.25, thickness: 2.625, foil: 0.53}
  ];
  const inchCm = 2.54;
  const metric = inches => (inches * inchCm).toFixed(1) + ' cm';
  const feet = inches => Math.floor(inches / 12) + '′ ' + (inches % 12) + '″';
  const width = inches => inches + '″';
  const litres = s => Math.round(s.length * s.width * s.thickness * Math.pow(inchCm, 3) * s.foil / 1000);
  const fields = [
    ['surfed', 'Time surfing', 'time surfing'],
    ['water', 'Waves I ride', 'waves I ride'],
    ['current', 'My current board', 'current board'],
    ['colour', 'Finish colour', 'colour'],
    ['when', 'Date wanted', 'date'],
    ['height', 'My height', 'height (optional)'],
    ['weight', 'My weight', 'weight (optional)']
  ];
  function docket(shapeIndex, answers) {
    const paragraphs = ['Hi Shoal Vernier, could we talk about a custom board and a rough price?'];
    const lines = [];
    const missing = [];
    if (shapeIndex !== null) {
      const s = shapes[shapeIndex];
      lines.push('Starting outline: ' + s.name + '. ' + feet(s.length) + ' (' + metric(s.length) + ') long × ' + width(s.width) + ' (' + metric(s.width) + ') wide. ' + s.nose + ' nose, ' + s.tail.toLowerCase() + ' tail. Rough volume: ' + litres(s) + ' L.');
    } else {
      missing.push('length', 'width', 'nose', 'tail');
    }
    for (const field of fields) {
      const value = String(answers[field[0]] || '').trim();
      if (!value) {
        missing.push(field[2]);
      } else {
        const unit = field[0] === 'height' ? ' cm' : field[0] === 'weight' ? ' kg' : '';
        lines.push(field[1] + ': ' + value + unit + '.');
      }
    }
    if (lines.length) paragraphs.push(lines.join('\n'));
    if (missing.length) paragraphs.push('Not said yet: ' + missing.join(', ') + '.');
    return paragraphs.join('\n\n');
  }
  const api = {shapes, metric, feet, width, litres, fields, docket};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BoardData = api;
})(typeof window === 'object' ? window : {});
