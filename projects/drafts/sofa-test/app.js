(function(){
'use strict';
const D=window.FitData,M=window.FitModel,A=window.FitArt,$=id=>document.getElementById(id),plan=$('plan');
let p={...D.sample},kept=[],frozen=-1,example=true,openView=null,opener=null,showFrame=0,showTimer=0,showDone=false,drag=null,serial=0;
const liveKept=()=>kept.filter(k=>k.id!==frozen), evalAt=()=>M.inspect(p,liveKept()),titleCase=k=>D.pieces[k].name;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function adjustView(){let x=-334,y=-136,r=686,b=530;const z=M.rect(p);for(const a of [z.x,z.x+z.w])for(const c of [z.y,z.y+z.h]){const [px,py]=A.pr(a,c);x=Math.min(x,px-15);r=Math.max(r,px+15);y=Math.min(y,py-92);b=Math.max(b,py+15);}plan.setAttribute('viewBox',[x,y,r-x,b-y].join(' '));}
function paint(){
if(!drag)adjustView();
const t=evalAt(),nm=titleCase(p.kind),width=M.rect(p).w,axisGap=100-width;
$('activeArt').innerHTML=A.furniture(p);$('keptArt').innerHTML=liveKept().filter(k=>k.placed).map(k=>A.furniture(k,true)).join('');
$('resultEyebrow').textContent=example?'EXAMPLE FIT':'YOUR FIT CHECK';$('fitResult').textContent=t.label;$('clearance').textContent=t.gap<0?Math.abs(t.gap)+' cm too wide for the door':t.gap+' cm spare at the 100 cm door';
const ratio=Math.min(1,width/100);$('gauge').style.width=ratio*100+'%';$('gauge').style.left=(1-ratio)*50+'%';$('gauge').style.background=axisGap<0?'#964921':'';
$('pieceName').textContent=nm;$('spec').textContent=p.l+' × '+p.d+' cm';$('count').textContent=String(kept.length);$('keep').textContent=frozen!==-1?'Result kept':'Keep result +';
$('prompt').textContent=(example?'Example · ':'')+'Drag the blue '+nm.toLowerCase()+' or tap the floor';
$('editLabel').textContent=frozen!==-1?'Add another':'Edit';
}
function stopShow(){if(showDone)return;showDone=true;clearTimeout(showTimer);cancelAnimationFrame(showFrame);}
['pointerdown','keydown','wheel','touchstart'].forEach(e=>window.addEventListener(e,stopShow,{capture:true,passive:true}));
function demo(){if(motion.matches||showDone||document.hidden)return;const start=performance.now(),from=435,to=D.sample.y;
function step(time){if(showDone||motion.matches||document.hidden)return;const t=Math.min(1,(time-start)/1100),ease=t*t*(3-2*t);p.y=Math.round(from+(to-from)*ease);paint();if(t<1)showFrame=requestAnimationFrame(step);else showDone=true;}showFrame=requestAnimationFrame(step);}
if(!motion.matches)showTimer=setTimeout(demo,650);
if(motion.addListener)motion.addListener(function(){if(motion.matches){stopShow();if(example){p={...D.sample};paint();}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopShow()});
function change(action){stopShow();example=false;action();if(frozen!==-1){const t=evalAt();kept=kept.map(k=>k.id===frozen?{...p,id:frozen,placed:t.ok,label:t.label,gap:t.gap}:k);}paint();}
function snap(n,a,b){return Math.min(b,Math.max(a,Math.round(n)));}
function coord(e){let pt=plan.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const matrix=plan.getScreenCTM();if(!matrix)return null;const m=pt.matrixTransform(matrix.inverse());return A.inv(m.x,m.y);}
function moveTo(x,y){change(()=>{p.x=snap(x,0,D.w);p.y=snap(y,0,D.h+65);});}
function turn(){change(()=>p.rot=!p.rot);}
plan.addEventListener('pointerdown',e=>{
if(e.button!==0||drag)return;const xy=coord(e);if(!xy)return;stopShow();const onPiece=e.target.closest('#activeArt')!==null;
drag={id:e.pointerId,px:e.clientX,py:e.clientY,onPiece,moved:false,dx:onPiece?p.x-xy.x:0,dy:onPiece?p.y-xy.y:0};
try{plan.setPointerCapture(e.pointerId);}catch(ignore){}
});
plan.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;if(Math.hypot(e.clientX-drag.px,e.clientY-drag.py)>5)drag.moved=true;
if(drag.moved&&drag.onPiece){let xy=coord(e);if(xy)moveTo(xy.x+drag.dx,xy.y+drag.dy);}});
plan.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;
if(!drag.moved&&!drag.onPiece){const xy=coord(e);if(xy)moveTo(xy.x,xy.y);}drag=null;adjustView();});
['pointercancel','lostpointercapture'].forEach(ev=>plan.addEventListener(ev,()=>{drag=null;adjustView()}));
plan.addEventListener('keydown',e=>{
let moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
if(moves[e.key]){e.preventDefault();const [a,b]=moves[e.key],n=e.shiftKey?1:10;moveTo(p.x+a*n,p.y+b*n);}
if(e.key.toLowerCase()==='r'){e.preventDefault();turn();}
});
function through(){change(()=>{
const door=M.entry(p,liveKept());p={...door.piece};
if(door.result.gap<0){p.x=140;p.y=D.h-Math.max(p.l,p.d)/2-8;}
});}
$('through').onclick=through;$('rotate').onclick=turn;
$('keep').onclick=()=>{if(frozen!==-1){show('note');return;}stopShow();example=false;const t=evalAt();const id=++serial;
kept.push({...p,id,placed:t.ok,label:t.label,gap:t.gap});frozen=id;paint();};
function show(name){stopShow();opener=document.activeElement;$('veil').hidden=false;openView=name;document.body.style.overflow='hidden';
for(const v of ['note','limits','edit'])$(v+'View').hidden=v!==name;
$('sheetTitle').textContent={note:'Viewing note.',limits:'What fits?',edit:'Size your piece.'}[name];
if(name==='note')noteView();if(name==='edit'){$('kind').value=p.kind;$('length').value=p.l;$('depth').value=p.d;$('fieldError').textContent='';}
$('sheet').scrollTop=0;$('back').focus();}
function close(){if(!openView)return;$('veil').hidden=true;document.body.style.overflow='';openView=null;if(opener&&opener.focus)opener.focus();}
$('back').onclick=close;$('veil').addEventListener('click',e=>{if(e.target===$('veil'))close()});
document.addEventListener('keydown',e=>{if(!openView)return;if(e.key==='Escape'){e.preventDefault();close();return;}if(e.key==='Tab'){
const list=Array.from($('sheet').querySelectorAll('a[href],button,input,select')).filter(el=>el.offsetHeight);
if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list[list.length-1].focus();}
else if(!e.shiftKey&&document.activeElement===list[list.length-1]){e.preventDefault();list[0].focus();}}});
$('limitsBtn').onclick=()=>show('limits');$('pieceBtn').onclick=()=>show('edit');$('noteBtn').onclick=()=>show('note');
$('kind').onchange=()=>{let v=D.pieces[$('kind').value];$('length').value=v.l;$('depth').value=v.d;};
$('pieceForm').onsubmit=e=>{e.preventDefault();const l=Number($('length').value),d=Number($('depth').value);
if(!M.num(l)||!M.num(d)){$('fieldError').textContent='Use whole centimetres from 25 to 400.';return;}
frozen=-1;change(()=>{p={kind:$('kind').value,l,d,x:140,y:286,rot:d<=l};});through();close();};
function fields(){const f={};for(const id of ['who','when','ask','visit'])f[id]=$(id).value;return f;}
function draft(){const txt=M.note(kept,fields());$('draft').textContent=txt;
$('mail').setAttribute('href','mailto:?subject='+encodeURIComponent('Viewing note: '+D.home)+'&body='+encodeURIComponent(txt));$('sms').setAttribute('href','sms:?body='+encodeURIComponent(txt));return txt;}
function noteView(){$('results').textContent='';$('message').textContent='';
if(!kept.length){const em=document.createElement('p');em.textContent='No pieces kept yet.';$('results').appendChild(em);}
for(const k of kept){
const row=document.createElement('div'),info=document.createElement('div'),b=document.createElement('b'),d=document.createElement('span'),btn=document.createElement('button');
row.className='resRow';b.textContent=titleCase(k.kind)+' · '+k.l+' × '+k.d+' cm';d.textContent=k.label;btn.textContent='Remove';btn.setAttribute('aria-label','Remove '+titleCase(k.kind)+' '+k.l+' by '+k.d);
btn.onclick=()=>{kept=kept.filter(o=>o.id!==k.id);if(frozen===k.id)frozen=-1;paint();noteView();};info.append(b,d);row.append(info,btn);$('results').appendChild(row);
}draft();}
for(const id of ['who','when','ask','visit'])$(id).addEventListener('input',draft);
$('copy').onclick=async()=>{const txt=draft();let ok=false;
try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(txt);ok=true;}}catch(ignore){}
if(!ok){const selection=window.getSelection(),range=document.createRange();range.selectNodeContents($('draft'));selection.removeAllRanges();selection.addRange(range);try{ok=document.execCommand('copy');}catch(ignore){}}
$('message').textContent=ok?'Copied. Paste the note wherever you like.':'Select the draft above and copy it.';};
paint();
})();
