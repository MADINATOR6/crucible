// node check.mjs : the arithmetic of the arm, the drawings, and what may go into the message.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { drawings } from './make-drawings.mjs';

const require = createRequire(import.meta.url);
const D = require('./data.js');
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const sample = { ...D.sample };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// The drawings: the longest side is exactly 1, around the middle, so that centimetres mean the whole drawing.
for (const [name, art] of Object.entries(D.art)) {
  const points = art.lines.flatMap(l => l.p);
  const reach = k => Math.max(...points.map(p => p[k])) - Math.min(...points.map(p => p[k]));
  assert.ok(Math.abs(Math.max(reach(0), reach(1)) - 1) < 1e-9, name);
  assert.ok(points.every(p => Math.abs(p[0]) <= .5 + 1e-9 && Math.abs(p[1]) <= .5 + 1e-9), name);
  assert.ok(art.dots.length > 100, name + ' has shading');
}

// The measured arm: 1.5 cm between the lines, and places across it that only ever go one way.
for (let i = 1; i < D.arm.lines.length; i++) {
  const [a, b] = [D.arm.lines[i - 1], D.arm.lines[i]];
  assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - D.arm.step) < .08, 'line ' + i);
}
for (const line of D.arm.lines) {
  assert.equal(line.length, 19);
  assert.ok(Math.abs(Math.hypot(line[2], line[3]) - 1) < .005);
  assert.ok(line[4] < -2.5 && line[5] > 2.5);
  for (let i = 7; i < 19; i++) assert.ok(line[i] > line[i - 1]);
  // Foreshortening: the outermost piece of skin looks smaller than the middle one.
  assert.ok(line[7] - line[6] < line[13] - line[12] && line[18] - line[17] < line[13] - line[12]);
}

// Centimetres along the arm, in every place: 4 cm three times is 12 cm, and it never runs backwards.
for (const place of Object.keys(D.places)) {
  for (const f of [.2, .5, .8]) {
    const { from, to } = D.places[place];
    const along = D.clamp(from + (to - from) * f, 8, 53);
    const setup = { ...sample, along, side: 0, turn: 0 };
    assert.equal(D.placeOf(from + (to - from) * f), place);
    const middle = D.project([0, 0], setup);
    const back = D.nearest(middle.x, middle.y);
    assert.ok(Math.abs(back.along - along) < .1 && Math.abs(back.side) < .1);
    for (const cm of [4, 10, 12]) {
      let length = 0;
      let before = D.project([0, -.5], { ...setup, cm });
      for (let y = -.45; y <= .5001; y += .05) {
        const next = D.project([0, y], { ...setup, cm });
        length += gap(before, next);
        before = next;
      }
      assert.ok(Math.abs(length / cm - 1) < .02, place + ' ' + cm + ' cm measures ' + length);
    }
    // Round the arm the same 10 cm look shorter, because the skin turns away.
    const wide = gap(D.project([.5, 0], { ...setup, cm: 10 }), D.project([-.5, 0], { ...setup, cm: 10 }));
    assert.ok(wide < 9.6, 'bends at ' + along + ': ' + wide);
  }
}
let last = -1;
for (let along = 1; along < 61; along += .5) {
  const spot = D.skin(along, 0);
  const found = D.nearest(spot.x, spot.y).along;
  assert.ok(found > last);
  last = found;
}
// There and back over the whole visible skin.
for (let u = 1; u < 60; u += 1.3) {
  for (const v of [-4, -2, 0, 1.5, 3.2]) {
    const p = D.skin(u, v);
    if (!p.seen) continue;
    const q = D.nearest(p.x, p.y);
    assert.ok(Math.hypot(q.along - u, q.side - v) < .12);
  }
}
assert.equal(D.skin(30, 12).seen, false);

