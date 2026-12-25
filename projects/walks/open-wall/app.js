(function(){
'use strict';
const $=id=>document.getElementById(id),view=$('stage'),still=$('still'),ids=['living','kitchen','dining'],titles={living:'Living',kitchen:'Kitchen',dining:'Dining'};
let room='living',t=1,player=null,loading=false,webgl=false,uiRaf=0,renderToken=0,drag=null,blockClick=false,loadFail=false;
const idNum=k=>String(ids.indexOf(k)+1).padStart(2,'0'),src=(k,s)=>'views/'+k+'-'+(s?'open':'closed')+'.webp';
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
let other=document.createElement('img');other.alt='';other.className='still';other.setAttribute('aria-hidden','true');Object.assign(other.style,{position:'absolute',top:'0',left:'0',opacity:'0',pointerEvents:'none'});view.insertBefore(other,$('surface'));
function pictures(){
 let key=room+'!'+t;if(!player){if(t===0||t===1){still.setAttribute('src',src(room,t));other.style.opacity='0';}else {still.setAttribute('src',src(room,0));other.setAttribute('src',src(room,1));other.style.opacity=String(t);}}
 still.alt='Eye-level 3D model from the '+titles[room].toLowerCase()+', showing the '+(t>=.5?'opened':'existing')+' kitchen wall.';
}
function showState(){
 let open=t>=.5;$('stateName').textContent=t===1?'Opened':t===0?'Existing':Math.round(t*100)+'% open';$('actionText').textContent=open?'Pull wall back':'Push wall away';
 $('wallChange').setAttribute('aria-label',open?'Pull wall back to the existing position':'Push wall away to open the kitchen');$('miniWall').setAttribute('d','M3 11h'+(4+24*(1-t))+' M'+(41-5*(1-t))+' 11H49');
 $('railwall').setAttribute('d','M25 123H'+(25+(300+2140*(1-t))*.02692)+' M'+(25+(3980-720*(1-t))*.02692)+' 123H138');$('planWall').setAttribute('d','M0 3500H'+(300+2140*(1-t))+' M'+(3980-720*(1-t))+' 3500H4190');pictures();if(player)player.set(t);
}
function dotAt(here){for(const dot of [$('railpoint'),$('railring')]){dot.setAttribute('cx',25+here[0]*.02692);dot.setAttribute('cy',29+here[1]*.02681);}$('you').setAttribute('cx',here[0]);$('you').setAttribute('cy',here[1]);}
function choose(k,jump){
 if(!ids.includes(k))return;room=k;dotAt(window.WALL_PLAN.rooms[k].eye);$('railname').textContent=titles[k];$('railindex').textContent=(ids.indexOf(k)+1)+' of 3';$('roomName').textContent=titles[k];$('platenum').textContent=idNum(k);
 document.querySelectorAll('[data-room]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===k)));pictures();
 if(jump&&player)player.jump(k);
}
function setT(v){t=Math.min(1,Math.max(0,v));showState();}
function settle(target,animate=true){
 if(uiRaf)cancelAnimationFrame(uiRaf);uiRaf=0;const a=t;
 if(reduce.matches||!animate){setT(target);return;}
 const start=performance.now(),time=player?410:300;
 function step(now){let f=Math.min(1,(now-start)/time);setT(a+(target-a)*(f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2));if(f<1)uiRaf=requestAnimationFrame(step);else{uiRaf=0;setT(target);}}
 uiRaf=requestAnimationFrame(step);
}
const handle=$('wallChange');handle.addEventListener('pointerdown',e=>{if(uiRaf)cancelAnimationFrame(uiRaf);drag={x:e.clientX,value:t,moved:false,id:e.pointerId};handle.setPointerCapture(e.pointerId);});
handle.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(drag.moved){let w=Math.max(100,handle.clientWidth*.62);setT(drag.value+dx/w);}});
handle.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;let moved=drag.moved;drag=null;if(moved){blockClick=true;settle(t>=.5?1:0);setTimeout(()=>blockClick=false,100);}});
handle.addEventListener('pointercancel',()=>{drag=null;settle(t>=.5?1:0);});handle.addEventListener('click',()=>{if(!blockClick)settle(t>=.5?0:1);});
document.querySelectorAll('[data-room]').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.room,true)));
let intro=true;if(!reduce.matches)document.documentElement.classList.add('nudge');
function endIntro(){if(!intro)return;intro=false;document.documentElement.classList.remove('nudge');}
['pointerdown','touchstart','keydown','click'].forEach(k=>document.addEventListener(k,endIntro,{capture:true,passive:true}));
if(reduce.addEventListener)reduce.addEventListener('change',endIntro);else if(reduce.addListener)reduce.addListener(endIntro);
function hint(s){$('hint').textContent=s;}
function unavailable(failed){
 webgl=false;player=null;view.classList.remove('ready','live');$('start').hidden=true;hint(failed?'Live 3D could not start. Choose a room and compare the matching still views.':'Live 3D isn’t available here. Choose a room and compare the matching still views.');pictures();
}
let canvas=document.createElement('canvas'),gl=null;
try{gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});webgl=!!(gl&&typeof gl.getParameter==='function'&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=1024);}catch(e){webgl=false;}
if(webgl){view.classList.add('ready');$('start').hidden=false;hint('Enter the walk, or choose a room to compare it from the same spot.');}else unavailable(false);
function script(file){return new Promise((yes,no)=>{const s=document.createElement('script');s.src=file;s.onload=yes;s.onerror=no;document.head.appendChild(s);});}
async function start(e){
 if(!webgl||player||loading||loadFail)return;loading=true;hint('Opening the live room. The still view stays in place.');
 try{
  await script('three.min.js');await script('drawing.js');await script('navigation.js');await script('model.js');await script('play.js');
  $('surface').appendChild(canvas);player=window.openWallPlayer(canvas,gl,window.DRAWING,(k,where)=>{if(k){if(k!==room)choose(k,false);if(where)dotAt(where);}else unavailable(true);});player.jump(room);player.set(t);
  $('start').hidden=true;view.classList.add('live');hint('Drag to look. Tap the floor to walk. Use WASD or arrow keys while the view is focused.');view.focus({preventScroll:true});

 }catch(err){loadFail=true;unavailable(true);}finally{loading=false;}
}
let firstGesture=null,boot=null,skipNextClick=false;
$('start').addEventListener('click',()=>start());
view.addEventListener('pointerdown',e=>{
 if(!webgl||player||e.target.closest('button'))return;
 firstGesture={id:e.pointerId,x:e.clientX,y:e.clientY};view.setPointerCapture(e.pointerId);boot=start();
});
view.addEventListener('pointerup',e=>{
 if(!firstGesture||e.pointerId!==firstGesture.id)return;
 const dx=e.clientX-firstGesture.x,dy=e.clientY-firstGesture.y;firstGesture=null;skipNextClick=true;
 Promise.resolve(boot).then(()=>{if(!player||$('walk').hidden)return;if(Math.hypot(dx,dy)>5)player.lookBy(dx,dy);else player.tap(e.clientX,e.clientY);});setTimeout(()=>skipNextClick=false,150);
});
view.addEventListener('pointercancel',()=>{firstGesture=null;});
view.addEventListener('click',e=>{if(!skipNextClick&&!e.target.closest('button')&&!player)start();});
view.addEventListener('keydown',e=>{if(!player&&(e.key==='Enter'||e.key===' ')){e.preventDefault();start();}});
const labels=[['age','House age'],['wall','Wall'],['above','Above the wall'],['kitchen','Kitchen'],['photos','Photos']];
function makeNote(){let a=['Renovation enquiry'],missing=[];for(const [id,l] of labels){const v=$(id).value.trim();if(v)a.push(l+': '+v);else missing.push(l.toLowerCase());}if(missing.length)a.push('Not said yet: '+missing.join(', ')+'.');return a.join('\n');}
function displayRoute(focus){
 const route=location.hash==='#brief'?'brief':location.hash==='#note'?'note':'walk';for(const id of ['walk','brief','note'])$(id).hidden=route!==id;
 if(player&&route!=='walk')player.stop();else if(player)player.redraw();
 if(route==='note'){const body=makeNote();$('summary').textContent=body;$('mail').href='mailto:?subject='+encodeURIComponent('Renovation enquiry')+'&body='+encodeURIComponent(body);$('sms').href='sms:?body='+encodeURIComponent(body);$('copyMsg').textContent='No recipient is filled in. Nothing sends automatically.';}
 if(focus){window.scrollTo(0,0);if(route!=='walk')$(route==='brief'?'bh':'nh').focus({preventScroll:true});}
}
$('questions').addEventListener('submit',e=>{e.preventDefault();location.hash='note';});window.addEventListener('hashchange',()=>displayRoute(true));
$('copy').addEventListener('click',async()=>{const body=makeNote();let ok=false;try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(body);ok=true;}}catch(e){}
 if(!ok){const b=document.createElement('textarea');b.value=body;Object.assign(b.style,{position:'fixed',left:'0',top:'0',opacity:'0'});document.body.appendChild(b);b.focus();b.select();try{ok=document.execCommand('copy');}catch(e){}b.remove();$('copy').focus();}
 if(!ok){const range=document.createRange();range.selectNodeContents($('summary'));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);}$('copyMsg').textContent=ok?'Copied. Nothing has been sent.':'The note is selected. Use your device’s Copy command. Nothing has been sent.';
});
displayRoute(false);
})();
