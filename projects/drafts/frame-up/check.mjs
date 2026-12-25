import assert from 'node:assert/strict';
import D from './data.js';

assert.deepEqual(D.outside(D.example), [58.6, 43.6]);
for (const profile of Object.keys(D.profiles)) {
  const face = D.profiles[profile].face;
  for (const mount of [0, 0.5, 4, 12]) {
    const s = { ...D.example, profile, mount };
    const [w, h] = D.outside(s);
    assert.equal(w, D.tidy(45 + 2 * mount + 2 * face));
    assert.equal(h, D.tidy(30 + 2 * mount + 2 * face));
    const room = D.fitWall(w, h);
    assert.ok(Math.abs(room.sofaX + D.sofa / 2 - w / 2) < 1e-9);
    assert.ok(room.span >= D.sofa && room.span >= w);
  }
}
const none = D.draft(D.example, new Set());
assert.equal(none.split('Not said yet:').length, 2);
assert.ok(!none.includes('Walnut') && !none.includes('45 cm'));
const partial = D.draft(D.example, new Set(['width']));
assert.ok(partial.includes('Piece width: 45 cm.') && !partial.includes('Piece height:'));
assert.ok(!partial.includes('Rough outer size'));
const full = D.draft({ ...D.example, kind: 'Medal', date: '2027-01-10' }, new Set(['kind','width','height','profile','mount','glass','date','photo']));
assert.ok(full.includes('58.6 × 43.6 cm') && !full.includes('Not said yet:'));
assert.ok(full.includes('not attached'));
console.log('PASS: 16 border/profile combinations, room scale, sample exclusion, partial and complete enquiry.');