// The four pictures: style.css must place things with the same camera, 10 cm keep their length in each.
const css = read('style.css');
const blocks = [...css.matchAll(/--view: (\w+);([^}]*)/g)];
assert.deepEqual(blocks.map(b => b[1]).sort(), Object.keys(D.views).sort());
const wideBlock = blocks.find(b => b[1] === 'wide')[2];
for (const [, name, own] of blocks) {
  const value = key => Number((own.match(new RegExp('--' + key + ': (-?[\\d.]+)')) || wideBlock.match(new RegExp('--' + key + ': (-?[\\d.]+)')))[1]);
  const v = D.views[name];
  const a = v.roll * Math.PI / 180;
  assert.deepEqual([value('w'), value('h'), value('ax'), value('ay')], [v.w, v.h, v.x, v.y], name);
  assert.ok(Math.abs(value('roll') + v.roll) < 1e-9 && Math.abs(value('cos') - Math.cos(a)) < 1e-5 && Math.abs(value('sin') - Math.sin(a)) < 1e-5, name);
  const seen = p => [p.x * Math.cos(a) - p.y * Math.sin(a) - v.x, p.x * Math.sin(a) + p.y * Math.cos(a) - v.y];
  const [p, q] = [seen(D.skin(42, 0)), seen(D.skin(52, 0))];
  assert.ok(Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - 10) < .1, name + ' 10 cm');
  for (const spot of [D.skin(4, 0), D.skin(D.sample.along, 0), D.skin(56, 0)]) {
    const [x, y] = seen(spot);
    assert.ok(Math.abs(x) < v.w / 2 && Math.abs(y) < v.h / 2, name + ' shows the whole arm');
  }
}

// Line and shaded; no broken numbers anywhere.
for (const motif of Object.keys(D.drawings)) {
  for (const along of [8, 23, 46]) {
    const line = D.render({ ...sample, motif, along });
    const shaded = D.render({ ...sample, motif, along, style: 'Shaded' });
    assert.ok(shaded.length > line.length);
    assert.ok(!/NaN|undefined/.test(shaded));
  }
}
// The still pictures in the page are what the script draws.
for (const [name, text] of Object.entries(drawings())) assert.equal(read(name), text, name + ': run node make-drawings.mjs');

// Limits.
const wild = D.settle({ ...sample, along: 99, side: 40, cm: 77, turn: 270 });
assert.deepEqual([wild.cm, wild.turn], [14, -90]);
assert.ok(wild.along + wild.cm / 2 <= 60 && wild.side < 4);
assert.equal(D.settle({ ...sample, cm: 0 }).cm, 3);

// What goes in: nothing of the example, everything of the visitor's own.
assert.equal(D.goesIn(sample, false), 'Nothing yet: this is our example.');
assert.equal(D.goesIn({ ...sample, motif: 'swallow', along: 46, cm: 7 }, true), 'Goes in the message: Swallow, forearm, about 7 cm, line.');
assert.equal(D.goesIn({ ...sample, turn: -20, style: 'Shaded' }, true), 'Goes in the message: Fern, upper arm, about 12 cm, turned 20°, shaded.');
const blank = D.message(sample, false, {});
assert.ok(!/12 cm|Fern|upper arm|line only/i.test(blank));
assert.match(blank, /Not said yet: drawing, place and size, your idea in words, first tattoo or not/);
const chosen = D.message(sample, true, { first: 'No' });
assert.match(chosen, /Drawing: Fern/);
assert.match(chosen, /already have a tattoo/);
assert.match(chosen, /Place: upper arm, around the middle/);
assert.equal(chosen.split('Not said yet:').length, 2);
assert.ok(!chosen.match(/Not said yet:.*(drawing|first tattoo)/));
const complete = D.message({ ...sample, turn: 15 }, true, { first: 'Yes', cover: 'No', day: 'Saturday', photos: 'Yes', idea: 'my garden.' });
assert.ok(!complete.includes('Not said yet'));
assert.ok(complete.includes('about 12 cm') && complete.includes('turned 15° clockwise'));
assert.ok(complete.includes('separately') && complete.includes('My idea: my garden.\n'));
console.log('PASS: drawings, measured arm, centimetres in all places and pictures, bending, limits, still pictures, and what goes into the message.');
