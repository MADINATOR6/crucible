/* Original model, batched by state/material. No network, no external textures. */
(function(g){
function build(T,data,withMaps){
 const geo=new Map(),batches=new Map(),meshes=[],root=new T.Group(),bits=[],p=data.plan,op=p.opening;
 const get=(key,make)=>{if(!geo.has(key))geo.set(key,make());return geo.get(key)};
 function rounded(w,h,d,r){
  const ext=[w/2,h/2,d/2],pos=[],norm=[],ind=[];
  for(const [a,u,v,s] of [[0,1,2,1],[0,2,1,-1],[1,2,0,1],[1,0,2,-1],[2,0,1,1],[2,1,0,-1]]){
   const ap=e=>r>.0001?[-e,-e+r,e-r,e]:[-e,e],aa=ap(ext[u]),bb=ap(ext[v]),start=pos.length/3;
   for(const bv of bb)for(const av of aa){
    let pt=[0,0,0];pt[a]=s*ext[a];pt[u]=av;pt[v]=bv;
    let nn=[0,0,0];nn[a]=s;
    if(r>.0001){let cl=pt.map((q,i)=>Math.min(Math.max(q,-ext[i]+r),ext[i]-r)),dl=pt.map((q,i)=>q-cl[i]),dist=Math.hypot(...dl);nn=dl.map(n=>n/dist);pt=cl.map((q,i)=>q+nn[i]*r);}
    pos.push(...pt);norm.push(...nn);
   }
   for(let j=0;j<bb.length-1;j++)for(let i=0;i<aa.length-1;i++){const k=start+j*aa.length+i;ind.push(k,k+1,k+1+aa.length,k,k+1+aa.length,k+aa.length);}
  }
  let a=new T.BufferGeometry();a.setIndex(ind);a.setAttribute('position',new T.Float32BufferAttribute(pos,3));a.setAttribute('normal',new T.Float32BufferAttribute(norm,3));return a;
 }
 const S=new T.Vector3(),P=new T.Vector3(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),M=new T.Matrix4(),NM=new T.Matrix3(),vec=new T.Vector3(),normal=new T.Vector3();
 let boundsTri=0;
 for(const [kind,mat,state,...d] of data.parts){
  let group=state,ax,az,ay,w,h,dep,rot,part;Q.identity();S.set(1,1,1);
  if(kind==='b'){
   [ax,az,ay,w,dep,h]=d;rot=d[7];const r=Math.min(d[6],w*.415,h*.415,dep*.415)/1000;
   // Old partitions, architraves and art telescope into their respective surviving nibs.
   if(state==='closed'&&Math.abs(az-op.z)<160&&ay>30&&mat!=='tile')group=ax<(op.existingLeft+op.existingRight)*.5?'wallL':'wallR';
   if(state==='closed'&&mat==='trim'&&ax>(op.existingLeft+30)&&ax<op.existingRight-30&&Math.abs(az-op.z)<5)group='wallLintel';
   part=get('b'+[w,h,dep,r].join('/'),()=>rounded(w/1000,h/1000,dep/1000,r));Q.setFromAxisAngle(Y,-rot*Math.PI/180);
  }else if(kind==='e'){
   [ax,az,ay,w,dep,h,rot]=d;part=get('sphere',()=>new T.SphereGeometry(1,10,5));S.set(w/2000,h/2000,dep/2000);Q.setFromAxisAngle(Y,-rot*Math.PI/180);
   if(state==='closed'&&Math.abs(az-op.z)<160)group='wallL';
  }else if(kind==='r'){
   const [x,z,y,xx,zz,yy,r1,r2]=d;ax=(x+xx)/2;az=(z+zz)/2;ay=(y+yy)/2;
   vec.set(xx-x,yy-y,zz-z);const len=vec.length();Q.setFromUnitVectors(Y,vec.normalize());part=get('c'+r1+'/'+r2,()=>new T.CylinderGeometry(r2/1000,r1/1000,1,12));S.set(1,len/1000,1);
  }else{
   const [x,z,y,k,sh]=d;ax=x;az=z;ay=y;part=get('v'+sh,()=>new T.LatheGeometry(data.profiles[sh].map(([r,h])=>new T.Vector2(Math.max(.000001,r/1000),h/1000)),24));S.setScalar(k);
  }
  const key=group+':'+mat;if(!batches.has(key))batches.set(key,{group,mat,pos:[],nor:[],uv:[],c:[],idx:[]});let b=batches.get(key);
  const a=part.attributes.position,n=part.attributes.normal,offset=b.pos.length/3;
  P.set(ax/1000,ay/1000,az/1000);M.compose(P,Q,S);NM.getNormalMatrix(M);
  for(let i=0;i<a.count;i++){
   vec.fromBufferAttribute(a,i).applyMatrix4(M);normal.fromBufferAttribute(n,i).applyNormalMatrix(NM);const x=vec.x,y=vec.y,z=vec.z;
   b.pos.push(x,y,z);b.nor.push(normal.x,normal.y,normal.z);
   const wallX=Math.abs(normal.x)>.66,top=Math.abs(normal.y)>.65;b.uv.push(wallX?z:x,top?z:y);
   // Static daylight/fill: cool corner contact and a brighter window end. Sunlight casts live shadows.
   const aoc=.83+.10*Math.min(1,Math.max(0,y)/.6)+.07*Math.max(0,1-z/7);
   b.c.push(aoc,aoc*.995,aoc*.98);
  }
  const idx=part.index;for(let i=0;i<(idx?idx.count:a.count);i++)b.idx.push(offset+(idx?idx.getX(i):i));
 }
 const maps={};
 function grain(wood){
  if(!withMaps)return null;const k=wood?'wood':'paper';if(maps[k])return maps[k];const c=document.createElement('canvas');c.width=128;c.height=128;let ct=c.getContext('2d');if(!ct)return null;
  const im=ct.createImageData(128,128);let seed=8100,noise=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   let n=wood?224+10*Math.sin((x+3*Math.sin(y*.049))*1.1)+7*Math.sin(x*.35+Math.sin(y*.049))+noise()*10:237+noise()*16;
   let i=(y*128+x)*4;im.data[i]=n;im.data[i+1]=n;im.data[i+2]=n;im.data[i+3]=255;
  }ct.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(wood?1.7:1.8,wood?.76:1.8);t.colorSpace=T.SRGBColorSpace;maps[k]=t;return t;
 }
 let total=0;const materials={};
 for(const b of batches.values()){
  let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));geom.setAttribute('normal',new T.Float32BufferAttribute(b.nor,3));geom.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geom.setAttribute('color',new T.Float32BufferAttribute(b.c,3));geom.setIndex(b.idx);geom.computeBoundingSphere();
  const wood=/^(oak|cedar)/.test(b.mat);let material=materials[b.mat];if(!material)material=materials[b.mat]=new T.MeshStandardMaterial({color:'#'+data.materials[b.mat],map:grain(wood),roughness:b.mat==='brass'?.36:.83,metalness:/^(steel|brass)$/.test(b.mat)?.38:0,vertexColors:true,side:b.mat==='iron'?T.DoubleSide:T.FrontSide});
  let mesh=new T.Mesh(geom,material);mesh.name=b.group+':'+b.mat;mesh.userData.group=b.group;mesh.userData.triangles=b.idx.length/3;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);meshes.push(mesh);total+=mesh.userData.triangles;
 }
 function set(t){
  for(const m of meshes){
   let g=m.userData.group;m.visible=g==='both'||(g==='open'?t>=.5:g==='closed'?t<.5:g==='wallLintel'?t<.03:t<.999);
   if(g==='wallL'||g==='wallR'){let a=(g==='wallL'?op.left:op.right)/1000;m.scale.x=1-t;m.position.x=a*t;}
  }
 }
 set(1);
 for(const ob of geo.values())ob.dispose();
 return {root,meshes,set,total,stats(){let active=meshes.filter(x=>x.visible);return {calls:active.length,triangles:active.reduce((a,x)=>a+x.userData.triangles,0)};}};
}
g.OpenWallBuild=build;
})(typeof window!=='undefined'?window:globalThis);
