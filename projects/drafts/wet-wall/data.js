/* Sketch dimensions are metres. No dimensions here are construction advice. */
"use strict";
const BATH = {
  startRoom: [2.6, 2.1],
  options: {
    floor: ["Concrete slab", "Timber-framed floor", "Another floor type", "Not sure of the floor type"],
    age: ["Under 10 years", "10–29 years", "30–49 years", "50 years or older", "Not sure of the house age"],
    photos: ["Can send room photos separately", "Can take photos later", "No photos available"]
  },
  fittings: {
    shower: { name: "Shower", size: [0.9, 0.9], wall: "left wall", axis: "y", start: 0, low: 0, high: 1 },
    basin: { name: "Basin", size: [0.5, 0.4], wall: "back wall", axis: "x", start: 0.68, low: 0.02, high: 1 },
    toilet: { name: "Toilet", size: [0.65, 0.36], wall: "right wall", axis: "y", start: 0.58, low: 0.02, high: 1 }
  }
};
const FITS = Object.keys(BATH.fittings);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const fixed = number => Math.round(number * 1000) / 1000;
const defaultState = () => ({
  width: BATH.startRoom[0],
  depth: BATH.startRoom[1],
  selected: "shower",
  at: Object.fromEntries(FITS.map(key => [key, BATH.fittings[key].start])),
  known: new Set(),
  roomKnown: false
});
function footprint(state, key, fraction = state.at[key]) {
  const fit = BATH.fittings[key];
  const [w, d] = fit.size;
  const span = fit.axis === "x" ? state.width - w : state.depth - d;
  const offset = fixed(fraction * span);
  return {
    x: key === "toilet" ? fixed(state.width - w) : fit.axis === "x" ? offset : 0,
    y: fit.axis === "y" ? offset : 0,
    w,
    d
  };
}
function intersects(a, b) {
  const epsilon = 0.0001;
  return a.x < b.x + b.w - epsilon && a.x + a.w > b.x + epsilon
    && a.y < b.y + b.d - epsilon && a.y + a.d > b.y + epsilon;
}
function fitsHere(state, key, fraction) {
  const spot = footprint(state, key, fraction);
  return FITS.every(other => other === key || !intersects(spot, footprint(state, other)));
}
function shift(state, key, target) {
  const start = state.at[key];
  const desired = clamp(target, 0, 1);
  const steps = Math.max(1, Math.ceil(Math.abs(desired - start) / 0.015));
  for (let i = 1; i <= steps; i++) {
    const value = fixed(start + (desired - start) * i / steps);
    if (!fitsHere(state, key, value)) break;
    state.at[key] = value;
  }
}
function moved(state, key) {
  const start = footprint(state, key, BATH.fittings[key].start);
  const now = footprint(state, key);
  return Math.hypot(start.x - now.x, start.y - now.y) >= 0.005;
}
/* A maximal empty, wall-aligned rectangle ends at a wall or a fixture edge. */
function clearPatch(state) {
  const types = FITS.map(key => footprint(state, key));
  const edges = (axis, size, bound) => [...new Set([0, bound, ...types.flatMap(r => [r[axis], fixed(r[axis] + r[size])])])].sort((a, b) => a - b);
  const xs = edges("x", "w", state.width);
  const ys = edges("y", "d", state.depth);
  let best = { x: 0, y: 0, w: 0, d: 0, area: 0 };
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = i + 1; j < xs.length; j++) {
      for (let k = 0; k < ys.length - 1; k++) {
        for (let l = k + 1; l < ys.length; l++) {
          const r = { x: xs[i], y: ys[k], w: xs[j] - xs[i], d: ys[l] - ys[k] };
          const area = r.w * r.d;
          if (area > best.area && !types.some(obstacle => intersects(obstacle, r))) best = { ...r, area };
        }
      }
    }
  }
  return best;
}
