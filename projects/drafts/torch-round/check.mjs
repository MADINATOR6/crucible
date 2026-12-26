// node check.mjs  tests the arithmetic, the message, and that page, style and data agree.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { spots, fields, toggle, closest, resting, reach, message } = require('./data.js');
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const html = read('index.html');
const css = read('style.css');
const app = read('app.js');

// 1. Pointing: the real sizes the two pictures get on the eight test screens.
const sizes = {
  wide: [[1920, 960], [1800, 900], [1400, 700], [1200, 600], [844, 422]],
  tall: [[720, 1163], [522, 844], [458, 740]]
};
let points = 0;
for (const layout of ['wide', 'tall']) {
  for (const [width, height] of sizes[layout]) {
    spots.forEach((spot, id) => {
      const [x, y] = spot[layout];
      assert.equal(closest(x, y, width, height, layout), id);
      assert.equal(closest(x + 0.005, y - 0.01, width, height, layout), id);
      assert.equal(resting(x, y, width, height, layout), id);
      // Just inside and just outside the reach of the beam, along both sides of the picture.
      const near = reach(width) - 1;
      const far = reach(width) + 1;
      assert.equal(resting(x, y - near / height, width, height, layout), id);
      assert.equal(resting(x - near / width, y, width, height, layout), id);
      assert.notEqual(resting(x, y - far / height, width, height, layout), id);
      assert.notEqual(resting(x - far / width, y, width, height, layout), id);
      // A finger can hit it, and no two signs share a place.
      assert(reach(width) >= 22);
      spots.forEach((other, two) => {
        if (two === id) return;
        const gap = Math.hypot((x - other[layout][0]) * width, (y - other[layout][1]) * height);
        assert(gap > 1.5 * reach(width), 'signs ' + id + ' and ' + two + ' are too close at ' + width);
      });
      points += 1;
    });
    assert.equal(resting(0.5, 0.05, width, height, layout), -1);
  }
}
assert.equal(closest(0.40, 0.90, 1000, 500), 3);
assert.equal(closest(0.40, 0.90, 1000, 500, 'wide'), closest(0.40, 0.90, 1000, 500));

// 2. The style draws every sign where the data say it is, in both pictures.
const [desk, phone] = css.split('@media (max-aspect-ratio: 5/4)');
spots.forEach((spot, id) => {
  for (const [sheet, layout] of [[desk, 'wide'], [phone, 'tall']]) {
    const [, x, y] = new RegExp('--s' + id + 'x: ([\\d.]+); --s' + id + 'y: ([\\d.]+)').exec(sheet);
    assert.deepEqual([Number(x), Number(y)], spot[layout]);
  }
  assert.match(html, new RegExp('data-pin="' + id + '"'));
  assert.match(html, new RegExp('data-tag="' + id + '"'));
  assert.match(html, new RegExp('data-close="' + id + '"'));
});
assert(html.includes('<p id="name">' + spots[1].sign + '</p>'));
assert(html.includes('max-aspect-ratio: 5/4') && app.includes('max-aspect-ratio: 5/4'));

// 3. The message holds what was chosen and nothing else.
for (let mask = 0; mask < 2 ** spots.length; mask++) {
  const selected = spots.map((s, i) => i).filter(i => mask & (1 << i));
  assert.equal(selected.length, mask.toString(2).split('1').length - 1);
  const draft = message(selected, {});
  spots.forEach((spot, id) => assert.equal(draft.includes(spot.phrase), selected.includes(id)));
  assert.equal((draft.match(/Not said yet:/g) || []).length, 1);
  spots.forEach((s, id) => assert.deepEqual(toggle(toggle(selected, id), id).sort(), selected.slice().sort()));
}
const complete = Object.fromEntries(fields.map(([key]) => [key, 'No']));
assert(!message([1], complete).includes('Not said yet:'));
assert(!message([], { other: 'A mark beside my own door' }).includes('signs and where'));
assert(message([], {}).includes('signs and where'));
assert(!message([], {}).includes('I noticed'));
assert(!message([0, 2], {}).toLowerCase().includes('example'));
assert.equal(toggle([1], -1).length, 1);
fields.forEach(([key, label, short]) => {
  assert(html.includes('data-field="' + key + '"'), 'no tag asks for ' + key);
  const draft = message([], { [key]: 'Test answer.' });
  assert(draft.includes(label + ': Test answer.') && !draft.includes('Test answer..'));
  const missing = draft.slice(draft.indexOf('Not said yet:'));
  assert(!missing.includes(short), short + ' is still called missing');
});
assert(html.includes('data-field="other"'));

// 4. No cause is named and no pest is accused.
// One name for a sign: the close-up, the list and the tag on the house agree.
spots.forEach(s => assert(html.includes('<span>' + s.sign + '</span>'), 'no tag on the house says ' + s.sign));
const words = html.replace(/<[^>]+>/g, ' ') + spots.map(s => s.sign + s.phrase).join(' ');
assert(!/\b(termites?|rats?|mice|mouse|wasps?|possums?|borers?|cockroach\w*|infestation|diagnosis)\b/i.test(words));
assert(html.includes('These are only signs. An inspector finds out what made them.'));

console.log('PASS: ' + points + ' signs hit at 8 picture sizes, reach inside and outside, style equals data, 32 sign combinations, take-back, sample exclusion, missing details, no cause named.');
