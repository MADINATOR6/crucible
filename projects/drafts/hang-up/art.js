/* Original cut-paper elevation. Units are drawing units, not fabrication dimensions. */
(function(g){
var H=g.HeddleData||(typeof require==='function'?require('./data.js'):null);
function n(v){return Math.round(v*100)/100}
function path(d,fill,extra){return '<path d="'+d+'" fill="'+fill+'" '+(extra||'')+'/>'}
function stroke(d,col,w,add){return path(d,'none','stroke="'+col+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+(add||''))}
function rect(x,y,w,h,f,rx,a){return '<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(Math.max(0,w))+'" height="'+n(Math.max(0,h))+'" fill="'+f+'" '+(rx?'rx="'+rx+'" ':'')+(a||'')+'/>'}
function circle(x,y,r,f){return '<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(r)+'" fill="'+f+'"/>'}
function group(t,s,attr){return '<g transform="'+t+'" '+(attr||'')+'>'+s+'</g>'}
function grad(id,colors,vert){return '<linearGradient id="'+id+'" x2="'+(vert?'0':'1')+'" y2="'+(vert?'1':'0')+'">'+colors.map(function(c){return '<stop offset="'+c[0]+'%" stop-color="'+c[1]+'"'+(c.length>2?' stop-opacity="'+c[2]+'"':'')+'/>'}).join('')+'</linearGradient>'}
function use(id,t){return '<use href="#'+id+'" xlink:href="#'+id+'" transform="'+t+'"/>'}
function pattern(id,w,h,body,t){return '<pattern id="'+id+'" patternUnits="userSpaceOnUse" width="'+w+'" height="'+h+'" '+(t?'patternTransform="'+t+'"':'')+'>'+body+'</pattern>'}
var palette=[
 ['bone','#d4c8ac','#f2e9d7','#b5a58d','#998b74'],['sage','#668374','#9fb2a3','#536f62','#354b42'],['clay','#a76c50','#ce9370','#915340','#693a32'],['denim','#607e90','#99acb6','#4d6578','#314253'],['ink','#3c4d51','#718284','#334648','#202e32'],['honey','#b99b61','#e2c78a','#997d48','#77603b'],['linen','#e4d9c7','#faf5e8','#beae96','#998977']
];
function defs(){var v='';
v+=grad('birch',[[0,'#b79363'],[4,'#f5dcb2'],[36,'#ead1a8'],[88,'#d7b688'],[100,'#c5a073']]);
v+=grad('edge',[[0,'#fff0ca'],[30,'#edd2a0'],[65,'#c5a375'],[85,'#b99566'],[100,'#937347']],true);
v+=grad('back',[[0,'#a58765'],[4,'#bca17c'],[33,'#d6ba92'],[65,'#e3c9a0'],[100,'#d0b28b']]);
v+=grad('brassRod',[[0,'#6e5432'],[13,'#b79764'],[34,'#f8df99'],[47,'#e2c47d'],[70,'#b79b61'],[100,'#665234']],true);
v+=grad('wallWash',[[0,'#384e41'],[39,'#718676'],[81,'#8d9d86'],[100,'#c9cbb0']]);
v+=grad('floor',[[0,'#896e51'],[30,'#bfa07b'],[100,'#dec3a2']],true);
v+=grad('dusk',[[0,'#392a1c',.32],[45,'#3a2b1b',.07],[100,'#352719',0]],true);
v+=grad('shadow',[[0,'#191e17',.5],[65,'#171e16',.16],[100,'#172019',0]],true);
v+=grad('curtain',[[0,'#c6c6ac'],[25,'#f5f1dc'],[50,'#d2d1b9'],[75,'#efead3'],[100,'#b5b8a4']]);
v+=grad('canvas',[[0,'#a08561'],[20,'#d7c2a1'],[55,'#e0cfb1'],[100,'#baa07b']]);
v+=grad('backLight',[[0,'#fff3ca',0],[50,'#ffeac4',.28],[100,'#ffffdb',0]]);
var grain='';for(var i=0;i<34;i++){var x=(i*29.9)%107;grain+=stroke('M'+n(x)+' -9 q'+n(2+Math.sin(i)*3)+' 28 '+n(Math.sin(i)*3)+' 54 t'+n(2*Math.cos(i))+' 72','#815d3d',i%4===0?.76:.34,'opacity="'+(i%3===0?.19:.09)+'"')}
grain+=stroke('M34 75 C24 55 26 19 30 24 C36 36 35 56 34 75Z M32 60 Q28 40 30 35 Q33 45 32 60','#93724f',.75,'opacity=".38"');
v+=pattern('grain',106,120,grain)+pattern('crossgrain',106,120,grain,'rotate(90)');
v+=pattern('weave',4,4,stroke('M0 0L3 3 M-1 3L1 5','#fff',.35,'opacity=".15"')+stroke('M0 2L2 0','#120f0a',.35,'opacity=".18"'));
v+=pattern('basket',7,5,rect(0,0,7,5,'#a98257')+path('M0 1L7 0 7 2 0 3Z','#ccaa75')+stroke('M2 0l1 5 M6 0l1 4','#836447',.8));
v+=pattern('denimstripe',5,5,stroke('M1 0V5','#fff',.8,'opacity=".38"'));
for(i=0;i<palette.length;i++){var c=palette[i];v+=grad('fabric'+i,[[0,c[4]],[12,c[1]],[23,c[2]],[35,c[1]],[47,c[3]],[54,c[2]],[62,c[1]],[78,c[3]],[91,c[1]],[100,c[4]]]);}
v+='<filter id="castCloth" x="-35%" y="-20%" width="170%" height="160%"><feGaussianBlur stdDeviation="2.8"/><feColorMatrix type="matrix" values="0 0 0 0 .15 0 0 0 0 .12 0 0 0 0 .09 0 0 0 .42 0"/></filter>';var sym=function(id,b){v+='<g id="'+id+'">'+b+'</g>'};var line='#352e27';
function hanger(){return stroke('M-1 8 V4 Q-1 1 2 -1 C9 -6 2 -12 -2 -8 Q-4 -6 -3 -4','#534738',2.5)+stroke('M-1 8 V4 Q-1 1 2 -1 C8 -6 2 -11 -2 -8','#d6c19a',1)+path('M-2 7Q0 5 3 8L25 21Q28 24 23 27L-24 27Q-29 25 -23 20Z','#b59468')+stroke('M-22 23L0 10 24 24','#dfbc8d',2)}
for(i=0;i<palette.length;i++){var f='url(#fabric'+i+')',c=palette[i],d='M-6 13Q-12 14 -21 18Q-24 20 -26 27L-32 49Q-28 52 -20 53L-16 45Q-16 66 -19 80Q-8 84 1 83Q10 85 17 81Q14 64 16 45L21 52Q27 52 31 48L25 23Q22 18 8 14L5 12Z';
var sh=hanger()+path(d,f)+path(d,i===0||i===3?'url(#denimstripe)':'url(#weave)')+path('M-7 13 L-5 24 0 20 4 25 9 14 5 12 0 17Z',c[2])+path('M-4 14L0 18 4 13Q1 14 -4 14',c[4])+stroke('M-7 13L-5 24 0 20 4 25 9 14 M0 20Q-2 44 1 82 M-23 22Q-18 33 -17 45 M21 22Q16 32 16 44',c[4],.85)+stroke('M-31 47Q-25 51 -20 50 M20 49Q26 50 30 46 M-16 78Q-5 82 0 80Q10 82 15 79',c[2],1.15)+path('M4 32L13 31 12 39 8 42 4 38Z',c[1])+stroke('M4 32L13 31',c[2],1.2)+path('M-18 44Q-9 57 -13 71Q-14 55 -18 44 M16 45Q8 51 8 70Q10 56 16 45',c[4],'opacity=".27"'); for(var j=28;j<77;j+=10)sh+=circle(1,j,.85,c[2]);sym('shirt'+i,sh);
d='M-7 13L-22 19Q-25 21 -26 31L-29 77L-21 79L-16 50Q-17 94 -23 121Q-12 124 -3 121Q5 125 20 120Q14 92 16 52L20 80L29 77L25 31Q25 22 20 19L7 13Z';
var co=hanger()+path(d,f)+path(d,'url(#weave)')+path('M-7 13L-14 24 -10 27 -14 29 1 50 0 21Z',c[2])+path('M7 13L13 21 10 26 14 28 0 49 0 21Z',c[3])+stroke('M-7 13L-14 24 -10 27 -14 29 0 49 0 119 M7 13L13 21 10 26 14 28 0 49 M-22 22Q-17 31 -16 50 M22 22Q16 31 16 52',c[4],.9)+path('M-16 71L-6 67 -5 71 -16 76Z M6 68L16 73 15 77 5 72Z',c[3])+stroke('M-20 117Q-10 121 -3 118 M0 120Q10 122 18 118 M-28 74L-21 76 M20 77L28 74',c[2],1.1);for(j=55;j<105;j+=15)co+=circle(2,j,1.5,c[4])+circle(1.6,j-.3,.5,c[2]);sym('coat'+i,co);
}
sym('dress',hanger()+path('M-12 15L-7 13Q0 21 7 13L12 15 16 39 9 56Q11 87 27 122Q17 128 6 125Q-5 129 -14 125Q-23 128 -29 122Q-12 84 -9 56L-16 39Z','url(#fabric2)')+path('M-9 56Q4 59 9 56L10 60Q0 62 -10 59Z','#824e38')+stroke('M-7 14Q0 25 7 14 M-12 17Q-10 29 -16 37 M12 17Q10 29 16 37 M-9 62Q-11 95 -20 120 M3 63Q1 100 6 122','#e4b08d',1.1));
var shoe=path('M1 15Q8 14 11 1L23 4 26 12Q33 14 40 18L55 21Q59 23 57 26L2 26Q-1 25 1 15Z','url(#fabric4)')+path('M10 2L20 4 21 11 13 10Z','#3c4641')+stroke('M2 24Q21 26 56 24','#d1bb99',3)+stroke('M25 11L22 14 M29 13L25 16 M33 15L29 18','#ccbfa9',1.25)+stroke('M3 17Q9 18 12 13','#b0a488',1.15);
sym('shoeArt',shoe);sym('knitArt',path('M-28 0Q-27 -4 -19 -4L21 -4Q28 -4 29 0L30 5Q21 8 -26 7Q-31 6 -28 0Z','url(#fabric1)')+stroke('M-26 2Q-15 5 25 3','#bec7ac',1.25));sym('basketArt',path('M1 1Q21 -3 67 0L64 24Q32 29 4 24Z','url(#basket)')+stroke('M1 0Q24 3 67 0','#e0bf8d',2.4)+rect(25,5,16,5,'#7f6449',2));
return '<defs>'+v+'</defs>'}
function board(x,y,w,h,vert){return rect(x,y,w,h,'#644c34')+rect(x,y,w,h-1,vert?'url(#birch)':'url(#edge)')+rect(x,y,w,h,vert?'url(#grain)':'url(#crossgrain)')+rect(x+.6,y,w-1.2,1,'#ffecc1')}
function rail(x,y,w){return rect(x,y+2,w,5,'#6a5b40',2)+rect(x,y,w,4.5,'url(#brassRod)',2)+rect(x-1,y-1,3,7,'url(#brassRod)',1)+rect(x+w-2,y-1,3,7,'url(#brassRod)',1)}
function stacks(x,y,w,c){var res='',h=8,ww=Math.min(72,w*.62);for(var i=0;i<c;i++){var dx=(i%3-1)*2, f=['#7f967f','#d6c8a5','#a87859','#566b71'][i%4],b='M'+n(x+dx)+' '+n(y-i*h)+' q-5 -1 -4 -6 q0 -3 6 -3 l'+n(ww-5)+' 0 q5 0 5 4 q1 5 -4 5Z';res+=path(b,f)+path(b,'url(#weave)')+stroke('M'+n(x+dx)+' '+n(y-i*h-3)+'q9 2 '+n(ww-4)+' 0', '#483d2c',.9,'opacity=".4"');}return res}
function clothes(x,y,w,h,c,isLong){var s='',sc=Math.min(h/(isLong?130:88),w/(isLong?45:50),1.55), k=Math.min(c,8), dx=Math.min(Math.max(8,sc*22),Math.max(0,(w-57*sc)/(Math.max(1,k-1)))),start=x+w/2-(k-1)*dx/2;
var silhouettes='';for(var i=0;i<k;i++){var p=isLong?[2,4,0,1,3,6,5,4][i]:[6,3,1,0,5,4,2,6][i];var id=isLong?(i%3===2?'dress':'coat'+p):'shirt'+p;var f=sc*(1-(i%3)*.023);s+=use(id,'translate('+n(start+i*dx)+' '+n(y+9*sc)+') scale('+n(f)+')');silhouettes+=use(id,'translate('+n(start+i*dx-5)+' '+n(y+9*sc+5)+') scale('+n(f)+')');}return '<g filter="url(#castCloth)">'+silhouettes+'</g>'+s}
function drawing(mob,counts){var inf=H.layout(counts), W=mob?540:1120,Y=mob?28:17,F=mob?327:341,HH=F-Y,Wmax=mob?490:802,CW=inf.width?Wmax*Math.min(1,.41+.59*inf.width/H.layout(H.example).width):Wmax*.51, X=(W-CW)/2,x=X+8,y=Y+11,h=HH-19,w=CW-16,s='';
s+=rect(-1600,0,1600,375,'#384e41')+rect(W,0,1600,375,'#d0d0b9')+rect(0,0,W,375,'url(#wallWash)');var panel=mob?83:107;for(var i=(mob?-1:-6);i<W/panel+(mob?1:6);i++){var px=i*panel+13;s+=rect(px,0,2,F,'#607461')+rect(px+2,0,1.4,F,'#a2ad95')+rect(px+8,22,panel-15,1.4,'#7e907a')+rect(px+8,23,1.2,F-47,'#526d59')+rect(px+9,23,1,F-48,'#8d9d83')+rect(px+panel-9,22,1,F-46,'#91a08a')+rect(px+8,F-24,panel-16,1.4,'#526d59');}
s+=rect(-1600,F-15,W+3200,14,'#6f816a')+rect(-1600,F-16,W+3200,2,'#a8b198')+rect(-1600,F-13,W+3200,2,'#556d56')+rect(-1600,F,W+3200,70,'url(#floor)');for(i=-13;i<27;i++){var vx=i*87;s+=stroke('M'+vx+' '+F+'l'+n((vx-W*.43)*.19)+' 50','#79654d',1,'opacity=".5"');}s+=rect(-1600,F,W+3200,2,'#766b50')+rect(-1600,F+29,W+3200,1,'#aa8c68');
if(!mob){s+='<g transform="translate(22 0)">'+rect(-18,73,101,139,'#34483d')+rect(-22,69,102,139,'url(#edge)')+rect(-16,75,90,127,'#e8e3cd')+rect(-9,83,76,110,'#d0d1b2');var art='';for(i=0;i<15;i++)art+=stroke('M-2 '+(147+i*3)+'C17 '+(102+i*1)+' 35 '+(133+i*2)+' 69 '+(97+i*3),'#4c6551',1.4);s+=art+'</g>';
s+=path('M1008 0H1120V330L1024 327Q1014 324 1016 317Q1032 149 1008 0Z','#677861');for(i=0;i<22;i++){var tx=1025+i*21;s+=path('M'+tx+' 0 H'+(tx+26)+' Q'+(tx+31)+' 93 '+(tx+18)+' 314 Q'+(tx+12)+' 326 '+(tx-5)+' 320Q'+(tx+11)+' 112 '+tx+' 0Z','url(#curtain)');}}
// Floor contact and the long edge cast by the top and left gables.
s+=path('M'+n(X-2)+' '+n(F-2)+'h'+n(CW+3)+'l29 10H'+n(X-8)+'Z','#493b2b','opacity=".24"')+rect(X+5,Y+5,CW+2,HH-3,'#334238',1)+rect(X,Y,CW,HH,'url(#birch)')+rect(x,y,w,h,'url(#back)')+rect(x,y,w,h,'url(#grain)')+rect(x,y,w,h,'url(#dusk)')+rect(x,y,w,.13*h,'url(#shadow)');
var weights=[inf.spans[0],inf.spans[1],Math.max(inf.spans[2],inf.spans[3],inf.spans[4])],at=x+3,si=0,usable=w-6, topY=y+Math.round(h*(mob?.18:.195)),railY=topY+18,bottom=y+h-11, sections=weights.filter(Boolean).length, hit=[];
if(!inf.pieces){s+=rail(at+8,railY,usable-16);}
weights.forEach(function(v,j){if(!v)return;var bw=(usable-(sections-1)*7)*v/inf.width, bx=at,innerX=bx+5, iw=bw-10;
s+=rect(bx+1,y,bw-1,h,'url(#grain)')+rect(bx,y,7,h,'url(#dusk)')+path('M'+n(bx)+' '+n(y)+'l7 5v'+n(h-9)+'l-7 3Z','#876b4c','opacity=".33"');
s+=board(bx,topY,bw,6,0)+rect(bx,topY+6,bw,7,'url(#shadow)');
// The upper ledge holds rolled bedding and a woven storage tub, small against the hanging lengths.
if(j===0||j===2){var ww=Math.min(1.15,(bw-16)/75,(topY-y-8)/31),xx=bx+Math.max(8,bw*.1);s+=use('basketArt','translate('+n(xx)+' '+n(topY-25*ww)+') scale('+n(ww)+')');if(bw>147)s+=use('basketArt','translate('+n(xx+72*ww)+' '+n(topY-22*ww)+') scale('+n(ww*.86)+')');}
else if(counts[2]&&counts[3]&&counts[4]){var ss=Math.min(.98,(bw-15)/85,(topY-y-5)/23);s+=group('translate('+n(bx+bw*.24)+' '+n(topY-24*ss)+') scale('+n(ss)+')',rect(0,1,80,22,'url(#canvas)',2)+rect(-1,0,82,4,'#d8c6a8',1)+rect(29,6,22,8,'#af9877',1)+rect(31,7,18,6,'#d6c8ac'));}
if(j<2){var rbottom=j===0?bottom-53:bottom-10;s+=rail(innerX,railY,iw)+clothes(innerX,railY,iw,rbottom-railY,counts[j],j===1);
 if(j===0){s+=board(bx,bottom-40,bw,6)+rect(bx,bottom-34,bw,9,'url(#shadow)');}
 hit.push([bx,railY-6,bw,bottom-railY,j]);}
else{var ks=[2,3,4].filter(function(k){return counts[k]}), top=topY+9, HStore=bottom-top;ks.forEach(function(k,idx){var bh=HStore/ks.length, b=top+bh;
 if(k===2){var layers=Math.min(3,1+Math.floor((counts[k]-1)/4)),seen=0;for(var z=0;z<layers;z++){var base=b-bh*z/layers,qn=Math.min(4,counts[k]-seen);s+=stacks(innerX+iw*.16,base-4,iw,qn)+board(bx,base-2,bw,5);seen+=qn;}}
 if(k===3){var num=Math.min(4,counts[k]),dh=Math.min(38,(bh-5)/num);for(var d=0;d<num;d++){var dy=b-(num-d)*dh;s+=rect(bx+2,dy,bw-4,dh-1,'url(#birch)')+rect(bx+2,dy,bw-4,dh-1,'url(#crossgrain)')+rect(bx+3,dy+1,bw-6,.9,'#ffe6b9')+rect(bx+bw*.5-9,dy+dh*.32,19,2.7,'#96754c',1)+rect(bx+bw*.5-10,dy+dh*.32-1,20,2,'url(#brassRod)',1);}}
 if(k===4){var pc=Math.min(3,counts[k]), sw=Math.min(.95,(iw-5)/(pc*57+12),bh*.75/27);for(var p=0;p<pc;p++){var sx=innerX+iw*.5-(pc*56*sw)/2+56*sw*p;s+=use('shoeArt','translate('+n(sx+6*sw)+' '+n(b-32*sw-3)+') scale('+n(sw*.9)+')')+use('shoeArt','translate('+n(sx)+' '+n(b-26*sw-3)+') scale('+n(sw)+')');}s+=board(bx,b-2,bw,5);}
 hit.push([bx,top,bw,bh,k]);top=b;});}
at+=bw;if(++si<sections){s+=rect(at+5,y,8,h,'#644a32','', 'opacity=".27"')+board(at,y,7,h,1);at+=7;}});
s+=board(X,Y,8,HH,1)+board(X+CW-8,Y,8,HH,1)+board(X,Y,CW,10)+board(X+2,F-12,CW-4,6)+rect(X+3,F-6,CW-6,6,'#a88b64')+rect(X+6,F-6,CW-12,2,'#8b714e');
if(!mob){s+=path('M-500 320 Q-110 314 0 324 V380H-500Z','#c7bc9b')+path('M-500 344Q-200 323 0 331V363H-500Z','#837e69')+path('M0 324Q19 312 60 319Q78 325 84 334L123 362H0Z','#c7bc9b')+path('M0 323Q32 315 59 322L112 358H0Z','#cfc7af')+path('M0 331Q37 323 54 325L92 353Q59 349 0 362Z','#837e69')+stroke('M-4 336Q31 330 56 332 M-4 341Q21 335 64 338 M-4 347Q27 337 72 343','#b1ab92',1.6);}
var vh=mob?357:371;var overlays=hit.map(function(a){return rect(a[0],a[1],a[2],a[3],'transparent',0,'class="bay-hit" data-bay="'+a[4]+'"')}).join('');
return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 '+W+' '+vh+'" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">'+s+overlays+'</svg>'}
g.HeddleArt={defs:defs,drawing:drawing};if(typeof module!=='undefined')module.exports=g.HeddleArt;
})(typeof window!=='undefined'?window:globalThis);
