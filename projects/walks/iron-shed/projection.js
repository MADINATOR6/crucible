/* Floor paint projected through the same camera as the Blender room views. */
(function(root){
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),norm=a=>a.map(x=>x/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function still(p,w,zoneId,routeKey,legs){
 let zone=p.zones[zoneId],eye=[...zone.at,p.eye],f=norm(sub([zone.look[0],zone.look[2],zone.look[1]],eye)),right=norm(cross(f,[0,0,1])),up=cross(right,f),fl=300/Math.tan(p.fov*Math.PI/360);
 function project(x,y,z=30){let v=sub([x,y,z],eye),d=dot(v,f);if(d<150)return null;let px=520+dot(v,right)*fl/d,py=300-dot(v,up)*fl/d;return [Math.round(px*10)/10,Math.round(py*10)/10]}
 // Do not paint across intervening equipment or masonry in a fixed view.
 function seen(x,y){let dx=x-eye[0],dy=y-eye[1];for(let o of w.solids){let a=0,b=.985;for(let i=0;i<2;i++){let d=i?dy:dx;if(Math.abs(d)<.001){if(eye[i]<o[i]||eye[i]>o[i+2]){a=2;break}}else{let u=(o[i]-eye[i])/d,v=(o[i+2]-eye[i])/d;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));}}if(a<=b&&eye[2]-(eye[2]-35)*b<o[5]&&eye[2]-(eye[2]-35)*a>o[4])return false}return true}
 let paths=['',''];function poly(arr,i){if(arr.some(a=>!a))return;paths[i]+='M'+arr.map(v=>v.join(',')).join('L')+'Z'}
 for(let leg of legs)for(let j=1;j<leg.length;j++){let a=leg[j-1],b=leg[j],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),n=Math.ceil(len/115),ox=-dy/len,oy=dx/len;
 for(let i=0;i<n;i++){let t=i/n,t2=(i+1)/n,x=a[0]+dx*t,y=a[1]+dy*t,X=a[0]+dx*t2,Y=a[1]+dy*t2;if(!seen((x+X)/2,(y+Y)/2))continue;let width=48;
 poly([project(x+ox*width,y+oy*width),project(X+ox*width,Y+oy*width),project(X-ox*width,Y-oy*width),project(x-ox*width,y-oy*width)],0);
 if(i%12===7)poly([project(x+ox*41,y+oy*41,34),project(X,Y,34),project(x-ox*41,y-oy*41,34)],1)
 }}
 // Distinct numbered stops are rendered as floor discs, only where the floor is visible.
 let out='<path d="'+paths[0]+'" fill="#eb783b" opacity=".94"/><path d="'+paths[1]+'" fill="#fff0c5"/>';
 for(let k of p.routes[routeKey].stops){let z=p.zones[k],a=z.at;if(!seen(...a))continue;let ar=[];for(let i=0;i<20;i++)ar.push(project(a[0]+125*Math.cos(i*Math.PI/10),a[1]+125*Math.sin(i*Math.PI/10),32));if(!ar.some(v=>!v))out+='<polygon points="'+ar.map(v=>v.join(',')).join(' ')+'" fill="#ed8a53"/>'}return out
}

root.IronStill=still;if(typeof module!=='undefined')module.exports=still;})(typeof window==='undefined'?globalThis:window)
