'use strict';
(function(){
const by=id=>document.getElementById(id), map=by('mat'), car=by('car'), lane=by('lane'), buttons=Array.from(map.querySelectorAll('.stop')), calm=matchMedia('(prefers-reduced-motion: reduce)'), narrow=matchMedia('(max-width:760px)'), pano=matchMedia('(min-width:901px), (max-height:600px)');
let pad=0,geom,length,samples,stations,home,here=0,aim=-1,frame=0,example=true,timers=[],held=null,dragged=false,blockClick=false;
let order=[],free=[];
const meta=by('mapstate'),defaultMeta='Drag the car or tap a stop.';
function closest(x,y){let result=samples[0],best=Infinity;for(const pt of samples){const d=(pt.x-x)**2+(pt.y-y)**2;if(d<best){best=d;result=pt;}}return result.s;}
function at(s){return lane.getPointAtLength((s%length+length)%length);}
function pose(s){here=(s%length+length)%length;const p=at(here),a=at(here-.7),b=at(here+.7);car.style.left=(100*(p.x+pad)/(geom.w+2*pad))+'%';car.style.top=(100*p.y/geom.h)+'%';car.style.setProperty('--head',(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI)+'deg');}
function fit(){cancelAnimationFrame(frame);geom=FD_MAP[narrow.matches?'small':'wide'];pad=!narrow.matches&&pano.matches?175:0;lane.setAttribute('d',geom.lane);length=lane.getTotalLength();samples=[];for(let s=0;s<length;s+=1.5){const p=at(s);samples.push({s,x:p.x,y:p.y});}stations=geom.stops.map(p=>closest(p[0],p[1]));home=closest(geom.start[0],geom.start[1]);pose(aim<0?home:stations[aim]);}
function steer(s,ms){
 cancelAnimationFrame(frame);const from=here,delta=ahead(from,s,length);
 if(calm.matches||delta<.1||length-delta<1.5||document.hidden){pose(s);return;}
 const t0=performance.now();
 function drive(t){const t1=Math.min(1,(t-t0)/ms),q=t1*t1*(3-2*t1);pose(from+delta*q);if(t1<1)frame=requestAnimationFrame(drive);}
 frame=requestAnimationFrame(drive);
}
function markAim(id){aim=id;buttons.forEach((b,i)=>b.classList.toggle('aim',i===id));map.classList.toggle('night',id===4);}
function hint(msg){meta.textContent=msg;}
function stopShow(){if(!example)return;example=false;timers.forEach(clearTimeout);cancelAnimationFrame(frame);pose(home);hint(defaultMeta);}
for(const type of ['pointerdown','touchstart','keydown','wheel'])window.addEventListener(type,stopShow,{capture:true,passive:true});
function show(){if(calm.matches){example=false;return;}timers.push(setTimeout(()=>{if(!example)return;hint('Example drive: roundabout');steer(stations[0],1050);},650),setTimeout(()=>{if(!example)return;stopShow();},2900));}
function render(){
 buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(order.includes(i)));b.setAttribute('aria-label',(order.includes(i)?'Remove ':'Add ')+FD_STOPS[i]);});
 by('empty').hidden=order.length>0;by('count').textContent=String(order.length).padStart(2,'0');
 const ul=by('picks');ul.textContent='';order.forEach((id,index)=>{const li=document.createElement('li'),b=document.createElement('button'),n=document.createElement('span');b.type='button';b.setAttribute('aria-label','Remove '+FD_STOPS[id]+' from lesson list');n.textContent=String(index+1).padStart(2,'0');b.append(n,document.createTextNode(FD_STOPS[id]+' ×'));b.addEventListener('click',()=>{select(id,true);const next=by('picks').querySelector('button');(next||buttons[id]).focus();});li.append(b);ul.append(li);});
 updateNote();
}
function select(id,noDrive){
 stopShow();const adding=!order.includes(id);order=togglePlace(order,id);markAim(id);
 if(!noDrive)steer(stations[id],630);const msg=FD_STOPS[id]+(adding?' added.':' removed.');hint(msg);by('announce').textContent=msg+' '+order.length+' places in your list.';render();
}
buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
function carKey(e){
 if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(e.key)){
  stopShow();e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?4:(aim<0?(e.key==='ArrowLeft'||e.key==='ArrowUp'?4:0):(aim+(e.key==='ArrowLeft'||e.key==='ArrowUp'?4:1))%5);
  markAim(next);steer(stations[next],540);hint('Aimed at '+FD_STOPS[next]+'.');by('announce').textContent=FD_STOPS[next]+'. Enter to '+(order.includes(next)?'remove.':'add.');return;
 }
 if(e.key==='Enter'||e.key===' '){e.preventDefault();if(e.repeat)return;select(aim<0?0:aim);}
}
car.addEventListener('keydown',carKey);
function relative(e){const r=map.getBoundingClientRect();return {x:(e.clientX-r.left)*(geom.w+2*pad)/r.width-pad,y:(e.clientY-r.top)*geom.h/r.height};}
function nearestStop(p,e){
 const r=map.getBoundingClientRect();let result=-1,best=Infinity;
 stations.forEach((s,i)=>{const pt=at(s),br=buttons[i].getBoundingClientRect();if(e.clientX>=br.left&&e.clientX<=br.right&&e.clientY>=br.top&&e.clientY<=br.bottom){result=i;best=0;return;}
 const dist=Math.hypot((p.x-pt.x)*r.width/(geom.w+2*pad),(p.y-pt.y)*r.height/geom.h);if(dist<best&&dist<Math.max(34,.036*r.width)){result=i;best=dist;}});
 return result;
}
car.addEventListener('pointerdown',e=>{if(e.button!==0||held)return;stopShow();cancelAnimationFrame(frame);held={id:e.pointerId,x:e.clientX,y:e.clientY};dragged=false;try{car.setPointerCapture(e.pointerId);}catch(_){}});
car.addEventListener('pointermove',e=>{if(!held||held.id!==e.pointerId)return;if(!dragged&&Math.hypot(e.clientX-held.x,e.clientY-held.y)<5)return;dragged=true;const p=relative(e),id=nearestStop(p,e);pose(closest(p.x,p.y));markAim(id);hint(id<0?'Drop the car at a stop.':'Release: '+FD_STOPS[id]);});
car.addEventListener('pointerup',e=>{if(!held||held.id!==e.pointerId)return;const isDrag=dragged||Math.hypot(e.clientX-held.x,e.clientY-held.y)>=5;held=null;if(isDrag){blockClick=true;setTimeout(()=>blockClick=false,250);const id=nearestStop(relative(e),e);if(id>=0)select(id);else hint(defaultMeta);}});
function cancel(){if(held){held=null;dragged=false;hint(defaultMeta);}}
car.addEventListener('lostpointercapture',cancel);car.addEventListener('pointercancel',cancel);
car.addEventListener('click',()=>{if(blockClick)return;select(aim<0?0:aim);});
map.addEventListener('click',e=>{if(e.target!==map&&e.target.tagName!=='PICTURE'&&e.target.id!=='dusk')return;const id=nearestStop(relative(e),e);if(id>=0)select(id);});
const days=by('days');FD_DAYS.forEach(d=>{const b=document.createElement('button');b.type='button';b.textContent=d;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{free=free.includes(d)?free.filter(x=>x!==d):free.concat(d);b.setAttribute('aria-pressed',String(free.includes(d)));updateNote();});days.appendChild(b);});
function updateNote(){const h=by('hours'),bad=h.validity.badInput||h.value!==''&&validHours(h.value)==='';h.setCustomValidity(bad?'Enter a number from 0 to 99999, or leave hours blank.':'');h.setAttribute('aria-invalid',String(bad));by('hour-error').hidden=!bad;
const message=firstDriveNote({order,days:free,stage:by('stage').value,gear:by('gear').value,hours:h.value,suburb:by('suburb').value},FD_STOPS,FD_DAYS);by('message').textContent=message;const links=draftLinks(message);by('email').href=links.email;by('sms').href=links.sms;by('feedback').textContent='Drafts open without a recipient.';}
by('form').addEventListener('input',updateNote);by('form').addEventListener('change',updateNote);
by('make').addEventListener('click',()=>{stopShow();by('desk').hidden=false;by('make').setAttribute('aria-expanded','true');by('notehead').focus({preventScroll:true});by('desk').scrollIntoView({behavior:'auto',block:'start'});});
by('back').addEventListener('click',()=>{by('desk').hidden=true;by('make').setAttribute('aria-expanded','false');car.focus({preventScroll:true});map.scrollIntoView({behavior:'auto',block:'center'});});
function noteValid(){return by('form').reportValidity();}
for(const id of ['email','sms'])by(id).addEventListener('click',e=>{if(!noteValid())e.preventDefault();});
by('copy').addEventListener('click',async()=>{if(!noteValid())return;const text=by('message').textContent;
 let ok=false;try{if(navigator.clipboard){await navigator.clipboard.writeText(text);ok=true;}}catch(_){}
 if(!ok){const area=document.createElement('textarea');area.setAttribute('aria-label','Copy note');area.style.cssText='position:fixed;left:0;top:0;opacity:0';area.value=text;document.body.append(area);area.select();try{ok=document.execCommand('copy');}catch(_){}area.remove();by('copy').focus();}
 if(!ok){const range=document.createRange();range.selectNodeContents(by('message'));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);}
 by('feedback').textContent=ok?'Note copied. Nothing was sent.':'Draft selected. Use your device’s Copy command.';});
fit();render();show();
const onRange=()=>{stopShow();fit();};if(narrow.addEventListener)narrow.addEventListener('change',onRange);else narrow.addListener(onRange);if(pano.addEventListener)pano.addEventListener('change',onRange);else pano.addListener(onRange);
const onCalm=()=>{if(calm.matches){stopShow();cancelAnimationFrame(frame);pose(aim<0?home:stations[aim]);}};
if(calm.addEventListener)calm.addEventListener('change',onCalm);else calm.addListener(onCalm);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopShow();cancelAnimationFrame(frame);pose(aim<0?home:stations[aim]);}});
})();
