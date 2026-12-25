import assert from 'node:assert/strict';
import d from './data.js';
for (let a = 0; a <= 12; a++) {
  for (let b = 0; b <= 12; b++) {
    for (let c = 0; c <= 12; c++) {
      for (let e = 0; e <= 12; e++) {
        const s = {swap: {round:a, slim:b}, new: {round:c, slim:e}};
        const t = d.totals(s);
        assert.equal(t.count, a+b+c+e);
        assert.equal(t.volume, 5*(a+b+c+e));
        assert.equal(t.swap+t.fresh, t.count);
        assert.equal(t.round+t.slim, t.count);
      }
    }
  }
}
const state = d.initial();
const untouched = d.message(state);
assert.equal(untouched.split('Not said yet:').length, 2);
assert.doesNotMatch(untouched, /To refill:|New filled containers:|Preferred day:|Frequency:/);
d.change(state, 'swap', 'round', -1);
assert.equal(state.swap.round, 0);
d.change(state, 'swap', 'round', 1);
d.change(state, 'new', 'slim', 2);
state.day = 'Tuesday';
assert.match(d.message(state), /To refill: 1 round/);
assert.match(d.message(state), /New filled containers: 2 slim/);
assert.match(d.message(state), /Preferred day: Tuesday/);
assert.doesNotMatch(d.message(state).split('Not said yet:')[1], /preferred day|container shape/);
d.change(state, 'swap', 'round', 100);
assert.equal(state.swap.round, 12);
d.change(state, 'swap', 'round', -100);
assert.equal(state.swap.round, 0);
for (const k of ['street','landmark','drop','day','time','repeat','person']) state[k] = 'Chosen';
assert.doesNotMatch(d.message(state), /Not said yet/);
assert.doesNotMatch(d.message(state), /To refill:/);
console.log('PASS: 28,561 mixed manifests; 5-gallon volume; swap/new totals; bounds; blank, partial and complete messages.');
