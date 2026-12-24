// node projects/drafts/switched-on/check.mjs : walls, light, marks and the message, without a browser
import assert from 'node:assert';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url);
const { planData, PLAN } = need('./plan-data.js'), NOTE = need('./note.js');
const see = (x, y, a, b) => PLAN.reach(x, y, Math.atan2(b - y, a - x), 5000) >= Math.hypot(a - x, b - y) - 1e-3;
assert(see(190, 172, 100, 400), 'a lamp lights its own room');
assert(!see(190, 172, 440, 120), 'and not the bedroom through the wall');
assert(see(300, 214, 400, 214), 'but it shines through the open door');
assert(!see(440, 140, 440, 335), 'bedroom and study share a closed wall');
assert(see(180, 172, 180, -60), 'light falls out of the window');
for (const m of planData.example) assert.deepEqual(PLAN.settle(m.type, m.x, m.y), m, 'the example stands where a tap would put it');
let seed = 3; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let i = 0; i < 3000; i++) {
  const x = dice() * 620, y = dice() * 480, type = i % 2 ? 'light' : 'point', m = PLAN.settle(type, x, y), r = PLAN.roomAt(x, y);
  assert.equal(!m, !r, 'a tap on a wall or outside places nothing');
  if (!m) continue;
  assert.equal(m.room, r.id);
  const [l, u, w, g] = r.box;
  assert(m.x >= l && m.x <= l + w && m.y >= u && m.y <= u + g, 'it stays in its room');
  if (type === 'point') {
    assert(m.x === l || m.x === l + w || m.y === u || m.y === u + g, 'a power point sits on a wall');
    const O = planData.openings, up = m.y === u || m.y === u + g, wall = up ? (m.y < 60 ? O.top : m.y > 420 ? [...O.bottom, planData.frontDoor] : []) : m.x < 60 ? O.left : m.x > 550 ? O.right : O.middle;
    const v = up ? m.x : m.y;
    for (const [a, b] of wall) assert(v <= a - 15 || v >= b + 15, `never in a door or a window: ${m.room} ${m.x} ${m.y}`);
  }
}
const marks = [['light', 100, 100], ['light', 120, 300], ['point', 440, 420], ['light', 440, 300]].map(m => PLAN.settle(...m));
assert.equal(PLAN.line(marks), 'Living room: 2 lights; Study: 1 light, 1 power point');
assert.equal(PLAN.count(marks, 'light') + PLAN.count(marks, 'point'), marks.length);
const spec = { greet: 'Hi', fields: planData.questions };
assert(NOTE.compose(spec, {}, [{ line: '', miss: 'where lights and power points should go' }]).endsWith('Not said yet: where lights and power points should go, kind of job, storeys, age of the switchboard, photos.'));
console.log('switched-on: walls, light, marks and message right');
