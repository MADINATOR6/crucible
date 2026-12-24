'use strict';
// Invented sample floor plan, 64 units to the metre. Not a specification for electrical work.
const planData = {
  unitsPerMetre: 64,
  picture: { x: -300, y: -150, width: 1220, height: 780 },          // what plan.webp shows
  house: { left: 53, top: 46, right: 561, bottom: 430, wall: 9 },   // inside faces of the outer walls
  rooms: [
    { id: 'living', name: 'Living room', box: [53, 46, 274, 384], target: [190, 250] },
    { id: 'bedroom', name: 'Bedroom', box: [336, 46, 225, 203], target: [440, 150] },
    { id: 'study', name: 'Study', box: [336, 259, 225, 171], target: [440, 340] }
  ],
  // every wall as a box; openings let light through, windows as well as doors
  openings: {
    top: [[105, 250], [392, 506]],
    left: [[112, 196], [290, 372]],
    right: [[98, 178], [306, 392]],
    bottom: [[392, 496]],
    middle: [[190, 238], [270, 318]],
    cross: []
  },
  frontDoor: [208, 262],
  types: {
    light: { singular: 'light', plural: 'lights' },
    point: { singular: 'power point', plural: 'power points' }
  },
  example: [
    { room: 'living', type: 'light', x: 190, y: 172 },
    { room: 'bedroom', type: 'light', x: 438, y: 140 },
    { room: 'study', type: 'light', x: 440, y: 335 },
    { room: 'living', type: 'point', x: 53, y: 246 }
  ],
  most: 24,
  questions: [
    { id: 'work', kind: 'many', label: 'What kind of job is it?', say: 'Kind of job', miss: 'kind of job', options: ['New lights or points', 'Swap old ones', 'Something stopped working'] },
    { id: 'storeys', label: 'How many storeys?', say: 'Storeys', miss: 'storeys', options: ['One', 'Two', 'Three or more'] },
    { id: 'board', label: 'How old is the switchboard?', say: 'Switchboard', miss: 'age of the switchboard', options: ['Newer than 10 years', 'Older', 'I do not know'] },
    { id: 'photos', label: 'Photos of the rooms?', say: 'Photos', miss: 'photos', options: ['I can send some', 'Not yet'] }
  ]
};
const PLAN = (() => {
  const h = planData.house, t = h.wall, MID = [327, 336], CROSS = [249, 259];
  const between = (from, to, holes) => { const out = []; let at = from; for (const [a, b] of holes) { out.push([at, a]); at = b; } out.push([at, to]); return out.filter(([a, b]) => b > a); };
  const walls = [
    ...between(h.left - t, h.right + t, planData.openings.top).map(([a, b]) => [a, h.top - t, b, h.top]),
    ...between(h.left - t, h.right + t, planData.openings.bottom).map(([a, b]) => [a, h.bottom, b, h.bottom + t]),
    ...between(h.top, h.bottom, planData.openings.left).map(([a, b]) => [h.left - t, a, h.left, b]),
    ...between(h.top, h.bottom, planData.openings.right).map(([a, b]) => [h.right, a, h.right + t, b]),
    ...between(h.top, h.bottom, planData.openings.middle).map(([a, b]) => [MID[0], a, MID[1], b]),
    [MID[1], CROSS[0], h.right, CROSS[1]]
  ];
  const edges = walls.flatMap(([a, b, c, d]) => [[a, b, c, b], [c, b, c, d], [c, d, a, d], [a, d, a, b]]);
  const roomAt = (x, y) => planData.rooms.find(({ box: [l, u, w, g] }) => x >= l && x <= l + w && y >= u && y <= u + g) || null;
  // how far a ray from x, y in direction a runs before a wall, at most `far`
  function reach(x, y, a, far, list = edges) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let best = far;
    for (const [ax, ay, bx, by] of list) {
      const ex = bx - ax, ey = by - ay, det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-9) continue;
      const u = ((ax - x) * ey - (ay - y) * ex) / det, v = ((ax - x) * dy - (ay - y) * dx) / det;
      if (u > 1e-6 && u < best && v >= -1e-6 && v <= 1 + 1e-6) best = u;
    }
    return best;
  }
  // the outline of everything a lamp at x, y can see
  function seen(x, y, far) {
    const angles = [];
    for (let i = 0; i < 48; i++) angles.push(i / 48 * Math.PI * 2 - Math.PI);
    for (const [a, b] of edges) { const at = Math.atan2(b - y, a - x); angles.push(at - 1e-4, at, at + 1e-4); }
    return angles.sort((a, b) => a - b).map(a => { const d = reach(x, y, a, far); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
  }
  // a light stays inside its room; a power point goes to solid wall, never into a door or a window
  function settle(type, x, y) {
    const room = roomAt(x, y);
    if (!room) return null;
    const [l, u, w, g] = room.box, keep = (v, a, b) => Math.min(b, Math.max(a, v));
    if (type === 'light') return { room: room.id, type, x: Math.round(keep(x, l + 14, l + w - 14)), y: Math.round(keep(y, u + 14, u + g - 14)) };
    const sides = [[x - l, 'l'], [l + w - x, 'r'], [y - u, 't'], [u + g - y, 'b']].sort((a, b) => a[0] - b[0]);
    const side = sides[0][1], up = side === 't' || side === 'b';
    let px = side === 'l' ? l : side === 'r' ? l + w : keep(x, l + 14, l + w - 14), py = side === 't' ? u : side === 'b' ? u + g : keep(y, u + 14, u + g - 14);
    const O = planData.openings, right = room.id !== 'living';
    const doors = side === 't' ? (room.id === 'study' ? [] : O.top) : side === 'b' ? (room.id === 'bedroom' ? [] : [...O.bottom, planData.frontDoor]) : side === 'l' ? (right ? O.middle : O.left) : (right ? O.right : O.middle);   // doors and windows
    for (const [a, b] of doors) { const v = up ? px : py, low = up ? l + 14 : u + 14, high = up ? l + w - 14 : u + g - 14; if (v > a - 16 && v < b + 16) { const to = [a - 16, b + 16].filter(q => q >= low - 10 && q <= high + 10).sort((p, q) => Math.abs(p - v) - Math.abs(q - v))[0]; if (up) px = to; else py = to; } }
    return { room: room.id, type, x: Math.round(px), y: Math.round(py) };
  }
  const count = (list, type, room) => list.filter(m => m.type === type && (!room || m.room === room)).length;
  const amount = (n, type) => n + ' ' + planData.types[type][n === 1 ? 'singular' : 'plural'];
  const inRoom = (list, room) => Object.keys(planData.types).filter(t => count(list, t, room)).map(t => amount(count(list, t, room), t)).join(', ');
  const line = list => planData.rooms.filter(r => inRoom(list, r.id)).map(r => r.name + ': ' + inRoom(list, r.id)).join('; ');
  return { walls, edges, roomAt, reach, seen, settle, count, amount, inRoom, line };
})();
if (typeof module !== 'undefined') module.exports = { planData, PLAN };
