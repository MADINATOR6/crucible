/* Right handed, metres. The same tessellation feeds Cycles and the live renderer. */
(function(root){
function mesh(model,shadows=true,split=false){
const batches={};
for(const o of model.items){
if(o.kind==='shadow'&&!shadows)continue;
const {kind,mat,x,z,y,w,d,h}=o;
const key=kind==='shadow'?'shadow':mat+(split&&o.bundle?'@'+o.bundle:'');
const g=batches[key]||(batches[key]={v:[],uv:[],i:[]});
const pt=(a,b,c)=>[a/1000,b/1000,c/1000];
function poly(points,tex){const start=g.v.length/3;for(let i=0;i<points.length;i++){const v=points[i];g.v.push(...pt(...v));g.uv.push(...(tex?tex[i]:[v[0]/740,v[1]/740]))}for(let i=1;i<points.length-1;i++)g.i.push(start,start+i,start+i+1)}
function rings(rings,cap=true){const n=rings[0].length;if(cap)poly(rings[0].slice().reverse());for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++)poly([rings[j][k],rings[j][(k+1)%n],rings[j+1][(k+1)%n],rings[j+1][k]]);if(cap)poly(rings[rings.length-1])}
if(kind==='box'){
const b=Math.min(o.bevel||0,w*.17,d*.17,h*.23),rx=w/2,rz=d/2;
const outline=(u,v,k,level)=>k?[[u-k,-v],[u,-v+k],[u,v-k],[u-k,v],[-u+k,v],[-u,v-k],[-u,-v+k],[-u+k,-v]].map(t=>[x+t[0],z+t[1],level]):[[-u,-v],[u,-v],[u,v],[-u,v]].map(t=>[x+t[0],z+t[1],level]);
if(!b)rings([outline(rx,rz,0,y-h/2),outline(rx,rz,0,y+h/2)]);
else rings([outline(rx-b*.52,rz-b*.52,b*.48,y-h/2),outline(rx,rz,b,y-h/2+b*.52),outline(rx,rz,b,y+h/2-b*.52),outline(rx-b*.52,rz-b*.52,b*.48,y+h/2)]);
}
if(kind==='cyl'||kind==='oval'){
const n=o.n||14,ring=(rx,rz,yy)=>Array.from({length:n},(_,k)=>[x+rx*Math.cos(2*Math.PI*k/n),z+rz*Math.sin(2*Math.PI*k/n),yy]);
if(kind==='cyl')rings([ring(o.r1,o.r1,y-h/2),ring(o.r2,o.r2,y+h/2)]);
else rings(Array.from({length:9},(_,j)=>{const v=(j/8-.5)*Math.PI;return ring(Math.max(.001,Math.cos(v))*w/2,Math.max(.001,Math.cos(v))*d/2,y+Math.sin(v)*h/2)}));
}
if(kind==='rod'){
const [a,b]=[o.a,o.b],sub=(a,b)=>a.map((t,i)=>t-b[i]),norm=a=>{const l=Math.hypot(...a);return a.map(t=>t/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let axis=norm(sub(b,a)),u=norm(cross(Math.abs(axis[2])<.8?[0,0,1]:[1,0,0],axis)),v=cross(axis,u);
rings([a,b].map(pt=>Array.from({length:10},(_,k)=>pt.map((q,i)=>q+o.r*(u[i]*Math.cos(k*.62831853)+v[i]*Math.sin(k*.62831853))))));
}
if(kind==='sign')poly([[x-w/2,z,y-h/2],[x+w/2,z,y-h/2],[x+w/2,z,y+h/2],[x-w/2,z,y+h/2]],[[0,0],[1,0],[1,1],[0,1]]);
if(kind==='shadow')poly([[x-w/2,z-d/2,y],[x+w/2,z-d/2,y],[x+w/2,z+d/2,y],[x-w/2,z+d/2,y]],[[0,0],[1,0],[1,1],[0,1]]);
}
return batches}
root.CafeGeometry={mesh};if(typeof module!=='undefined')module.exports=root.CafeGeometry
})(typeof window!=='undefined'?window:globalThis);
