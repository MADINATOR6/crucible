// Shared by actual movement and the independent 100-mm graph test. Coordinates: mm.
(function(G){
function nav(P){
 const rad=210,body=1700,St=P.stair,top=St.z0+St.going*St.count;
 // Below knee is only ignored for finishes; collision boxes have the actual height of seats/tables etc.
 function surface(x,z,prev){
  if(z< -730||z>P.gardenEnd-112||x<105||x>5895)return null;
  if(z<110&&(x<2850+rad||x>4350-rad))return null;
  const within=x>=St.x0&&x<St.x1&&z>=St.z0&&z<top;
  if(within)return (1+Math.floor((z-St.z0)/St.going))*St.rise;
  if(prev>1400){
   if(z<170||z>12425||x<175||x>5825)return null;
   if(x>4620&&z>1700&&z<top)return null;
   return P.storey
  }
  return 0
 }
 function probe(x,z,prev,debug=false){
  let y=surface(x,z,prev);if(y===null||Math.abs(prev-y)>St.rise+1)return debug?'support':null;
  if(x<rad+90||x>6000-rad-90||z>15700-rad-90)return debug?'edge':null;
  for(let i=0;i<P.solids.length;i++){
   let s=P.solids[i];if(s[4]<=y+96||s[1]>=y+body)continue;
   let dx=Math.max(s[0]-x,0,x-s[3]),dz=Math.max(s[2]-z,0,z-s[5]);if(dx*dx+dz*dz <rad*rad)return debug?'solid:'+i:null
  }return debug?'OK':y
 }
 function step(p,dx,dz){
  let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/48)),xx=dx/n,zz=dz/n;
  for(let i=0;i<n;i++){
   let y=probe(p.x+xx,p.z+zz,p.y);if(y!==null){p.x+=xx;p.z+=zz;p.y=y;continue}
   y=probe(p.x+xx,p.z,p.y);if(y!==null){p.x+=xx;p.y=y}
   y=probe(p.x,p.z+zz,p.y);if(y!==null){p.z+=zz;p.y=y}
  }return p
 }
 // Snap to 100 mm cells, then breadth-first search with a maximum 180 mm change in support.
 const hash=(x,z,y)=>x+'|'+z+'|'+y;
 function routes(start,end){
  const sx=Math.round(start.x/100)*100,sz=Math.round(start.z/100)*100,sy=probe(sx,sz,start.y);if(sy===null)return {nodes:new Map(),first:null};
  let tag=hash(sx,sz,sy),first=[sx,sz,sy],nodes=new Map([[tag,null]]),Q=[first],last=null;
  const ex=end?Math.round(end.x/100)*100:0,ez=end?Math.round(end.z/100)*100:0;
  for(let h=0;h<Q.length;h++){let p=Q[h];if(end&&p[0]===ex&&p[1]===ez&&Math.abs(p[2]-end.y)<=180){last=p;break}
   for(let [dx,dz] of [[100,0],[-100,0],[0,100],[0,-100]]){
    let x=p[0]+dx,z=p[1]+dz,y=probe(x,z,p[2]);if(y===null)continue;let k=hash(x,z,y);if(nodes.has(k))continue;nodes.set(k,p);Q.push([x,z,y])
   }
  }return {nodes,first,last}
 }
 function path(start,end){
  let {nodes,last}=routes(start,end),out=[];if(!last)return out;
  for(let p=last;p;p=nodes.get(hash(...p)))out.push(p);
  return out.reverse()
 }
 function room(x,z,y){
  if(y>180&&x>=4500&&z>1700&&z<=6500)return 'stairs';
  if(y>1400)return z<3980?'bed1':z>=8020?'bed2':x<2680?'bath':'stairs';
  if(z>12510)return 'garden';if(z<3090&&x<2200)return 'laundry';if(z<6440&&x>4680)return 'stairs';return z<3400?'entry':z<7720?'kitchen':'living'
 }
 return {probe,step,path,routes,room,rad,body,surface,hash}
}
G.WalkNav=nav;
})(typeof window==='undefined'?globalThis:window)
