/* Same mm scene is used for Blender pictures, the Three scene and navigation. */
(function(root){function build(P,mode){
const A=[],D=[],surfs=[];const F=P.floorLevel,H=P.doorHeight,st=P.stair;
const C={plaster:'#efe6d4',cream:'#faf0d6',cement:'#a69d8b',coral:'#ce6048',coralDark:'#a24431',sea:'#426c68',sage:'#7e9788',teal:'#446867',brass:'#ba9151',gold:'#f0b547',straw:'#d8b886',wood:'#a36f47',oak:'#c59464',timber:'#644738',dark:'#383e39',sofa:'#658980',bed:'#ede4d5',linen:'#db9b68',tile:'#d4cec0',seam:'#b2aa97',leaf:'#638456',leaf2:'#8ba75a',leaf3:'#45684d',clay:'#b96c4b',white:'#f8eedf',navy:'#434e61',steel:'#7f928f',glass:'#9ccacf',red:'#bd4d3c',soil:'#715646'};
function obj(shape,name,c,x,y,z,w,h,d,solid=false,bevel=0,rot=0){const a={shape,name,c:C[c]||c,x,y,z,w,h,d,solid,bevel,rot};A.push(a);return a}
function b(n,c,x,y,z,w,h,d,s=false,v=12,r=0){return obj('box',n,c,x,y,z,w,h,d,s,v,r)}
function cy(n,c,x,y,z,w,h,d=w,s=false){return obj('cyl',n,c,x,y,z,w,h,d,s,4)}
function orb(n,c,x,y,z,w,h,d,r=0){return obj('ell',n,c,x,y,z,w,h,d,false,0,r)}
function block(n,c,axis,at,a,e,lo,hi,th=120,solid=true){if(e<=a||hi<=lo)return;return axis==='x'?b(n,c,(a+e)/2,lo,at,e-a,hi-lo,th,solid,8):b(n,c,at,lo,(a+e)/2,th,hi-lo,e-a,solid,8)}
// No side openings in the party wall. Open leaves sit against jambs, not in clear openings.
for(const [n,ax,pos,min,max,lo,height,holes] of P.walls){let a=min;const hi=lo+height;for(const h of holes){let [kind,u,v,l,t]=h;block(n,'plaster',ax,pos,a,u,lo,hi);
if(kind==='window'){block(n,'plaster',ax,pos,u,v,lo,l);block(n,'cream',ax,pos,u,v,t,hi);block(n+' sill','wood',ax,pos,u-35,v+35,l-45,l,180,false);
for(const k of [l+24,t-32])block('sash','dark',ax,pos,u,v,k,k+26,55,false);
for(const k of [u+22,(u+v)/2,v-50])block('sash','dark',ax,pos,k,k+26,l,t,55,false);
const steps=Math.ceil((t-l)/176);for(let i=1;i<steps;i++)block('jalousie blade','steel',ax,pos,u+30,v-34,l+i*(t-l)/steps,l+i*(t-l)/steps+19,72,false);
}else{block('lintel','plaster',ax,pos,u,v,lo+H+50,hi);for(const k of [u,v-60])block('jamb','wood',ax,pos,k,k+60,lo,lo+H+50,145,true);
block('door head','wood',ax,pos,u,v,lo+H,lo+H+50,145,true);
const dir=(n==='front-g'||n==='rear-g'||n==='flex-front'||n==='bath')?1:1;
const sw=(n==='bath'||n==='front-g')?-1:dir; // open leaf to outside of the traffic line
if(P.doorTypes&&P.doorTypes[n]==='surface sliding'){b('open door','oak',u-422,lo,pos-75,820,H-35,42,true);b('sliding pull','brass',u-78,lo+900,pos-108,36,135,29,false,6);b('door runner','steel',u-18,lo+H+3,pos-83,1700,25,23,false)}else if(ax==='x'){b('open door','oak',u+36,lo,pos+sw*465,45,H-35,820,true);b('lever','brass',u+74,lo+920,pos+sw*800,62,31,94,false,7)}
else{b('open door','oak',pos+455,lo,u+36,820,H-35,45,true);b('lever','brass',pos+790,lo+920,u+80,94,31,62,false,7)}
D.push({n,ax,pos,lo,u:u+60,v:v-60})}a=v}block(n,'plaster',ax,pos,a,max,lo,hi)}
// Foundation, model base, roof boards and the real stair opening
b('lot slab','cement',3300,-100,1500,6600,98,13400);b('street','cement',2400,-150,-12700,36000,110,15000);
b('adjoining wall','plaster',-155,-40,3100,260,5730,6230,true); b('house tiles','tile',2500,-35,3100,5000,35,6200);
for(const q of P.floors.upper){b('upper floor','tile',(q[0]+q[2])/2,F-155,(q[1]+q[3])/2,q[2]-q[0],155,q[3]-q[1]);}
for(let level of [0,F]){for(let i=1;i*600<5000;i++)for(let j=0;j<6200;j+=600){if(level&&i*600<1090&&j>=1750&&j<4530)continue;b('tile joint','seam',i*600,level,j+300,6,2,600,false,0)}
for(let j=600;j<6200;j+=600){let start=level&&j>1780&&j<4530?1090:0;b('tile joint','seam',(start+5000)/2,level,j,5000-start,2,6,false,0)}}
for(let i=0;i<st.risers-1;i++){let head=st.rise*(i+1),z=st.z+i*st.going+st.going/2;b('stair riser','wood',st.x+st.width/2,0,z,st.width,head,st.going,false,7);b('tread nosing','oak',st.x+st.width/2,head-18,z-8,st.width+10,18,st.going+16,false,7);if(i%2===0)b('stair baluster','dark',st.x+st.width-15,head,z,30,830,30,true,6)}
for(let i=0;i<15;i++){b('continuous inclined handrail','wood',st.x+st.width-15,st.rise*(i+1)+805,st.z+i*st.going+st.going/2,56,66,Math.hypot(st.going,st.rise)+8,true).pitch=Math.atan2(st.rise,st.going)}
for(let z=1940;z<4530;z+=220)b('landing guard','dark',1125,F,z,30,920,30,true,4);
b('guard cap','wood',1125,F+895,3155,64,65,2750,true);b('roof slab','cream',2790,5450,3000,5800,130,7360);b('roof fascia','coral',2790,5570,3000,5810,95,7370);
for(let x=70;x<5680;x+=270)b('standing seam','cement',x,5662,3000,19,20,7340,false,5);
// Frame the arrival court; a permeable clay screen catches midday shadow.
b('carport canopy','cream',1300,2470,-2260,3150,130,4790);b('carport fascia','coral',1300,2598,-2260,3160,45,4800);
for(const x of [160,2620])b('carport pillar','plaster',x,0,-4350,150,2470,160,true);
for(let x=250;x<2700;x+=350)b('timber soffit','oak',x,2440,-2250,45,35,4600,false);
for(let r=0;r<7;r++)for(let k=0;k<6;k++){let x=2680+k*365,z=-280,y=F+190+r*290;
b('perforated clay horizontal','coral',x,y,z,368,55,165);b('perforated clay vertical','coral',x-145,y+45,z,60,246,165);
if((r+k)%2===0)b('small screen fin','coralDark',x+35,y+120,z,47,152,138)}
b('screen top','coral',3590,F+2210,-280,2200,78,170);b('window hood','cream',4970,4910,1400,900,90,2540);
b('yard roof','sea',1820,2450,7010,3700,100,1770);b('yard post','steel',340,0,7650,60,2450,60,true);
for(let x=350;x<6200;x+=670)b('drive joint','seam',x,0,-2630,9,3,5120,false,0);
for(let z=-4800;z<0;z+=820)b('drive joint','seam',3300,0,z,6600,3,9,false,0);
// Low boundary wall and leafy court; no invented adjoining property address or sign
b('yard side','cement',6560,0,1300,80,730,13400,true);b('back fence','cream',3300,0,8150,6600,1500,100,true);
function plant(x,y,z,scale,seed){const s=scale;cy('earthen pot','clay',x,y,z,290*s,350*s,290*s,true);cy('rolled rim','clay',x,y+320*s,z,330*s,52*s);cy('soil','soil',x,y+353*s,z,280*s,15*s);for(let i=0;i<13;i++){let a=i*2.4+seed,dx=Math.cos(a),dz=Math.sin(a),h=(i%4+5)*115*s,off=(i%3+1)*45*s;
cy('plant stems','leaf3',x+dx*off*.5,y+360*s,z+dz*off*.5,14*s,h*.8,14*s);orb('tropical foliage',['leaf2','leaf','leaf3'][i%3],x+dx*off,y+320*s+h*.64,z+dz*off,165*s,h*.58,50*s,a);}}
plant(5620,0,-1800,1.65,3);plant(6020,0,-2960,1.1,4);plant(3180,0,-560,.82,6);plant(5700,0,7370,.9,8);plant(5280,0,-450,.65,2);
function chair(x,y,z,col='oak',f=1){b('seat',col,x,y+410,z,330,50,340,true,18);b('chair back',col,x,y+450,z+f*143,330,350,44,true,17);for(let i of [-126,126])for(let j of [-117,117])b('chair leg','timber',x+i,y,z+j,33,410,34,true,6)}
function table(x,y,z,w,h,d,desk=false){b(desk?'desk':'table top','oak',x,y+h-50,z,w,50,d,true,22);for(let dx of [-1,1])for(let dz of [-1,1])b('table leg','timber',x+dx*(w/2-70),y,z+dz*(d/2-60),60,h-48,60,true,10)}
const [tx,tz,tw,th,td,n]=P.furniture.dining[mode];table(tx,0,tz,tw,th,td);
for(let i=0;i<n;i++){let side=i%2?-1:1,off=n>2?(i<2?-1:1)*tw*.24:0;chair(tx+off,0,tz+side*(td/2+200),'wood',side);cy('dinner plate','white',tx+off,th+8,tz+side*td*.30,178,17);cy('tumbler','sea',tx+off+126,th,tz+side*td*.27,58,83)}
cy('fruit bowl','clay',tx,th,tz,215,58);for(let i=0;i<4;i++)orb('calamansi','leaf2',tx-55+i*33,th+39,tz+(i%2?21:-20),48,41,45);
b('sala seat','sofa',4130,105,445,1500,330,580,true,25);b('sofa back','sea',4130,420,195,1510,405,106,true,24);for(let i of [3570,4140,4670])b('back cushion','sofa',i,393,265,420,310,142,false,23);
b('mat','straw',4020,3,1080,1510,12,550,false,6);for(let j=0;j<16;j++)b('woven stripe','wood',3310+j*90,15,1080,9,2,530,false,0);
b('shoe shelf','wood',2600,0,-280,550,300,340,true);for(let i=0;i<4;i++)orb('sandals',i%2?'dark':'coral',2400+i*115,302,-270,69,38,170);
function bed(x,y,z,w,d,col,top=false){b('bed frame','timber',x,y+215,z,w+50,125,d+55,true,22);b('mattress','bed',x,y+330,z,w,170,d,true,27);b('cotton cover',col,x,y+496,z+220,w+9,34,d*.67,true,16);b('blanket hem','cream',x,y+531,z-230,w+4,6,51,false,2);
for(let i=0;i<(w>1150?2:1);i++)b('pillow','white',x+(w>1150?(i?1:-1)*w*.23:0),y+490,z-d*.32,w>1150?w*.38:w*.74,103,360,false,26);
for(let dx of [-1,1])for(let dz of [-1,1])b('bed foot','timber',x+dx*(w/2-38),y,z+dz*(d/2-35),70,215,70,true,10)}
bed(3920,F,1490,1460,1970,'sage');
if(mode==='grandparents'){bed(1680,0,5030,850,1900,'linen');bed(2820,F,5040,790,1770,'linen');bed(4310,F,5060,820,1870,'sage')}
else{table(1540,0,5270,630,750,1180,true);if(mode==='couple'){b('sewing machine','sea',1540,750,5190,330,130,220,false);b('machine arm','sea',1510,868,5190,92,175,200,false);b('machine head','sea',1540,1010,5240,135,65,290,false);for(let i=0;i<4;i++)cy('thread',['coral','sage','gold','cream'][i],1600,752,5600+i*54,37,57)}
else{b('schoolbook','coral',1515,750,5100,310,34,240,false);b('notebook','cream',1530,783,5090,270,18,220,false);cy('pencil cup','gold',1460,750,5610,73,95);for(let i=0;i<4;i++)b('pencil','wood',1440+i*12,839,5610,8,68+i*11,8,false)}
{let first=A.length;chair(2120,0,5350,'sage');for(let a of A.slice(first)){let x=a.x-2120,z=a.z-5350;a.x=2120+z;a.z=5350-x;let w=a.w;a.w=a.d;a.d=w;}}bed(4060,F,5210,980,1820,mode==='family'?'linen':'sage');
if(mode==='family'){bed(4060,F+1060,5210,980,1820,'sage');for(let x of [3555,4565])for(let z of [4270,6150])b('bunk upright','timber',x,F,z,70,1720,70,true);b('bunk guard','wood',3550,F+1680,5150,48,112,1280,true);for(let i=0;i<5;i++)b('ladder rung','oak',3555,F+240*i+150,4480,50,48,382,true)}
else{b('daybed cushion','sofa',4290,F+525,5240,420,245,580,false,25)}}
b('pantry','sage',4640,0,4760,610,P.benchHeight-45,2590,true);b('worktop','cream',4630,P.benchHeight-45,4760,645,45,2620,true);
for(let z=3600;z<5990;z+=530){b('shaker door','sea',4327,120,z+190,18,630,488,true,13);b('cup pull','brass',4306,643,z+210,35,24,112,false,6)}
b('wall shelf','oak',4740,1590,4750,380,48,1860,false);for(let i=0;i<4;i++)cy('pantry crock',['cream','clay','sage','white'][i],4710,1640,4090+i*230,140,170+i%2*80);
cy('rice cooker','white',4610,900,4060,290,245);cy('lid','steel',4610,1145,4060,294,42);b('cooker lid grip','dark',4610,1180,4060,100,36,49,false);b('hotplate','dark',4600,900,4930,386,26,480,false);cy('pot','steel',4590,926,4920,246,150);
b('sink inset','steel',4570,902,5570,427,14,472,false);b('sink bowl','teal',4570,916,5570,340,6,378,false);
function tap(x,y,z){cy('tap upright','steel',x,y,z,31,252);b('tap spout','steel',x-72,y+221,z,165,31,34,false,8);cy('tap end','steel',x-143,y+187,z,32,43)}
tap(4770,900,5560);b('yard washstand','cement',1640,0,7740,1650,825,590,true);b('laundry slab','cream',1640,825,7740,1710,75,635,true);b('washbasin','teal',1570,902,7710,680,12,430,false);tap(1720,900,7940);cy('pail','coral',2700,0,7650,340,370);
for(let j=0;j<2;j++){b('clothesline','steel',1950,2120,6940+j*300,3150,11,11,false,0);for(let i=0;i<4;i++){b('line-dried cotton',['white','sage','linen','cream'][(i+j)%4],740+i*620+j*110,1425+(i%2)*140,6940+j*300,398,690-(i%2)*140,22,false,5);
for(let s of [-140,140])b('peg','wood',740+i*620+j*110+s,2090,6940+j*300,23,64,32,false,3)}}
b('bath tile splash','sage',900,F+140,83,1570,1050,32,true);b('lavatory base','wood',400,F,590,580,800,590,true);b('lavatory','cream',400,F+800,590,630,70,630,true);orb('basin','steel',430,F+870,585,360,15,380);tap(550,F+870,790);b('mirror edge','wood',100,F+1190,620,44,900,610,false);b('mirror','glass',125,F+1210,620,20,854,569,false);
b('cistern','white',1560,F+270,270,390,520,202,true);orb('wc','white',1560,F+65,532,380,380,660);b('wc base','white',1560,F,470,260,410,325,true,24);b('soap dish','white',550,F+1190,110,205,30,88,false);
for(let j=0;j<4;j++)b('bath tile joint','seam',900,F+155+j*295,106,1560,6,4,false,0);
for(let i=0;i<6;i++)b('bath tile joint','seam',210+i*270,F+140,106,5,1048,4,false,0);
// Small material details that also read at eye level
for(const [x,y,z] of [[4000,0,107],[3200,F,108],[112,0,2880],[3070,0,5250]]){if(x<200)b('framed print','timber',x,y+1260,z,55,600,410,false);else{b('framed print','timber',x,y+1400,z,460,570,40,false);b('print paper','cream',x,y+1430,z+24,399,510,10,false);orb('print sun','clay',x,y+1570,z+32,204,204,7)}}
for(let [x,y,z] of [[3320,F,300],[4660,F,3520],[2720,0,5740]]){cy('woven hamper','straw',x,y,z,287,410,287,true);for(let i=0;i<4;i++)cy('woven band','oak',x,y+55+i*91,z,295,14)}
for(let [x,y,z] of [[2450,2430,2570],[3580,F+2390,1350],[3620,F+2390,5080]]){cy('ceiling stem','dark',x,y,z,18,280);cy('woven shade','straw',x,y-170,z,365,165);cy('lamp diffuser','cream',x,y-175,z,328,8)}
for(let [x,y,z] of [[3660,F,610],[4700,0,440],[1570,0,7700]])b('contact shade','seam',x,y+1,z,310,3,210,false,5);
// Everyday traces are specific to this house study, not claims about every buyer.
// A thin woven band on each light shade, and a wall fan above the upstairs headboard.
for(let [x,y,z] of [[2450,2430,2570],[3580,F+2390,1350],[3620,F+2390,5080]])
for(let i=0;i<5;i++)cy('woven pendant rib','oak',x,y-150+i*29,z,368,7);
for(let [x,y,z] of [[4700,F,900],[4680,F,5740]]){
b('window valance','straw',x+155,y+2180,z,66,103,825,false);
for(let k=0;k<5;k++)b('folded curtain','linen',x+139+(k%2)*14,y+820,z-355+k*44,65,1380,55,false,14)}
b('bedside cabinet','wood',2850,F,490,485,412,470,true,18);
cy('bedside carafe','sage',2840,F+412,490,93,188);cy('tea glass','cream',2990,F+412,500,60,87);
b('fan wall bracket','dark',4480,F+1670,115,113,67,185,false);
for(let r of [125,290]){let o=cy('fan guard','steel',4480,F+1650,221,r,48,r);o.facing=true}
for(let i=0;i<5;i++){let a=i*1.256;orb('fan blade','sage',4480+Math.cos(a)*95,F+1560+Math.sin(a)*89,271,92,135,15,a)}
for(let i=0;i<4;i++){let z=4090+i*230;cy('crock lid','wood',4710,1810+i%2*80,z,145,22)}
for(let i=0;i<7;i++)b('drying towel border','sea',780+i*47,1520,6924,12,330,6,false,0);
// Trees outside the model lot give a tropical skyline without inventing neighbours.
function tree(x,z,k,h){let t=h/5200;cy('mango trunk','timber',x,-90,z,345*t,h*.73,345*t);
for(let i=0;i<21;i++){let a=i*2.399+k,rr=(i%5)*420*t;
orb('mango canopy',['leaf3','leaf','leaf2','leaf'][i%4],x+Math.cos(a)*rr,h*.65+(i%4)*250*t,z+Math.sin(a)*rr,(2100+(i%6)*160)*t,(1350+(i%3)*180)*t,(1950+(i%3)*240)*t,a)}}
tree(-4100,3600,6,5400);tree(-6200,10100,2,7800);tree(4800,14700,4,6200);tree(11100,11600,1,4700);tree(-9400,15600,3,9400);
function banana(x,z,k){for(let i=0;i<10;i++){let a=i*2.39+k;let s=orb('banana blades',i%3===0?'leaf2':'leaf',x+Math.cos(a)*370,900+(i%4)*130,z+Math.sin(a)*370,240,1240-(i%4)*55,66,a);
s.tilt=.53+(i%4)*.13}}
banana(5650,-1600,3);banana(5900,6500,8);
// Step-through scooter tucked at the far side of the carport, leaving arrival clear.
for(let z of [-3230,-2200]){let w=cy('scooter tyre','dark',590,0,z,430,86,430);w.side=true;w.y=212-43;
let hub=cy('wheel hub','steel',590,0,z,282,89,282);hub.side=true;hub.y=212-44;}
b('scooter floor','dark',590,265,-2730,290,93,860,false,23);orb('scooter fairing','sea',590,340,-2330,406,349,756);orb('scooter seat','dark',590,636,-2450,393,98,635);b('steering column','steel',590,292,-3130,57,650,59,false,17);orb('headlamp','cream',590,840,-3200,150,104,105);b('handlebars','dark',590,885,-3130,460,30,38,false,8);
return {items:A,doors:D}}
root.buildHouse=build;if(typeof module!=='undefined')module.exports=build})(typeof window==='undefined'?globalThis:window);
