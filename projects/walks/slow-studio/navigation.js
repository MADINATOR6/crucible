(function(root,f){if(typeof module==='object')module.exports=f;else root.studioNavigation=f;})(this,function(P,mode){
 const step=100,R=P.bodyRadius,W=Math.floor(P.footprint[2]/step)+1,H=Math.floor(P.footprint[3]/step)+1;
 const rects=P.walls.concat(P.obstacles.filter(o=>o.mode==='all'||o.mode===mode));
 const active=rects.filter(o=>o.z[0]<P.head&&o.z[1]>0);
 function clear(x,y,layer,pad=0){const rr=R+pad;if(x<rr+70||y<rr+70||x>P.footprint[2]-rr-70||y>P.footprint[3]-rr-70)return false;
  for(const o of active){if(layer!==undefined&&!(layer>=o.z[0]&&layer<o.z[1]))continue;
   const b=o.rect,dx=Math.max(b[0]-x,0,x-b[2]),dy=Math.max(b[1]-y,0,y-b[3]);if(dx*dx+dy*dy<rr*rr)return false;
  }return true}
 let grid;function gridWalk(){if(grid)return grid;grid=new Uint8Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++)grid[j*W+i]=clear(i*step,j*step,undefined,8)?1:0;return grid}
 function path(x,y,u,v){const G=gridWalk(),src=Math.round(y/step)*W+Math.round(x/step),dst=Math.round(v/step)*W+Math.round(u/step);
  if(!clear(x,y)||!clear(u,v)||!G[src]||!G[dst])return null;
  const via=new Int32Array(W*H);via.fill(-1);via[src]=src;const q=new Int32Array(W*H);q[0]=src;let read=0,end=1;
  while(read<end&&via[dst]===-1){const z=q[read++];for(const d of [1,W,-1,-W]){const n=z+d;if(G[n]&&via[n]===-1){via[n]=z;q[end++]=n;}}}
  if(via[dst]===-1)return null;
  let route=[],n=dst;while(n!==src){route.push([n%W*step,Math.floor(n/W)*step]);n=via[n]}route.push([src%W*step,Math.floor(src/W)*step]);route.reverse();route.push([u,v]);
  const cuts=[];for(const p of route){if(cuts.length>=2){const a=cuts[cuts.length-2],b=cuts[cuts.length-1];if((b[0]-a[0])*(p[1]-b[1])===(p[0]-b[0])*(b[1]-a[1]))cuts.pop()}cuts.push(p)}return cuts}
 return {clear,path,gridWalk,W,H,step,rects:active}
})
