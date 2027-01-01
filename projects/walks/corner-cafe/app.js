(function(){
'use strict';
const p=window.CAFE_PLAN,$=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q)),models=p.modes.map((v,i)=>CafeModel.build(p,i));
let mode=0,zone=0,live=null,running=true,stopped=false,didBoot=false,state='still',reviewing=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),svgns='http://www.w3.org/2000/svg';
const modeBtns=all('[data-mode]'),zoneBtns=all('[data-zone]'),fields=['area','seats','service','date','existing','photos'],labels=['Shop size','Seats wanted','Service','Target date','Existing fit-out','Site photos'];
function draw(tag,attrs){const el=document.createElementNS(svgns,tag);Object.keys(attrs).forEach(k=>el.setAttribute(k,attrs[k]));$('#marks').appendChild(el);return el}
function dot(x,z){const el=$('#you');el.setAttribute('cx',x);el.setAttribute('cy',z)}
function anim(el,attribute,a,b){if(a===b||reduced.matches)return;const t=document.createElementNS(svgns,'animate');t.setAttribute('attributeName',attribute);t.setAttribute('from',a);t.setAttribute('to',b);t.setAttribute('dur','.24s');t.setAttribute('begin','indefinite');el.appendChild(t);if(t.beginElement)t.beginElement()}
function marks(prev){const m=p.modes[mode],g=models[mode],c=p.counter;$('#marks').textContent='';
draw('path',{d:'M0 -2580H10000V-35H0Z',fill:'#e1d5b9'});draw('path',{d:'M0 -2450H10000',stroke:'#847e6c','stroke-width':45});
const bar=draw('rect',{x:m.x,y:c.front,width:c.width,height:c.depth,rx:70,fill:'#b73829'});if(prev)anim(bar,'x',prev.x,m.x);draw('rect',{x:7820,y:p.pass[0],width:360,height:p.pass[1]-p.pass[0],fill:'#5c6960'});
draw('path',{d:'M'+m.route.map(pt=>pt.join(' ')).join('L'),fill:'none',stroke:'#444a3c','stroke-width':115,'stroke-dasharray':'210 130'});
p.tables.concat(m.extra?[p.extraTable]:[]).concat(p.footpathTables).forEach(t=>draw('circle',{cx:t[0],cy:t[1],r:p.tableDiameter/2,fill:'#d4ad76',stroke:'#514b39','stroke-width':60}));
g.seats.forEach(s=>draw('rect',{x:s.x-185,y:s.z-165,width:370,height:330,rx:70,fill:'#666851'}));
g.queue.forEach((pt,i)=>{const el=draw('circle',{cx:pt[0],cy:pt[1],r:150,fill:'#a9521d'});if(prev){anim(el,'cx',prev.queue[i][0],pt[0]);anim(el,'cy',prev.queue[i][1],pt[1])}});dot(...g.zones[zone].point)}
function showMode(n,src){const prev=p.modes[mode];mode=n;$('#rail').value=n;const m=p.modes[n],g=models[n];modeBtns.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
$('#seatVal').textContent=g.seats.filter(s=>!s.outside).length+' + '+g.seats.filter(s=>s.outside).length;
$('#routeVal').textContent=(g.travel/1000).toFixed(1)+' m';$('#refMode').textContent=m.label.toLowerCase().replace(' ','-');marks(prev);plate();if(live)live.layout(g);if(src==='user')stopped=true}
function plate(){const g=models[mode],z=g.zones[zone];$('#plate').src='pictures/view-'+mode+'-'+zone+'.webp';$('#plate').alt='Rendered '+z.name.toLowerCase()+' view of the '+p.modes[mode].label.toLowerCase()+' counter layout in the example café.'}
function showZone(n){zone=n;const z=models[mode].zones[n];zoneBtns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));$('#roomNum').textContent=String(n+1).padStart(2,'0')+' / '+String(p.zones.length).padStart(2,'0');$('#roomName').textContent=z.name;dot(...z.point);plate();if(live)live.jump(z)}
$('#rail').oninput=e=>showMode(Number(e.target.value),'user');
function stopShow(){if(!stopped){if(live&&live.finishMotion)live.finishMotion();all('#marks animate').forEach(el=>el.remove())}stopped=true}
['pointerdown','touchstart','click','keydown','wheel'].forEach(t=>document.addEventListener(t,stopShow,{capture:true,passive:true}));if(reduced.addListener)reduced.addListener(function(e){if(e.matches)stopShow()});
modeBtns.forEach((b,i)=>b.addEventListener('click',()=>showMode(i,'user')));zoneBtns.forEach((b,i)=>b.addEventListener('click',()=>showZone(i)));
function hint(t){$('#viewHint').textContent=t}
function fallback(){state='still';if(live&&live.pause)live.pause(true);live=null;$('#canvasHost').textContent='';$('#plate').style.visibility='visible';hint('Still views · live 3D unavailable')}
function scripts(url){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=url;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function boot(){
 if(didBoot)return;didBoot=true;
 try{const c=document.createElement('canvas'),gl=c.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});if(!gl){fallback();return}
 await scripts('three.min.js');await scripts('geometry.js');await scripts('walk.js');live=window.createCafeWalk(c,gl,p,models[mode],models[mode].zones[zone],dot,fallback);state='live';$('#plate').style.visibility='hidden';hint('Tap the floor to walk · drag to look');if(!running)live.pause(true)
 }catch(_){fallback()}}
