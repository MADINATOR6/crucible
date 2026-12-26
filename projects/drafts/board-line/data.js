/* Facts and arithmetic of the board. No drawing and no page here.
   Workshop units are inches, as shapers write them; centimetres stand beside them. */
(function (root) {
  'use strict';
  const inchCm = 2.54;

  /* Three starting outlines. nose and tail are the widths 12 inches in from each end. */
  const shapes = [
    {key: 'soft', wave: 'small, soft', name: 'Small, soft waves', tail: 'swallow', length: 68, width: 21.25, noseWidth: 15.75, tailWidth: 16, thickness: 2.625},
    {key: 'clean', wave: 'clean, waist to head high', name: 'Clean waves, waist to head high', tail: 'squash', length: 72, width: 20, noseWidth: 12, tailWidth: 14.5, thickness: 2.5},
    {key: 'steep', wave: 'steep, hollow', name: 'Steep, hollow waves', tail: 'round pin', length: 76, width: 19.25, noseWidth: 10.25, tailWidth: 13, thickness: 2.625}
  ];

  /* How far each measure can be pulled, and the step the pencil writes. */
  const limits = {
    length: {min: 62, max: 78, step: 0.25},
    width: {min: 18, max: 23, step: 0.125},
    noseWidth: {min: 9.5, max: 17, step: 0.125},
    tailWidth: {min: 12, max: 17.25, step: 0.125}
  };

  /* Tail ends. end: half width where the rail stops; round: how far the corner is
     rounded; notch: depth of the cut between the two tips of a swallow tail. */
  const tails = {
    'swallow': {end: 4.4, round: 0.35, notch: 4.8},
    'squash': {end: 3, round: 0.9, notch: 0},
    'round pin': {end: 0, round: 0.5, notch: 0}
  };

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  /* The widest point moves forward a little when the nose is fuller than the tail. */
  const widePoint = b => clamp((b.noseWidth - b.tailWidth + 2.75) * 0.42, -1.5, 2.5);

  /* The outline as a function: distance from the tail in, half width out.
     Each side of the widest point is one smooth curve that passes exactly
     through the width given 12 inches in from the end. */
  function outline(b) {
    const end = b.tailEnd || tails[b.tail];
    const half = b.width / 2;
    const middle = b.length / 2 + widePoint(b);
    const front = b.length - middle;
    // A pointed nose aims a little past its tip, which is then rounded off.
    // A full nose is round by itself.
    const point = clamp((0.74 - b.noseWidth / b.width) / 0.14, 0, 1);
    const aim = front + 0.7 * point;
    const cap = 0.9 * point;
    const reach = (share, ratio) => Math.log(clamp(ratio, 0.05, 0.97)) / Math.log(1 - share * share);
    const noseCurve = reach((front - 12) / aim, b.noseWidth / b.width);
    const tailCurve = reach((middle - 12) / middle, (b.tailWidth / 2 - end.end) / (half - end.end));
    return function halfWidth(x) {
      if (x <= 0 || x >= b.length) return 0;
      if (x >= middle) {
        const far = (x - middle) / aim;
        const rail = half * Math.pow(1 - far * far, noseCurve);
        const tip = b.length - x;
        return tip >= cap ? rail : rail * Math.sqrt(1 - Math.pow(1 - tip / cap, 2));
      }
      const back = (middle - x) / middle;
      const rail = end.end + (half - end.end) * Math.pow(1 - back * back, tailCurve);
      if (x >= end.round) return rail;
      const corner = 1 - x / end.round;
      return rail * Math.pow(1 - Math.pow(corner, 2.8), 1 / 2.8);
    };
  }

  /* Half width of the cut in a swallow tail, at a distance from the tail. */
  function notchAt(b, x) {
    const end = b.tailEnd || tails[b.tail];
    if (end.notch <= 0.01 || x >= end.notch || x < 0) return 0;
    return end.end * 0.86 * (1 - x / end.notch);
  }

  /* Area seen from above, in square inches (midpoint rule, quarter-inch strips or finer). */
  function area(b) {
    const halfWidth = outline(b);
    const strips = 640;
    const step = b.length / strips;
    let sum = 0;
    for (let i = 0; i < strips; i += 1) {
      const x = (i + 0.5) * step;
      sum += Math.max(0, halfWidth(x) - notchAt(b, x));
    }
    return 2 * sum * step;
  }

  /* A board is thinner at its ends and round at its rails: this share of
     area x thickness is really foam. An assumption, the same for every outline. */
  const foil = 0.7488;
  const litresExact = b => area(b) * b.thickness * Math.pow(inchCm, 3) * foil / 1000;
  const litres = b => Math.round(litresExact(b));

  const cm = inches => (Math.round(inches * inchCm * 10 + 1e-6) / 10).toFixed(1);
  const metric = inches => cm(inches) + ' cm';
  function inchText(value) {
    const eighths = Math.round(value * 8);
    const whole = Math.floor(eighths / 8);
    let top = eighths % 8;
    let bottom = 8;
    while (top && top % 2 === 0) {
      top /= 2;
      bottom /= 2;
    }
    return whole + (top ? ' ' + top + '/' + bottom : '');
  }
  const width = inches => inchText(inches) + '″';
  function feet(inches) {
    const rounded = Math.round(inches * 8) / 8;
    const whole = Math.floor(rounded / 12);
    return whole + '′ ' + inchText(rounded - whole * 12) + '″';
  }

  /* What the pencil writes: every measure on its step. The board, the litres
     and the message all read this, so they cannot disagree. */
  function measured(b) {
    const out = {tail: b.tail, thickness: b.thickness};
    for (const key of Object.keys(limits)) {
      const l = limits[key];
      out[key] = clamp(Math.round(b[key] / l.step) * l.step, l.min, l.max);
    }
    return out;
  }

  /* 0 is an outline for small, soft waves, 1 for steep, hollow ones. */
  function steepness(b) {
    const parts = [
      (21.25 - b.width) / 2,
      (15.75 - b.noseWidth) / 5.5,
      (16 - b.tailWidth) / 3,
      (b.length / b.width - 3.2) / 0.748
    ];
    const lean = {'swallow': -0.03, 'squash': 0, 'round pin': 0.03}[b.tail];
    const mean = parts.reduce((sum, part) => sum + clamp(part, -0.5, 1.5), 0) / parts.length;
    // The power puts the clean outline in the middle of the scale.
    return Math.pow(clamp(mean + lean, 0, 1), 1.34);
  }
  const waves = [
    [0.12, 'small, soft waves'],
    [0.27, 'soft waves, knee to waist high'],
    [0.42, 'waist-high waves with some push'],
    [0.6, 'clean waves, waist to head high'],
    [0.75, 'clean waves, head high'],
    [0.9, 'head-high waves with steep parts'],
    [2, 'steep, hollow waves']
  ];
  const waveWords = b => waves.find(band => steepness(b) < band[0])[1];

  /* The optional lines on the order card: id, words on the card, words when missing, unit. */
  const fields = [
    ['surfed', 'Time surfing', 'time surfing', ''],
    ['water', 'Waves I ride', 'waves I ride', ''],
    ['current', 'My current board', 'current board', ''],
    ['colour', 'Finish colour', 'colour', ''],
    ['when', 'Date wanted', 'date', ''],
    ['height', 'My height', 'height (optional)', 'cm'],
    ['weight', 'My weight', 'weight (optional)', 'kg']
  ];
  const greeting = 'Hi Shoal Vernier, could we talk about a custom board and a rough price?';

  /* The lines about the board. Both the card and the message use them. */
  function boardLines(b) {
    const m = measured(b);
    return [
      feet(m.length) + ' (' + metric(m.length) + ') long × ' + width(m.width) + ' (' + metric(m.width) + ') wide × ' + width(m.thickness) + ' (' + metric(m.thickness) + ') thick',
      'Nose ' + width(m.noseWidth) + ' and tail ' + width(m.tailWidth) + ', each measured 12″ in from the end',
      m.tail[0].toUpperCase() + m.tail.slice(1) + ' tail, about ' + litres(m) + ' litres',
      'Often drawn for ' + waveWords(m)
    ];
  }

  /* What nobody has said, in one line; empty when everything is there. */
  function missingLine(b, answers) {
    const missing = b ? [] : ['length', 'width', 'nose', 'tail'];
    for (const field of fields) {
      if (!String(answers[field[0]] || '').trim()) missing.push(field[2]);
    }
    return missing.length ? 'Not said yet: ' + missing.join(', ') + '.' : '';
  }

  /* The message. b is null until the visitor has really pulled or tapped something. */
  function docket(b, answers) {
    const paragraphs = [greeting];
    if (b) paragraphs.push('The outline I pulled:\n' + boardLines(b).map(line => line + '.').join('\n'));
    const lines = [];
    for (const field of fields) {
      const value = String(answers[field[0]] || '').trim();
      if (!value) continue;
      const unit = field[3] && /^[\d.,]+$/.test(value) ? ' ' + field[3] : '';
      lines.push(field[1] + ': ' + value + unit + '.');
    }
    if (lines.length) paragraphs.push(lines.join('\n'));
    const missing = missingLine(b, answers);
    if (missing) paragraphs.push(missing);
    return paragraphs.join('\n\n');
  }

  const api = {shapes, limits, tails, outline, notchAt, widePoint, area, litres, litresExact, cm, metric, feet, width, measured, steepness, waveWords, waves, fields, greeting, boardLines, missingLine, docket};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BoardData = api;
})(typeof window === 'object' ? window : {});
