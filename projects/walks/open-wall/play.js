/* The live 3D path is optional. No animation frames are requested while the view is still. */
(function(g){
g.openWallPlayer=function(canvas,gl,data,notify){
 const T=g.THREE,p=data.plan,n=g.OpenWallNav(p),renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false,powerPreference:'low-power'}),layer=canvas.parentElement,stage=layer.parentElement;
 const scene=new T.Scene();scene.background=new T.Color(0xd6ded5);scene.fog=new T.FogExp2(0xe6e6d4,.027);
 const model=g.OpenWallBuild(T,data,true);scene.add(model.root);
 const ambient=new T.HemisphereLight(0xfff6df,0xb2bec4,1.8);scene.add(ambient);
 const side=new T.DirectionalLight(0xffebbe,3.1);side.position.set(-9,7,-2);side.target.position.set(3,0,3.5);scene.add(side,side.target);side.castShadow=true;side.shadow.mapSize.set(1024,1024);Object.assign(side.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.1,far:32});side.shadow.bias=-.00018;side.shadow.normalBias=.012;side.shadow.camera.updateProjectionMatrix();
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
 const camera=new T.PerspectiveCamera(p.fov,1,.035,44);camera.rotation.order='YXZ';
 const ray=new T.Raycaster(),v=new T.Vector2(),keys=new Set();let point=[0,0],yaw=0,pitch=0,path=[],t=1,wallMoving=false,raf=0,last=0,ptr=null,oldRoom='',lastW=0,lastH=0,lastScale=0,disabled=false;
 function size(moving){
  const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight),scale=Math.min(devicePixelRatio||1,1.45)*(moving?.63:1);
  if(w!==lastW||h!==lastH||lastScale!==scale){renderer.setPixelRatio(scale);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();lastW=w;lastH=h;lastScale=scale;}
 }
 function draw(moving){size(moving);camera.position.set(point[0]/1000,p.eye/1000,point[1]/1000);camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera);}
 function roomAt(){return point[1]>=p.opening.z?'living':point[0]<p.opening.right?'kitchen':'dining';}
 let lastPos=[-1,-1];function noteRoom(){const k=roomAt();if(k!==oldRoom||Math.hypot(point[0]-lastPos[0],point[1]-lastPos[1])>32){oldRoom=k;lastPos=point.slice();notify(k,point);}}
 function move(dx,dz){let a=[point[0]+dx,point[1]],b=[point[0],point[1]+dz],c=[point[0]+dx,point[1]+dz];
  if(n.clear(point,c,t))point=c;else if(n.clear(point,a,t))point=a;else if(n.clear(point,b,t))point=b;
 }
 function frame(now){
  raf=0;if(disabled||document.hidden||stage.closest('[hidden]'))return;
  const dt=Math.min(.045,Math.max(.002,(now-(last||now))/1000));last=now;
  if(keys.size){
   path=[];let forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),strafe=(keys.has('d')?1:0)-(keys.has('a')?1:0);
   yaw+=((keys.has('arrowleft')?1:0)-(keys.has('arrowright')?1:0))*dt*1.55;let norm=Math.max(1,Math.hypot(forward,strafe)),dist=dt*2050/norm;
   move((-Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*dist,(-Math.cos(yaw)*forward-Math.sin(yaw)*strafe)*dist);
  }else if(path.length){
   let q=path[0],dx=q[0]-point[0],dz=q[1]-point[1],dist=Math.hypot(dx,dz),s=Math.min(1,dt*2500/Math.max(.001,dist)),a=[point[0]+dx*s,point[1]+dz*s];
   if(n.clear(point,a,t))point=a;else path=[];if(s===1&&path.length)path.shift();
  }
  noteRoom();const moving=keys.size>0||path.length>0||!!ptr||wallMoving;draw(moving);if(keys.size||path.length){raf=requestAnimationFrame(frame);}else last=0;
 }
 function wake(){if(!raf&&!disabled&&!document.hidden)raf=requestAnimationFrame(frame);}
 function stop(){keys.clear();path=[];ptr=null;if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
 function jump(k){stop();const r=p.rooms[k];point=r.eye.slice();const dx=r.look[0]-point[0],dz=r.look[1]-point[1];yaw=Math.atan2(-dx,-dz);pitch=Math.atan2((k==='living'?1375:1210)-p.eye,Math.hypot(dx,dz));oldRoom=k;draw(false);}
 function sett(value){path=[];if(!n.free(...point,value)){const z=p.opening.z,sign=point[1]>=z?1:-1;let q=[point[0],z+sign*(p.bodyRadius+110)];if(n.free(...q,value))point=q;else point=p.rooms[roomAt()].eye.slice();}t=value;wallMoving=t>0&&t<1;model.set(t);renderer.shadowMap.needsUpdate=true;wake();}
 function tap(x,y){
  draw(false);const rect=stage.getBoundingClientRect();v.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);ray.setFromCamera(v,camera);
  const hits=ray.intersectObjects(model.meshes.filter(m=>m.visible),false);if(!hits.length)return;
  const hit=hits[0];if(hit.point.y>.045||hit.point.y<-.02)return;
  const a=[hit.point.x*1000,hit.point.z*1000],r=n.path(point,a,t);if(r)path=r;wake();
 }
 stage.addEventListener('pointerdown',e=>{if(e.target.closest('button')||disabled)return;path=[];stage.focus({preventScroll:true});ptr={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,moved:false};stage.setPointerCapture(e.pointerId);});
 stage.addEventListener('pointermove',e=>{if(!ptr||e.pointerId!==ptr.id)return;let dx=e.clientX-ptr.px,dy=e.clientY-ptr.py;ptr.px=e.clientX;ptr.py=e.clientY;if(Math.hypot(e.clientX-ptr.x,e.clientY-ptr.y)>5)ptr.moved=true;if(ptr.moved){yaw-=dx*.0045;pitch=Math.max(-1.24,Math.min(1.14,pitch-dy*.0045));wake();}});
 stage.addEventListener('pointerup',e=>{if(!ptr||e.pointerId!==ptr.id)return;let was=ptr;ptr=null;if(!was.moved)tap(e.clientX,e.clientY);wake();});
 stage.addEventListener('pointercancel',()=>{ptr=null;wake()});
 const allowed=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
 stage.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(e.target===stage&&allowed.includes(k)){e.preventDefault();keys.add(k);wake();}});
 g.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());});stage.addEventListener('blur',()=>{keys.clear();wake()});g.addEventListener('blur',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else wake()});
 g.addEventListener('resize',wake);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disabled=true;stop();notify(null);});
 return {jump,set:sett,stop,redraw:wake,tap,lookBy(dx,dy){yaw-=dx*.0045;pitch=Math.max(-1.24,Math.min(1.14,pitch-dy*.0045));wake();},stats:()=>renderer.info.render};
};
})(window);
