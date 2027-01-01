(function(root){function make(P,scene){
let bins={},r=P.radius,s=P.stair,F=P.floorLevel,cell=500;
function key(x,z){return Math.floor(x/cell)+','+Math.floor(z/cell)}
for(let a of scene.items){if(!a.solid)continue;let x0=a.x-a.w/2-r,x1=a.x+a.w/2+r,z0=a.z-a.d/2-r,z1=a.z+a.d/2+r;
for(let i=Math.floor(x0/cell);i<=Math.floor(x1/cell);i++)for(let j=Math.floor(z0/cell);j<=Math.floor(z1/cell);j++)(bins[i+','+j]||(bins[i+','+j]=[])).push(a)}
function inUpper(x,z){return P.floors.upper.some(q=>x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3])}
function blocked(x,z,h){if(x<r||x>P.lot[2]-r||z<P.lot[1]+r||z>P.lot[3]-r)return true;
if(h<F-200&&h+P.head>F-155&&x>=0&&z>=0&&z<=6200&&x<=5000&&inUpper(x,z))return true;
for(let a of bins[key(x,z)]||[]){if(a.y+a.h<=h+P.knee||a.y>=h+P.head)continue;
let dx=Math.max(0,Math.abs(x-a.x)-a.w*.5),dz=Math.max(0,Math.abs(z-a.z)-a.d*.5);if(dx*dx+dz*dz<r*r)return true}return false}
function height(x,z,old){let h;if(old>=F-10&&inUpper(x,z))h=F;else if(x>=s.x&&x<s.x+s.width&&z>=s.z&&z<s.upperHoleEnd)h=(1+Math.floor((z-s.z)/s.going))*s.rise;
else if(old>F-300&&inUpper(x,z))h=F;else h=0;
if(Math.abs(h-old)>s.rise+3||blocked(x,z,h))return null;return h}
function step(p,dx,dz){let q=p.slice(),n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/55));for(let i=0;i<n;i++){for(let axis of [0,1]){let x=q[0]+(axis?0:dx/n),z=q[1]+(axis?dz/n:0),h=height(x,z,q[2]);if(h!==null)q=[x,z,h]}}return q}
// Same 100 mm search used for a floor tap; a wall is not a shortcut.
function traverse(start,goal,limit=80000){let s=[Math.round(start[0]/100)*100,Math.round(start[1]/100)*100,start[2]],id=p=>p.join(','),queue=[s],prev=new Map([[id(s),null]]),end=null;for(let i=0;i<queue.length&&i<limit;i++){let p=queue[i];if(goal&&Math.hypot(p[0]-goal[0],p[1]-goal[1])<=120&&Math.abs(p[2]-goal[2])<190){end=p;break}for(let [dx,dz] of [[100,0],[-100,0],[0,100],[0,-100]]){let x=p[0]+dx,z=p[1]+dz,h=height(x,z,p[2]);if(h===null)continue;let v=[x,z,h],k=id(v);if(!prev.has(k)){prev.set(k,p);queue.push(v)}}}
if(!goal)return prev;if(!end)return [];let a=[];for(let q=end;q;q=prev.get(id(q)))a.push(q);return a.reverse()}
return {blocked,height,step,traverse,inUpper}}
root.makeNav=make;if(typeof module!=='undefined')module.exports=make})(typeof window==='undefined'?globalThis:window);