function openBrief(){stopShow();running=false;$('#work').hidden=true;$('#brief').hidden=false;reviewing=false;$('#fields').hidden=false;$('#review').hidden=true;$('#noteTitle').textContent='Your own corner.';$('#noteIntro').textContent='Use your shop, not the example. Leave anything you don’t know blank.';$('#back').focus();if(live)live.pause(true);window.scrollTo(0,0)}
function leaveBrief(){if(reviewing){reviewing=false;$('#fields').hidden=false;$('#review').hidden=true;$('#noteTitle').textContent='Your own corner.';$('#noteIntro').textContent='Edit your details before sharing.';$('#area').focus();return}
 running=true;$('#brief').hidden=true;$('#work').hidden=false;$('#openBrief').focus();if(live)live.pause(false);window.scrollTo(0,0)}
$('#openBrief').onclick=openBrief;$('#back').onclick=leaveBrief;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#brief').hidden){e.preventDefault();leaveBrief()}});
$('#fields').onsubmit=e=>{e.preventDefault();reviewing=true;const lines=['Hi, I’d like to discuss a café fit-out.'],unknown=[];fields.forEach((id,i)=>{const val=$('#'+id).value.trim().replace(/[\r\n]+/g,' ');if(val)lines.push(labels[i]+': '+val);else unknown.push(labels[i].toLowerCase())});if($('#reference').checked)lines.push('Layout reference only: the '+p.modes[mode].label.toLowerCase()+' counter in the example.');if(unknown.length)lines.push('Not said yet: '+unknown.join(', ')+'.');
const msg=lines.join('\n');$('#draft').value=msg;$('#email').href='mailto:?subject=Caf%C3%A9%20fit-out%20enquiry&body='+encodeURIComponent(msg);$('#sms').href='sms:?body='+encodeURIComponent(msg);
$('#fields').hidden=true;$('#review').hidden=false;$('#copyState').textContent='';$('#noteTitle').textContent='Ready to share.';$('#noteIntro').textContent='Read the note, then choose how to share it yourself.';$('#draft').focus();window.scrollTo(0,0)};
$('#copy').onclick=async()=>{const text=$('#draft').value;let ok=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(text);ok=true}}catch(_){}if(!ok){$('#draft').focus();$('#draft').select();try{ok=document.execCommand('copy')}catch(_){}}$('#copyState').textContent=ok?'Copied. Nothing was sent.':'Text selected. Use your device’s Copy command.'};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopShow();if(live)live.pause(document.hidden||!running)});
showMode(0,'start');showZone(0);boot();if(!reduced.matches){setTimeout(()=>{if(!stopped&&running&&!document.hidden)showMode(1,'example')},1150);setTimeout(()=>{if(!stopped&&running&&!document.hidden)showMode(0,'example')},2850)}
window.cafeStudy={get mode(){return mode},get zone(){return zone},get state(){return state},get stats(){return live&&live.stats?live.stats():null}};
})();
