// node projects/drafts/step-out/check.mjs : the arithmetic of the deck and the message, without a browser
import assert from 'node:assert';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url);
const DECK = need('./deck-data.js'), NOTE = need('./note.js'), { yard } = DECK;
for (let d = yard.depthMin; d <= yard.depthMax + 1e-9; d += .1) {
  const m = DECK.model(DECK.snap(d));
  assert(Math.abs(m.drop - (.22 + .2 * m.depth)) < 1e-9, 'drop follows the slope');
  assert(m.drop / m.steps <= yard.sampleRise + 1e-6, 'no step higher than the sample rise');
  assert(m.steps === 2 || m.drop / (m.steps - 1) > yard.sampleRise, 'no step too many');
  assert.equal(m.rail, m.drop >= .9 - 1e-6);
  assert(m.depth >= DECK.furniture[m.fits].from - 1e-6, 'nothing stands on a deck that is too small for it');
}
assert.equal(DECK.model(2.4).steps, 4);
assert.equal(DECK.snap(9), 4.2);
assert.equal(DECK.snap(0), 1.2);
const spec = { greet: 'Hi', fields: DECK.questions }, blank = NOTE.compose(spec, {}, [{ line: '', miss: 'distance out' }]);
assert.equal(blank.split('\n').length, 2, 'nothing said: greeting and one last line');
assert(blank.endsWith('Not said yet: distance out, width, height at the far edge, ground, way in for timber, roof, photos.'));
const said = NOTE.compose(spec, { roof: 'No roof', width: ' 5 m ' }, [{ line: 'Out: 3 m', miss: 'distance out' }]);
assert(said.includes('Roof: No roof') && said.includes('Width along the house: 5 m') && !/Not said yet:.*(roof|width|distance)/.test(said));
console.log('step-out: arithmetic and message right');
