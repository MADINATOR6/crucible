import assert from 'node:assert/strict';
import {createRequire} from 'node:module';const require=createRequire(import.meta.url);
const {FD_MAP,FD_STOPS,FD_DAYS}=require('./data.js'),{togglePlace,ahead,validHours,firstDriveNote,draftLinks}=require('./model.js');
assert.equal(FD_STOPS.length,5);assert.equal(FD_DAYS.length,7);
for(const g of Object.values(FD_MAP)){assert.equal(g.stops.length,5);for(const [x,y] of [...g.stops,...g.marker]){assert.ok(x>=0&&x<=g.w&&y>=0&&y<=g.h);}}
let a=[];for(const n of [4,2,1,2,0])a=togglePlace(a,n);assert.deepEqual(a,[4,1,0]);assert.deepEqual(togglePlace(a,10),a);
assert.equal(ahead(900,100,1000),200);assert.equal(ahead(0,0,100),0);assert.equal(ahead(10,50,100),40);
for(const raw of ['','-1','no',Infinity,100000])assert.equal(validHours(raw),'');assert.equal(validHours('0'),'0');assert.equal(validHours('12.5'),'12.5');
const base={order:[],days:[],stage:'',hours:'',gear:'',suburb:''};let n=firstDriveNote(base,FD_STOPS,FD_DAYS);assert.equal(n.split('Not said yet:').length,2);assert.ok(!n.includes('Roundabout'));n=firstDriveNote({...base,order:a,stage:'Learner licence',hours:'0',gear:'Manual',suburb:'A & B',days:['Sun','Mon']},FD_STOPS,FD_DAYS);assert.ok(!n.includes('Not said yet'));assert.match(n,/1\. Night driving; 2\. Reverse park; 3\. Roundabout/);assert.match(n,/Mon, Sun/);assert.match(n,/Hours driven: 0/);const l=draftLinks(n);for(const [key,val] of Object.entries(l)){assert.ok(val.startsWith(key==='sms'?'sms:?':'mailto:?'));assert.equal(decodeURIComponent(val.split('body=')[1]),n);}console.log('PASS: map geometry bounds, ordered add/remove, forward wraps, optional hours, supplied-only note, single missing line, recipient-free draft URLs.');
