(function(root){
function route(p,g,start,end){
const can=(x,z)=>CafeModel.can(p,g,x,z),s=p.grid,[x0,z0,x1,z1]=p.walkBoundary;
const w=Math.ceil((x1-x0)/s)+1,h=Math.ceil((z1-z0)/s)+1,endP=(i)=>[x0+(i%w)*s,z0+Math.floor(i/w)*s];
function near(pt){const ax=Math.round((pt[0]-x0)/s),ay=Math.round((pt[1]-z0)/s);let out=-1,dist=1e9;
 for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){let a=ax+u,b=ay+v;if(a<0||b<0||a>=w||b>=h)continue;let i=a+b*w,q=endP(i),d=Math.hypot(pt[0]-q[0],pt[1]-q[1]);if(d<dist&&can(...q)&&clearSegment(p,g,pt,q)){out=i;dist=d}}
 return out}
if(!can(...start)||!can(...end))return null;const si=near(start),ei=near(end);if(si<0||ei<0)return null;
const parent=new Int32Array(w*h);parent.fill(-2);let a=0,b=0;const q=new Int32Array(w*h);q[b++]=si;parent[si]=-1;
while(a<b){const i=q[a++];if(i===ei)break;
for(const delta of [1,-1,w,-w]){const k=i+delta;if(k<0||k>=parent.length||Math.abs(i%w-k%w)>1||parent[k]!==-2)continue;let t=endP(k);if(!can(...t))continue;parent[k]=i;q[b++]=k}}
if(parent[ei]===-2)return null;let path=[end];for(let i=ei;i!==-1;i=parent[i])path.push(endP(i));path.push(start);path.reverse();
let simp=[start];for(let j=1;j<path.length;j++){let t=j;while(t+1<path.length&&clearSegment(p,g,simp[simp.length-1],path[t+1]))t++;simp.push(path[t]);j=t}return simp}
function clearSegment(p,g,a,b){let dx=b[0]-a[0],dz=b[1]-a[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/35));for(let i=0;i<=n;i++)if(!CafeModel.can(p,g,a[0]+dx*i/n,a[1]+dz*i/n))return false;return true}
root.CafeNav={route,clearSegment};if(typeof module!=='undefined')module.exports=root.CafeNav
})(typeof window!=='undefined'?window:globalThis);
