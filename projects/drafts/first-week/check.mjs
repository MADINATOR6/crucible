// node projects/drafts/first-week/check.mjs : hours, sessions and the message, without a browser
import assert from 'node:assert';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), { GYM, WEEK } = need('./schedule.js'), NOTE = need('./note.js');
for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) {
  const s = WEEK.session(d, h);
  if (s) assert(s.days.includes(d) && s.start >= h * 60 && s.start + s.length <= h * 60 + 60, 'a class lies wholly inside the free hour');
  else assert(!GYM.sessions.some(q => q.days.includes(d) && Math.floor(q.start / 60) === h && q.start % 60 + q.length <= 60), 'and none that fits is forgotten');
}
for (const s of GYM.sessions) assert(s.days.every(d => WEEK.session(d, Math.floor(s.start / 60))), s.title + ' can be reached');
for (let h = 0; h < 24; h++) for (const off of [-.12, 0, .12]) assert.equal(WEEK.fromAngle((h / 24) * Math.PI * 2 + off - (h > 12 ? Math.PI * 2 : 0)), h, 'the hand points at the hour');
assert.deepEqual(WEEK.runs(18), [['Strength club', 'Mon and Wed']]);
assert.deepEqual(WEEK.runs(3), []);
assert.deepEqual([0, 7, 11, 12, 18, 23].map(WEEK.span), ['12 to 1 am', '7 to 8 am', '11 am to 12 pm', '12 to 1 pm', '6 to 7 pm', '11 pm to 12 am']);
assert.equal(WEEK.line([[5, 9], [0, 18], [0, 7]]), 'Monday 7 to 8 am, Monday 6 to 7 pm, Saturday 9 to 10 am');
assert(GYM.example.every(([d, h]) => WEEK.session(d, h)) && GYM.example.every(([d]) => GYM.example.filter(e => e[0] === d).length < GYM.most));
const spec = { greet: 'Hi', fields: GYM.questions };
assert(NOTE.compose(spec, {}, [{ line: '', miss: 'when you are free' }]).endsWith('Not said yet: when you are free, what you have done so far, what you would like first, anything you are unsure about.'));
console.log('first-week: hours, classes and message right');
