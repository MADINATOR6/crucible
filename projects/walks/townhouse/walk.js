// Loaded only after a successful WebGL2 probe on this canvas.
window.startTownWalk=function(P,cv,ctx,initial,callbacks){
 const T=window.THREE,N=WalkNav(P),renderer=new T.WebGLRenderer({canvas:cv,context:ctx,antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.32;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(P.fov,1,.05,65);
 scene.background=new T.Color('#cfdfdc');scene.fog=new T.FogExp2('#d4e0dc',.022);
 const hemi=new T.HemisphereLight('#ffefd1','#d0b49b',1.18);scene.add(hemi);scene.add(new T.AmbientLight('#f7dfb7',.32));
 const sunlight=new T.DirectionalLight('#fff0cc',3.7);scene.add(sunlight,sunlight.target);
 sunlight.target.position.set(3,1.5,-6.7);sunlight.castShadow=true;sunlight.shadow.mapSize.set(1536,1536);
 Object.assign(sunlight.shadow.camera,{left:-11,right:11,top:10,bottom:-10,near:.25,far:45});sunlight.shadow.bias=-.00014;sunlight.shadow.normalBias=.009;
 let groups={},meshes=[],pick=new T.Raycaster(),dir=new T.Vector2(),current=initial,phi=0,yaw=0,p={x:0,y:0,z:0},lastRoom=initial,fr=0,frame=0,lastTs=0,path=[],moving=false,held=new Set(),drag=null,dirty=true,ratio=0,active=true;
 // Paint a small repeatable grain, at physical scale, without an image request.
 function mapFor(key){
  if(!['oak','lightwood','walnut','flax','linen','cream','brick','clay','rose','ox','green','plaster','stone'].includes(key))return null;
  let c=document.createElement('canvas');c.width=128;c.height=128;let g=c.getContext('2d'),a=g.createImageData(128,128),s=673;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){s=(s*1664525+1013904223)>>>0;let wood=/oak|wood|walnut/.test(key),fabric=/flax|linen|cream/.test(key),v=wood?239+7*Math.sin(y*.41+1.4*Math.sin(x*.035))+(s/4294967296-.5)*9:fabric?235+5*(x%2)+5*(y%2)+(s/4294967296)*5:240+(s/4294967296)*13;
   let i=(y*128+x)*4;a.data[i]=a.data[i+1]=a.data[i+2]=v;a.data[i+3]=255}
  g.putImageData(a,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t
 }
 const aoSpots=[[.82,10.11,.95,1.75],[2.38,10.08,.68,.68],[2.2,5.67,.69,1.2],[.53,5.5,.8,2.3],[3.1,15.03,1.25,.52],[1.61,1.86,.92,1.25],[1.77,10.52,.95,1.3]];
 for(let pi=0;pi<P.pieces.length;pi++){
  let piece=P.pieces[pi],key=piece[1],{verts,faces}=makeWalkPoly(piece),group=groups[key]||(groups[key]={v:[],n:[],c:[],uv:[]}),V=verts.map(a=>[a[0],a[2],-a[1]]),tint=.977+(pi*73%19)*.0017;
  for(let face of faces){
   let A=V[face[0]],B=V[face[1]],C=V[face[2]],a=B[0]-A[0],b=B[1]-A[1],c=B[2]-A[2],d=C[0]-A[0],e=C[1]-A[1],f=C[2]-A[2];
   let nx=b*f-c*e,ny=c*d-a*f,nz=a*e-b*d,L=Math.hypot(nx,ny,nz)||1;nx/=L;ny/=L;nz/=L;
   for(let i=1;i<face.length-1;i++)for(let idx of [face[0],face[i],face[i+1]]){
    let [x,y,zz]=V[idx],z=-zz,localY=y<2.81?y:y-2.88;let X=x,Y=y,Z=z;
    let fill=.79+.16*Math.max(0,Math.min(1,(3-Math.min(Math.abs(z-12.6),Math.abs(z-.1),Math.hypot(x,z-5.4)))/3));
    if(localY>-.01&&localY<.15&&ny>.55){
     for(let q=0;q<aoSpots.length;q++){if((q>4)!==(y>2))continue;let s=aoSpots[q],dx=(x-s[0])/s[2],dz=(z-s[1])/s[3],D=dx*dx+dz*dz;if(D<4)fill*=1-.21*Math.exp(-D*1.1)}
    }
    let col=Math.min(1.11,Math.max(.49,fill*tint+(z>12.65?.09:0)));group.v.push(X,Y,zz);group.n.push(nx,ny,nz);group.c.push(col,col*.991,col*.97);
    if(Math.abs(ny)>.6)group.uv.push(Z*1.7,X*3);else if(Math.abs(nx)>.6)group.uv.push(Z*1.8,Y*2.9);else group.uv.push(X*1.7,Y*3)
   }
  }
 }
 for(let k of Object.keys(groups)){
  let b=groups[k],g=new T.BufferGeometry();
  for(let [name,values,n] of [['position',b.v,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(values,n));
  g.computeBoundingSphere();let mat=new T.MeshStandardMaterial({color:'#'+P.pal[k],vertexColors:true,roughness:k==='brass'?.41:.85,metalness:k==='brass'?.38:0,map:mapFor(k)});
  let m=new T.Mesh(g,mat);m.castShadow=!P.noCast.includes(k);m.receiveShadow=true;scene.add(m);meshes.push(m)
 }groups=null;
 function request(){dirty=true;if(active&&!fr&&!document.hidden)fr=requestAnimationFrame(draw)}
 function size(low=false){let b=cv.getBoundingClientRect(),r=low?.64:Math.min(window.devicePixelRatio||1,1.35);if(!b.width||!b.height)return;
  if(cv.width!==Math.floor(b.width*r)||cv.height!==Math.floor(b.height*r)||ratio!==r){ratio=r;renderer.setPixelRatio(r);renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix()}}
 function jump(id){let r=P.rooms.find(x=>x.id===id)||P.rooms[0];[p.x,p.z]=[r.at[0],r.at[2]];p.y=r.at[1]-P.eye;let dx=r.look[0]-p.x,dy=r.look[1]-r.at[1],dz=r.look[2]-p.z;
  phi=Math.atan2(dy,Math.hypot(dx,dz));yaw=Math.atan2(dx,dz);current=r.id;lastRoom=r.id;held.clear();path=[];request()}
 function time(hour){let a=hour<=12?Math.max(0,(hour-8)/4):Math.min(1,(hour-12)/5),l=hour<=12?[-.81,1.32,.92]:[-.60,.88,.99],r=hour<=12?[-.6,.88,.99]:[.69,.58,.94];
  hemi.color.copy(new T.Color(hour<=12?'#fff3e7':'#ffefd1').lerp(new T.Color(hour<=12?'#ffefd1':'#ffd6a9'),a));
  sunlight.position.set(3+12*(l[0]+(r[0]-l[0])*a),1.5+12*(l[1]+(r[1]-l[1])*a),-6.7-12*(l[2]+(r[2]-l[2])*a));
  sunlight.color.copy(new T.Color(hour<=12?'#ffdab0':'#fff0d2').lerp(new T.Color(hour<=12?'#fff0d2':'#ffb175'),a));sunlight.intensity=hour<=12?3.4+.4*a:3.8-.6*a;request()}
 function draw(ts){
  fr=0;if(!active||document.hidden)return;let dt=Math.min(.05,(ts-lastTs)/1000||.016);lastTs=ts;
  let forward=(held.has('w')||held.has('arrowup')?1:0)-(held.has('s')||held.has('arrowdown')?1:0),side=(held.has('d')?1:0)-(held.has('a')?1:0),turn=(held.has('arrowright')?1:0)-(held.has('arrowleft')?1:0);
  yaw+=turn*dt*1.42;let speed=1320*dt/Math.max(1,Math.hypot(forward,side));
  if(forward||side){path=[];N.step(p,speed*(Math.sin(yaw)*forward+Math.cos(yaw)*side),speed*(Math.cos(yaw)*forward-Math.sin(yaw)*side))}
  if(path.length){let n=path[0],dx=n[0]-p.x,dz=n[1]-p.z,L=Math.hypot(dx,dz);if(L<6)path.shift();else{let r=Math.min(1,dt*1720/L),ox=p.x,oz=p.z;N.step(p,dx*r,dz*r);if(Math.abs(ox-p.x)+Math.abs(oz-p.z)<.3)path=[]}}
  camera.position.set(p.x/1000,(p.y+P.eye)/1000,-p.z/1000);camera.lookAt(camera.position.x+Math.cos(phi)*Math.sin(yaw),camera.position.y+Math.sin(phi),camera.position.z-Math.cos(phi)*Math.cos(yaw));
  let actual=N.room(p.x,p.z,p.y);if(actual!==lastRoom){lastRoom=actual;callbacks.location(actual)}
  let nowMove=!!(held.size||path.length||drag);size(nowMove);renderer.render(scene,camera);frame++;dirty=false;
  cv.dataset.frames=String(frame);cv.dataset.calls=String(renderer.info.render.calls);cv.dataset.triangles=String(renderer.info.render.triangles);
  if(held.size||path.length)fr=requestAnimationFrame(draw);moving=nowMove
 }
 function tap(clientX,clientY){let r=cv.getBoundingClientRect();dir.set(2*(clientX-r.left)/r.width-1,1-2*(clientY-r.top)/r.height);pick.setFromCamera(dir,camera);let hits=pick.intersectObjects(meshes,false);if(!hits[0])return;
  let h=hits[0],x=h.point.x*1000,z=-h.point.z*1000,yy=h.point.y*1000,y=N.surface(x,z,yy);
  if(!h.face||h.face.normal.y<.62||y===null||Math.abs(y-yy)>90){callbacks.hint('Tap an open patch of floor to walk there.');return}
  let aim=N.path(p,{x,y,z});if(!aim.length){callbacks.hint('That spot is too close to an edge. Try the middle of the floor.');return}path=aim;callbacks.hint('Walking. Tap another patch to change course.');request()
 }
 cv.addEventListener('pointerdown',e=>{if(e.button!==0)return;path=[];drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,shift:false};try{cv.setPointerCapture(e.pointerId)}catch(_){};cv.focus({preventScroll:true});request()});
 cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.shift=true;if(drag.shift){yaw+=dx*.0043;phi=Math.max(-1.05,Math.min(1.05,phi+dy*.0043))}drag.x=e.clientX;drag.y=e.clientY;request()});
 cv.addEventListener('pointerup',e=>{if(!drag)return;let click=!drag.shift;drag=null;if(click)tap(e.clientX,e.clientY);request()});
 cv.addEventListener('pointercancel',()=>{drag=null;request()});
 const keys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
 window.addEventListener('keydown',e=>{if(!active||callbacks.blocked()||e.altKey||e.metaKey||e.ctrlKey||/^(SELECT|INPUT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName))return;let k=e.key.toLowerCase();if(keys.includes(k)){e.preventDefault();held.add(k);request()}});
 window.addEventListener('keyup',e=>{held.delete(e.key.toLowerCase());request()});window.addEventListener('blur',()=>{held.clear();drag=null;request()});
 window.addEventListener('resize',request);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(fr)cancelAnimationFrame(fr);fr=0;held.clear();drag=null;path=[]}else request()});
 function pause(){held.clear();path=[];drag=null;if(fr)cancelAnimationFrame(fr);fr=0}
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;pause();callbacks.fail()});
 jump(initial);time(17);size();draw(performance.now());return {jump,time,pause,request,renderer}
}
