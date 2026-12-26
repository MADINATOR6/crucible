// Everything the page knows: the arm as it was measured in Blender, its three places,
// the arithmetic that bends a drawing over it, and the words of the message.
// The arm is an imaginary plaster cast. Nothing here measures a visitor.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const art = node ? require('./flash') : root.InkFlash;

  // One line across the arm every 1.5 cm, from the shoulder to the wrist, all in centimetres:
  // middle x, y | direction across x, y | visible skin from, to | then 13 places across the line,
  // evenly spaced on the skin. Near the edges the skin turns away, so the places crowd together.
  const arm = {
    step: 1.5,
    lines: [
      [25.35, 26.89, 0.883, -0.469, -8.98, 9.2, -6.45, -6.01, -5.22, -4.1, -2.81, -1.39, 0.11, 1.61, 3.01, 4.24, 5.26, 6.0, 6.45],
      [24.64, 25.57, 0.855, -0.519, -9.06, 9.38, -6.7, -6.2, -5.3, -4.1, -2.79, -1.37, 0.16, 1.67, 3.06, 4.31, 5.39, 6.22, 6.7],
      [23.85, 24.29, 0.826, -0.564, -9.16, 9.56, -6.92, -6.35, -5.37, -4.09, -2.78, -1.35, 0.2, 1.73, 3.12, 4.37, 5.53, 6.41, 6.92],
      [22.92, 23.12, 0.801, -0.599, -9.23, 9.65, -7.05, -6.45, -5.4, -4.08, -2.78, -1.35, 0.21, 1.75, 3.14, 4.39, 5.6, 6.54, 7.06],
      [21.9, 22.02, 0.781, -0.624, -9.21, 9.57, -7.07, -6.46, -5.39, -4.04, -2.77, -1.36, 0.18, 1.71, 3.08, 4.32, 5.57, 6.55, 7.09],
      [20.85, 20.95, 0.769, -0.639, -9.08, 9.41, -6.98, -6.37, -5.29, -3.95, -2.72, -1.35, 0.17, 1.67, 3.0, 4.21, 5.47, 6.46, 7.0],
      [19.83, 19.85, 0.762, -0.647, -8.86, 9.38, -6.82, -6.21, -5.12, -3.79, -2.6, -1.24, 0.25, 1.71, 2.99, 4.18, 5.4, 6.3, 6.82],
      [18.89, 18.68, 0.755, -0.656, -8.6, 9.52, -6.63, -6.01, -4.9, -3.6, -2.41, -1.03, 0.45, 1.84, 3.07, 4.27, 5.37, 6.12, 6.6],
      [18.03, 17.45, 0.743, -0.669, -8.43, 9.71, -6.46, -5.83, -4.73, -3.47, -2.27, -0.86, 0.62, 1.94, 3.17, 4.38, 5.33, 5.95, 6.42],
      [17.13, 16.25, 0.725, -0.688, -8.45, 9.78, -6.35, -5.74, -4.7, -3.47, -2.26, -0.85, 0.64, 1.93, 3.2, 4.43, 5.27, 5.84, 6.33],
      [16.1, 15.16, 0.702, -0.712, -8.56, 9.75, -6.34, -5.75, -4.74, -3.52, -2.31, -0.92, 0.57, 1.88, 3.24, 4.49, 5.29, 5.84, 6.33],
      [14.94, 14.21, 0.679, -0.734, -8.53, 9.71, -6.41, -5.79, -4.75, -3.51, -2.28, -0.93, 0.56, 1.92, 3.35, 4.63, 5.43, 5.94, 6.39],
      [13.76, 13.29, 0.661, -0.751, -8.35, 9.62, -6.49, -5.84, -4.75, -3.44, -2.17, -0.85, 0.61, 2.0, 3.45, 4.76, 5.61, 6.07, 6.47],
      [12.57, 12.37, 0.651, -0.759, -8.17, 9.47, -6.53, -5.9, -4.79, -3.44, -2.11, -0.8, 0.64, 2.01, 3.46, 4.79, 5.71, 6.16, 6.53],
      [11.39, 11.44, 0.651, -0.759, -8.06, 9.29, -6.54, -5.93, -4.87, -3.51, -2.12, -0.8, 0.61, 1.95, 3.36, 4.72, 5.71, 6.18, 6.54],
      [10.23, 10.49, 0.659, -0.752, -7.94, 9.08, -6.48, -5.91, -4.88, -3.56, -2.15, -0.82, 0.57, 1.88, 3.25, 4.61, 5.64, 6.14, 6.48],
      [9.09, 9.52, 0.672, -0.74, -7.77, 8.83, -6.35, -5.79, -4.8, -3.51, -2.13, -0.83, 0.53, 1.82, 3.16, 4.49, 5.51, 6.01, 6.34],
      [8.0, 8.49, 0.685, -0.728, -7.55, 8.56, -6.13, -5.58, -4.62, -3.37, -2.06, -0.82, 0.5, 1.78, 3.08, 4.37, 5.32, 5.79, 6.12],
      [6.96, 7.41, 0.695, -0.719, -7.29, 8.22, -5.84, -5.31, -4.37, -3.17, -1.97, -0.82, 0.46, 1.69, 2.95, 4.17, 5.05, 5.48, 5.81],
      [5.9, 6.35, 0.697, -0.717, -7.02, 7.73, -5.5, -4.99, -4.09, -2.99, -1.95, -0.87, 0.34, 1.5, 2.69, 3.84, 4.66, 5.09, 5.41],
      [4.88, 5.25, 0.685, -0.728, -6.79, 7.11, -5.11, -4.64, -3.82, -2.88, -2.01, -0.99, 0.15, 1.23, 2.31, 3.38, 4.18, 4.65, 4.97],
      [3.86, 4.15, 0.654, -0.756, -6.53, 6.49, -4.73, -4.3, -3.58, -2.83, -2.06, -1.09, -0.02, 0.99, 1.96, 2.95, 3.75, 4.25, 4.57],
      [2.83, 3.06, 0.599, -0.801, -6.17, 6.07, -4.47, -4.07, -3.43, -2.77, -2.0, -1.06, -0.05, 0.9, 1.8, 2.71, 3.49, 4.04, 4.37],
      [1.78, 1.99, 0.516, -0.856, -5.9, 5.97, -4.47, -4.08, -3.46, -2.74, -1.89, -0.94, 0.04, 0.97, 1.86, 2.71, 3.5, 4.1, 4.46],
      [0.56, 1.13, 0.414, -0.91, -5.9, 6.12, -4.71, -4.3, -3.64, -2.81, -1.86, -0.88, 0.11, 1.07, 1.99, 2.86, 3.66, 4.34, 4.75],
      [-0.89, 0.78, 0.307, -0.952, -6.1, 6.33, -5.0, -4.58, -3.87, -2.95, -1.94, -0.91, 0.11, 1.12, 2.07, 2.97, 3.82, 4.56, 5.0],
      [-2.39, 0.75, 0.216, -0.976, -6.3, 6.45, -5.2, -4.75, -4.02, -3.07, -2.02, -0.97, 0.07, 1.11, 2.08, 3.0, 3.88, 4.66, 5.14],
      [-3.89, 0.72, 0.15, -0.989, -6.42, 6.49, -5.3, -4.84, -4.09, -3.12, -2.06, -1.02, 0.03, 1.08, 2.07, 3.0, 3.9, 4.72, 5.23],
      [-5.38, 0.57, 0.108, -0.994, -6.47, 6.5, -5.33, -4.87, -4.11, -3.12, -2.06, -1.05, 0.01, 1.06, 2.07, 3.01, 3.92, 4.77, 5.29],
      [-6.87, 0.39, 0.082, -0.997, -6.42, 6.42, -5.26, -4.82, -4.06, -3.06, -2.03, -1.05, 0.0, 1.04, 2.06, 2.99, 3.9, 4.75, 5.26],
      [-8.36, 0.27, 0.065, -0.998, -6.21, 6.21, -5.08, -4.65, -3.91, -2.94, -1.96, -1.03, -0.0, 1.01, 2.0, 2.9, 3.79, 4.6, 5.09],
      [-9.86, 0.19, 0.052, -0.999, -5.86, 5.84, -4.79, -4.38, -3.67, -2.76, -1.86, -0.97, -0.01, 0.95, 1.89, 2.73, 3.57, 4.33, 4.79],
      [-11.36, 0.14, 0.039, -0.999, -5.4, 5.38, -4.42, -4.04, -3.38, -2.55, -1.73, -0.9, -0.01, 0.88, 1.74, 2.52, 3.29, 3.98, 4.41],
      [-12.86, 0.08, 0.026, -1.0, -4.91, 4.9, -4.02, -3.68, -3.07, -2.32, -1.58, -0.82, -0.01, 0.81, 1.59, 2.3, 3.0, 3.63, 4.02],
      [-14.36, 0.04, 0.015, -1.0, -4.44, 4.47, -3.65, -3.32, -2.76, -2.09, -1.42, -0.72, 0.01, 0.75, 1.46, 2.11, 2.74, 3.31, 3.65],
      [-15.86, 0.05, 0.007, -1.0, -4.05, 4.13, -3.33, -3.02, -2.5, -1.89, -1.28, -0.64, 0.04, 0.72, 1.36, 1.96, 2.54, 3.04, 3.35],
      [-17.36, 0.08, 0.002, -1.0, -3.77, 3.86, -3.11, -2.8, -2.31, -1.75, -1.18, -0.59, 0.04, 0.68, 1.28, 1.83, 2.37, 2.83, 3.12],
      [-18.86, 0.11, 0.002, -1.0, -3.62, 3.66, -2.96, -2.67, -2.21, -1.68, -1.14, -0.58, 0.02, 0.62, 1.2, 1.73, 2.24, 2.69, 2.96],
      [-20.36, 0.13, 0.006, -1.0, -3.54, 3.5, -2.89, -2.61, -2.17, -1.67, -1.14, -0.6, -0.02, 0.56, 1.13, 1.65, 2.16, 2.6, 2.88],
      [-21.86, 0.13, 0.014, -1.0, -3.52, 3.4, -2.86, -2.6, -2.18, -1.69, -1.17, -0.63, -0.06, 0.51, 1.07, 1.6, 2.12, 2.56, 2.84],
      [-23.36, 0.11, 0.025, -1.0, -3.54, 3.32, -2.85, -2.61, -2.22, -1.74, -1.22, -0.67, -0.11, 0.46, 1.02, 1.57, 2.1, 2.54, 2.82],
      [-24.86, 0.05, 0.037, -0.999, -3.58, 3.27, -2.85, -2.64, -2.27, -1.8, -1.27, -0.72, -0.16, 0.41, 0.98, 1.54, 2.08, 2.53, 2.8]
    ]
  };

  // The four pictures of the same table: middle of the picture on the arm, turn, height and width in cm.
  // style.css holds the same numbers; check.mjs compares them.
  const views = {
    wide: { x: -4, y: 9, roll: 0, h: 42, w: 84 },
    desk: { x: -4, y: 12.5, roll: 0, h: 52.5, w: 84 },
    mid: { x: -9, y: 5, roll: 30, h: 80, w: 76 },
    tall: { x: -7, y: 10, roll: 62, h: 86, w: 51.6 }
  };

  const limits = { cm: [3, 14], along: [2, 60], reach: .55 };
  // Centimetres from the broken edge at the shoulder down to the wrist.
  const places = {
    shoulder: { label: 'Shoulder', from: 0, to: 14.5, at: 8 },
    upper: { label: 'Upper arm', from: 14.5, to: 35, at: 23.5 },
    forearm: { label: 'Forearm', from: 35, to: 62, at: 46 }
  };
  const drawings = { fern: 'Fern', wave: 'Wave', swallow: 'Swallow', stars: 'Stars' };
  const sample = { motif: 'fern', along: 23.5, side: 0, cm: 12, turn: 0, style: 'Line' };

  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const mix = (a, b, f) => a + (b - a) * f;

  // How far from the middle line a point lies that is v centimetres along the skin.
  function across(line, v) {
    const [from, to] = [line[4], line[5]];
    const f = clamp((v - from) / (to - from), 0, 1) * 12;
    const i = Math.min(11, Math.floor(f));
    return mix(line[6 + i], line[7 + i], f - i);
  }

  // Skin (u down the arm, v around it) to the arm's own flat picture (x, y), and whether it can be seen.
  function skin(u, v) {
    const last = arm.lines.length - 1;
    const f = u / arm.step;
    const i = clamp(Math.floor(f), 0, last - 1);
    const t = f - i;
    const spots = [i - 1, i, i + 1, i + 2].map(n => {
      const line = arm.lines[clamp(n, 0, last)];
      const d = across(line, v);
      return [line[0] + line[2] * d, line[1] + line[3] * d];
    });
    const curve = k => {
      const [a, b, c, d] = spots.map(p => p[k]);
      if (t < 0 || t > 1 || i < 1 || i > last - 2) return mix(b, c, t);
      return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    };
    const s = clamp(t, 0, 1);
    const from = mix(arm.lines[i][4], arm.lines[i + 1][4], s);
    const to = mix(arm.lines[i][5], arm.lines[i + 1][5], s);
    return { x: curve(0), y: curve(1), seen: v > from && v < to, from, to };
  }

  // A point of the drawing (-.5 to .5) on the skin: centimetres first, then the bend.
  function project(point, s) {
    const a = s.turn * Math.PI / 180;
    const v = s.cm * (point[0] * Math.cos(a) - point[1] * Math.sin(a));
    const u = s.cm * (point[0] * Math.sin(a) + point[1] * Math.cos(a));
    return skin(s.along + u, s.side + v);
  }

  // The other way: a place in the arm's flat picture to the skin.
  function nearest(x, y) {
    let best = null;
    const last = arm.lines.length - 1;
    for (let i = 0; i < last; i++) {
      const [a, b] = [arm.lines[i], arm.lines[i + 1]];
      const off = l => (x - l[0]) * l[3] * -1 + (y - l[1]) * l[2];
      const [p, q] = [off(a), off(b)];
      if (p * q > 0 && !(i === 0 && Math.abs(p) < Math.abs(q)) && !(i === last - 1 && Math.abs(q) < Math.abs(p))) continue;
      const t = clamp(p === q ? 0 : p / (p - q), 0, 1);
      const line = a.map((n, k) => mix(n, b[k], t));
      const d = (x - line[0]) * line[2] + (y - line[1]) * line[3];
      const over = Math.max(0, d - line[18], line[6] - d, Math.hypot(x - line[0], y - line[1]) - Math.abs(d) - .5);
      if (best && best.over <= over && best.d <= Math.abs(d)) continue;
      if (best && best.over < over) continue;
      let k = 0;
      while (k < 11 && line[7 + k] < d) k++;
      const f = clamp((d - line[6 + k]) / (line[7 + k] - line[6 + k]), 0, 1);
      best = { along: (i + t) * arm.step, side: mix(line[4], line[5], (k + f) / 12), over, d: Math.abs(d) };
    }
    return best;
  }

  // Keeps the middle of the drawing where a good part of it can be seen.
  function settle(s) {
    const cm = clamp(Math.round(s.cm * 2) / 2, ...limits.cm);
    const along = clamp(s.along, limits.along[0] + cm / 2, limits.along[1] - cm / 2);
    const { from, to } = skin(along, 0);
    let turn = Math.round(s.turn);
    while (turn > 180) turn -= 360;
    while (turn <= -180) turn += 360;
    return Object.assign({}, s, { cm, along, side: clamp(s.side, from * limits.reach, to * limits.reach), turn });
  }

  const placeOf = along => Object.keys(places).find(k => along < places[k].to) || 'forearm';
  const round = n => Math.round(n * 100) / 100;

  // The drawing as SVG paths. Lines stop where the skin turns out of sight.
  function render(s, flat = false) {
    const scale = flat ? 100 : s.cm;
    const put = flat ? p => ({ x: p[0] * 100, y: p[1] * -100, seen: true }) : p => project(p, s);
    const paths = art[s.motif].lines.map(line => {
      let d = '';
      let down = false;
      for (const point of line.p) {
        const at = put(point);
        if (at.seen) d += (down ? 'L' : 'M') + round(at.x) + ' ' + round(-at.y);
        down = at.seen;
      }
      return d && '<path stroke-width="' + round(line.width * scale) + '" d="' + d + '"/>';
    });
    if (s.style === 'Shaded') {
      const sizes = {};
      for (const dot of art[s.motif].dots) {
        const at = put(dot.p);
        if (!at.seen) continue;
        const key = Math.round(dot.width * 400) / 400;
        sizes[key] = (sizes[key] || '') + 'M' + round(at.x) + ' ' + round(-at.y) + 'h0';
      }
      for (const key of Object.keys(sizes)) {
        paths.push('<path class="dots" stroke-width="' + round(key * scale) + '" d="' + sizes[key] + '"/>');
      }
    }
    return paths.join('');
  }

  // The words. "mine" is false until the visitor has changed something: the example never goes in.
  const inWords = {
    shoulder: ['near the top', 'around the middle', 'near the upper arm'],
    upper: ['towards the shoulder', 'around the middle', 'towards the elbow'],
    forearm: ['towards the elbow', 'around the middle', 'towards the wrist']
  };
  function where(s) {
    const key = placeOf(s.along);
    const f = (s.along - places[key].from) / (places[key].to - places[key].from);
    return { label: places[key].label.toLowerCase(), part: inWords[key][f < .33 ? 0 : f > .67 ? 2 : 1] };
  }
  const size = s => 'about ' + s.cm + ' cm';
  const tilt = s => s.turn ? 'turned ' + Math.abs(s.turn) + '° ' + (s.turn > 0 ? 'clockwise' : 'anticlockwise') : '';

  function goesIn(s, mine) {
    if (!mine) return 'Nothing yet: this is our example.';
    const parts = [drawings[s.motif], where(s).label, size(s), tilt(s).replace(/ (anti)?clockwise/, ''), s.style.toLowerCase()];
    return 'Goes in the message: ' + parts.filter(Boolean).join(', ') + '.';
  }

  const open = { idea: 'your idea in words', first: 'first tattoo or not', cover: 'cover-up or not', day: 'day to talk', photos: 'reference pictures' };

  function message(s, mine, extra) {
    const lines = ['Hi, could we talk about a tattoo?'];
    if (mine) {
      const spot = where(s);
      lines.push('Drawing: ' + drawings[s.motif] + ' from your flash sheets, ' + (s.style === 'Line' ? 'line only' : 'shaded') + '.');
      lines.push('Place: ' + spot.label + ', ' + spot.part + '.');
      lines.push('Size: ' + size(s) + ' along the longest side' + (tilt(s) ? ', ' + tilt(s) : '') + '.');
    }
    if (extra.idea) lines.push('My idea: ' + extra.idea.replace(/[.\s]+$/, '') + '.');
    if (extra.first) lines.push(extra.first === 'Yes' ? 'This would be my first tattoo.' : 'I already have a tattoo.');
    if (extra.cover) lines.push(extra.cover === 'Yes' ? 'It should cover an old tattoo.' : 'It is not a cover-up.');
    if (extra.day) lines.push('Good day to talk: ' + extra.day.replace(/[.\s]+$/, '') + '.');
    if (extra.photos) lines.push(extra.photos === 'Yes' ? 'I have reference pictures and will send them separately.' : 'I have no reference pictures yet.');
    const missing = mine ? [] : ['drawing, place and size'];
    for (const key of Object.keys(open)) if (!extra[key]) missing.push(open[key]);
    if (missing.length) lines.push('Not said yet: ' + missing.join(', ') + '.');
    return lines.join('\n');
  }

  const api = { art, arm, views, limits, places, drawings, sample, clamp, skin, project, nearest, settle, placeOf, render, where, goesIn, message };
  if (node) module.exports = api;
  else root.InkData = api;
})(typeof window === 'undefined' ? globalThis : window);
