import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url),m=require('./data.js');
for(let l=m.min;l<=m.max;l++){const q=m.measure(l);assert.equal(q.left,l);assert.equal(q.left+q.removed,54);assert.equal(q.y,54+10*l);assert(q.end)}
assert.equal(m.measure(-20).left,24);assert.equal(m.measure(56).left,54);assert.equal(m.measure(24).end,'Chin');assert.equal(m.measure(32).end,'Collar');assert.equal(m.measure(37).end,'Shoulder');
const empty=m.message({});assert(!empty.includes('45'));assert(!empty.includes('41'));assert.equal(empty.match(/Not said yet:/g).length,1);
assert.equal(empty.split('\n').at(-1),'Not said yet: current length; wanted length; colour or treatments in the last few months; hair thickness; preferred day; a photo from behind.');
const full=m.message({current:'Mid-back',wanted:'Collar',history:'No colour',thickness:'Thick',day:'Friday',photo:'I can bring one along'});
for(const s of ['Mid-back','Collar','No colour','feels thick','Friday','I can bring one along'])assert(full.includes(s));assert(full.endsWith('Not said yet: nothing.'));assert(full.includes('preferred day be available?'));
const partial=m.message({day:'Tuesday'});assert(partial.includes('Tuesday'));assert(partial.split('\n').at(-1).includes('current length'));
const source=readFileSync(new URL('app.js',import.meta.url),'utf8');assert(!/localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon/.test(source));
console.log('PASS: all 31 cut positions/arithmetic; endpoints/clamping; blank, partial and full drafts; single missing line; no storage or requests');
