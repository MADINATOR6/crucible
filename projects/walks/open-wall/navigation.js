/* Shared millimetre plan; collision and the route finder are also exercised by check.mjs. */
(function(g){
 function nav(p){
  const o=p.opening,R=p.bodyRadius, grid=100;
  function spans(t){
    return [[0,o.left+(o.existingLeft-o.left)*(1-t)], [o.right-(o.right-o.existingRight)*(1-t),o.right+210]];
  }
  function overlaps(x,z,r,b){
    const dx=Math.max(b[0]-x,0,x-b[2]),dz=Math.max(b[1]-z,0,z-b[3]);return dx*dx+dz*dz<r*r || (dx===0&&dz===0);
  }
  function solidAt(x,z,h,t,r=R){
    if(![x,z,h,t,r].every(Number.isFinite))return true;
    if(x<70+r||x>p.width-70-r||z<70+r||z>p.depth+410-r)return true;
    const en=p.entrance;
    if(z>p.depth-70-r&&(x<en.left+r||x>en.right-r||h>=en.top))return true;
    // The opened front door leaf folds back into the room against the south wall.
    if(h<=2060&&overlaps(x,z,r,[en.right,p.depth-129,en.right+820,p.depth-83]))return true;
    for(const b of spans(t))if(h<o.top&&overlaps(x,z,r,[b[0],o.z-75,b[1],o.z+75]))return true;
    if(h>=o.top&&overlaps(x,z,r,[0,o.z-103,o.right+210,o.z+103]))return true;
    for(const a of p.objects)if(h>=a[5]&&h<=a[6]&&overlaps(x,z,r,[a[1],a[2],a[3],a[4]]))return true;
    return false;
  }
  function free(x,z,t){return !solidAt(x,z,220,t)&&!solidAt(x,z,560,t)&&!solidAt(x,z,p.eye,t)&&!solidAt(x,z,1810,t);}
  function clear(a,b,t){const d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(1,Math.ceil(d/45));for(let i=0;i<=n;i++){const f=i/n;if(!free(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,t))return false;}return true;}
  function nearest(a,t){let best=null,d=Infinity;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const x=Math.round(a[0]/grid)*grid+i*grid,z=Math.round(a[1]/grid)*grid+j*grid,dd=Math.hypot(x-a[0],z-a[1]);if(dd<d&&clear(a,[x,z],t)){d=dd;best=[x,z];}}return best;}
  let cache=null,oldT=-1;const NX=Math.floor(p.width/grid)+1,NZ=Math.ceil((p.depth+410)/grid)+1;
  function occupancy(t){if(oldT!==t){cache=new Uint8Array(NX*NZ);for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++)if(free(x*grid,z*grid,t))cache[z*NX+x]=1;oldT=t;}return cache;}
  function path(a,b,t){
   if(!free(...a,t)||!free(...b,t))return null;if(clear(a,b,t))return [b];
   const A=nearest(a,t),B=nearest(b,t);if(!A||!B)return null;
   const cells=occupancy(t),id=([x,z])=>z/grid*NX+x/grid,start=id(A),end=id(B),q=[start],parent=new Int32Array(cells.length);parent.fill(-1);parent[start]=start;
   const pos=n=>[(n%NX)*grid,Math.floor(n/NX)*grid];
   for(let n=0;n<q.length;n++){const k=q[n];if(k===end)break;for(const d of [1,-1,NX,-NX]){const v=k+d;if(v>=0&&v<cells.length&&cells[v]&&parent[v]===-1){parent[v]=k;q.push(v);}}}
   if(parent[end]===-1)return null;let k=end,raw=[b];while(k!==start){raw.push(pos(k));k=parent[k];}raw.push(A);raw.reverse();
   // Greedy sightline reduction is checked against the circular body, not just grid cells.
   let last=a,i=0,out=[];while(i<raw.length){let pick=i;for(let j=i+1;j<raw.length&&clear(last,raw[j],t);j++)pick=j;if(!clear(last,raw[pick],t))return null;out.push(raw[pick]);last=raw[pick];i=pick+1;}return out;
  }
  return {spans,solidAt,free,clear,path,occupancy,grid};
 }
 g.OpenWallNav=nav;
})(typeof window!=='undefined'?window:globalThis);
