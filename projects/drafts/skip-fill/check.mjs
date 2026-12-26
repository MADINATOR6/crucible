import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import m from './data.js';
const blank = { noHeavy: false, ask: '', spot: '', day: '', photos: '' };
assert.deepEqual(m.items.map(i => m.litres(i.id)), [600, 400, 300, 250, 500]);
assert.equal(m.volume(m.sample.slice(0, 4)), 1800);
assert.equal(m.volume(m.sample), 2200);
assert.deepEqual([m.size(1800), m.size(2200)], [2, 4]);
assert.equal(m.m3(1300), '1.3');
assert.equal(m.m3(250), '0.25');
assert.deepEqual([0,1,2000,2001,4000,4001,6000,6001,8000,8001].map(v => m.size(v)), [null,2,2,4,4,6,6,8,8,null]);
assert.equal(m.volume(Array(9).fill('soil')), 4500);
assert.equal(m.size(m.volume(Array(5).fill('chair'))), 4);
assert.equal(m.describe(['boxes','bricks','boxes']), '2 box bundles, 1 brick pile');
assert.match(m.draft([], blank), /Not said yet: what goes in and how much/);
assert.doesNotMatch(m.draft([], blank), /armchair|My load:|confir[m] the size|Heavy material: none/);
assert.match(m.draft(['bricks'], blank), /Heavy material: 1 brick pile/);
const heavy = m.draft(Array(17).fill('soil'), { ...blank, noHeavy: true });
assert.match(heavy, /larger or split load/);
assert.doesNotMatch(heavy, /Heavy material: none/);
assert.equal((heavy.match(/Not said yet:/g) || []).length, 1);
const full = m.draft(['boxes'], { noHeavy: true, ask: 'none', spot: 'driveway', day: 'Friday', photos: 'available if needed' });
assert.doesNotMatch(full, /Not said yet:/);
assert.match(full, /1 box bundle \(roughly 0.4 m³\)/);

// ---------- the four skips ----------
for (const fit of m.sizes) {
  const s = m.skips[fit];
  const space = (s.floor + s.rim) / 2 * s.width * s.low;
  assert.ok(Math.abs(space - fit) < 0.03, 'the drawn ' + fit + ' m³ skip holds ' + space);
  assert.ok(Math.abs(m.level(fit, space * 1000) - s.low) < 1e-6);
  assert.ok(m.level(fit, 500) < m.level(fit, 1000));
}
for (let i = 1; i < 4; i++) {
  const [a, b] = [m.skips[m.sizes[i - 1]], m.skips[m.sizes[i]]];
  assert.ok(Object.keys(a).every(k => b[k] > a[k]), 'every skip is larger each way than the one before');
}

// ---------- packing ----------
let seed = 20261225;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const e = 1e-6;
let pairs = 0;
let wrong = 0;
function checkLoad(ids, fit) {
  const placed = m.pack(ids, fit);
  const s = m.skips[fit];
  assert.deepEqual(placed.map(b => b.index).sort((a, b) => a - b), ids.map((_, i) => i), 'every piece is placed once');
  placed.forEach((a, i) => {
    assert.equal(a.id, ids[a.index]);
    const [l, d, h] = m.byId[a.id].dims;
    const sides = a.turn ? [d, l, h] : [l, d, h];
    [a.x1 - a.x0, a.y1 - a.y0, a.z1 - a.z0].forEach((v, k) => assert.ok(Math.abs(v - sides[k]) < e, 'true size'));
    // The ends slope outwards, so a box that clears the wall at its underside clears it above too.
    const half = m.halfLength(fit, a.z0);
    assert.ok(a.x0 >= -half - e && a.x1 <= half + e && a.y0 >= -e && a.y1 <= s.width + e && a.z0 >= -e, 'inside the walls');
    placed.slice(i + 1).forEach(b => {
      const apart = a.x1 <= b.x0 + e || b.x1 <= a.x0 + e || a.y1 <= b.y0 + e || b.y1 <= a.y0 + e || a.z1 <= b.z0 + e || b.z1 <= a.z0 + e;
      assert.ok(apart, a.id + ' and ' + b.id + ' share space');
    });
    // Nothing floats: it stands on the floor or on another piece.
    const held = a.z0 < e || placed.some(b => Math.abs(b.z1 - a.z0) < e && b.x0 < a.x1 - e && b.x1 > a.x0 + e && b.y0 < a.y1 - e && b.y1 > a.y0 + e);
    assert.ok(held, a.id + ' floats');
    const lit = m.sunlit(a, placed, fit);
    assert.ok(lit >= 0 && lit <= 1);
  });
  const lastHeavy = placed.map(b => m.byId[b.id].group).lastIndexOf('Heavy');
  assert.ok(placed.slice(0, lastHeavy + 1).every(b => m.byId[b.id].group === 'Heavy'), 'heavy things go in first');
  const painted = m.paintOrder(placed);
  assert.equal(new Set(painted).size, ids.length);
  painted.forEach((a, i) => painted.slice(i + 1).forEach(b => {
    pairs++;
    if (m.under(b, a)) wrong++;
  }));
  assert.deepEqual(m.pack(ids, fit), placed, 'the same load is packed the same way');
}
let loads = 0;
for (; loads < 300; loads++) {
  const goal = 250 + random() * 9500;
  const ids = [];
  while (m.volume(ids) < goal) ids.push(m.items[Math.floor(random() * m.items.length)].id);
  if (m.volume(ids) > m.limit) ids.pop();
  checkLoad(ids, m.size(m.volume(ids)) || 8);
}
m.items.forEach(item => checkLoad(Array(Math.floor(m.limit / m.litres(item.id))).fill(item.id), 8));
// Boxes can cover each other in a ring, which no order paints right. It must stay rare.
assert.ok(wrong / pairs < 0.002, 'painted in the wrong order: ' + wrong + ' of ' + pairs);

// ---------- the first picture in the page is what the arithmetic says ----------
const page = readFileSync(new URL('index.html', import.meta.url), 'utf8');
const first = m.paintOrder(m.pack(m.sample.slice(0, 4), 2));
const written = [...page.matchAll(/data-key="(\d)" style="--x:([-.\d]+);--y:([-.\d]+);/g)].map(x => x.slice(1, 4).map(Number));
assert.equal(written.length, 4);
first.forEach((box, i) => {
  const at = m.place(box);
  assert.equal(written[i][0], box.index);
  assert.ok(Math.abs(written[i][1] - at.x) < 1e-3 && Math.abs(written[i][2] - at.y) < 1e-3);
});
assert.match(page, /2 m³ skip<\/b><span id="amount">1\.8 m³ in it/);
console.log('PASS: volumes, size limits, quote wording, four skips, ' + (loads + m.items.length) + ' packed loads without overlap or floating, first picture.');
