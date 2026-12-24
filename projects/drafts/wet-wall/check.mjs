// node projects/drafts/wet-wall/check.mjs : fittings, free floor and the message, without a browser
import assert from 'node:assert';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url);
const R = need('./data.js'), NOTE = need('./note.js');
const s = R.defaultState(), near = (a, b, why) => assert(Math.abs(a - b) < 1e-6, `${why}: ${a}`);
assert(R.FITS.every(k => !R.moved(s, k)), 'the example starts with nothing moved');
near(R.clearPatch(s).area, 2.34, 'free floor of the example, 2.6 x 0.9 m... or as wide as it gets');
R.shift(s, 'shower', .5);
near(R.travel(s, 'shower').metres, .6, 'half of 2.1 - 0.9 m');
assert.equal(R.travel(s, 'shower').way, 'towards the front');
const far = R.defaultState(), t0 = R.defaultState();
R.shift(far, 'basin', 0);
R.shift(t0, 'basin', 1);
assert(R.footprint(t0, 'basin').x + .5 <= R.footprint(t0, 'toilet').x + .03, 'the basin stays clear of the toilet');
assert(R.FITS.every(a => R.FITS.every(b => a === b || !R.intersects(R.footprint(far, a), R.footprint(far, b)))), 'the basin stops at the shower');
let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const t = R.defaultState();
for (let i = 0; i < 400; i++) {
  R.shift(t, R.FITS[i % 3], dice() * 1.4 - .2);
  for (const k of R.FITS) {
    const f = R.footprint(t, k);
    assert(f.x >= -1e-6 && f.y >= -1e-6 && f.x + f.w <= 2.6 + 1e-6 && f.y + f.d <= 2.1 + 1e-6, 'inside the room');
    assert(R.fitsHere(t, k, t.at[k]), 'nothing stands in anything else');
    assert(!R.intersects(f, R.clearPatch(t)), 'the free floor is free');
    const end = R.branch(t, k).at(-1);
    assert(end[0] >= f.x && end[0] <= f.x + f.w && end[1] >= f.y && end[1] <= f.y + f.d, 'the pipe ends under its fitting');
  }
}
const spec = { greet: 'Hi', fields: R.BATH.questions };
assert(NOTE.compose(spec, {}, [{ line: '', miss: 'what should move' }]).endsWith('Not said yet: what should move, what stays, room size, floor type, age of the house, photos.'));
console.log('wet-wall: room and message right');
