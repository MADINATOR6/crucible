// Original shared polygon generator: z-forward plan mm -> Blender metres (X,Y,Z-up).
// A face is wound outwards; this exact output is used both in offline renders and in Three.
(function(root){
function poly(p){
 let [t,mat,...q]=p,verts=[],faces=[],smooth=false,centre=[0,0,0];
 function v(x,y,z){verts.push([x/1000,z/1000,y/1000]);return verts.length-1}
 function ring(a,b){for(let i=0;i<a.length;i++){let j=(i+1)%a.length;faces.push([a[i],a[j],b[j],b[i]])}}
 if(t==='b'){
  let [x,y,z,w,h,d,b,angle]=q;centre=[x,z,y];b=Math.max(0.15,Math.min(b,w*.21,h*.21,d*.21));let a=angle*Math.PI/180,C=Math.cos(a),S=Math.sin(a),ll=[];
  for(let [Y,inset] of [[-h/2,b],[-h/2+b,0],[h/2-b,0],[h/2,b]]){
   let X=w/2-inset,Z=d/2-inset,k=Math.max(.05,b-inset*.75),r=[];
   for(let [u,n] of [[-X+k,-Z],[X-k,-Z],[X,-Z+k],[X,Z-k],[X-k,Z],[-X+k,Z],[-X,Z-k],[-X,-Z+k]])r.push(v(x+C*u-S*n,y+Y,z+S*u+C*n));
   if(ll.length)ring(ll[ll.length-1],r);ll.push(r)
  }faces.push(ll[0],ll[3])
 }else if(t==='e'){
  let [x,y,z,w,h,d,angle]=q;centre=[x,z,y];let res=12,a=angle*Math.PI/180,C=Math.cos(a),S=Math.sin(a),lo=v(x,y-h/2,z),hi=v(x,y+h/2,z),rs=[];smooth=true;
  for(let j=1;j<6;j++){let lat=(j/6-.5)*Math.PI,r=[];for(let i=0;i<res;i++){let theta=i*Math.PI*2/res,u=w/2*Math.cos(lat)*Math.cos(theta),n=d/2*Math.cos(lat)*Math.sin(theta);r.push(v(x+C*u-S*n,y+h/2*Math.sin(lat),z+S*u+C*n))}if(rs.length)ring(rs[rs.length-1],r);rs.push(r)}
  for(let i=0;i<res;i++){faces.push([lo,rs[0][i],rs[0][(i+1)%res]],[hi,rs[4][i],rs[4][(i+1)%res]])}
 }else if(t==='c'){
  let [x,y,z,r0,r1,h,n]=q;centre=[x,z,y];let rr=[],ss=[];
  for(let i=0;i<n;i++){let a=i*Math.PI*2/n,C=Math.cos(a),S=Math.sin(a);rr.push(v(x+r0*C,y-h/2,z+r0*S));ss.push(v(x+r1*C,y+h/2,z+r1*S))}ring(rr,ss);faces.push(rr,ss)
 }else{
  let [x,y,z,X,Y,Z,r,n]=q;centre=[(x+X)/2,(z+Z)/2,(y+Y)/2];let dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz);dx/=len;dy/=len;dz/=len;
  let u=Math.abs(dy)<.9?[dz,0,-dx]:[0,-dz,dy];let ul=Math.hypot(...u);u=u.map(k=>k/ul);
  let w=[dy*u[2]-dz*u[1],dz*u[0]-dx*u[2],dx*u[1]-dy*u[0]],aa=[],bb=[];
  for(let i=0;i<n;i++){let a=i*Math.PI*2/n,off=u.map((k,j)=>r*(Math.cos(a)*k+Math.sin(a)*w[j]));aa.push(v(x+off[0],y+off[1],z+off[2]));bb.push(v(X+off[0],Y+off[1],Z+off[2]))}ring(aa,bb);faces.push(aa,bb)
 }
 centre=centre.map(a=>a/1000);for(let f of faces){let A=verts[f[0]],B=verts[f[1]],C=verts[f[2]],ax=B[0]-A[0],ay=B[1]-A[1],az=B[2]-A[2],bx=C[0]-A[0],by=C[1]-A[1],bz=C[2]-A[2];if((ay*bz-az*by)*(A[0]-centre[0])+(az*bx-ax*bz)*(A[1]-centre[1])+(ax*by-ay*bx)*(A[2]-centre[2])<0)f.reverse()}
 return {verts,faces,smooth}
}
root.makeWalkPoly=poly;
})(typeof window==='undefined'?globalThis:window)
