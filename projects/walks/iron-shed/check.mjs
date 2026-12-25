import assert from 'node:assert/strict';
import fs from 'node:fs';import model from './model.js';import walk from './walk.js';
const root=new URL('.',import.meta.url),p=JSON.parse(fs.readFileSync(new URL('plan.json',root))),s=model(p),w=walk(p);
const tri=Object.values(s.groups).reduce((a,g)=>a+g.i.length/3,0);assert(tri<300000);assert(Object.keys(s.groups).length*2+6<250);
assert.equal(p.eye,1600);assert(p.fov<=65);assert(p.ceiling.valley>=3000);assert(p.ceiling.ridge>p.ceiling.valley);
for(const [id,k,x,y,u,v,h] of p.objects){assert.deepEqual(s.geometryBounds[id],p.objectBoundsMM[id],id+' geometry differs from collision envelope');assert.deepEqual(s.bounds[id],[x,y,u,v,0,h]);if(h>80)assert(!w.clear((x+u)/2,(y+v)/2));}
for(const d of p.doors){const width=d.b-d.a-2*d.frame;assert(width>=820);assert(d.height-d.frame>=2000);
 const lo=d.a+d.frame,hi=d.b-d.frame,l=d.line,f=d.frame,A=d.axis==='x';
 assert(w.solids.some(o=>o[6]===d.id+' frame'&&o[4]===0&&(A?o[2]:o[3])===lo));
 assert(w.solids.some(o=>o[6]===d.id+' frame'&&o[4]===0&&(A?o[0]:o[1])===hi));
 assert(s.groups.chalk.v.some((v,i,vs)=>{if(i%3)return false;let [x,y,z]=vs.slice(i,i+3);return Math.abs((A?x:y)*1000-lo)<1&&Math.abs((A?y:x)*1000-l)<115&&z<2.2}));
 const leaf=w.solids.find(o=>o[6]==='open '+d.id+' door');assert.equal(hi-Math.max(lo,A?leaf[2]:leaf[3]),d.clearWithOpenLeaf);assert(d.clearWithOpenLeaf>=820);
 console.log('Door',d.id,width,'mm between jambs;',d.clearWithOpenLeaf,'mm clear with leaf open');}
for(const [key,z] of Object.entries(p.zones)){assert(w.clear(...z.at));const pts=w.path(p.frontDoor,z.at);assert(pts.length);assert.deepEqual(pts.at(-1),z.at);console.log('Reachable:',key,z.at.join(', '), 'on',w.step,'mm grid');}
for(const k of Object.keys(p.routes)){let r=w.route(k);assert.equal(r.length,3);for(const q of r){assert(q.length);for(let i=1;i<q.length;i++)assert(w.direct(q[i-1],q[i]))}}
for(const c of p.clearanceChecks){assert(w.clear(...c.at,c.diameter/2));console.log('Clear diameter:',c.label,c.diameter,'mm')}
assert(w.clear(3525,1890),'pass under 2130 mm door lintel');
const low=JSON.parse(JSON.stringify(p));low.walls.push(['test low beam',3400,1730,3650,2030,1510,1780]);assert(!walk(low).clear(3525,1890),'head-height obstacle blocks path');
assert(!w.clear(9000,4800));assert(!w.clear(1600,8200));assert(w.clear(2900,8200));
if(fs.existsSync(new URL('index.html',root))){let h=fs.readFileSync(new URL('index.html',root),'utf8');let embed=JSON.parse(h.split('<script id="plan" type="application/json">')[1].split('</script>')[0]);assert.deepEqual(embed,p);}
console.log('Shared model:',tri,'triangles,',Object.keys(s.groups).length,'material batches, 8 accessible views, 3 collision-free routes.');
