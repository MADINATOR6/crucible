// The four drawings on the flash sheets, drawn for this page in a box of 100 by 100.
// Each line is a list of points around the middle, so that it can be bent over the arm.
(function (root) {
  'use strict';

  // Reads a small part of the SVG path language (M L Q C Z, absolute) into points.
  function trace(d, steps = 10) {
    const words = d.match(/[MLQCZ]|-?[\d.]+/g);
    const points = [];
    let at = 0;
    let order = 'M';
    let from = [0, 0];
    const next = () => [Number(words[at++]), Number(words[at++])];
    while (at < words.length) {
      if (/[MLQCZ]/.test(words[at])) order = words[at++];
      if (order === 'Z') {
        points.push(points[0].slice());
        continue;
      }
      const controls = [from];
      const count = { M: 1, L: 1, Q: 2, C: 3 }[order];
      for (let i = 0; i < count; i++) controls.push(next());
      const to = controls[count];
      if (order === 'M') points.push(to);
      else {
        const n = order === 'L' ? Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 4)) : steps;
        for (let i = 1; i <= n; i++) points.push(blend(controls, i / n));
      }
      from = to;
    }
    return points;
  }

  // De Casteljau: one point on a curve with any number of controls.
  function blend(controls, t) {
    let row = controls;
    while (row.length > 1) {
      row = row.slice(1).map((p, i) => [row[i][0] + (p[0] - row[i][0]) * t, row[i][1] + (p[1] - row[i][1]) * t]);
    }
    return row[0];
  }

  function inside(x, y, shape) {
    let odd = false;
    for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
      const [ax, ay] = shape[i];
      const [bx, by] = shape[j];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) odd = !odd;
    }
    return odd;
  }

  const drawing = () => ({ lines: [], dots: [] });
  const centred = points => points.map(([x, y]) => [(x - 50) / 100, (y - 50) / 100]);

  function line(art, d, width = 1.5) {
    const points = typeof d === 'string' ? trace(d) : d;
    art.lines.push({ p: centred(points), width: width / 100 });
    return points;
  }

  // Whip shading: rows of dots, dense near "from" and thinning out towards "to".
  function whip(art, shape, from, to, step = 2.3) {
    const points = typeof shape === 'string' ? trace(shape) : shape;
    const xs = points.map(p => p[0]);
    const ys = points.map(p => p[1]);
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const reach = dx * dx + dy * dy;
    let row = 0;
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += step * .87) {
      row++;
      let place = 0;
      for (let x = Math.min(...xs) + (row % 2) * step / 2; x <= Math.max(...xs); x += step) {
        place++;
        if (!inside(x, y, points)) continue;
        const far = ((x - from[0]) * dx + (y - from[1]) * dy) / reach;
        if (far > 1) continue;
        if (far > .62 && (place + row) % 2) continue;
        const size = 1.75 - 1.05 * Math.max(0, far);
        art.dots.push({ p: [(x - 50) / 100, (y - 50) / 100], width: size / 100 });
      }
    }
  }

  function fern() {
    const art = drawing();
    const spine = t => blend([[41, 99], [47, 74], [62, 42], [50, 12]], t);
    line(art, Array.from({ length: 34 }, (_, i) => spine(i / 33)), 2.1);
    // The young tip is still rolled up.
    const tip = spine(1);
    const roll = Array.from({ length: 27 }, (_, i) => {
      const a = .1 + i * .33;
      const r = 5.4 * (1 - i / 30);
      return [tip[0] - 5.4 + r * Math.cos(-a), tip[1] + r * Math.sin(-a)];
    });
    line(art, roll, 1.9);
    for (let i = 0; i < 8; i++) {
      for (const side of [-1, 1]) {
        const t = .14 + i * .104 + (side > 0 ? .045 : 0);
        const [x, y] = spine(t);
        const long = 33 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .86 + .16)), .85) + 3;
        const rise = long * (.42 + .25 * t);
        const end = [x + side * long * .9, y - rise];
        const fat = 3 + long * .04;
        const leaf = trace(`M${x} ${y} C${x + side * long * .22} ${y - rise * .1 - fat} ${x + side * long * .66} ${y - rise * .62 - fat} ${end[0]} ${end[1]} C${x + side * long * .74} ${y - rise * .5 + fat * .7} ${x + side * long * .3} ${y - rise * .1 + fat * .8} ${x} ${y}`, 8);
        line(art, leaf, 1.4);
        line(art, `M${x} ${y} Q${x + side * long * .42} ${y - rise * .3} ${x + side * long * .72} ${y - rise * .7}`, .85);
        whip(art, leaf, [x, y], [x + side * long * .8, y - rise * .7], 1.9);
      }
    }
    return art;
  }

  function wave() {
    const art = drawing();
    const back = 'M2 80 C20 78 20 50 33 32 C44 17 62 11 76 17 C90 23 96 37 91 51';
    const foam = 'M91 51 C89 45 85 44 83 47 C86 52 82 57 78 56 C79 50 75 47 72 50 C75 55 70 60 66 58 C67 52 63 50 60 53';
    const barrel = 'M60 53 C49 57 46 71 57 78 C68 85 84 82 98 76';
    line(art, back, 2.3);
    line(art, foam, 2);
    line(art, barrel, 2.1);
    line(art, 'M2 80 C16 88 28 78 40 85 C54 94 72 90 98 76', 2.1);
    // The curl under the lip.
    line(art, 'M83 47 C84 38 77 30 67 31 C55 32 45 43 43 57', 1.4);
    line(art, 'M72 50 C71 43 66 40 60 43 C52 47 47 55 46 65', 1.2);
    // Water drawn up the back.
    line(art, 'M12 80 C27 74 29 52 40 38 C49 27 60 21 72 23', 1.4);
    line(art, 'M22 80 C34 73 35 60 42 49', 1.2);
    line(art, 'M31 81 C40 77 40 70 42 64', 1.1);
    line(art, 'M56 85 C68 90 80 87 90 82', 1.1);
    for (const [x, y, r] of [[97, 27, 2.1], [89, 12, 2.7], [99, 40, 1.4], [79, 6, 1.6]]) {
      line(art, Array.from({ length: 13 }, (_, i) => [x - 2 + r * Math.cos(i * Math.PI / 6), y + r * Math.sin(i * Math.PI / 6)]), 1.2);
    }
    whip(art, 'M43 57 C45 43 55 32 67 31 C77 30 84 38 83 47 C79 45 75 46 72 50 C71 43 66 40 60 43 C52 47 47 55 46 65 Z', [50, 58], [80, 33]);
    whip(art, 'M2 80 C20 78 20 50 33 32 L40 38 C29 52 27 74 12 80 Z', [8, 84], [34, 36]);
    whip(art, 'M22 80 C34 73 35 60 42 49 L46 65 C46 72 50 76 57 78 L56 85 L40 85 Z', [38, 88], [44, 56]);
    whip(art, 'M57 78 C68 85 84 82 98 76 C80 86 66 88 56 85 Z', [58, 84], [96, 76]);
    return art;
  }

  function swallow() {
    const art = drawing();
    const upper = 'M35 39 C40 23 58 7 96 3 C93 10 87 14 81 16 C85 17 86 19 85 20 C81 25 75 27 70 28 C74 29 75 31 74 33 C70 37 65 38 61 39 C64 40 65 42 64 44 C61 47 58 48 55 49';
    const lower = 'M33 56 C32 72 38 90 58 99 C59 93 58 88 55 84 C58 84 60 82 60 80 C59 76 56 72 52 70 C55 70 56 68 55 66 C54 63 52 61 50 59';
    const head = 'M33 56 C27 60 20 57 17 51 L6 49 L16 45 C18 37 27 33 35 39';
    const tail = 'M55 49 C67 50 82 52 99 45 C92 55 82 60 73 60 C80 65 88 73 92 85 C80 80 66 71 54 59';
    line(art, upper, 2.2);
    line(art, lower, 2.2);
    line(art, head, 2.2);
    line(art, tail, 2.2);
    // Coverts, then the long feathers.
    line(art, 'M41 41 C47 29 60 19 79 13', 1.4);
    line(art, 'M45 44 C50 37 58 31 68 28', 1.2);
    line(art, 'M85 20 C76 21 68 22 61 26', 1);
    line(art, 'M74 33 C67 32 60 33 54 36', 1);
    line(art, 'M64 44 C58 42 53 42 49 43', 1);
    line(art, 'M38 60 C38 71 43 83 51 90', 1.4);
    line(art, 'M43 60 C43 67 46 73 51 77', 1.2);
    line(art, 'M60 80 C55 79 50 76 47 72', 1);
    line(art, 'M55 66 C52 66 49 64 47 62', 1);
    line(art, 'M57 52 C66 54 74 55 84 52', 1);
    line(art, 'M58 57 C66 61 75 67 82 74', 1);
    // Throat, cheek and eye.
    line(art, 'M17 51 C24 52 29 49 33 44', 1.3);
    line(art, 'M16 45 C19 47 22 47 24 45', 1);
    line(art, 'M23.4 42 L24.2 42.4', 2.6);
    whip(art, 'M35 39 C40 23 58 7 96 3 L79 13 C60 19 47 29 41 41 Z', [36, 38], [84, 6], 2.1);
    whip(art, 'M33 56 C32 72 38 90 58 99 L51 90 C43 83 38 71 38 60 Z', [34, 56], [52, 96], 2.1);
    whip(art, 'M41 41 C44 45 49 45 55 49 L54 59 C48 60 42 60 36 58 C40 52 40 46 37 42 Z', [56, 54], [36, 50], 2.1);
    whip(art, 'M55 49 C67 50 82 52 99 45 C92 55 82 60 73 60 C80 65 88 73 92 85 C80 80 66 71 54 59 Z', [54, 54], [80, 58], 2.1);
    whip(art, 'M16 45 C18 37 27 33 35 39 L33 44 C30 47 27 47 24 45 Z', [34, 37], [16, 44], 1.9);
    return art;
  }

  function stars() {
    const art = drawing();
    const star = (x, y, big, turn, width) => {
      const small = big * .4;
      const corner = i => {
        const a = turn + i * Math.PI / 5;
        const r = i % 2 ? small : big;
        return [x + r * Math.sin(a), y - r * Math.cos(a)];
      };
      const outline = Array.from({ length: 11 }, (_, i) => corner(i));
      line(art, outline.flatMap((p, i) => i ? [blend([outline[i - 1], p], .5), p] : [p]), width);
      for (let i = 0; i < 10; i++) {
        line(art, [[x, y], blend([[x, y], corner(i)], .5), corner(i)], width * .55);
        if (i % 2 === 0) whip(art, [[x, y], corner(i), corner(i + 1), [x, y]], [x, y], corner(i).map((n, k) => n + (n - [x, y][k]) * .15), width > 1.8 ? 2 : 1.6);
      }
    };
    star(53, 47, 33, .12, 2.2);
    star(17, 76, 14, -.3, 1.7);
    star(87, 87, 11, .35, 1.6);
    star(14, 25, 8, .2, 1.4);
    for (const [x, y] of [[29, 91], [92, 15], [70, 92], [5, 50]]) line(art, [[x, y], [x + .1, y]], 2.4);
    return art;
  }

  // Brings the longest side to exactly 1 and the middle to 0, so that "10 cm" means the whole drawing.
  function measured(art) {
    const all = art.lines.flatMap(l => l.p);
    const side = k => [Math.min(...all.map(p => p[k])), Math.max(...all.map(p => p[k]))];
    const [x, y] = [side(0), side(1)];
    const long = Math.max(x[1] - x[0], y[1] - y[0]);
    const fit = part => ({
      p: typeof part.p[0] === 'number' ? move(part.p) : part.p.map(move),
      width: part.width / long
    });
    const move = p => [(p[0] - (x[0] + x[1]) / 2) / long, (p[1] - (y[0] + y[1]) / 2) / long];
    return { lines: art.lines.map(fit), dots: art.dots.map(fit) };
  }

  const api = { fern: measured(fern()), wave: measured(wave()), swallow: measured(swallow()), stars: measured(stars()) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.InkFlash = api;
})(typeof window === 'undefined' ? globalThis : window);
