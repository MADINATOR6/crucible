/* Paints the foam blank from arithmetic: outline, height, light, grain.
   It only writes pixels and never reads any back.
   x runs from tail to nose, y across the board, both in inches. */
(function (root) {
  'use strict';
  const RACKS = [-16, 16]; // where the rack pads carry the board, from its middle
  const GRAIN = 256;

  // A small random table, always the same, so the grain does not flicker.
  const grain = new Float32Array(GRAIN * GRAIN);
  let seed = 20261;
  for (let i = 0; i < grain.length; i += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    grain[i] = seed / 1073741824 - 1;
  }
  const smooth = t => t * t * (3 - 2 * t);
  // Soft noise: the same table, read between its points.
  function cloud(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const at = (a, b) => grain[((b & 255) << 8) | (a & 255)];
    const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx;
    const low = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx;
    return top * (1 - fy) + low * fy;
  }
  // Light to screen value, once for all.
  const screen = new Uint8Array(4097);
  for (let i = 0; i <= 4096; i += 1) {
    const v = i / 4096;
    screen[i] = Math.round(255 * (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  }
  const tone = v => screen[Math.min(4096, Math.max(0, (v * 4096) | 0))];

  /* The surface that does not change when the outline does: planer tracks,
     sanding hollows, open cells. Worked out once for each size of picture. */
  let surfaces = [];
  function surfaceFor(along, across, ppi) {
    const name = along + 'x' + across + '@' + ppi;
    const known = surfaces.find(s => s.name === name);
    if (known) return known;
    const tilt = new Float32Array(along * across);
    const speck = new Float32Array(along * across);
    const soft = Math.min(1, 14 / ppi + 0.25);
    for (let j = 0; j < across; j += 1) {
      const y = (j - across / 2) / ppi;
      for (let i = 0; i < along; i += 1) {
        const x = (i - along / 2) / ppi;
        const g = grain[((j & 255) << 8) | ((i + (j >> 8) * 37) & 255)];
        const fine = cloud(x * 7 + 40, y * 9);
        const hollow = cloud(x * 0.16 + 9, y * 0.55 + 3);
        const drift = cloud(x * 0.05, y * 0.2 + 20);
        const track = Math.sin(y * 2.3 + drift * 1.8) * (0.55 + hollow * 0.45);
        const scratch = cloud(x * 0.5 + 77, y * 16);
        tilt[j * along + i] = track * 0.036 + hollow * 0.045 + scratch * 0.026 + fine * 0.034 + g * 0.045 * soft;
        const open = cloud(x * 3.2 + 11, y * 3.2 + 60);
        speck[j * along + i] = 1 + g * 0.03 * soft + fine * 0.016 - (open > 0.76 ? (open - 0.76) * 0.6 : 0) + hollow * 0.02;
      }
    }
    // One for the quick picture, one for the sharp one; older sizes go.
    surfaces = [{name, tilt, speck}].concat(surfaces).slice(0, 2);
    return surfaces[0];
  }

  /* The soft dark around the board, worked out on a coarse one-inch grid. */
  function darkAround(board, data, across, along, ppi) {
    const halfWidth = data.outline(board);
    const cols = Math.ceil(along / ppi) + 2;
    const rows = Math.ceil(across / ppi) + 2;
    const grid = new Float32Array(cols * rows);
    const middle = board.length / 2;
    const rail = [];
    for (let n = 0; n <= 72; n += 1) {
      const x = board.length * (0.5 - 0.499 * Math.cos(Math.PI * n / 72));
      rail.push(x - middle, halfWidth(x));
    }
    for (let j = 0; j < rows; j += 1) {
      const y = Math.abs(j - 0.5 - across / ppi / 2);
      for (let i = 0; i < cols; i += 1) {
        const x = i - 0.5 - along / ppi / 2;
        const inside = Math.abs(x) < middle && y < halfWidth(x + middle) && y >= data.notchAt(board, x + middle);
        let best = 400;
        if (inside) best = 0;
        else for (let n = 0; n < rail.length; n += 2) {
          const dx = x - rail[n];
          const dy = Math.max(0, y - rail[n + 1]);
          const d = dx * dx + dy * dy;
          if (d < best) best = d;
        }
        const gap = Math.sqrt(best);
        // Fades to nothing before the edge of the picture.
        const edge = Math.min(1, Math.max(0, (across / ppi / 2 - y) / 3), Math.max(0, (along / ppi / 2 - Math.abs(x)) / 2));
        grid[j * cols + i] = 0.62 * Math.exp(-gap / 2.6) * edge;
      }
    }
    return {grid, cols};
  }

  /* view: along, across = size in pixels; ppi = pixels per inch;
     upright = nose up instead of nose to the right. */
  function paint(board, data, view, out) {
    const {along, across, ppi, upright} = view;
    const {tilt, speck} = surfaceFor(along, across, ppi);
    const {grid, cols} = darkAround(board, data, across, along, ppi);
    const halfWidth = data.outline(board);
    const length = board.length;
    const middle = length / 2;
    const cutDepth = board.tailEnd ? board.tailEnd.notch : data.tails[board.tail].notch;

    // The cut of a swallow tail has straight sides: how steep they stand.
    const cutSlope = cutDepth > 0.05 ? data.notchAt(board, 0) / cutDepth : 0;
    const crotch = 1 / Math.sqrt(1 + cutSlope * cutSlope);

    // Everything that depends only on the place along the board.
    const hw = new Float32Array(along);
    const lean = new Float32Array(along);
    const cut = new Float32Array(along);
    const past = new Float32Array(along);
    const rise = new Float32Array(along);
    const contact = new Float32Array(along);
    const ends = new Float32Array(along);
    const e = 0.02;
    for (let i = 0; i < along; i += 1) {
      const fromMiddle = (i + 0.5 - along / 2) / ppi;
      const x = fromMiddle + middle;
      hw[i] = halfWidth(x);
      const slope = (halfWidth(Math.min(length - 0.001, x + e)) - halfWidth(Math.max(0.001, x - e))) / (2 * e);
      lean[i] = 1 / Math.sqrt(1 + slope * slope);
      cut[i] = data.notchAt(board, x);
      past[i] = cutDepth > 0.05 ? x - cutDepth : 99;
      const far = Math.min(1, Math.abs(x - middle) / middle);
      rise[i] = board.thickness * (1 - 0.6 * Math.pow(far, 2.5));
      let near = 0;
      for (const r of RACKS) near = Math.max(near, 1 - Math.max(0, Math.abs(fromMiddle - r) - 1.4) / 0.8);
      contact[i] = Math.max(0, near);
      ends[i] = 1 - 0.34 * Math.pow(Math.min(1, Math.abs(fromMiddle) / 41), 2.2);
    }

    // First pass: the height of the foam.
    const z = new Float32Array(along * across);
    for (let j = 0; j < across; j += 1) {
      const y = Math.abs((j + 0.5 - across / 2) / ppi);
      const row = j * along;
      for (let i = 0; i < along; i += 1) {
        const h = hw[i];
        if (y > h) continue;
        const u = y / h;
        const s = (h - y) * lean[i] / Math.min(2.2, h * 0.86);
        let k = 1;
        if (s < 1) {
          const t = 1 - s;
          k = Math.sqrt(1 - t * t * Math.sqrt(t));
        }
        if (past[i] < 0.9) {
          const gap = past[i] > 0 ? y * crotch + past[i] * Math.sqrt(1 - crotch * crotch) : (y - cut[i]) * crotch;
          if (gap <= 0) k = 0;
          else if (gap < 0.9) k *= Math.sqrt(1 - (1 - gap / 0.9) * (1 - gap / 0.9));
        }
        z[row + i] = rise[i] * (1 - 0.42 * u * u) * k;
      }
    }

    // Second pass: light on it. A strong tube along the far wall, a weak one opposite.
    const scale = ppi / 2;
    const wrap = 0.16;
    for (let j = 0; j < across; j += 1) {
      const yy = (j + 0.5 - across / 2) / ppi;
      const y = Math.abs(yy);
      const row = j * along;
      const d1 = Math.hypot(yy + 27, 8);
      const d2 = Math.hypot(30 - yy, 7);
      const l1y = -(yy + 27) / d1;
      const l1z = 8 / d1;
      const l2y = (30 - yy) / d2;
      const l2z = 7 / d2;
      const p1 = 1.0 * 27 / d1;
      const p2 = 0.27 * 30 / d2;
      const wood = Math.min(1, Math.max(0, (0.1 - y) * ppi + 0.5));
      const glue = Math.min(1, Math.max(0, (0.2 - y) * ppi + 0.5)) * 0.16;
      const gy = (j + 0.5) / ppi + 0.5;
      const gj = Math.floor(gy);
      const fy = gy - gj;
      for (let i = 0; i < along; i += 1) {
        const at = (upright ? (along - 1 - i) * across + j : row + i) * 4;
        const inside = (hw[i] - y) * lean[i];
        let cover = hw[i] === 0 ? 0 : Math.min(1, Math.max(0, inside * ppi + 0.5));
        if (cut[i] > 0) cover = Math.min(cover, Math.max(0, (y - cut[i]) * crotch * ppi + 0.5));
        let shade = 0;
        if (cover < 1) {
          const gx = (i + 0.5) / ppi + 0.5;
          const gi = Math.floor(gx);
          const fx = gx - gi;
          const cell = gj * cols + gi;
          shade = (grid[cell] * (1 - fx) + grid[cell + 1] * fx) * (1 - fy) + (grid[cell + cols] * (1 - fx) + grid[cell + cols + 1] * fx) * fy;
          // Close and dark where the pads carry the board.
          if (contact[i] > 0) shade = Math.max(shade, contact[i] * 0.85 * Math.exp(Math.min(0, inside) / (yy > 0 ? 1.1 : 0.45)));
        }
        if (cover === 0) {
          out[at] = 1;
          out[at + 1] = 6;
          out[at + 2] = 12;
          out[at + 3] = shade * 255;
          continue;
        }
        const here = z[row + i];
        const left = z[row + i - 1] || here;
        const right = z[row + i + 1] || here;
        const nx = (left - right) * scale;
        const ny = ((z[row + i - along] || 0) - (z[row + i + along] || 0)) * scale + tilt[row + i];
        const size = 1 / Math.sqrt(nx * nx + ny * ny + 1);
        const a = Math.max(0, ((ny * l1y + l1z) * size + wrap) / (1 + wrap)) * p1 * ends[i];
        const b = Math.max(0, ((ny * l2y + l2z) * size + wrap) / (1 + wrap)) * p2 * ends[i];
        const room = 0.07 + 0.06 * size;
        const s = speck[row + i];
        let r = (a * 0.95 + b * 0.5 + room * 0.45) * s;
        let g = (a * 0.94 + b * 0.76 + room * 0.86) * s;
        let bl = (a * 0.88 + b * 0.95 + room * 1.16) * s;
        if (glue > 0) {
          const vein = 1 + 0.2 * grain[((j * 7 & 255) << 8) | (i >> 3 & 255)];
          r *= (1 - glue) * (1 - wood) + 0.6 * vein * wood;
          g *= (1 - glue) * (1 - wood) + 0.4 * vein * wood;
          bl *= (1 - glue) * (1 - wood) + 0.24 * vein * wood;
        }
        // A soft shoulder, so the bright rail never burns out flat.
        r = r * 1.2 / (1 + 0.27 * r);
        g = g * 1.2 / (1 + 0.27 * g);
        bl = bl * 1.2 / (1 + 0.27 * bl);
        const alpha = cover + shade * (1 - cover);
        const ink = cover / alpha;
        out[at] = tone(r) * ink;
        out[at + 1] = tone(g) * ink + 6 * (1 - ink);
        out[at + 2] = tone(bl) * ink + 12 * (1 - ink);
        out[at + 3] = alpha * 255;
      }
    }
    return out;
  }

  const api = {paint, cloud, RACKS};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Foam = api;
})(typeof window === 'object' ? window : {});
