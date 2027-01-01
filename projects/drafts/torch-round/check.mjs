import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { spots, fields, toggle, closest, message } = require('./data.js');
const html = readFileSync(new URL('index.html', import.meta.url), 'utf8');
for (const [width, height] of [[360, 296], [1100, 904], [1440, 1183]]) {
  spots.forEach((spot, id) => {
    assert.equal(closest(spot.x, spot.y, width, height), id);
    assert.equal(closest(spot.x + 0.5, spot.y - 1, width, height), id);
    assert.match(html, new RegExp('data-pin="' + id + '"'));
  });
}
for (let mask = 0; mask < 2 ** spots.length; mask++) {
  const selected = spots.map((s, i) => i).filter(i => mask & (1 << i));
  assert.equal(selected.length, mask.toString(2).split('1').length - 1);
  const draft = message(selected, {});
  spots.forEach((spot, id) => assert.equal(draft.includes(spot.phrase), selected.includes(id)));
  assert.equal((draft.match(/Not said yet:/g) || []).length, 1);
  spots.forEach((s, id) => assert.deepEqual(toggle(toggle(selected, id), id).sort(), selected.slice().sort()));
}
const complete = Object.fromEntries(fields.map(([key]) => [key, 'No']));
const draft = message([1], complete);
assert(!draft.includes('Not said yet:'));
assert(!message([], { other:'A mark beside my own door' }).includes('signs and locations'));
assert(!message([], {}).includes('I noticed'));
assert.equal(toggle([1], -1).length, 1);
assert.equal(closest(40, 75, 1000, 760), 3);
console.log('PASS: 3 image scales, 15 anchors, 32 sign combinations, reversibility, sample exclusion and missing-details logic.');
