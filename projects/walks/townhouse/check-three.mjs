// Headless integration test of the real Three.js scene, camera, light and raycaster.
// ONLY the renderer + DOM are stubs; this is not a GPU or shader/render test.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
let D=fileURLToPath(new URL('.',import.meta.url)),P=JSON.parse(fs.readFileSync(D+'plan.json')),wt={},ct={},q=new Map(),rid=0,time=0;
let cv={tagName:'CANVAS',width:0,height:0,dataset:{},getBoundingClientRect:()=>({width:900,height:490,left:0,top:0}),setPointerCapture(){},focus(){},addEventListener:(k,cb)=>ct[k]=cb};
let scope={console,Float32Array,Uint8ClampedArray,performance:{now:()=>time},requestAnimationFrame:cb=>{q.set(++rid,cb);return rid},cancelAnimationFrame:id=>q.delete(id),
 document:{hidden:false,addEventListener(){},createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})},addEventListener:(k,cb)=>wt[k]=cb,devicePixelRatio:1};
scope.window=scope;vm.createContext(scope);for(let file of ['three.min.js','geometry.js','navigation.js','walk.js'])vm.runInContext(fs.readFileSync(D+file,'utf8'),scope);
class FakeRenderer{
 constructor(){this.shadowMap={};this.info={render:{calls:0,triangles:0}}}
 setPixelRatio(r){this.r=r}setSize(w,h){cv.width=Math.floor(w*this.r);cv.height=Math.floor(h*this.r)}
 render(s,c){s.updateMatrixWorld(true);c.updateMatrixWorld(true);this.s=s;this.c=c}
}
let T={...scope.THREE,WebGLRenderer:FakeRenderer};scope.THREE=T;
assert.equal(T.REVISION,'188');let hint='',room='living';let walk=scope.startTownWalk(P,cv,{},'living',{location:id=>room=id,hint:t=>hint=t,blocked:()=>false,fail:()=>assert.fail('context loss')});
function frames(n){for(let i=0;i<n;i++){let jobs=[...q.values()];q.clear();time+=1000/60;for(let cb of jobs)cb(time)}}
frames(2);let rr=walk.renderer;let ms=rr.s.children.filter(o=>o.isMesh);assert.equal(ms.length,29);let tri=ms.reduce((s,m)=>s+m.geometry.attributes.position.count/3,0),shadow=ms.filter(m=>m.castShadow).reduce((s,m)=>s+m.geometry.attributes.position.count/3,0);assert(tri+shadow<300000);
assert.equal(rr.c.position.y,1.6);let l=rr.s.children.find(o=>o.isDirectionalLight);walk.time(8);frames(2);let v=l.position.clone();walk.time(17);frames(2);assert(v.distanceTo(l.position)>6);
let pos0=rr.c.position.clone(),world=new T.Vector3(3.4,.008,-11.5).project(rr.c),x=(world.x+1)*450,y=(1-world.y)*245,ev={pointerId:1,button:0,clientX:x,clientY:y};ct.pointerdown(ev);ct.pointerup(ev);frames(110);assert(rr.c.position.distanceTo(pos0)>.45,'actual Three raycast failed: '+hint);
walk.jump('stairs');frames(2);let h=[];wt.keydown({key:'w',target:cv,preventDefault(){}});for(let i=0;i<280;i++){frames(1);h.push(Math.round(rr.c.position.y*1000));if(h.at(-1)>=4480)break}wt.keyup({key:'w'});frames(4);assert.equal(h.at(-1),4480);assert.equal(new Set(h).size,17);
let f=cv.dataset.frames;frames(50);assert.equal(cv.dataset.frames,f);
console.log('Three 0.188 real scene: '+ms.length+' material meshes, '+tri+' visible triangles, '+(tri+shadow)+' including shadow pass. Real Raycaster picked a reachable floor; keyboard climbed all 16 risers; sun position changed; no frames at rest. Renderer stub: GPU drawing/shaders NOT tested.');
