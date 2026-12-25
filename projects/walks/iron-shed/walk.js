/* Shared walk envelope and 100 mm path grid, in mm. */
(function(root){
function walker(p){
 const radius=p.radius,step=100,ob=[],walls=[];
 for(const [id,x0,y0,x1,y1,h0,h1] of p.walls)walls.push([x0,y0,x1,y1,h0,h1,id]);
 for(const [id] of p.objects){const [x0,y0,z0,x1,y1,z1]=p.objectBoundsMM[id];ob.push([x0,y0,x1,y1,z0,z1,id])}
 for(const d of p.doors){let a=d.a,b=d.b,f=d.frame,h=d.height,l=d.line;const A=d.axis==='x';
 function frame(u,v,bottom,top){walls.push(A?[u,l-110,v,l+110,bottom,top,d.id+' frame']:[l-110,u,l+110,v,bottom,top,d.id+' frame'])}
 frame(a,a+f,0,h);frame(b-f,b,0,h);frame(a+f,b-f,h-f,h);
 walls.push(A?[a+f-3,0,a+f+43,b-a-f,0,h-f,'open front door']:[l-(b-a-2*f),a-10,l,a+40,0,h-f,'open change door']);}
 const solids=walls.concat(ob);
 function clear(x,y,rad=radius){if(x<rad||y<rad||x>p.width-rad||y>p.depth-rad)return false;
 return !solids.some(([x0,y0,x1,y1,z0,z1])=>z1>80&&z0<1850&&x>=x0-rad&&x<=x1+rad&&y>=y0-rad&&y<=y1+rad)}
 const W=1+Math.ceil(p.width/step),H=1+Math.ceil(p.depth/step),grid=new Uint8Array(W*H);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)grid[j*W+i]=+clear(i*step,j*step);
 const point=k=>[k%W*step,Math.floor(k/W)*step];
 function near(pt){let ix=Math.round(pt[0]/step),iy=Math.round(pt[1]/step),idx=iy*W+ix;if(grid[idx])return idx;for(let rad=1;rad<=8;rad++){let best=-1,ds=Infinity;for(let a=-rad;a<=rad;a++)for(let b=-rad;b<=rad;b++){let n=(iy+b)*W+ix+a;if(grid[n]){let t=point(n),dd=Math.hypot(t[0]-pt[0],t[1]-pt[1]);if(dd<ds){best=n;ds=dd}}}if(best!==-1)return best}return -1}
 function direct(a,b){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/40);for(let i=1;i<n;i++)if(!clear(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true}
 function path(a,b){const start=near(a),goal=near(b);if(start<0||goal<0)return [];let back=new Int32Array(W*H);back.fill(-1);let q=new Int32Array(W*H),end=1;back[start]=start;q[0]=start;
 for(let pos=0;pos<end;pos++){const k=q[pos];if(k===goal)break;for(const d of [1,W,-1,-W]){let j=k+d;if(grid[j]&&back[j]===-1){back[j]=k;q[end++]=j}}}if(back[goal]===-1)return [];let pts=[point(goal)];for(let j=goal;j!==start;){j=back[j];pts.push(point(j))}pts.reverse();if(clear(...a))pts[0]=a.slice();if(clear(...b))pts[pts.length-1]=b.slice();const out=[];for(let i=0;i<pts.length-1;){out.push(pts[i]);let j=i+1;while(j+1<pts.length&&direct(pts[i],pts[j+1]))j++;i=j}out.push(pts[pts.length-1]);return out}
 function route(key){let start=p.frontDoor,out=[];for(const stop of p.routes[key].stops){let end=p.zones[stop].at,leg=path(start,end);out.push(leg);start=end}return out}
 return {clear,grid,step,path,route,solids,point,near,direct}
}
root.IronWalk=walker;if(typeof module!=='undefined')module.exports=walker;
})(typeof window==='undefined'?globalThis:window)
