// Local model. Dimensions are sample bounding boxes in metres, not measured customer waste.
(function (root) {
  'use strict';
  const items = [
    { id: 'chair', name: 'Armchair', plural: 'armchairs', group: 'Household', dims: [1, 0.8, 0.75] },
    { id: 'boxes', name: 'Boxes', plural: 'box bundles', singular: 'box bundle', group: 'Household', dims: [1, 0.8, 0.5] },
    { id: 'timber', name: 'Offcuts', plural: 'offcut bundles', singular: 'offcut bundle', group: 'Household', dims: [1.5, 0.5, 0.4] },
    { id: 'bricks', name: 'Bricks', plural: 'brick piles', singular: 'brick pile', group: 'Heavy', dims: [1, 0.5, 0.5] },
    { id: 'soil', name: 'Soil', plural: 'soil piles', singular: 'soil pile', group: 'Heavy', dims: [1, 1, 0.5] }
  ];
  const sizes = [2, 4, 6, 8];
  // Inside measures in metres. floor and rim are lengths, the ends slope outwards between them.
  // low is the loading edge in the middle, high the raised corners. Illustrative, not a maker's drawing.
  const skips = {
    2: { floor: 1.55, rim: 2.1, width: 1.4, low: 0.78, high: 0.95 },
    4: { floor: 2.2, rim: 3.1, width: 1.5, low: 1, high: 1.18 },
    6: { floor: 2.6, rim: 3.65, width: 1.6, low: 1.2, high: 1.38 },
    8: { floor: 2.95, rim: 4.1, width: 1.75, low: 1.3, high: 1.5 }
  };
  // The example starts just inside a 2 m³ skip. Its last things, the boxes, make the skip grow.
  const sample = ['chair', 'chair', 'timber', 'timber', 'boxes'];
  // The page stops taking things here. The biggest skip is long full by then.
  const limit = 10000;
  const byId = Object.fromEntries(items.map(item => [item.id, item]));
  const litres = id => Math.round(byId[id].dims.reduce((v, n) => v * n, 1000));
  const m3 = n => String(Number((n / 1000).toFixed(2)));
  const volume = ids => ids.reduce((v, id) => v + litres(id), 0);
  const size = total => total ? sizes.find(v => v * 1000 >= total) || null : null;
  // Heights count in steps of 5 cm, places on the floor in squares of 10 cm: every piece fits that grid.
  const grid = 0.05;
  const square = 0.1;
  // Half the inside length at a height in metres.
  function halfLength(fit, height) {
    const s = skips[fit];
    const at = Math.min(height, s.high) / s.low;
    return (s.floor + (s.rim - s.floor) * at) / 2;
  }
  // How high a load of this many litres would stand if it lay level.
  function level(fit, total) {
    const s = skips[fit];
    const area = total / 1000 / s.width;
    const slope = (s.rim - s.floor) / s.low;
    return (Math.sqrt(s.floor * s.floor + 2 * slope * area) - s.floor) / slope;
  }
  // One try at packing whole boxes, in the given order.
  // Each goes to the lowest place that holds it, the back wall before the front.
  // x runs along the skip from its middle, y from the front wall to the back, z up.
  function packOnce(ids, fit, order, plan) {
    const deep = Math.floor(skips[fit].width / square + 1e-6);
    const onFloor = Math.floor(2 * halfLength(fit, 0) / square + 1e-6);
    const beside = Math.floor((halfLength(fit, skips[fit].high) - onFloor * square / 2) / square + 1e-6);
    const long = onFloor + 2 * beside;
    const left = -long * square / 2;
    const back = skips[fit].width - deep * square;
    const heights = new Int16Array(long * deep);
    // The first column that is inside the sloping end at each height.
    const starts = Array.from({ length: 200 }, (_, z) => Math.max(0, Math.ceil((-halfLength(fit, z * grid) - left) / square - 1e-6)));
    const placed = [];
    order.forEach(index => {
      const id = ids[index];
      const [length, depth] = byId[id].dims.map(v => Math.round(v / square));
      const height = Math.round(byId[id].dims[2] / grid);
      let best = null;
      [[length, depth, 0], [depth, length, 1]].forEach(([w, d, quarter]) => {
        for (let y = deep - d; y >= 0; y--) {
          for (let x = 0; x <= long - w; x++) {
            const wish = (deep - d - y) * 0.04 + (plan.fromRight ? long - w - x : x) * 0.004 + (quarter === plan.turned ? 0 : 0.5);
            const stop = best ? best.score - wish : 999;
            let z = 0;
            let held = 0;
            for (let j = y; j < y + d && z < stop; j++) {
              for (let i = j * long + x; i < j * long + x + w; i++) {
                if (heights[i] > z) {
                  z = heights[i];
                  held = 1;
                } else if (heights[i] === z) {
                  held++;
                }
              }
            }
            if (z >= stop || x < starts[z] || x + w > long - starts[z]) continue;
            const share = held / (w * d);
            // A place that holds less than 60% of the underside counts as much higher.
            const score = z + (share < 0.6 ? 40 + (0.6 - share) * 40 : (1 - share) * 2) + wish;
            if (!best || score < best.score - 1e-9) best = { x, y, z, w, d, quarter, score };
          }
        }
      });
      for (let j = best.y; j < best.y + best.d; j++) {
        heights.fill(best.z + height, j * long + best.x, j * long + best.x + best.w);
      }
      placed.push({
        index,
        id,
        turn: best.quarter,
        x0: left + best.x * square,
        x1: left + (best.x + best.w) * square,
        y0: back + best.y * square,
        y1: back + (best.y + best.d) * square,
        z0: best.z * grid,
        z1: (best.z + height) * grid
      });
    });
    return placed;
  }
  const top = placed => placed.reduce((high, b) => Math.max(high, b.z1), 0);
  // Heavy things always go in first. Then the order they were thrown in is kept
  // as long as the pile stays low, and other orders are tried when it does not.
  function pack(ids, fit) {
    const heavy = i => (byId[ids[i]].group === 'Heavy' ? 1 : 0);
    const foot = i => byId[ids[i]].dims[0] * byId[ids[i]].dims[1];
    const tall = i => byId[ids[i]].dims[2];
    const orders = [() => 0, (a, b) => tall(a) - tall(b), (a, b) => foot(b) - foot(a), (a, b) => tall(b) - tall(a)];
    let best = null;
    for (const compare of orders) {
      const order = ids.map((_, i) => i).sort((a, b) => heavy(b) - heavy(a) || compare(a, b) || a - b);
      for (const turned of [0, 1]) {
        for (const fromRight of [false, true]) {
          const placed = packOnce(ids, fit, order, { turned, fromRight });
          if (!best || top(placed) < top(best) - 1e-6) best = placed;
          if (top(best) <= skips[fit].low * 1.12) return best;
        }
      }
    }
    return best;
  }
  // The camera looks along parallel lines, from the front, a little from the right and from above.
  const turnAngle = 20 * Math.PI / 180;
  const downAngle = 42 * Math.PI / 180;
  const view = {
    right: [Math.cos(turnAngle), Math.sin(turnAngle), 0],
    up: [-Math.sin(turnAngle) * Math.sin(downAngle), Math.cos(turnAngle) * Math.sin(downAngle), Math.cos(downAngle)]
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const project = point => [dot(view.right, point), dot(view.up, point)];
  // The picture of a piece reaches this far from the middle of its underside: left, right, down, up in metres.
  function frame(length, depth, height) {
    const side = length / 2 * view.right[0] + depth / 2 * view.right[1];
    const down = project([-length / 2, 0, 0])[1] + project([0, depth / 2, 0])[1];
    return [-side - 0.12, side + 0.12, -down - 0.12, down + height * view.up[2] + 0.12];
  }
  // Where a packed box is painted, in metres from the middle of the skip's front edge, y down.
  function place(box) {
    const [u, v] = project([(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.z0]);
    const [left, right, low, high] = frame(box.x1 - box.x0, box.y1 - box.y0, box.z1 - box.z0);
    return { x: u + left, y: -v - high, w: right - left, h: high - low };
  }
  // The outline of a box inside its picture, for the pointer.
  function outline(box) {
    const at = place(box);
    return [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1], [0, 0, 1]].map(([i, j, k]) => {
      const [u, v] = project([i ? box.x1 : box.x0, j ? box.y1 : box.y0, k ? box.z1 : box.z0]);
      return [(u - at.x) / at.w * 100, (-v - at.y) / at.h * 100];
    });
  }
  // The front wall with its low loading edge, in metres as painted, y down.
  function frontWall(fit) {
    const s = skips[fit];
    const foot = halfLength(fit, 0);
    const rim = halfLength(fit, s.high);
    const edge = halfLength(fit, s.low);
    return [[-foot, 0], [foot, 0], [rim, s.high], [edge * 0.8, s.high], [edge * 0.62, s.low], [-edge * 0.62, s.low], [-edge * 0.8, s.high], [-rim, s.high]]
      .map(([x, z]) => project([x, 0, z])).map(([u, v]) => [u, -v]);
  }
  // true when box a stands behind, left of or below box b, so that b may cover it.
  function under(a, b) {
    const e = 1e-6;
    const aFirst = a.x1 <= b.x0 + e || a.y0 >= b.y1 - e || a.z1 <= b.z0 + e;
    const bFirst = b.x1 <= a.x0 + e || b.y0 >= a.y1 - e || b.z1 <= a.z0 + e;
    return aFirst && !bFirst;
  }
  // From the farthest to the nearest.
  function paintOrder(placed) {
    const left = placed.slice();
    const out = [];
    while (left.length) {
      let next = left.findIndex(a => !left.some(b => b !== a && under(b, a)));
      if (next < 0) next = 0;
      out.push(left.splice(next, 1)[0]);
    }
    return out;
  }
  // Towards the sun, in the skip's own directions. The same light stands in the renders.
  const sun = [-0.461, -0.641, 0.613];
  // How much of a box the sun reaches, 0 to 1, past the walls and past the other boxes.
  function sunlit(box, placed, fit) {
    const s = skips[fit];
    let lit = 0;
    let all = 0;
    [0.15, 0.5, 0.85].forEach(p => {
      [0.15, 0.5, 0.85].forEach(q => {
        const x = box.x0 + (box.x1 - box.x0) * p;
        const y = box.y0 + (box.y1 - box.y0) * q;
        const z = box.z1 + 0.001;
        all++;
        const overFront = z + y / -sun[1] * sun[2] >= s.low;
        const overEnd = z + (x + halfLength(fit, z)) / -sun[0] * sun[2] >= s.high;
        if (!overFront || !overEnd) return;
        const hidden = placed.some(b => {
          if (b === box || b.z1 <= z) return false;
          let from = 0;
          let to = 9;
          [[x, b.x0, b.x1, sun[0]], [y, b.y0, b.y1, sun[1]], [z, b.z0, b.z1, sun[2]]].forEach(([o, low, high, way]) => {
            const t1 = (low - o) / way;
            const t2 = (high - o) / way;
            from = Math.max(from, Math.min(t1, t2));
            to = Math.min(to, Math.max(t1, t2));
          });
          return from < to;
        });
        if (!hidden) lit++;
      });
    });
    return lit / all;
  }
  function describe(ids) {
    const counts = {};
    ids.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
    return Object.keys(counts).map(id => {
      const item = byId[id];
      return counts[id] + ' ' + (counts[id] === 1 ? item.singular || item.name.toLowerCase() : item.plural);
    }).join(', ');
  }
  function draft(ids, details) {
    const lines = ['Hello, could you give me a rough skip quote?'];
    const missing = [];
    const total = volume(ids);
    if (ids.length) {
      lines.push('My load: ' + describe(ids) + ' (roughly ' + m3(total) + ' m³).');
      const suggested = size(total);
      lines.push(suggested ? 'By space alone, the planner suggests ' + suggested + ' m³. Please confirm the size.' : 'This is over 8 m³. Could you suggest a larger or split load?');
    } else {
      missing.push('what goes in and how much');
    }
    const heavy = ids.filter(id => byId[id].group === 'Heavy');
    if (heavy.length) {
      lines.push('Heavy material: ' + describe(heavy) + '. Could you check the weight and whether it needs a separate bin?');
    } else if (details.noHeavy) {
      lines.push('Heavy material: none.');
    } else {
      missing.push('whether there are heavy items');
    }
    if (details.ask.trim()) {
      lines.push('Please advise separately about: ' + details.ask.trim() + '.');
    } else {
      missing.push('anything to check separately');
    }
    if (details.spot.trim()) {
      lines.push('Skip location: ' + details.spot.trim() + '.');
    } else {
      missing.push('where the skip can stand');
    }
    if (details.day.trim()) {
      lines.push('Preferred day: ' + details.day.trim() + '.');
    } else {
      missing.push('preferred day');
    }
    if (details.photos) {
      lines.push('Photos: ' + details.photos + '.');
    } else {
      missing.push('photos');
    }
    if (missing.length) {
      lines.push('Not said yet: ' + missing.join('; ') + '.');
    }
    return lines.join('\n\n');
  }
  const model = { items, byId, size, sizes, skips, sample, limit, volume, litres, m3, describe, draft,
    halfLength, level, pack, view, project, under, paintOrder, sunlit,
    frame, place, outline, frontWall };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = model;
  } else {
    root.SkipModel = model;
  }
})(typeof window === 'undefined' ? globalThis : window);
