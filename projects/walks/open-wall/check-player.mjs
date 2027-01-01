import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
class Target{
 constructor(){this.handlers={};this.clientWidth=900;this.clientHeight=465;}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
 dispatch(k,e={}){for(const f of this.handlers[k]??[])f({target:this,preventDefault(){},...e});}
 closest(){return null;}focus(){}setPointerCapture(){}getBoundingClientRect(){return {width:this.clientWidth,height:this.clientHeight,left:0,top:0};}
}
const w=new Target(),doc=new Target();doc.hidden=false;doc.createElement=()=>({getContext(){return null;}});
let serial=0,now=0,frames=new Map(),cam,scene,calls=0;
const context=vm.createContext({window:w,document:doc,devicePixelRatio:1,requestAnimationFrame:f=>{let id=++serial;frames.set(id,f);return id;},cancelAnimationFrame:id=>frames.delete(id)});
for(const f of ['three.min.js','drawing.js','navigation.js','model.js'])vm.runInContext(fs.readFileSync(f,'utf8'),context);
class Capture{constructor(){this.shadowMap={};}setSize(){}setPixelRatio(){}render(s,c){scene=s;cam=c;c.updateMatrixWorld(true);s.updateMatrixWorld(true);calls++;}}
w.THREE={...context.THREE,WebGLRenderer:Capture};vm.runInContext(fs.readFileSync('play.js','utf8'),context);
const stage=new Target(),surface=new Target(),canvas=new Target();canvas.parentElement=surface;surface.parentElement=stage;const result=w.openWallPlayer(canvas,{},w.DRAWING,()=>{});
const step=()=>{now+=1000/60;let fs=[...frames.values()];frames.clear();for(const f of fs)f(now)};
const drain=(n=400)=>{for(let i=0;i<n&&frames.size;i++)step();};
const pos=()=>[cam.position.x*1000,cam.position.z*1000];
result.jump('living');result.set(1);drain();const quiet=calls;for(let i=0;i<60;i++)step();assert.equal(calls,quiet,'rest draws zero frames');
assert.equal(cam.position.y,1.6);assert.equal(cam.fov,w.DRAWING.plan.fov);
const V=w.THREE.Vector3;const target=[3440,3330],ndc=new V(target[0]/1000,.001,target[1]/1000).project(cam);
assert(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1);result.tap((1+ndc.x)*stage.clientWidth/2,(1-ndc.y)*stage.clientHeight/2);drain();assert(Math.hypot(pos()[0]-target[0],pos()[1]-target[1])<50,'real ray hit → floor route');
result.jump('living');result.set(0);drain();stage.dispatch('keydown',{key:'w'});const nav=w.OpenWallNav(w.DRAWING.plan);
for(let i=0;i<240;i++){step();assert(nav.free(...pos(),0));}w.dispatch('keyup',{key:'w'});drain();assert(pos()[1]>3500,'closed partition stopped the walk');
result.set(1);drain();stage.dispatch('keydown',{key:'w'});for(let i=0;i<115;i++){step();assert(nav.free(...pos(),1));}w.dispatch('keyup',{key:'w'});drain();assert(pos()[1]<3000,'same walk now crosses opening');
result.jump('living');const prev=cam.rotation.y;stage.dispatch('pointerdown',{pointerId:1,clientX:200,clientY:100});stage.dispatch('pointermove',{pointerId:1,clientX:270,clientY:100});stage.dispatch('pointerup',{pointerId:1,clientX:270,clientY:100});drain();assert(Math.abs(cam.rotation.y-prev)>.1);
for(const room of ['kitchen','dining','living']){result.jump(room);assert(Math.hypot(pos()[0]-w.DRAWING.plan.rooms[room].eye[0],pos()[1]-w.DRAWING.plan.rooms[room].eye[1])<1);}
console.log('Recording surface (not GPU): real Three ray-to-floor, drag-look, all three camera jumps, key movement blocked by existing wall then through open wall, camera eye/FOV; 60 idle steps drew 0 frames.');
