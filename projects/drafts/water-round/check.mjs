// node check.mjs: the sums of the page, without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import d from './data.js';

// ---------- every possible order ----------
const kerb = 2.70;
const labels = [0.46, 0.52, 0.60];
let orders = 0;
let allDrawn = 0;
for (let a = 0; a <= 12; a++) {
  for (let b = 0; b <= 12; b++) {
    for (let c = 0; c <= 12; c++) {
      for (let e = 0; e <= 12; e++) {
        const s = { swap: { round: a, slim: b }, new: { round: c, slim: e } };
        const t = d.totals(s);
        assert.equal(t.count, a + b + c + e);
        assert.equal(t.volume, 5 * (a + b + c + e));
        assert.equal(t.swap + t.fresh, t.count);
        assert.equal(t.round + t.slim, t.count);

        // the kerb tells the same numbers and never grows past its own length
        const plan = d.arrange(s, kerb, labels[orders % labels.length]);
        assert.ok(plan.fits && plan.total <= kerb + 1e-9);
        assert.equal(plan.groups.reduce((n, g) => n + g.count, 0), t.count);
        let edge = -1;
        for (const g of plan.groups) {
          assert.equal(g.count, s[g.method][g.type]);
          assert.equal(g.slots.length, g.shown);
          assert.ok(g.shown >= 1 && g.shown <= g.count);
          assert.ok(g.x > edge);
          edge = g.x + g.width;
          for (const slot of g.slots) {
            assert.ok(slot.x + d.bottle[g.type].wide / 2 <= edge + 1e-9);
          }
          assert.equal(new Set(g.slots.map(p => p.x.toFixed(4) + ' ' + p.y)).size, g.shown);
        }
        if (plan.groups.every(g => g.shown === g.count)) allDrawn++;
        orders++;
      }
    }
  }
}
assert.equal(orders, 28561);

// swapping only: every single bottle is drawn, up to twelve of each
for (let a = 0; a <= 12; a++) {
  for (let b = 0; b <= 12; b++) {
    const plan = d.arrange({ swap: { round: a, slim: b }, new: { round: 0, slim: 0 } }, kerb, 0.73);
    assert.equal(plan.groups.reduce((n, g) => n + g.shown, 0), a + b);
  }
}

// ---------- the message ----------
const state = d.initial();
const untouched = d.message(state);
assert.equal(untouched.split('Not said yet:').length, 2);
assert.doesNotMatch(untouched, /To refill:|New filled containers:|Preferred day:|How often:/);
d.change(state, 'swap', 'round', -1);
assert.equal(state.swap.round, 0);
d.change(state, 'swap', 'round', 1);
d.change(state, 'new', 'slim', 2);
state.day = 'Tuesday';
assert.match(d.message(state), /To refill: 1 round/);
assert.match(d.message(state), /New filled containers: 2 slim/);
assert.match(d.message(state), /Preferred day: Tuesday/);
assert.doesNotMatch(d.message(state).split('Not said yet:')[1], /preferred day|which bottles/);
d.change(state, 'swap', 'round', 100);
assert.equal(state.swap.round, 12);
d.change(state, 'swap', 'round', -100);
assert.equal(state.swap.round, 0);
for (const k of ['street', 'landmark', 'drop', 'day', 'time', 'repeat', 'person']) state[k] = 'Chosen';
assert.doesNotMatch(d.message(state), /Not said yet/);
assert.doesNotMatch(d.message(state), /To refill:/);

// ---------- the cycle ----------
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, why + ': ' + a + ' and ' + b);
near(d.wheelTurn(2 * Math.PI * d.cycle.wheel), 2 * Math.PI, 'one round of the wheel is one circumference of road');
near(d.wheelTurn(-0.33), -1, 'rolling back turns back');
for (let i = 0; i <= 400; i++) {
  const at = -2 + i * 0.01;
  const pose = d.pose(at);
  near(pose.wheel * d.cycle.wheel, at, 'no slipping');
  for (const [crank, leg] of [[pose.near, pose.nearLeg], [pose.far, pose.farLeg]]) {
    const c = d.cycle;
    near(Math.hypot(leg.knee.x - c.hip.x, leg.knee.z - c.hip.z), c.thigh, 'the thigh keeps its length');
    // turn the sole with the shin: it must land on the pedal
    const x = leg.knee.x + c.sole.x * Math.cos(leg.shin) + c.sole.z * Math.sin(leg.shin);
    const z = leg.knee.z + c.sole.x * Math.sin(leg.shin) - c.sole.z * Math.cos(leg.shin);
    near(x, c.axle.x + c.crank * Math.sin(crank), 'the foot stays on the pedal');
    near(z, c.axle.z - c.crank * Math.cos(crank), 'the foot stays on the pedal');
    assert.ok(leg.knee.x > leg.pedal.x - 0.2, 'the knee bends forward');
  }
}

// the picture that stands there before any script is pose(0)
const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
const still = d.pose(0);
const written = name => {
  const rule = css.match(new RegExp('\\.' + name.replace(' ', '\\.') + ' \\{ transform: (.*); \\}'));
  assert.ok(rule, 'no resting pose for ' + name);
  return rule[1];
};
const turned = (name, angle) => assert.ok(written(name).includes('rotate(' + (-angle).toFixed(4) + 'rad)'), name);
turned('crank near', still.near);
turned('crank far', still.far);
turned('thigh near', still.nearLeg.thigh);
turned('thigh far', still.farLeg.thigh);
turned('shin near', still.nearLeg.shin);
turned('shin far', still.farLeg.shin);
for (const [name, leg] of [['shin near', still.nearLeg], ['shin far', still.farLeg]]) {
  assert.ok(written(name).includes('calc(' + leg.knee.x.toFixed(4) + ' '), name + ' hangs on the knee');
}

console.log('PASS: 28,561 orders (' + allDrawn + ' with every bottle drawn, the rest with a chalk count); '
  + '5-gallon volume; swap and new totals; bounds; blank, partial and complete messages; wheels, cranks and legs.');
