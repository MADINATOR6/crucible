/* Sketch dimensions are metres. x runs from the shower wall to the toilet wall, y from the back wall to the front. No dimensions here are construction advice. */
const BATH = {
  startRoom: [2.6, 2.1],
  questions: [
    { id: "stay", label: "And the fittings you did not move?", say: "The other fittings", miss: "what stays", options: ["Keep them where they are", "Open to ideas"] },
    { id: "size", kind: "text", label: "Room size", say: "Room size", miss: "room size", hint: "e.g. 2.4 x 1.8 m, a guess is fine" },
    { id: "floor", label: "What is under the tiles?", say: "Floor", miss: "floor type", options: ["Concrete", "Timber floor"] },
    { id: "age", label: "How old is the house?", say: "House", miss: "age of the house", options: ["Under 10 years", "10 to 30 years", "30 to 50 years", "Over 50 years"] },
    { id: "photos", label: "Photos of the room?", say: "Photos", miss: "photos", options: ["I can send some", "Not yet"] }
  ],
  fittings: {
    shower: { name: "Shower", size: [0.9, 0.9], wall: "right wall", axis: "y", start: 0, low: 0, high: 1 },
    basin: { name: "Basin", size: [0.5, 0.4], wall: "back wall", axis: "x", start: 0.68, low: 0, high: 0.7 },
    toilet: { name: "Toilet", size: [0.65, 0.36], wall: "left wall", axis: "y", start: 0.58, low: 0.3, high: 1 }
  }
};
const FITS = Object.keys(BATH.fittings);
const within = (value, low, high) => Math.min(high, Math.max(low, value));
const fixed = number => Math.round(number * 1000) / 1000;
const defaultState = () => ({
  width: BATH.startRoom[0],
  depth: BATH.startRoom[1],
  at: Object.fromEntries(FITS.map(key => [key, BATH.fittings[key].start]))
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
  const desired = within(target, BATH.fittings[key].low, BATH.fittings[key].high);   // the basin stays clear of the toilet, so nobody is shown a layout that cannot be used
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
/* In words: how far a fitting went and which way. Seen from the front, x runs to the left. */
function travel(state, key) {
  const fit = BATH.fittings[key];
  const delta = footprint(state, key)[fit.axis] - footprint(state, key, fit.start)[fit.axis];
  const way = fit.axis === "x" ? (delta > 0 ? "to the left" : "to the right") : (delta > 0 ? "towards the front" : "towards the back");
  return { metres: Math.abs(delta), way };
}
/* The branch from the main line to a fitting: one sketch line each, not a count of real pipes. */
const MAIN = 1.3;
function branch(state, key, fraction) {
  const f = footprint(state, key, fraction);
  if (key === "basin") return [[MAIN, 0.32], [f.x + f.w / 2, 0.32], [f.x + f.w / 2, 0.1]];
  const y = f.y + f.d / 2;
  return [[MAIN, y], [key === "shower" ? f.w / 2 : f.x + 0.25, y]];
}
if (typeof module !== "undefined") module.exports = { BATH, FITS, defaultState, footprint, intersects, fitsHere, shift, moved, clearPatch, travel, branch };
