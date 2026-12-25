import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';import M from './model.js';import N from './nav.js';import G from './geometry.js';
const path=name=>new URL('./'+name,import.meta.url),p=JSON.parse(fs.readFileSync(path('plan.json'))),page={window:{}};vm.runInNewContext(fs.readFileSync(path('plan.js'),'utf8'),page);assert.deepEqual(JSON.parse(JSON.stringify(page.window.CAFE_PLAN)),p);
assert.equal(p.units,'mm');assert.equal((p.inside[2]-p.inside[0])*(p.inside[3]-p.inside[1])/1e6,70);assert.equal(p.eye,1600);assert(p.fov<=65);assert.equal(p.grid,100);assert.equal(p.counter.top,900);assert.equal(p.passHeight,900);assert.equal(p.door.clearHeight,2250);
assert.deepEqual(p.body,[100,1850]);assert.equal(p.door.front[1]-p.door.front[0],820);assert.equal(p.door.kitchen[1]-p.door.kitchen[0],820);
const lines=[];for(let mode=0;mode<p.modes.length;mode++){
 const g=M.build(p,mode),m=p.modes[mode],c=p.counter;const cap=g.items.find(a=>a.mat==='zinc'&&a.w===c.width+22&&a.h===44);assert(cap);assert.equal(cap.x-c.width/2,m.x);assert.equal(cap.y+cap.h/2,900);
 assert(g.seats.every(s=>g.solids.some(o=>o.id==='chair '+s.id)));assert.equal(new Set(g.seats.map(s=>s.id)).size,g.seats.length);assert.equal(g.seats.filter(t=>t.outside).length,4);assert.equal(g.seats.filter(t=>!t.outside).length,6+mode*2);
 assert.equal(g.solids.filter(s=>s.id.startsWith('table ')).length,g.seats.length/2);assert.equal(g.queue.length,3);assert(g.queue.every(pt=>M.can(p,g,...pt)));
 const bench=g.solids.filter(o=>o.id==='kitchen bench');assert(bench.length===4&&bench.every(o=>o.y+o.h/2===900));const shell=g.solids.find(o=>o.id==='counter');assert(shell);
 // Full opening less 1 mm each side: nothing at ankle, knee, head or immediately below lintel.
 for(const which of ['front','kitchen']){
 const [a,b]=p.door[which];for(let u=a+1;u<b;u+=5){for(let y of [120,450,900,1600,1850,p.door.clearHeight-2]){
 const [x,z]=which==='front'?[u,0]:[p.passWall,u];assert(!g.solids.some(o=>Math.abs(o.y-y)<o.h/2&&Math.abs(o.x-x)<o.w/2&&Math.abs(o.z-z)<o.d/2),which+' door obstructed at '+[x,z,y])}}
 const p0=which==='front'?[(a+b)/2,-350]:[p.passWall-350,(a+b)/2],p1=which==='front'?[(a+b)/2,350]:[p.passWall+350,(a+b)/2];assert(N.clearSegment(p,g,p0,p1),which+' centreline blocked')
 }
 // Flood-fill on the same 100 mm navigation lattice as floor taps; metres are not pixels.
 const start=[(p.door.front[0]+p.door.front[1])/2,-600];const reached=[];for(const z of g.zones){const r=N.route(p,g,start,z.point);assert(r&&r.length>=2,'Unreachable camera '+z.name);for(let i=1;i<r.length;i++)assert(N.clearSegment(p,g,r[i-1],r[i]));reached.push(z.name)}
 for(const y of [450,1600]){const slice={...p,body:[y-1,y+1]};for(const zone of g.zones)assert(N.route(slice,g,start,zone.point),'Blocked '+y+' mm slice to '+zone.name)}
 assert(N.route(p,g,start,m.serve));assert.equal(m.route[0][0],m.serve[0]);assert.deepEqual(m.route[m.route.length-1],p.passCentre);
 for(let i=1;i<m.route.length;i++){const end=i===m.route.length-1?[p.passCentre[0]-405,p.passCentre[1]]:m.route[i];assert(N.clearSegment(p,g,m.route[i-1],end),'Carry line not clear')}
 assert.equal(g.travel,mode?2005:5055);assert.equal(Math.round(g.travel/100)/10,mode?2:5.1);
 // When the counter moves, both the old and new footprint and the extra table change collision state.
 assert.equal(M.can(p,g,1750,5550),!!mode);assert.equal(M.can(p,g,6400,5500),!mode);assert.equal(M.can(p,g,...p.extraTable),!mode);for(const f of g.seats)assert(!M.can(p,g,f.x,f.z));
 for(let height of [450,1600]){const fake={solids:[{id:'test fixture',x:2450,z:2450,y:height,w:400,d:400,h:120}]};assert(!M.can(p,fake,2450,2450))}
 assert(M.can(p,{solids:[{x:2450,z:2450,y:2300,w:400,d:400,h:120}]},2450,2450));assert(!M.can(p,g,3000,0));assert(!M.can(p,g,20,3000));
 const batches=G.mesh(g,true,true);let tris=Object.values(batches).reduce((n,b)=>n+b.i.length/3,0);assert(tris*2<300000);assert(Object.keys(batches).length*2<250);lines.push(m.label+': '+g.seats.filter(s=>!s.outside).length+' inside / 4 outside; '+g.travel+' mm plate route; '+reached.join(', ')+' reachable. '+Object.keys(batches).length+' material batches, '+tris+' triangles before shadow pass.');
}
console.log('PASS: shared plan, clear 820 mm portals, knee/head collision, 900 mm worktops, 70 m² envelope, eye/FOV, counter positions, chair and table counts, route and 100 mm entrance connectivity for every zone.');console.log(lines.join('\n'));
