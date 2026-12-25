// Local software 3D alternative. Perspective projection, near clipping, depth-buffered
// triangles, and point picking; no GPU, libraries, pixel downloads or remote services.
window.startSoftWalk=function(P,cv,initial,cb){
 const N=WalkNav(P),ctx=cv.getContext('2d',{alpha:false}),sunDirs=[[-.81,1.32,.92],[-.60,.88,.99],[.69,.58,.94]].map(a=>{let n=Math.hypot(...a);return a.map(k=>k/n)}),
  blocks=P.solids.concat([[0,2660,0,4620,2880,12600],[4620,2660,0,6000,2880,1700],[4620,2660,6220,6000,2880,12600],[0,5540,0,6000,5780,12600]]).map(s=>s.map(x=>x/1000));
 const objs=[];let fr=0,prev=0,active=true,hr=17,yaw=0,phi=0,p={x:0,y:0,z:0},last='',held=new Set(),path=[],drag=null,W=0,H=0,fov=0,im=null,px=null,depth=null,normal=null,frames=0,yc=0,ys=0,pc=0,ps=0;
 function shadow(x,y,z,D){
  for(let s of blocks){
   if(x>s[0]-.04&&x<s[3]+.04&&y>s[1]-.04&&y<s[4]+.04&&z>s[2]-.04&&z<s[5]+.04)continue;
   let a=(s[0]-x)/D[0],b=(s[3]-x)/D[0],c=(s[1]-y)/D[1],d=(s[4]-y)/D[1],e=(s[2]-z)/D[2],f=(s[5]-z)/D[2];
   if(Math.min(Math.max(a,b),Math.max(c,d),Math.max(e,f))>=Math.max(.025,Math.min(a,b),Math.min(c,d),Math.min(e,f)))return 0
  }return 1
 }
 for(let j=0;j<P.pieces.length;j++){
  let piece=P.pieces[j],{verts,faces}=makeWalkPoly(piece),vp=new Float32Array(verts.length*3),frag=[],min=[1e8,1e8,1e8],max=[-1e8,-1e8,-1e8];
  for(let k=0;k<verts.length;k++){let a=verts[k],world=[a[0],a[2],a[1]];vp.set(world,k*3);for(let i=0;i<3;i++){min[i]=Math.min(min[i],world[i]);max[i]=Math.max(max[i],world[i])}}
  let ctr=min.map((v,i)=>(v+max[i])/2),rad=Math.hypot(...min.map((v,i)=>(max[i]-v)/2)),tints=sunDirs.map(d=>shadow(...ctr,d)),rgb=P.pal[piece[1]].match(/../g).map(h=>parseInt(h,16));
  for(let face of faces){
   let a=face[0]*3,b=face[1]*3,c=face[2]*3,ux=vp[b]-vp[a],uy=vp[b+1]-vp[a+1],uz=vp[b+2]-vp[a+2],vx=vp[c]-vp[a],vy=vp[c+1]-vp[a+1],vz=vp[c+2]-vp[a+2];
   // y/z swap changes the handedness: cross V x U for outward world normal.
   let nx=vy*uz-vz*uy,ny=vz*ux-vx*uz,nz=vx*uy-vy*ux,L=Math.hypot(nx,ny,nz)||1;nx/=L;ny/=L;nz/=L;
   // Group-native surface tone. Bevel highlights and board grain have a real 3D normal.
   let amb=.73+.09*ny+.035*nx+((j*29%11)-5)*.002;let tones=tints.map((v,i)=>amb+.35*v*Math.max(0,nx*sunDirs[i][0]+ny*sunDirs[i][1]+nz*sunDirs[i][2]));
   frag.push({idx:face,nx,ny,nz,a,tones})
  }
  objs.push({v:vp,temp:new Float32Array(vp.length),fr:frag,ctr,rad,rgb})
 }
 function wake(){if(active&&!fr&&!document.hidden)fr=requestAnimationFrame(draw)}
 function jump(id){let r=P.rooms.find(a=>a.id===id);if(!r)return;p={x:r.at[0],y:r.at[1]-P.eye,z:r.at[2]};let dx=r.look[0]-p.x,dz=r.look[2]-p.z;yaw=Math.atan2(dx,dz);phi=Math.atan2(r.look[1]-r.at[1],Math.hypot(dx,dz));last=r.id;held.clear();path=[];wake()}
 function tri(a,b,c,col,ny){
  let ax=a[0],ay=a[1],az=a[2],bx=b[0],by=b[1],bz=b[2],cx=c[0],cy=c[1],cz=c[2],ar=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(ar)<.025)return;
  let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));if(y0>y1)return;
  let izx=((by-cy)*(az-cz)+(cy-ay)*(bz-cz))/ar,izy=((cx-bx)*(az-cz)+(ax-cx)*(bz-cz))/ar,base=az-izx*ax-izy*ay;
  for(let y=y0;y<=y1;y++){let Y=y+.5,l=1e10,r=-1e10;
   if((ay<=Y&&by>Y)||(by<=Y&&ay>Y)){let x=ax+(bx-ax)*(Y-ay)/(by-ay);l=Math.min(l,x);r=Math.max(r,x)}
   if((by<=Y&&cy>Y)||(cy<=Y&&by>Y)){let x=bx+(cx-bx)*(Y-by)/(cy-by);l=Math.min(l,x);r=Math.max(r,x)}
   if((cy<=Y&&ay>Y)||(ay<=Y&&cy>Y)){let x=cx+(ax-cx)*(Y-cy)/(ay-cy);l=Math.min(l,x);r=Math.max(r,x)}
   let x0=Math.max(0,Math.ceil(l-.5)),x1=Math.min(W-1,Math.floor(r-.5));if(x1<x0)continue;
   let iz=base+izy*Y+izx*(x0+.5),idx=y*W+x0;for(let x=x0;x<=x1;x++,idx++,iz+=izx)if(iz>depth[idx]){depth[idx]=iz;px[idx]=col;normal[idx]=ny}
  }
 }
 function project(q){let inv=1/q[2];return [W/2+q[0]*fov*inv,H/2-q[1]*fov*inv,inv]}
 function render(low){
  let bb=cv.getBoundingClientRect(),ratio=Math.min(low?.56:1,(low?440:915)/Math.max(1,bb.width));let w=Math.max(80,Math.round(bb.width*ratio)),h=Math.max(70,Math.round(bb.height*ratio));
  if(!im||W!==w||H!==h){W=cv.width=w;H=cv.height=h;im=ctx.createImageData(W,H);px=new Uint32Array(im.data.buffer);depth=new Float32Array(W*H);normal=new Uint8Array(W*H)}
  yc=Math.cos(yaw);ys=Math.sin(yaw);pc=Math.cos(phi);ps=Math.sin(phi);fov=H/(2*Math.tan(P.fov*Math.PI/360));depth.fill(0);normal.fill(0);
  for(let y=0;y<H;y++){let f=y/H*.26;let r=183+f*100|0,g=204+f*38|0,b=208+f*14|0;px.fill((255<<24)|(b<<16)|(g<<8)|r,y*W,(y+1)*W)}
  let ex=p.x/1000,ey=(p.y+P.eye)/1000,ez=p.z/1000,t=hr<12?(hr-8)/4:(hr-12)/5,i0=hr<12?0:1,i1=i0+1,heat=hr<12?(12-hr)*.011:(hr-12)*.022;
  for(let o of objs){
   let [x,y,z]=o.ctr;x-=ex;y-=ey;z-=ez;let h=x*ys+z*yc,d=h*pc+y*ps,u=x*yc-z*ys,v=y*pc-h*ps;
   if(d+o.rad<.05||Math.abs(u)>(d+o.rad)*W/(2*fov)+o.rad||Math.abs(v)>(d+o.rad)*H/(2*fov)+o.rad||o.rad*fov/Math.max(.05,d)<.55)continue;
   let V=o.v,tmp=o.temp;
   for(let k=0;k<V.length;k+=3){let x=V[k]-ex,y=V[k+1]-ey,z=V[k+2]-ez,h=x*ys+z*yc;tmp[k]=x*yc-z*ys;tmp[k+1]=y*pc-h*ps;tmp[k+2]=h*pc+y*ps}
   for(let face of o.fr){
    if(face.nx*(ex-V[face.a])+face.ny*(ey-V[face.a+1])+face.nz*(ez-V[face.a+2])<=0)continue;
    let q=[],last=face.idx[face.idx.length-1]*3,lz=tmp[last+2];for(let k of face.idx){let n=k*3,zz=tmp[n+2];if((zz>=.05)!==(lz>=.05)){let amount=(.05-lz)/(zz-lz);q.push([tmp[last]+(tmp[n]-tmp[last])*amount,tmp[last+1]+(tmp[n+1]-tmp[last+1])*amount,.05])}if(zz>=.05)q.push([tmp[n],tmp[n+1],zz]);last=n;lz=zz}
    if(q.length<3)continue;let s=face.tones[i0]*(1-t)+face.tones[i1]*t,r=Math.min(255,Math.round(o.rgb[0]*(s+heat*.26))),g=Math.min(255,Math.round(o.rgb[1]*s)),b=Math.min(255,Math.round(o.rgb[2]*(s-heat*.44)));
    let col=(255<<24)|(b<<16)|(g<<8)|r,qp=q.map(project),floor=Math.max(0,face.ny)*255;
    for(let i=1;i<qp.length-1;i++)tri(qp[0],qp[i],qp[i+1],col,floor)
   }
  }
  ctx.putImageData(im,0,0);cv.dataset.frames=String(++frames);cv.dataset.eye=[Math.round(p.x),Math.round(p.y+P.eye),Math.round(p.z)].join(',');cv.dataset.room=last
 }
 function draw(ts){
  fr=0;if(!active||document.hidden)return;let dt=Math.min(.07,Math.max(.016,(ts-prev)/1000||.016));prev=ts;
  let F=(held.has('w')||held.has('arrowup')?1:0)-(held.has('s')||held.has('arrowdown')?1:0),S=(held.has('d')?1:0)-(held.has('a')?1:0);yaw+=((held.has('arrowright')?1:0)-(held.has('arrowleft')?1:0))*dt*1.4;
  let speed=1480*dt/Math.max(1,Math.hypot(F,S));if(F||S){path=[];N.step(p,speed*(F*Math.sin(yaw)+S*Math.cos(yaw)),speed*(F*Math.cos(yaw)-S*Math.sin(yaw)))}
  if(path.length){let n=path[0],dx=n[0]-p.x,dz=n[1]-p.z,L=Math.hypot(dx,dz);if(L<5)path.shift();else{let f=Math.min(1,dt*1720/L),ox=p.x,oz=p.z;N.step(p,dx*f,dz*f);if(Math.hypot(ox-p.x,oz-p.z)<.3)path=[]}}
  let id=N.room(p.x,p.z,p.y);if(id!==last){last=id;cb.location(id)}
  render(!!(drag||held.size||path.length));if(held.size||path.length)wake()
 }
 function tap(x,y){let box=cv.getBoundingClientRect(),u=Math.max(0,Math.min(W-1,Math.floor((x-box.left)*W/box.width))),v=Math.max(0,Math.min(H-1,Math.floor((y-box.top)*H/box.height))),i=v*W+u;
  if(!depth[i]||normal[i]<154){cb.hint('Tap an open patch of floor.');return}
  let d=1/depth[i],U=(u+.5-W/2)/fov*d,V=(H/2-v-.5)/fov*d,flat=d*pc-V*ps,dx=U*yc+flat*ys,dz=-U*ys+flat*yc,dy=V*pc+d*ps;
  let X=p.x+dx*1000,Y=p.y+P.eye+dy*1000,Z=p.z+dz*1000,s=N.surface(X,Z,Y);
  if(s===null||Math.abs(Y-s)>95){cb.hint('Choose a clear floor surface, not furniture.');return}
  path=N.path(p,{x:X,y:s,z:Z});cb.hint(path.length?'Walking. Tap elsewhere to change course.':'Try a clear patch farther from the wall.');wake()
 }
 cv.addEventListener('pointerdown',e=>{if(!active||e.button!==0)return;path=[];drag={x:e.clientX,y:e.clientY,xx:e.clientX,yy:e.clientY,d:false};try{cv.setPointerCapture(e.pointerId)}catch(_){};cv.focus({preventScroll:true})});
 cv.addEventListener('pointermove',e=>{if(!active||!drag)return;if(Math.hypot(e.clientX-drag.xx,e.clientY-drag.yy)>5)drag.d=true;if(drag.d){yaw+=(e.clientX-drag.x)*.0043;phi=Math.max(-1.05,Math.min(1.05,phi+(e.clientY-drag.y)*.0043));wake()}drag.x=e.clientX;drag.y=e.clientY});
 cv.addEventListener('pointerup',e=>{if(!active||!drag)return;let click=!drag.d;drag=null;if(click)tap(e.clientX,e.clientY);wake()});cv.addEventListener('pointercancel',()=>{drag=null;wake()});
 function pause(){held.clear();drag=null;path=[];if(fr)cancelAnimationFrame(fr);fr=0}
 window.addEventListener('keydown',e=>{if(!active||cb.blocked()||e.altKey||e.ctrlKey||e.metaKey||/^(SELECT|INPUT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName))return;let k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();held.add(k);wake()}});
 window.addEventListener('keyup',e=>{if(active&&held.has(e.key.toLowerCase())){held.delete(e.key.toLowerCase());wake()}});window.addEventListener('blur',()=>{if(active){pause();wake()}});window.addEventListener('resize',wake);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else wake()});
 jump(initial);return {jump,time:h=>{hr=h;wake()},pause,request:wake,enter:()=>{active=true;wake()},leave:()=>{pause();active=false}}
}
