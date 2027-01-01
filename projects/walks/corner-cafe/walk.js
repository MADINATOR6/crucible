/* WebGL2 only. A still is already visible; failure never removes controls. */
window.createCafeWalk=function(canvas,gl,p,initial,first,onMove,onLost){
'use strict';
const T=window.THREE,host=document.getElementById('canvasHost');
const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
host.appendChild(canvas);renderer.setClearColor(0xe7dbc8);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(p.fov,1,.035,70),ray=new T.Raycaster(),cursor=new T.Vector2(),group=new T.Group();scene.add(group);
const sun=new T.DirectionalLight(0xffdeae,2.85);sun.position.set(-10,8,4);sun.target.position.set(4,0,-3);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-12,right:12,top:10,bottom:-10,near:.1,far:40});sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00025;sun.shadow.normalBias=.015;scene.add(sun,sun.target,new T.HemisphereLight(0xffedcb,0xad9e87,1.28),new T.AmbientLight(0xc7d7db,.28));
let g=initial,walk=[],pt=first.point.slice(),yaw=0,pitch=0,raf=0,last=0,paused=false,low=false,drag=null,keys={},renderCount=0,disposed=false,mats={},res=0,moved=false,needDraw=true,settleTimer=0,slide=null;
function wake(){needDraw=true;if(!raf&&!paused&&!disposed)raf=requestAnimationFrame(frame)}
function settle(){clearTimeout(settleTimer);settleTimer=setTimeout(wake,140)}
const textureLoader=new T.TextureLoader();const shadowC=document.createElement('canvas');shadowC.width=96;shadowC.height=96;const ctx=shadowC.getContext('2d'),grad=ctx.createRadialGradient(48,48,1,48,48,46);grad.addColorStop(0,'rgba(36,30,24,.38)');grad.addColorStop(.48,'rgba(44,35,28,.18)');grad.addColorStop(1,'rgba(44,35,28,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
function material(name){
if(mats[name])return mats[name];if(name==='shadow'){let map=new T.CanvasTexture(shadowC);mats[name]=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide});return mats[name]}
if(name==='glass'){mats[name]=new T.MeshBasicMaterial({color:0xc8e0d8,transparent:true,opacity:.065,depthWrite:false,side:T.DoubleSide});return mats[name]}
let met=['zinc','steel','lip'].includes(name),s={color:CafeModel.palette[name],roughness:met?.4:.76,metalness:met?.26:.02,vertexColors:true};
if(['sign','print','floor'].includes(name)){const tx=textureLoader.load('pictures/'+(name==='floor'?'terrazzo':name)+'.webp',wake,undefined,()=>{});tx.colorSpace=T.SRGBColorSpace;if(name==='floor')tx.wrapS=tx.wrapT=T.RepeatWrapping;s.map=tx;s.color=0xffffff}
if(name==='white'){s.emissive=0xffdfa0;s.emissiveIntensity=.28}
mats[name]=new T.MeshStandardMaterial(s);return mats[name]}
function finishMotion(){if(!slide)return;slide=null;for(const o of group.children)o.position.set(0,0,0);renderer.shadowMap.needsUpdate=true;wake()}
function build(next){const previous=g;finishMotion();g=next;walk=[];while(group.children.length){const k=group.children[0];group.remove(k);k.geometry.dispose()}
const sweeping=pt[1]>p.counter.front-p.radius-30&&pt[1]<p.counter.front+p.counter.depth+p.radius+30&&pt[0]>Math.min(previous.counterX,g.counterX)-p.radius-30&&pt[0]<Math.max(previous.counterX,g.counterX)+p.counter.width+p.radius+30;
const animate=previous.counterX!==g.counterX&&!sweeping&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);if(animate)slide={start:null};
const bs=CafeGeometry.mesh(g,true,true);for(let key of Object.keys(bs)){
let [name,bundle]=key.split('@');let s=bs[key],geom=new T.BufferGeometry(),v=new Float32Array(s.v.length),color=new Float32Array(s.v.length);
for(let n=0;n<v.length;n+=3){let x=s.v[n],z=s.v[n+1],y=s.v[n+2];v[n]=x;v[n+1]=y;v[n+2]=-z;
// Baked fill factors: broad corner occlusion and warm reflected light, independent of camera.
const d=Math.max(0,Math.min(x,10-x,z,7-z)),floor=Math.min(1,Math.max(y,0)/1.5),shade=.82+.10*Math.min(1,d*2)+.08*floor;color[n]=shade;color[n+1]=shade*.99;color[n+2]=shade*.965}
geom.setAttribute('position',new T.BufferAttribute(v,3));geom.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));geom.setAttribute('color',new T.BufferAttribute(color,3));geom.setIndex(s.i);geom.computeVertexNormals();geom.computeBoundingSphere();
const mesh=new T.Mesh(geom,material(name));mesh.name=name;mesh.castShadow=!['glass','shadow','floor','stone'].includes(name);mesh.receiveShadow=name!=='glass';if(animate&&bundle){let dx=0,dz=0;if(bundle==='bar')dx=(previous.counterX-g.counterX)/1000;else{const i=Number(bundle.slice(5));dx=(previous.queue[i][0]-g.queue[i][0])/1000;dz=-(previous.queue[i][1]-g.queue[i][1])/1000}mesh.userData.slide=[dx,dz];mesh.position.set(dx,0,dz)}group.add(mesh)}
renderer.shadowMap.needsUpdate=true;if(!CafeModel.can(p,g,...pt)){let found=null;for(let r=1;r<26&&!found;r++)for(let k=0;k<32;k++){const a=k*2*Math.PI/32,t=[pt[0]+Math.cos(a)*r*100,pt[1]+Math.sin(a)*r*100];if(CafeModel.can(p,g,...t)){found=t;break}}pt=found||p.zones[0].point.slice()}onMove(...pt);wake()}
function jump(zone){finishMotion();walk=[];keys={};pt=zone.point.slice();yaw=Math.atan2(zone.look[0]-pt[0],zone.look[1]-pt[1]);pitch=Math.atan2(zone.lookY-p.eye,Math.hypot(zone.look[0]-pt[0],zone.look[1]-pt[1]));onMove(...pt);wake()}
function resize(isLow){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;let dpr=Math.min(window.devicePixelRatio||1,1.55)*(isLow?.65:1);let r=w*1e7+h*1e3+Math.round(100*dpr);if(r===res)return;res=r;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=2*Math.atan(Math.tan(p.fov*Math.PI/360)/Math.max(1,cam.aspect))*180/Math.PI;cam.updateProjectionMatrix()}
function move(dx,dz){const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/45));let did=false;for(let i=0;i<n;i++){const x=pt[0]+dx/n,z=pt[1]+dz/n;if(CafeModel.can(p,g,x,z)){pt=[x,z];did=true}else{if(CafeModel.can(p,g,x,pt[1])){pt[0]=x;did=true}if(CafeModel.can(p,g,pt[0],z)){pt[1]=z;did=true}}}if(did)onMove(...pt)}
function position(){cam.position.set(pt[0]/1000,p.eye/1000,-pt[1]/1000);const c=Math.cos(pitch);cam.lookAt(cam.position.x+c*Math.sin(yaw),cam.position.y+Math.sin(pitch),cam.position.z-c*Math.cos(yaw));cam.updateMatrixWorld()}
function frame(t){raf=0;if(paused||disposed)return;const dt=Math.min(.045,(t-last)/1000||.016);last=t;let moving=!!drag;
if(slide){if(slide.start===null)slide.start=t;const u=Math.min(1,(t-slide.start)/240),k=(1-u)*(1-u)*(1+2*u);for(const o of group.children)if(o.userData.slide){const [a,b]=o.userData.slide;o.position.set(a*k,0,b*k)}renderer.shadowMap.needsUpdate=true;moving=u<1;if(u===1)slide=null}
const f=(!!keys.KeyW||!!keys.ArrowUp?1:0)-(!!keys.KeyS||!!keys.ArrowDown?1:0),side=(keys.KeyD?1:0)-(keys.KeyA?1:0),turn=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
if(f||side||turn){walk=[];moving=true;yaw+=turn*dt*1.65;let d=dt*1430/(f&&side?Math.SQRT2:1);move((Math.sin(yaw)*f+Math.cos(yaw)*side)*d,(Math.cos(yaw)*f-Math.sin(yaw)*side)*d)}
if(walk.length){const dst=walk[0],dx=dst[0]-pt[0],dz=dst[1]-pt[1],dist=Math.hypot(dx,dz),stride=dt*2000;moving=true;if(dist<=stride){if(CafeNav.clearSegment(p,g,pt,dst)){pt=dst.slice();onMove(...pt)}walk.shift()}else{move(dx/dist*stride,dz/dist*stride)}}
if(moving||needDraw||low!==moving){resize(moving);position();renderer.render(scene,cam);renderCount++;needDraw=false}
low=moving;if(slide||walk.length||f||side||turn)wake();else if(moving&&!drag)settle()}
function tap(clientX,clientY){finishMotion();const r=canvas.getBoundingClientRect();cursor.set((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2);position();ray.setFromCamera(cursor,cam);
const hit=ray.intersectObjects(group.children,false).find(h=>!['shadow','glass'].includes(h.object.name));if(!hit||!['floor','stone','grout','floor-dot','ox'].includes(hit.object.name)||Math.abs(hit.point.y)>.035)return;
const goal=[hit.point.x*1000,-hit.point.z*1000],path=CafeNav.route(p,g,pt,goal);if(path){walk=path.slice(1);wake()}}
canvas.addEventListener('pointerdown',e=>{if(paused)return;finishMotion();canvas.parentElement.parentElement.focus({preventScroll:true});keys={};walk=[];drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,turned:false};try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>5)drag.turned=true;if(drag.turned){yaw+=dx*.0045;pitch=Math.max(-1.02,Math.min(.92,pitch+dy*.0045));wake()}drag.x=e.clientX;drag.y=e.clientY});
canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const tapped=!drag.turned;drag=null;if(tapped)tap(e.clientX,e.clientY);wake()});
canvas.addEventListener('pointercancel',()=>{drag=null;wake()});
const valid=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];window.addEventListener('keydown',e=>{if(paused||document.getElementById('work').hidden||!valid.includes(e.code)||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();finishMotion();keys[e.code]=true;wake()});
window.addEventListener('keyup',e=>{if(valid.includes(e.code)){delete keys[e.code];wake()}});window.addEventListener('blur',()=>{keys={};drag=null;walk=[];wake()});
window.addEventListener('resize',wake);if(window.ResizeObserver){new ResizeObserver(wake).observe(host)}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disposed=true;if(raf)cancelAnimationFrame(raf);onLost()});
build(initial);jump(first);resize(false);position();renderer.render(scene,cam);renderCount++;
return {jump,layout:build,finishMotion,pause(v){paused=v;keys={};drag=null;walk=[];if(v){if(raf)cancelAnimationFrame(raf);raf=0;clearTimeout(settleTimer)}else wake()},stats(){return {frames:renderCount,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,x:pt[0],z:pt[1],running:!!raf}}}
};
