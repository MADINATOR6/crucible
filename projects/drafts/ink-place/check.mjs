import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const D=require('./data.js');
const sample={...D.sample};
assert.equal(D.cmToUnits(10),90);
assert.equal(D.cmToUnits(4)*3,D.cmToUnits(12));
for(const place of Object.keys(D.stations)) {
  for(const along of [0,.5,1]) {
    const setup={...sample,place,along,side:0};
    const f=D.frame(setup);
    const p=D.project([0,0],setup);
    assert.deepEqual(p,f.center);
    assert.ok(D.placeNear(...p).d<1e-8);
    const a=D.project([0,-.5],setup);
    const b=D.project([0,.5],setup);
    assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-90)<1e-7);
    const c=D.project([.5,0],setup);
    const d=D.project([-.5,0],setup);
    assert.ok(Math.hypot(c[0]-d[0],c[1]-d[1]) < 90);
  }
  for(const motif of Object.keys(D.art)) {
    const line=D.renderArt({...sample,motif,place});
    const shaded=D.renderArt({...sample,motif,place,style:'Shaded'});
    assert.ok(shaded.length>line.length);
    assert.ok(!shaded.includes('NaN'));
  }
}
const blank=D.message(sample,{},{});
assert.ok(!blank.includes('10 cm'));
assert.match(blank,/Not said yet: drawing idea, placement, size/);
const chosen=D.message(sample,{motif:true},{first:'No'});
assert.match(chosen,/Idea: Fern/);
assert.match(chosen,/had a tattoo before/);
assert.equal(chosen.split('Not said yet:').length,2);
const complete=D.message(sample,{motif:true,place:true,cm:true,style:true},{first:'Yes',cover:'No',day:'Saturday',photos:'Yes'});
assert.ok(!complete.includes('Not said yet'));
assert.ok(complete.includes('10 cm'));
assert.ok(complete.includes('separately'));
console.log('PASS: units, longitudinal size, curved projection, station selection, line/shaded art, consent and omitted fields.');
