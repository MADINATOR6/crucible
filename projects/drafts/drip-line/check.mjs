// node projects/drafts/drip-line/check.mjs : places, words and safety, without a browser
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), { LEAK, DRIP } = need('./data.js'), NOTE = need('./note.js');
const { room, reach } = LEAK, seen = new Set();
for (let x = -4; x <= 4; x += .05) {
  const [hx, hz] = DRIP.hold(x, x * 2);
  assert(hx >= reach.x[0] && hx <= reach.x[1] && hz >= reach.z[0] && hz <= reach.z[1], 'the mark stays on the ceiling');
  assert(hx - .62 > room.left && hx + .62 < room.right && hz - .62 > room.back, 'and its opening does not cut into a wall');
  assert(DRIP.roofAt(hx) > room.ceiling + .15, 'the roof lies above the ceiling');
  seen.add(DRIP.place(hx).id);
}
assert.deepEqual([...seen], ['wall', 'middle', 'inside'], 'every place can be reached, from the outside wall inwards');
const spec = { greet: 'Hi', fields: LEAK.questions };
assert(NOTE.compose(spec, {}, [{ line: '', miss: 'where the mark is' }]).endsWith('Not said yet: where the mark is, room, since when, when it gets wet, roof material, storeys, photos.'));
// the safety line stands in the page itself, before any script, and no text names a cause
const page = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
for (const words of ['Never climb onto the roof', 'keep clear', 'only if it is dry and safe', 'licensed electrician', 'does not show where the water gets in']) assert(page.includes(words), 'safety line: ' + words);
for (const p of LEAK.places) assert(!/leak|cause|comes from|gets in/i.test(p.say + p.photo + p.name), 'no diagnosis');
console.log('drip-line: places, words and safety right');
