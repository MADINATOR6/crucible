// Original axonometric drawing. The same projection and furniture footprints drive hit testing.
(function(root){
const D=typeof module!=='undefined'?require('./data.js'):root.FitData;
const sx=.98,sk=-.67,sy=.285,sv=.64,sz=.84;
const pr=(x,y,z=0)=>[sx*x+sk*y,sy*x+sv*y-sz*z];
const inv=(x,y)=>{const det=sx*sv-sk*sy;return {x:(sv*x-sk*y)/det,y:(-sy*x+sx*y)/det}};
const path=(pts,fill,extra='')=>'<path d="M'+pts.map(v=>v.map(n=>+n.toFixed(2)).join(' ')).join('L')+'Z" fill="'+fill+'" '+extra+'/>';
const q=(pts,fill,extra)=>path(pts.map(v=>pr(...v)),fill,extra);
const line=(a,b,col,w=1,extras='')=>'<path d="M'+pr(...a).join(',')+' L'+pr(...b).join(',')+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" '+extras+'/>';
function box(x,y,w,h,z0,z1,c,fn=pr){
const p=(a,b,z)=>fn(x+a,y+b,z);
return path([p(0,h,z0),p(w,h,z0),p(w,h,z1),p(0,h,z1)],c[1])+path([p(w,0,z0),p(w,h,z0),p(w,h,z1),p(w,0,z1)],c[2])+path([p(0,0,z1),p(w,0,z1),p(w,h,z1),p(0,h,z1)],c[0]);
}
const plaster=['#fffdf1','#deddd1','#acae9f'],timber=['#cfaa7c','#bc9872','#967859'],steel=['#b2c2c0','#778b89','#617573'],white=['#fcfcf9','#dddcd5','#bac4bf'];
const plank=['#e2c6a1','#dec29c','#e5caa7','#eacfac','#d8bc99','#dec09b','#e3c8a2','#e4c6a2'];
function panel(x,y,w,h,c,z=0,e=''){return q([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],c,e);}
function wall(x,y,w,h,z){return box(x,y,w,h,0,z,plaster)+box(x,y,w,h,z,z+1,white);}
function windowFrame(a,b){
let out=q([[a,-2,60],[b,-2,60],[b,-2,146],[a,-2,146]],'url(#glass)');
out+=box(a,-4,b-a,7,58,64,steel)+box(a,-4,b-a,5,146,150,white);
for(let i=0;i<=3;i++){const x=a+(b-a)*i/3;out+=box(x-1.6,-4,3.2,6,60,147,white);}
return out;
}
function cast(x,y,w,h,dx,dy,a){return q([[x,y,0],[x+w,y,0],[x+w+dx,y+dy,0],[x+w+dx,y+h+dy,0],[x+dx,y+h+dy,0],[x,y+h,0]],'#626a57','opacity="'+a+'" filter="url(#soft)"');}
function fixedBase(){
let s='<defs><linearGradient id="glass" x2="0.8" y2="1"><stop stop-color="#c4d7d5"/><stop offset=".55" stop-color="#e4eeea"/><stop offset="1" stop-color="#c7d7d2"/></linearGradient><linearGradient id="light" x2="1" y2=".8"><stop stop-color="#fffadc" stop-opacity=".7"/><stop offset="1" stop-color="#fffad9" stop-opacity=".05"/></linearGradient><linearGradient id="seat" x2=".4" y2="1"><stop stop-color="#537fe8"/><stop offset="1" stop-color="#2357b8"/></linearGradient><linearGradient id="floorShade" x2="0" y2="1"><stop stop-color="#8d846c" stop-opacity=".28"/><stop offset=".34" stop-color="#fff1c3" stop-opacity=".04"/><stop offset="1" stop-color="#8f8163" stop-opacity=".12"/></linearGradient><filter id="shadow" x="-.3" y="-.4" width="1.7" height="2"><feGaussianBlur stdDeviation="10"/></filter><filter id="soft" x="-.2" y="-.4" width="1.5" height="2"><feGaussianBlur stdDeviation="2.7"/></filter></defs>';
// Foundation, board joints and isolated grain on pairs of boards.
s+=q([[-6,5,-25],[660,0,-25],[677,483,-25],[6,490,-25]],'#5f7166','opacity=".32" filter="url(#shadow)"');
s+=box(-8,-8,666,466,-17,-9,['#d5d0bf','#c2b8a6','#a9ab9f']);
s+=box(-8,-8,666,466,-9,0,['#d9cdb7','#e9e3d6','#c7c5b6']);
let rand=13;const r=()=>{rand=(rand*16807)%2147483647;return rand/2147483647};
for(let y=0;y<450;y+=17){let x=0;while(x<650){const w=Math.min(650-x,Math.round((x===0?16:58)+r()*85));let h=Math.min(17,450-y);
s+=panel(x,y,w,h,plank[Math.floor(r()*plank.length)],0,'stroke="#bca17e" stroke-width=".48"');
if(w>20){const yy=y+3+r()*8;s+=line([x+3,yy,.2],[x+w*.7,yy+0.4,.2],'#af906a',.45,'opacity=".48"');}x+=w;}}
s+=panel(0,0,650,450,'url(#floorShade)');
s+=panel(408,282,242,168,'#d0d8cc');for(let x=408;x<650;x+=29)s+=line([x,282,0],[x,450,0],'#afb9ad',.8);for(let y=282;y<450;y+=29)s+=line([408,y,0],[650,y,0],'#aeb8ac',.8);
// Contact, cutaway wall and cabinet shadows: one sun direction.
for(const [x,y,w,h,z] of [[1,1,648,3,13],[1,1,3,443,16],[17,1,238,55,23],[592,1,56,165,15],[399,3,8,122,18],[400,226,8,56,14],[400,274,130,8,13],[401,282,8,165,11],[535,388,114,55,9],[590,282,50,38,12]]){
s+=cast(x,y,w,h,-z*.27,z,.16)+cast(x,y,w,h,-2,3,.13);}
 // Raking window light and the three mullions on the sunlit boards.
for(const [a,b] of [[32,300],[440,599]]){
s+=q([[a,76,0],[b,76,0],[b-26,210,0],[a-26,210,0]],'#fffad4','opacity=".46"');
for(let i=0;i<=3;i++){let x=a+(b-a)*i/3;s+=q([[x,76,0],[x+3,76,0],[x-23,210,0],[x-26,210,0]],'#798572','opacity=".18"');}
}
s+=wall(-8,-8,666,8,62)+wall(-8,0,8,110,64)+wall(-8,110,8,340,28)+windowFrame(23,298)+windowFrame(424,602);
s+=wall(650,0,8,450,49);
// Long ash kitchen cupboards with worktop, sink, hob, reveals and pull handles.
s+=box(17,0,238,56,0,79,['#ded8c9','#b69572','#896f53'])+box(15,-1,242,60,79,83,['#f2eee4','#d7d6cb','#bdbdae']);
for(let j=0;j<5;j++){let x=17+47.6*j;s+=line([x,56,4],[x,56,77],'#876f57',1.1)+line([x+18,56.2,68],[x+31,56.2,68],'#67675a',1.7);}
s+=panel(56,12,36,28,'#aebdb8',83)+panel(59,15,30,22,'#82948e',83.3)+line([64,10,84],[64,10,99],'#737e77',2.5)+line([64,10,99],[64,19,99],'#737e77',2.5);
s+=panel(191,7,44,39,'#585d56',84);for(const x of [202,223])for(const y of [17,35]){let points=[];for(let a=0;a<6.3;a+=.35)points.push([x+6*Math.cos(a),y+6*Math.sin(a),84.2]);s+=q(points,'none','stroke="#989d94" stroke-width="1"');}
// Built-in robe and empty bedroom; bathroom receives fixed white bath and washbasin.
s+=box(592,0,58,165,0,70,['#ded4bd','#cabca0','#c0b499']);for(let y=8;y<164;y+=54)s+=line([592,y,69],[649,y,69],'#b8ac96',1);
s+=wall(400,0,8,125,49)+wall(400,226,8,56,49)+wall(400,274,130,8,43)+wall(610,274,40,8,43)+wall(400,282,8,168,33);
s+=box(590,280,60,40,0,48,white)+panel(601,287,38,20,'#b7c7c3',48)+panel(605,290,30,14,'#d3ded9',48.5);
s+=box(535,388,115,62,0,32,white)+panel(542,394,101,49,'#b6c7c3',32)+panel(547,399,91,39,'#d9e4dd',32.2);
s+=line([633,398,32],[633,407,32],'#899a91',2.4);
// Stone landing below the threshold, exactly aligned on the opening.
s+=box(79,449,122,36,-14,-6,['#cbcabb','#a7a89b','#9da196'])+box(88,450,104,18,-7,-1,['#dfdcd0','#b9b8a9','#abaa9e']);
s+=q([[90,450,0],[190,450,0],[190,456,0],[90,456,0]],'#69715e');
return s;
}
function front(){let s=wall(-8,450,98,8,22)+wall(190,450,468,8,22);
// Fine reveal lines on white cut edges.
s+=line([192,458,18],[650,458,18],'#cfcec0',.75)+line([0,458,18],[88,458,18],'#cfcec0',.75);s+=line([90,484,-6],[190,484,-6],'#475d4d',1.9)+line([90,475,-6],[90,493,-6],'#475d4d',1.9)+line([190,475,-6],[190,493,-6],'#475d4d',1.9);
return s;}
function furniture(o,muted=false){
const l=o.l,d=o.d,fn=(a,b,z)=>o.rot?pr(o.x+(b-d/2),o.y+(l/2-a),z):pr(o.x+(a-l/2),o.y+(b-d/2),z);
const face=(arr,c,e)=>path(arr.map(v=>fn(...v)),c,e),edge=(a,b,col,width)=>{let aa=fn(...a),bb=fn(...b);return '<path d="M'+aa+'L'+bb+'" stroke="'+col+'" stroke-width="'+width+'" fill="none"/>';};
let s=face([[6,9,-4],[l+6,9,-4],[l+7,d+8,-4],[4,d+8,-4]],'#475358','opacity=".48" filter="url(#soft)"');
const c=muted?['#8ca0c3','#64779a','#4a6289']:['url(#seat)','#2656b0','#173d92'];
const dark=muted?['#6e829e','#54657e','#3f556f']:['#2556b2','#214b99','#143774'];
let parts=[];
function b(x,y,w,h,z0,z1,colour=c,welt=false){
let t=face([[x,y+h,z0],[x+w,y+h,z0],[x+w,y+h,z1],[x,y+h,z1]],colour[1])+face([[o.rot?x:x+w,y,z0],[o.rot?x:x+w,y+h,z0],[o.rot?x:x+w,y+h,z1],[o.rot?x:x+w,y,z1]],colour[2])+face([[x,y,z1],[x+w,y,z1],[x+w,y+h,z1],[x,y+h,z1]],colour[0]);
if(welt)t+=edge([x+1,y+h,z1-1],[x+w-1,y+h,z1-1],'#7398e1',.8)+edge([o.rot?x:x+w,y+1,z1-.7],[o.rot?x:x+w,y+h-1,z1-.7],'#8aa9e5',.7);
const m=fn(x+w/2,y+h/2,0);parts.push({z:z0,depth:m[1],t});
}
if(o.kind==='table'){for(const x of [3,l-9])for(const y of [3,d-9])b(x,y,6,6,0,65,dark);b(0,0,l,d,65,69,c,true);}
else{
const a=Math.max(3,Math.min(10,l*.10)),bb=Math.min(13,d*.19),top=Math.min(54,d*.6),n=o.kind==='sofa'?3:1;
for(const x of [a*.6,l-2*a])for(const y of [bb,d-bb])b(x,y,a,a*.62,0,8,['#5c5f53','#373c38','#43473e']);
b(0,0,l,d,8,22,dark);b(.6,.4,l-1.2,bb,22,top+22,c,true);
for(let i=0;i<n;i++){let w=(l-2*a)/n;b(a+i*w+.8,bb+.8,w-1.6,d-bb-1.6,22,top-11,c,true);
const x=a+i*w+1,yy=bb+4,zz=top+14;
const t=face([[x,yy+3,top-9],[x+w-2,yy+3,top-9],[x+w-2,yy-2,zz],[x,yy-2,zz]],muted?'#798eaf':'#3d70d0')+edge([x,yy-2,zz],[x+w-2,yy-2,zz],'#88a4e3',.9);
parts.push({z:22,depth:fn(x+w/2,yy,0)[1],t});
}
b(0,bb,a,d-bb,22,top+1,c,true);b(l-a,bb,a,d-bb,22,top+1,c,true);
}
parts.sort((i,j)=>i.z-j.z||i.depth-j.depth);s+=parts.map(i=>i.t).join('');
s+=face([[0,0,0],[l,0,0],[l,d,0],[0,d,0]],'transparent','stroke="transparent" stroke-width="18" vector-effect="non-scaling-stroke"');
return s;
}
root.FitArt={pr,inv,fixedBase,front,furniture};if(typeof module!=='undefined')module.exports=root.FitArt;
})(typeof window==='undefined'?globalThis:window);
