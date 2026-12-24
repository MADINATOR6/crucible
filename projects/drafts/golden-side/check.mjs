// node projects/drafts/golden-side/check.mjs : the sun, the best hour and the message, without a browser
import assert from 'node:assert';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url);
const Sun = need('./sun.js'), NOTE = need('./note.js'), STUDY = need('./data.js');
const day = (site, date) => { const c = Sun.context(site, date); return [c, Sun.daySamples(c)]; };
const noon = (c, s) => s.reduce((a, b) => a.sun.elevation > b.sun.elevation ? a : b);
let [c, s] = day('sydney', '2027-03-21');
assert(Math.abs(noon(c, s).sun.elevation - 56) < 1.5, 'Sydney equinox: 90 - 33.9 degrees at noon');
assert(noon(c, s).sun.north > 0, 'in Sydney the noon sun stands in the north');
assert.equal(c.offset, 11, 'daylight saving in March');
assert.equal(Sun.span(Sun.windowFor(s, 90)), '7:45–8:45 am');
assert.equal(Sun.windowFor(s, 180), null, 'at the equinox a south front in Sydney gets no direct sun');
assert(Sun.windowFor(s, 270).best > 720, 'a west front is an afternoon front');
[c, s] = day('cebu', '2027-06-21');
assert(noon(c, s).sun.north > 0 && Math.abs(noon(c, s).sun.elevation - 76.9) < 1.5, 'Cebu in June: the noon sun stands a little north');
[c, s] = day('cebu', '2027-12-21');
assert(noon(c, s).sun.north < 0, 'Cebu in December: south');
for (let b = 0; b < 360; b += 15) for (const site of ['sydney', 'cebu']) for (const d of ['2027-01-10', '2027-07-10']) {
  const [, q] = day(site, d), w = Sun.windowFor(q, b);
  if (w) for (const p of q) if (p.minutes >= w.start && p.minutes <= w.end) assert(Sun.facing(p.sun, b) > 0, 'the sun is on the front during the whole hour shown');
}
const spec = { greet: 'Hi', fields: STUDY.questions };
assert(NOTE.compose(spec, {}, [{ line: '', miss: 'which way the front faces' }]).endsWith('Not said yet: which way the front faces, area, rooms, day for the photos, who opens the door, extras.'));
assert(NOTE.compose(spec, { rooms: ['Kitchen', 'Garden'] }).includes('Please photograph: Kitchen, Garden'));
console.log('golden-side: sun, hours and message right');
