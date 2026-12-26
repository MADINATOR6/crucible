import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import D from './data.js';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');

// Sizes: outside measure, room around it, the space kept for the widest mount.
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
    const [rw, rh] = D.reach(s);
    assert.ok(rw >= w && rh >= h);
    assert.equal(D.lift(h), 0, 'the example never leaves its usual height');
  }
}
assert.deepEqual(D.reach(D.example), [77.4, 62.4]);

// Hanging: never lower than the air kept above the sofa, and no higher than needed.
for (let h = 5; h <= D.limits.height[1] + 32.4; h += 2.5) {
  const above = D.centre + D.lift(h) - h / 2;
  assert.ok(above >= D.air - 0.051, 'frame of ' + h + ' cm clears the sofa');
  if (D.lift(h) > 0) assert.ok(above <= D.air + 0.051);
  assert.ok(Math.abs(D.fitWall(50, h).sofaY - h - above) < 1e-9);
}

// Pulling a corner: outwards widens from every corner alike, half a centimetre at a time, within 0 to 12.
for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
  assert.equal(D.pull(4, 3 * x, 3 * y, x, y), 7);
  assert.equal(D.pull(4, -3 * x, -3 * y, x, y), 1);
  assert.equal(D.pull(4, 2 * x, 0, x, y), 5);
  assert.equal(D.pull(4, 99 * x, 99 * y, x, y), 12);
  assert.equal(D.pull(4, -99 * x, -99 * y, x, y), 0);
}
assert.equal(D.pull(4, 0.3, 0.3, 1, 1), 4.5);
assert.equal(D.step(4), 5);
assert.equal(D.step(11.5), 12);
assert.equal(D.step(12), 0);

// A photo keeps its proportions.
assert.deepEqual(D.likePhoto(4000, 3000), [45, 33.8]);
assert.deepEqual(D.likePhoto(900, 1600), [25.3, 45]);
assert.deepEqual(D.likePhoto(5000, 1), [45, 1]);

// The message holds only what was chosen.
const none = D.draft(D.example, new Set());
assert.equal(none.split('Not said yet:').length, 2);
assert.ok(!none.includes('Walnut') && !none.includes('45 cm'));
const partial = D.draft(D.example, new Set(['width']));
assert.ok(partial.includes('Piece width: 45 cm.') && !partial.includes('Piece height:'));
assert.ok(!partial.includes('Rough outer size'));
const full = D.draft({ ...D.example, kind: 'Medal', date: '2027-01-10' }, new Set(['kind','width','height','profile','mount','glass','date','photo']));
assert.ok(full.includes('58.6 × 43.6 cm') && !full.includes('Not said yet:'));
assert.ok(full.includes('not attached'));

// The still page before any script shows exactly the example from data.js.
const css = read('style.css');
const html = read('index.html');
const still = name => +css.match(new RegExp('\\n  ' + name + ': ([\\d.]+);'))[1];
const [w, h] = D.outside(D.example);
const [fw, fh] = D.reach(D.example);
assert.deepEqual(
  ['--w', '--h', '--mount', '--face', '--lift', '--fw', '--fh', '--flift', '--span'].map(still),
  [D.example.width, D.example.height, D.example.mount, D.profiles[D.example.profile].face, D.lift(h), fw, fh, D.lift(fh), D.fitWall(fw, fh).span]
);
assert.ok(html.includes(w + ' × ' + h + ' cm') && html.includes('Example ' + w + ' cm') && html.includes('>' + h + ' cm<'));
assert.ok(html.includes('class="rails ' + D.example.profile + '"'));
for (const name of Object.keys(D.profiles)) {
  assert.ok(html.includes('data-profile="' + name + '"'));
  for (const side of ['top', 'right', 'bottom', 'left']) assert.ok(css.includes('assets/' + name + '-' + side + '.webp'));
}
assert.ok(html.includes('id="width" type="number" min="1" max="' + D.limits.width[1] + '"'));
assert.ok(html.includes('id="height" type="number" min="1" max="' + D.limits.height[1] + '"'));

// Nothing unused, nothing from another host.
for (const file of readdirSync(new URL('assets/', import.meta.url))) {
  assert.ok((html + css).includes('assets/' + file), 'unused: ' + file);
}
assert.ok(!/https?:\/\//.test(html + css + read('app.js') + read('data.js')));

console.log('PASS: 16 border/profile combinations, hanging height, four corners, photo proportions, still page equals data, sample exclusion, partial and complete enquiry.');
