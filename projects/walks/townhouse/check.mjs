import fs from 'node:fs';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import './navigation.js';import './geometry.js';
const D=fileURLToPath(new URL('.',import.meta.url)),P=JSON.parse(fs.readFileSync(D+'plan.json')),nav=WalkNav(P);
assert.equal(fs.readFileSync(D+'plan.js','utf8'),'window.WALK_PLAN='+JSON.stringify(P)+';','file:// copy and authored plan diverged');
assert.equal(P.width,6000);assert.equal(P.eye,1600);assert(P.fov<=65);assert.equal(P.storey,P.stair.rise*P.stair.count);
assert(P.pieces.some(p=>p[0]==='b'&&p[1]==='stone'&&p[3]+p[6]/2===P.benchTop&&p[5]>900));
for(let [a,c,l,r,lo] of P.doors){
 assert.equal(r-l,820);
 for(let off=-200;off<=200;off+=100){let x=a==='x'?c:(r+l)/2+off,z=a==='z'?c:(r+l)/2+off;assert.notEqual(nav.probe(x,z,lo),null,'usable doorway '+[a,c,l,r,off])}
}
assert(P.solids.length>60);let stair=P.stair;
for(let j=0;j<16;j++){let z=stair.z0+(j+.5)*stair.going,p=P.pieces.find(v=>v[1]==='oak'&&Math.abs(v[4]-z)<=.51&&v[7]===stair.going);assert(p);assert.equal(p[3]+p[6]/2,(j+1)*stair.rise)}
const start={x:3600,z:-400,y:0},A=nav.routes(start);
for(let r of P.rooms){let [x,y,z]=r.at; y-=P.eye;assert.equal(nav.probe(x,z,y,true),'OK',r.id+' camera inside obstruction');let route=nav.path(start,{x,y,z});assert(route.length,'no path to '+r.id);
 if(r.level)assert.deepEqual([...new Set(route.map(q=>q[2]))],[0,...Array.from({length:16},(_,i)=>(i+1)*180)],'skipped a stair');
 console.log(r.label,route.length-1,'× 100 mm steps from front porch, height',y+' mm')
}
const collisions=[[2200,1200,0],[2200,5600,0],[800,10200,0],[1600,1850,2880],[90,5500,0],[2050,6890,2880],[4700,4010,1440],[5950,5000,0]];
for(let [x,z,y] of collisions)assert.equal(nav.probe(x,z,y),null,'passable solid '+[x,z,y]);
// Derive every structural wall's extents from model pieces rather than accepting the labels.
for (let [axis,c,s,e,y0,y1,th] of P.walls) {
 let x=axis==='x'?c:(s+e)/2,z=axis==='x'?(s+e)/2:c,w=axis==='x'?th:e-s,d=axis==='x'?e-s:th;
 assert(P.pieces.some(q=>q[0]==='b'&&Math.abs(q[2]-x)<=.51&&Math.abs(q[3]-(y0+y1)/2)<=.51&&Math.abs(q[4]-z)<=.51&&q[5]===w&&q[6]===y1-y0&&q[7]===d),'missing plan wall');
}
for (let [axis,c,a,b,level] of P.doors){
 let near=P.walls.filter(w=>w[0]===axis&&w[1]===c&&w[4]===level&&w[5]>level+2000);
 assert(near.some(w=>w[3]===a)&&near.some(w=>w[2]===b),'820 mm opening not present in built partition');
}
let side=P.walls.filter(w=>w[0]==='x'&&[90,5910].includes(w[1])&&w[6]===180&&w[4]===0);
assert.equal(Math.max(...side.map(w=>w[1]+w[6]/2))-Math.min(...side.map(w=>w[1]-w[6]/2)),P.width);
const tri=P.pieces.reduce((v,p)=>v+makeWalkPoly(p).faces.reduce((n,f)=>n+f.length-2,0),0);assert(tri<300000);
const shadow=P.pieces.filter(p=>!P.noCast.includes(p[1])).reduce((v,p)=>v+makeWalkPoly(p).faces.reduce((n,f)=>n+f.length-2,0),0);assert(tri+shadow<=300000);console.log('Conservative full scene + one shadow pass:',tri+shadow,'triangles.');
assert.deepEqual(P.rooms.map(r=>r.id).sort(),['living','entry','kitchen','garden','laundry','stairs','bed1','bath','bed2'].sort());
console.log(A.nodes.size,'grid nodes; '+tri+' visible-geometry triangles, '+new Set(P.pieces.map(p=>p[1])).size+' batched material meshes. PASS.');
