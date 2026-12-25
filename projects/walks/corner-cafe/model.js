/* Everything here is millimetres. x runs along the frontage, z towards the back. */
(function(root){
const palette={plaster:'#f3e4c5',lime:'#e6d6b5',tile:'#eee2c8',grout:'#b8a990',ink:'#333934',wood:'#c89a62',woodend:'#946d48',red:'#b93425',coral:'#d64e32',ox:'#842b23',zinc:'#a8b3b2',steel:'#66736e',lip:'#dae0d5',black:'#292d2b',glass:'#b5d0c8',floor:'#dfc7ac',stone:'#cfbaa0',exterior:'#d1a581',brick:'#b4704c',cream:'#fff0c6',amber:'#c78739',bread:'#c48749',coffee:'#412e24',print:'#fff',sign:'#fff',leaf:'#9caa69',leaf2:'#727e52',shadow:'#473e38',white:'#fff2d6'};
function build(p,mode){
const m=p.modes[mode],items=[],solids=[],seats=[],zones=p.zones.map(x=>({...x}));let serial=0;
function item(kind,mat,x,z,y,w,d,h,bevel=0,extra={}){const a={kind,mat,x,z,y,w,d,h,bevel,...extra};items.push(a);return a}
function box(mat,x,z,y,w,d,h,b=0){return item('box',mat,x,z,y,w,d,h,b)}
function cyl(mat,x,z,y,r1,r2,h,n=16){return item('cyl',mat,x,z,y,2*Math.max(r1,r2),2*Math.max(r1,r2),h,0,{r1,r2,n})}
function oval(mat,x,z,y,w,d,h){return item('oval',mat,x,z,y,w,d,h)}
function rod(mat,a,b,r=14){const [x,z,y]=a,[u,v,w]=b;return item('rod',mat,(x+u)/2,(z+v)/2,(y+w)/2,Math.abs(x-u)+2*r,Math.abs(z-v)+2*r,Math.abs(y-w)+2*r,0,{a,b,r})}
function solid(id,x,z,y,w,d,h){solids.push({id,x,z,y,w,d,h})}
function block(id,mat,x,z,y,w,d,h,b=0){box(mat,x,z,y,w,d,h,b);solid(id,x,z,y,w,d,h)}
function shadow(x,z,w,d){item('shadow','shadow',x,z,3,w,d,2)}
function sign(mat,x,z,y,w,h,angle=0){item('sign',mat,x,z,y,w,2,h,0,{angle})}
function plate(x,z,y){cyl('cream',x,z,y+7,85,91,14,20);cyl('cream',x,z,y+37,45,57,55,20);cyl('coffee',x,z,y+65,48,48,2,18);oval('cream',x+59,z,y+38,30,17,24)}
// Exterior ground and open doorway. Clear widths measured between reveals.
box('stone',2000,-3700,-150,40000,34000,95);box('stone',5000,-1420,-50,15000,3000,90);box('steel',5000,-3250,-82,22000,720,105);
box('floor',5000,3500,-32,10000,7000,64);box('plaster',5000,3500,3560,10280,7250,120);
block('rear wall','plaster',5000,7070,1750,10240,140,3500);
block('east wall','plaster',10065,3500,1750,130,7000,3500);
box('woodend',5000,6983,58,10000,35,116,9);box('lip',9952,3500,58,34,7000,116,7);
for(let i=0;i<=10;i++){box('grout',i*1000,3500,.3,3,7000,1);box('grout',5000,i*1000,.4,10000,3,1)}
for(let i=-2;i<=12;i++){box('grout',i*1250,-1530,-2,5,3000,3)}
for(let k=0;k<2;k++){box('grout',5000,-800-k*1200,-1,16000,5,3)}
function facade(x0,x1,side=false){
const lo=side?0: x0, hi=side?7000:x1, len=hi-lo, c=(lo+hi)/2;
const put=(id,mat,u,y,w,d,h,b=0)=>side?block(id,mat,0,u,y,d,w,h,b):block(id,mat,u,0,y,w,d,h,b);
put('window plinth','red',c,130,len,155,260,8);put('window sill','zinc',c,273,len,180,26,7);
put('glazed pane','glass',c,1650,len,10,2750);
put('transom','ink',c,2750,len,70,62,8);put('head','ink',c,3370,len,108,120,6);
const n=Math.ceil(len/1650);
for(let i=0;i<=n;i++){const u=Math.max(lo+27,Math.min(hi-27,lo+i*len/n));put('window mullion','ink',u,1715,52,80,2910,7)}
}
facade(0,p.door.front[0]);facade(p.door.front[1],10000);facade(0,7000,true);
const ent=(p.door.front[0]+p.door.front[1])/2;
block('entry head','ink',ent,0,2295,820,93,90,5);block('entry upper glass','glass',ent,0,2810,820,12,940);
box('zinc',ent,0,5,818,140,10,2);
const [kd0,kd1]=p.door.kitchen,[pa,pb]=p.pass;
function passWall(z0,z1,bottom,top){block('kitchen partition','plaster',p.passWall,(z0+z1)/2,(bottom+top)/2,110,z1-z0,top-bottom);box('woodend',p.passWall-62,(z0+z1)/2,59,16,z1-z0,118)}
passWall(0,kd0,0,3500);passWall(kd1,pa,0,3500);passWall(pb,7000,0,3500);
block('kitchen lintel','plaster',p.passWall,(kd0+kd1)/2,(2250+3500)/2,110,820,1250);
block('pass sill wall','red',p.passWall,(pa+pb)/2,420,110,pb-pa,840);block('pass bar','zinc',p.passWall,(pa+pb)/2,870,410,pb-pa+80,60,13);
block('pass pelmet','tile',p.passWall,(pa+pb)/2,2880,140,pb-pa,1240);
for(const z of [kd0-20,kd1+20])box('wood',p.passWall,z,1125,150,40,2250,6);
box('wood',p.passWall,3390,2275,150,900,50,7);
for(const z of [pa-12,pb+12])box('zinc',p.passWall,z,1578,145,24,1356,5);
// Ribbed bar island. All counter-top equipment stays inside the island footprint.
const barFirst=items.length;const L=m.x,W=p.counter.width,F=p.counter.front,D=p.counter.depth,H=p.counter.top,C=L+W/2;
block('counter','red',C,F+D/2,(H-40)/2,W,D,H-40,20);
box('ox',C,F-4,75,W-26,12,148,8);box('zinc',C,F+D/2,H-22,W+22,D+24,44,13);
for(let k=46;k<W;k+=65){box('coral',L+k,F-3,447,19,11,611,7);box('ox',L+k+15,F-4,452,4,5,606)}
for(let k=0;k<3;k++){box('steel',L+270+k*1070,F+D+1,430,8,4,700);box('zinc',L+430+k*1020,F+D+15,712,135,28,18,7)}
// Espresso machine: chrome rim, two group heads, handles, warming tray, cups and grinder.
box('black',L+1210,F+390,934,940,510,64,10);box('ox',L+1210,F+480,1135,900,340,360,35);box('red',L+1210,F+286,1178,938,95,244,35);
box('zinc',L+1210,F+470,1334,930,405,35,11);box('lip',L+1210,F+224,1125,880,25,28,8);
for(let i=0;i<2;i++){cyl('zinc',L+1030+i*340,F+215,1060,47,54,53);rod('black',[L+1030+i*340,F+215,1043],[L+1060+i*340,F+112,1043],13);plate(L+1020+i*330,F+172,960)}
for(let j=0;j<4;j++)plate(L+878+j*191,F+420,1351);
box('black',L+2010,F+480,945,256,260,89,13);cyl('steel',L+2010,F+480,1095,82,74,245);cyl('coffee',L+2010,F+480,1285,76,115,125);cyl('black',L+2010,F+480,1354,115,115,16);
for(let i=0;i<3;i++){cyl('cream',L+2520+i*133,F+298,944,51,56,80);cyl('ox',L+2520+i*133,F+298,987,48,48,4)}
// Portafilter controls, pressure gauge, folded milk spout and bread on its own timber tray.
for(let i=0;i<3;i++)box('black',L+982+i*91,F+231,1218,45,22,36,5);
oval('cream',L+1455,F+232,1220,71,22,68);rod('ink',[L+1455,F+213,1218],[L+1470,F+214,1240],3);
rod('zinc',[L+820,F+300,1232],[L+753,F+234,1178],13);rod('zinc',[L+753,F+234,1178],[L+735,F+175,1016],9);
cyl('zinc',L+635,F+215,978,52,66,144);oval('steel',L+701,F+215,996,40,24,64);
box('woodend',L+346,F+493,919,412,370,33,11);
for(let j=0;j<3;j++){const x=L+288+(j%2)*137,z=F+407+Math.floor(j/2)*141;oval('bread',x,z,966,121,122,82);for(let k=-1;k<2;k++)rod('cream',[x-23+k*18,z-27,996],[x-9+k*18,z+18,998],3)}
for(let i=barFirst;i<items.length;i++)items[i].bundle='bar';
// Rear tile splashback, support shelf and illustrated enamel sign.
box('tile',3870,6973,780,7490,30,1460,4);
for(let i=160;i<7650;i+=230)box('grout',i,6954,786,3,4,1440);
for(let j=120;j<1520;j+=160)box('grout',3870,6953,j,7490,4,3);
box('wood',3250,6840,1502,6150,265,48,8);
for(let k=0;k<13;k++){let x=500+k*339;
if(k%3===0){cyl('amber',x,6825,1643,46,58,220);cyl('woodend',x,6825,1763,59,59,16)}
else{cyl('cream',x,6810,1545,63,64,35);cyl('cream',x,6810,1578,63,64,32);cyl('cream',x,6810,1605,57,57,17)}}
sign('sign',3460,6956,2415,4320,1257);sign('print',6730,6954,2320,660,955);
for(let z of [800,3300,5700]){box('wood',3940,z,3406,7900,110,140,5)}
for(let x of [1570,4010,6310]){rod('black',[x,4790,3500],[x,4790,2880],9);cyl('ink',x,4790,2865,69,58,75);oval('white',x,4790,2690,330,330,329);solid('pendant',x,4790,2680,330,330,345)}
// Aligned two-seat tables with bent-tube frames and a back split free of the seat.
function chair(x,z,sgn,outside,id){let top=p.seatTop,w=p.chairSize[0],d=p.chairSize[1];seats.push({id,outside,x,z});
solid('chair '+id,x,z,410,w,d,820);shadow(x,z,490,440);
box(outside?'wood':'red',x,z,top-18,w,d-16,36,24);
for(let u of [-1,1])for(let v of [-1,1])rod('steel',[x+u*147,z+v*147,top-28],[x+u*174,z+v*177,12],15);
for(let u of [-1,1])rod('steel',[x+u*154,z+sgn*150,330],[x+u*168,z+sgn*190,770],12);
box(outside?'wood':'red',x,z+sgn*182,720,391,34,166,26);
}
function table(pos,outside,id){
const [x,z]=pos;const r=p.tableDiameter/2;solid('table '+id,x,z,375,r*2,r*2,750);shadow(x,z,670,660);
cyl('ink',x,z,35,172,152,47,24);cyl('steel',x,z,370,35,34,650,16);cyl('woodend',x,z,718,r,r,24,32);cyl(outside?'lime':'wood',x,z,734,r,r,12,32);
chair(x,z-535,-1,outside,id+'a');chair(x,z+535,1,outside,id+'b');plate(x+93,z-80,740);
cyl('amber',x-50,z+79,813,30,29,130,14);rod('leaf2',[x-50,z+79,867],[x-17,z+62,993],4);oval('leaf',x-20,z+64,964,37,16,65);oval('leaf2',x-49,z+82,925,41,16,49);
}
p.tables.forEach((s,i)=>table(s,false,'F'+i));if(m.extra)table(p.extraTable,false,'W');p.footpathTables.forEach((s,i)=>table(s,true,'O'+i));
// Three brass queue inlays and triangular orientation mark, flush rather than physical barriers.
m.queue.forEach(([x,z],i)=>{cyl('ox',x,z,2.2,76,76,3,20).bundle='queue'+i;cyl('floor-dot',x,z,4.4,61,61,2,20).bundle='queue'+i});
for(let i=0;i<4;i++){box('tile',9410,520+i*1610,435,1030,1120,845,8);block('kitchen bench','zinc',9410,520+i*1610,875,1060,1135,50,9);solid('kitchen cabinetry',9410,520+i*1610,435,1030,1120,845);box('ink',8875,520+i*1610,742,17,160,20,4)}
for(let i=0;i<3;i++){cyl('zinc',9300,4370+i*230,964,88,95,125);cyl('lip',9300,4370+i*230,1032,100,93,13)}
// Folded awning, low neighbouring terraces and tree shadows locate the glazed corner without borrowing a real street.
for(let i=0;i<26;i++){let x=100+i*389;box(i%2?'cream':'red',x,-640,3080,390,1320,68,4);box(i%2?'cream':'red',x,-1290,2995,389,56,155,8)}
for(let i=0;i<16;i++){let z=110+i*420;box(i%2?'cream':'red',-550,z,3160,1170,422,65,3);box(i%2?'cream':'red',-1130,z,3060,36,422,160,6)}
for(let i=-3;i<6;i++){let x=1900+i*3500;box(i%2?'exterior':'lime',x,-11800,2350,3410,700,4700,10);box('cream',x,-11430,4380,3390,90,130);
for(let k of [-850,740]){box('woodend',x+k,-11435,3110,930,35,1420);box('steel',x+k,-11398,3110,790,30,1280);box('cream',x+k,-11377,3100,45,26,1290)}}
for(let i=0;i<6;i++){const z=-2000+i*3450;box(i%2?'exterior':'brick',-10100,z,2270,400,3360,4540);box('lime',-9850,z,4240,120,3350,120);box('steel',-9880,z,2590,90,1530,1500)}
for(let [x,z] of [[-4600,2000],[-5000,8000],[5800,-7960],[13400,-8650]]){cyl('woodend',x,z,1120,148,97,2240);for(let j=0;j<5;j++){const a=j*2.4;oval(j%2?'leaf':'leaf2',x+Math.cos(a)*560,z+Math.sin(a)*640,2510+j*260,1550,1440,1670)}}
// Fill collisions for projecting worktop lips, cabinets, shelf edges, frame beads and handles.
// Any part whose projection is already inside a body-height solid is already protected.
for(const a of items){
 if(a.kind==='shadow'||a.y+a.h/2<=p.body[0]||a.y-a.h/2>=p.body[1])continue;
 if(a.x+a.w/2<0||a.x-a.w/2>10000||a.z+a.d/2<p.walkBoundary[1]||a.z-a.d/2>7000)continue;
 if(solids.some(s=>s.y+s.h/2>p.body[0]&&s.y-s.h/2<p.body[1]&&Math.abs(a.x-s.x)+a.w/2<=s.w/2+.01&&Math.abs(a.z-s.z)+a.d/2<=s.d/2+.01))continue;
 solid('projecting '+a.mat,a.x,a.z,a.y,a.w,a.d,a.h);
}
if(mode===1)zones[1]={...zones[1],look:[5400,6510]};
const travel=m.route.slice(1).reduce((n,v,i)=>n+Math.hypot(v[0]-m.route[i][0],v[1]-m.route[i][1]),0);
return {items,solids,seats,zones,travel,queue:m.queue,counterX:m.x};}
function can(p,g,x,z,r=p.radius){
const [a,b,c,d]=p.walkBoundary;if(x<a+r||x>c-r||z<b+r||z>d-r)return false;
return !g.solids.some(s=>{if(s.y+s.h/2<=p.body[0]||s.y-s.h/2>=p.body[1])return false;
let dx=Math.max(Math.abs(x-s.x)-s.w/2,0),dz=Math.max(Math.abs(z-s.z)-s.d/2,0);return dx*dx+dz*dz<r*r})}
root.CafeModel={build,can,palette:{...palette,'floor-dot':'#d5b697'}};if(typeof module!=='undefined')module.exports=root.CafeModel;
})(typeof window!=='undefined'?window:globalThis);
