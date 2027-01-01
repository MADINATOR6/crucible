import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const ctx={window:{}};vm.createContext(ctx);for(const f of ['drawing.js','navigation.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const p=JSON.parse(fs.readFileSync('plan.json')),d=ctx.window.DRAWING,n=ctx.window.OpenWallNav(p);
assert.equal(JSON.stringify(d.plan),JSON.stringify(p),'offline model data must match plan.json');
assert.equal(p.eye,1600);assert(p.fov<=65);assert.equal(p.bench,900);assert.equal(p.door,820);
assert.equal(p.entrance.right-p.entrance.left,p.door);assert.equal(p.opening.existingRight-p.opening.existingLeft,p.door);
for(const t of [0,.5,1]){
 const cells=n.occupancy(t);assert(cells.reduce((a,b)=>a+b)>2000);
 for(const h of [220,560,1600,1810]){
  assert(n.solidAt(100,3000,h,t)); assert(!n.solidAt(1200,7200,h,t));assert(n.solidAt(760,7150,h,t));
  assert(n.solidAt(290,3000,h,t),'tall larder');assert(!n.solidAt(2850,3500,h,t));
 }
 assert(n.solidAt(3700,3500,2550,t),'beam stays');assert(n.solidAt(5800,1850,220,t),'cannot step through table footprint');assert(n.solidAt(6000,5200,560,t),'sofa at knee height');
 assert(n.solidAt(1100,320,220,t));assert(!n.solidAt(1100,320,1600,t),'bench ends below head');
 for(const [key,r] of Object.entries(p.rooms)){
  const start=[1200,7350];const path=n.path(start,r.eye,t);assert(path,key+' unreachable at '+t);
  let prev=start;for(const pt of path){assert(n.clear(prev,pt,t));prev=pt;}
 }
 assert(n.path(p.rooms.living.eye,p.rooms.kitchen.eye,t));
 assert(n.path(p.rooms.kitchen.eye,p.rooms.dining.eye,t));
 console.log('100 mm grid: wall '+t+', '+cells.reduce((a,b)=>a+b,0)+' passable centres; exterior entry → living/kitchen/dining; knees and head clear.');
}
assert(n.solidAt(1700,3500,560,0));assert(!n.solidAt(1700,3500,560,1));assert(!n.clear([1700,3200],[1700,3800],0));assert(n.clear([1700,3200],[1700,3800],1));
const beam=d.parts.find(a=>a[0]==='b'&&a[1]==='oakdark'&&a[2]==='both'&&a[4]===p.opening.z&&a[5]-a[8]/2===p.opening.top);assert(beam);
for(const s of ['open','closed'])assert(d.parts.some(a=>a[0]==='b'&&a[2]===s&&a[5]+a[8]/2===p.bench));
console.log('820 mm door, 900 mm bench surfaces, 1600 mm eye, retained beam '+p.opening.top+' mm, different direct path confirmed.');
vm.runInContext(fs.readFileSync('three.min.js','utf8'),ctx);vm.runInContext(fs.readFileSync('model.js','utf8'),ctx);
const build=ctx.window.OpenWallBuild(ctx.THREE,d,false);
for(const t of [0,.5,1]){build.set(t);let s=build.stats();assert(s.triangles<300000&&s.calls*2<250);console.log('Instantiated Three r'+ctx.THREE.REVISION+' geometry '+t+': '+s.triangles+' triangles, '+s.calls+' material batches, <= '+(s.calls*2)+' with shadow pass.');}
// Run input, camera, ray picking, movement and resting logic with real Three matrices/rays
// and a recording render surface. This is a logic test, not a GPU/driver test.
assert(build.meshes.every(m=>m.geometry.attributes.position.count===m.geometry.attributes.normal.count));
for(const t of [0,.25,.5,.75,1]){build.set(t);assert(build.stats().triangles*2<300000,'including a conservative full extra shadow pass');}
await import('./check-player.mjs');
