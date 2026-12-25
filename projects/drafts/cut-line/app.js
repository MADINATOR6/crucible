(function(){
'use strict';
const $=id=>document.getElementById(id),model=window.CutStudy,calm=window.matchMedia('(prefers-reduced-motion: reduce)');
const slider=$('slider'),portrait=$('portrait');
let length=model.sample,timers=[],stopped=false,held=null,fall=null,shear=null;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const selectedWords=m=>m.end+' (about '+m.left+' cm on the illustration)';
function hem(y,rev){
 const points=[];for(let x=0;x<=600;x+=4){const curve=4.4-Math.pow((x-282)/95,2)*1.9;
 const fibres=.82*Math.sin(x*3.41)+.87*Math.sin(x*1.21)+1.12*Math.sin(x*.47);
 points.push(x+' '+(y+curve+fibres).toFixed(1))}return (rev?points.reverse():points).join(' L');
}
function resetFall(){if(fall){fall.onfinish=null;fall.cancel();fall=null}
 $('offEdge').setAttribute('d','M0 0h0z');if(shear){shear.cancel();shear=null}}
function offcut(oldY,newY){
 resetFall();if(calm.matches||newY>=oldY||!$('falling').animate)return;
 $('offEdge').setAttribute('d','M'+hem(newY,false)+' L'+hem(oldY,true)+'Z');
 const el=$('falling');el.style.transformOrigin='280px '+newY+'px';
 fall=el.animate([{transform:'translate(0,0) rotate(0deg)',opacity:1},{transform:'translate(4px,22px) rotate(1deg)',opacity:.84,offset:.45},{transform:'translate(13px,94px) rotate(4deg)',opacity:0}],{duration:620,easing:'cubic-bezier(.45,.08,.73,.85)'});
 fall.onfinish=()=>{$('offEdge').setAttribute('d','M0 0h0z');fall=null};
 const upper=$('shearTop');upper.style.transformOrigin='0px 0px';
 shear=upper.animate([{transform:'rotate(0)'},{transform:'rotate(3deg)',offset:.45},{transform:'rotate(0)'}],{duration:190});
}
function paint(next,user,animate){
 const before=model.measure(length),m=model.measure(next);if(animate)offcut(before.y,m.y);else resetFall();length=m.left;
 $('edge').setAttribute('d','M0 0H600L'+hem(m.y,true)+'Z');
 for(const id of ['snips','tool'])$(id).setAttribute('transform','translate(408 '+m.y+')');$('snips').setAttribute('opacity',m.removed?'.82':'0');
 if(user){$('stateLabel').textContent='Your preview';$('wanted').value=selectedWords(m)}
 $('left').textContent=m.left;$('removed').textContent=m.removed+' cm off';$('landmark').textContent=m.end;
 $('shorter').disabled=m.left===model.min;$('longer').disabled=m.left===model.max;
 slider.setAttribute('aria-valuenow',m.left);slider.setAttribute('aria-valuetext',m.left+' centimetres left, '+m.removed+' centimetres removed; '+m.end.toLowerCase());
 $('useCut').textContent='Use this illustration: '+m.end.toLowerCase()+', '+m.left+' cm';
}
function stop(){if(stopped)return;stopped=true;for(const t of timers)clearTimeout(t);timers=[];resetFall();
 for(const type of ['pointerdown','keydown','wheel','touchstart','scroll'])window.removeEventListener(type,stop,true)}
for(const type of ['pointerdown','keydown','wheel','touchstart','scroll'])window.addEventListener(type,stop,{capture:true,passive:true});
if(calm.addEventListener)calm.addEventListener('change',()=>{if(calm.matches){stop();resetFall()}});
else if(calm.addListener)calm.addListener(()=>{if(calm.matches){stop();resetFall()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
paint(length,false,false);
if(!calm.matches)for(const [ms,val] of [[810,44],[945,42],[1085,40],[1225,38],[1390,37]])timers.push(setTimeout(()=>{if(!stopped&&!document.hidden)paint(val,false,true)},ms));
function handY(e){const m=portrait.getScreenCTM();if(!m)return null;
 const p=portrait.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(m.inverse()).y}
slider.addEventListener('pointerdown',e=>{
 if(e.button!==0||held!==null)return;const y=handY(e);if(y===null)return;stop();const now=model.measure(length);
 held={id:e.pointerId,offset:Math.abs(y-now.y)<20?now.y-y:0};try{slider.setPointerCapture(e.pointerId)}catch(_){}
 paint((y+held.offset-54)/10,true,true)});
slider.addEventListener('pointermove',e=>{if(!held||e.pointerId!==held.id)return;const y=handY(e);if(y===null)return;
 const next=clamp(Math.round((y+held.offset-54)/10),model.min,model.max);if(next!==length)paint(next,true,true)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])slider.addEventListener(type,e=>{if(held&&e.pointerId===held.id)held=null});
slider.addEventListener('keydown',e=>{const next={ArrowUp:length-1,ArrowDown:length+1,ArrowLeft:length-1,ArrowRight:length+1,Home:model.min,End:model.max,PageUp:length-5,PageDown:length+5}[e.key];if(next===undefined)return;e.preventDefault();stop();paint(next,true,true)});
$('shorter').addEventListener('click',()=>{stop();paint(length-1,true,true)});$('longer').addEventListener('click',()=>{stop();paint(length+1,true,true)});
const answers=()=>Object.fromEntries(model.fields.map(([k])=>[k,$(k).value]));
function preview(){$('status').textContent='';const text=model.message(answers());$('message').value=text;const encoded=encodeURIComponent(text);
 $('email').href='mailto:?subject='+encodeURIComponent('Haircut consultation')+'&body='+encoded;$('sms').href='sms:?body='+encoded}
const questions=$('questions');questions.addEventListener('submit',e=>e.preventDefault());questions.addEventListener('input',preview);questions.addEventListener('change',preview);
$('useCut').addEventListener('click',()=>{stop();$('wanted').value=selectedWords(model.measure(length));preview();$('wanted').focus()});
function setPage(note,focus){$('cut').hidden=note;$('note').hidden=!note;document.title=note?'Your salon note · Nape & Notch':'Where it falls · Nape & Notch';
 if(note){stop();preview()}window.scrollTo(0,0);if(focus)(note?$('noteTitle'):$('openNote')).focus()}
$('openNote').addEventListener('click',()=>{location.hash='note';setPage(true,true)});$('back').addEventListener('click',()=>{location.hash='cut';setPage(false,true)});
window.addEventListener('hashchange',()=>setPage(location.hash==='#note',true));if(location.hash==='#note')setPage(true,false);
$('copy').addEventListener('click',async()=>{const box=$('message');let done=false;
 try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(box.value);done=true}}catch(_){}
 if(!done){box.focus();box.select();try{done=document.execCommand('copy')}catch(_){}}
 $('status').textContent=done?'Note copied.':'The note is selected. Copy it from your browser.'});
})();
