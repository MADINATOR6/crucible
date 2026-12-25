// Exercise the real Three matrix, mesh, ray picker and walking code with just the renderer replaced.
// This is NOT a graphics, shader or performance benchmark.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
import model from '../model.js';import walk from '../walk.js';
const dir=new URL('../',import.meta.url),p=JSON.parse(fs.readFileSync(new URL('plan.json',dir))),w=walk(p),ctx=vm.createContext({console});
vm.runInContext(fs.readFileSync(new URL('lib/three.min.js',dir),'utf8'),ctx);const vendor=ctx.THREE;
let clock=0,serial=0,frames=new Map(),winEvents={},docEvents={},lastCamera,draws=0;
class DryRenderer{constructor(){this.shadowMap={};this.info={render:{calls:0,triangles:0}}}setClearColor(){}setPixelRatio(){}setSize(w,h){canvas.width=w;canvas.height=h}render(s,c){lastCamera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);draws++;let ct=0,tr=0;s.traverse(o=>{if(o.isMesh){ct++;tr+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});this.info.render={calls:ct,triangles:tr}}}
const stage={clientWidth:1000,clientHeight:600,querySelector:()=>null,insertBefore(c){c.parentElement=this}};
const canvas={width:300,height:150,tagName:'CANVAS',style:{},setAttribute(){},focus(){doc.activeElement=canvas},setPointerCapture(){},addEventListener(){},getBoundingClientRect(){return {left:0,top:0,width:1000,height:600}}};
const fakeContext=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const doc={activeElement:canvas,hidden:false,querySelector:s=>s==='#stage'?stage:{hidden:true},createElement:()=>({getContext:()=>fakeContext}),addEventListener:(k,fn)=>{docEvents[k]=fn}};
const win={THREE:{...vendor,WebGLRenderer:DryRenderer},addEventListener:(k,fn)=>winEvents[k]=fn};
Object.assign(ctx,{window:win,document:doc,IronModel:model,devicePixelRatio:1,performance:{now:()=>clock},requestAnimationFrame:f=>{frames.set(++serial,f);return serial},cancelAnimationFrame:n=>frames.delete(n),setTimeout,clearTimeout});
vm.runInContext(fs.readFileSync(new URL('live.js',dir),'utf8'),ctx);const engine=win.IronLive({canvas,gl:{},p,w,initial:'entry',onFallback:()=>assert.fail(),onZone:()=>{}});
function step(n=1){for(let i=0;i<n;i++){clock+=16;let batch=[...frames.values()];frames.clear();batch.forEach(f=>f(clock))}}
function event(k){return {key:k,preventDefault(){}}}
for(const k of Object.keys(p.zones)){engine.jump(k);assert(Math.abs(lastCamera.position.x*1000-p.zones[k].at[0])<.0001);assert.equal(lastCamera.position.y,1.6)}
for(const k of Object.keys(p.routes))engine.route(w.route(k));
engine.jump('entry');let target=new vendor.Vector3(7.15,.022,-4.4).project(lastCamera),evt={button:0,pointerId:1,clientX:(target.x+1)*500,clientY:(1-target.y)*300};canvas.onpointerdown(evt);canvas.onpointerup(evt);step(180);
assert(Math.hypot(lastCamera.position.x-7.15,lastCamera.position.z+4.4)<.025,'ground picking should walk to valid floor');assert.equal(frames.size,0);
let yaw=lastCamera.rotation.y;winEvents.keydown(event('ArrowLeft'));step(15);winEvents.keyup(event('ArrowLeft'));step(2);assert.notEqual(lastCamera.rotation.y,yaw);
let pos=lastCamera.position.clone();winEvents.keydown(event('w'));step(240);winEvents.keyup(event('w'));step(2);assert(lastCamera.position.distanceTo(pos)>.1);assert(w.clear(lastCamera.position.x*1000,-lastCamera.position.z*1000));assert.equal(frames.size,0);
engine.jump('entry');let drag={button:0,pointerId:2,clientX:400,clientY:300};canvas.onpointerdown(drag);canvas.onpointermove({...drag,clientX:495});step(2);canvas.onpointerup({...drag,clientX:495});step(3);assert.equal(frames.size,0);assert(Math.abs(lastCamera.rotation.y-yaw)>.1);
console.log('Three r'+vendor.REVISION+' CPU-only dry run: eight jumps; projected floor click reached target; drag, turn and WASD; collision and zero idle frame queue. Mesh-only base pass:',engine.metrics().drawCalls,'batches,',engine.metrics().triangles,'triangles. No real WebGL rasterisation tested.');
