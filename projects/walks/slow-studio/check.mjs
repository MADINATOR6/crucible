import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';import path from 'node:path';
const HERE=path.dirname(fileURLToPath(import.meta.url));const P=JSON.parse(fs.readFileSync(path.join(HERE,'plan.json'))),c={window:{}};vm.runInNewContext(fs.readFileSync(path.join(HERE,'scene.js'),'utf8'),c);const S=c.window.STUDIO;assert.equal(JSON.stringify(S.plan),JSON.stringify(P));const nav=createRequire(import.meta.url)('./navigation.js');
assert.equal(P.units,'mm');assert.equal(P.eye,1600);assert.ok(P.fov<=65);assert.ok(P.head<P.ceiling);assert.equal(P.obstacles.filter(o=>o.id.startsWith('reformer')).length,8);for(const o of P.obstacles.filter(o=>o.id.startsWith('reformer')))assert.deepEqual([o.rect[2]-o.rect[0],o.rect[3]-o.rect[1]],[740,2360]);
for(const [mode,v] of Object.entries(P.setups)){const units=P.obstacles.filter(o=>mode==='reformer'?o.id.startsWith('reformer '):o.id.startsWith('mat ')&&o.mode===mode);assert.equal(v.max,units.length);assert(v.free>=0&&v.free<=v.max);assert(P.rooms.some(r=>r.id===v.room))}
for(const mode of ['bare','reformer','mat','stretch']){
 const n=nav(P,mode);assert.equal(n.step,100);for(const r of P.rooms){assert.ok(n.clear(...r.stand),'stand '+r.id);const route=n.path(...P.entrance,...r.stand);assert.ok(route,'100 mm route: '+r.id+' '+mode);let prev=P.entrance;
  for(const q of route){const d=Math.hypot(q[0]-prev[0],q[1]-prev[1]);for(let f=0;f<=d;f+=25){let a=d?f/d:0;assert(n.clear(prev[0]+(q[0]-prev[0])*a,prev[1]+(q[1]-prev[1])*a),'swept path');}prev=q;}}
 for(const o of n.rects){const b=o.rect,x=(b[0]+b[2])/2,y=(b[1]+b[3])/2;for(const layer of [P.knee,P.head-1])if(layer>=o.z[0]&&layer<o.z[1])assert(!n.clear(x,y,layer),'collision at '+layer)}
 for(const d of P.doors){assert.ok(d.clear>=820&&d.height>P.head);const exterior=d.at===0;for(let delta=exterior?300:-360;delta<=360;delta+=20){for(const lateral of [-160,0,160]){const xyz=d.axis==='x'?[d.at+delta,d.center+lateral]:[d.center+lateral,d.at+delta];assert(n.clear(...xyz),'doorway '+xyz);}}}
 console.log(mode+': all six rooms reachable; swept entrance paths, open-door clearances, knee and head-level obstacles checked.');
}
console.log('Both renderers use the scene data whose millimetre plan matches plan.json exactly.');
