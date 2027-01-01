'use strict';
(function(){
const D=window.STUDIO,P=D.plan,$=id=>document.getElementById(id),RS=P.rooms;
const MS=P.setups;
let room='reformer',mode='reformer',chosen=null,live=false,engine=null,loading=false,opener=null,overlay=null,ctx=null,canWalk=false,showEnded=false,timers=[],days=new Set();
const walk=$('walk'),picture=$('picture'),surface=$('surface'),stage=$('stage'),hint=$('hint'),form=$('formveil'),dir=$('roomveil'),cls=$('class'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
function src(r){return 'art/'+(r==='reformer'?(mode==='reformer'?'reformer':'bare'):r==='yoga'?(mode==='reformer'?'bare-yoga':mode):r)+'.webp'}
function render(fromWalk){const R=RS.find(r=>r.id===room),idx=RS.indexOf(R)+1,N=('0'+idx).slice(-2);
 $('issue').textContent='STUDIO STUDY   /   '+N+' OF 06';$('roomcount').textContent=N+' / 06';$('heading').textContent=R.name;$('caption').textContent=R.caption;
 if(!fromWalk){picture.src=src(room);picture.alt='Original 3D room study: '+R.name+'. '+R.caption;if(live&&engine)engine.jump(R,mode)}
 const M=MS[mode];$('places').textContent=M.free+' of '+M.max+' places free';document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(chosen===b.dataset.mode)));
 $('viewkind').textContent=live?'Live 3D walk':(canWalk?'Still room view · 3D walk available':'Still room views · 3D walk unavailable');
 if(!overlay)hint.textContent=chosen?M.detail:(canWalk?'Choose a practice, or enter the picture to walk.':'Choose a practice, or tap the picture for rooms.');
}
function endShow(){if(showEnded)return;showEnded=true;timers.forEach(clearTimeout);document.querySelectorAll('.preview').forEach(b=>b.classList.remove('preview'));if(!chosen){mode='reformer';room='reformer';render(false)}}
function choose(v,jump=true){if(!MS[v])return;endShow();chosen=mode=v;cls.value=MS[v].label;if(jump)room=MS[v].room;render(false)}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.mode)));
function addRooms(){const list=$('roomlist');list.textContent='';RS.forEach((R,i)=>{const b=document.createElement('button');b.className='roomrow';b.dataset.room=R.id;b.type='button';const im=document.createElement('img');im.src=src(R.id);im.alt='';const n=document.createElement('span');n.className='no';n.textContent='0'+(i+1);const name=document.createElement('strong');name.textContent=R.name;const arrow=document.createElement('i');arrow.textContent=R.id===room?'Here':'';if(R.id!==room)arrow.className='jump-chev';b.setAttribute('aria-label',R.name+(R.id===room?', current room':''));b.append(im,n,name,arrow);b.onclick=()=>{endShow();room=R.id;hide();render(false)};list.appendChild(b)})}
function open(el){endShow();opener=document.activeElement;overlay=el;el.hidden=false;document.body.classList.add('modal');document.body.style.overflow='hidden';if(engine)engine.stop();el.querySelector('button').focus()}
function hide(){if(!overlay)return;overlay.hidden=true;overlay=null;document.body.classList.remove('modal');document.body.style.overflow='';if(opener&&opener.focus)opener.focus({preventScroll:true})}
$('rooms').onclick=()=>{addRooms();open(dir)};document.querySelectorAll('[data-close]').forEach(x=>x.onclick=hide);[form,dir].forEach(v=>v.onclick=e=>{if(e.target===v)hide()});
document.addEventListener('keydown',e=>{if(!overlay)return;if(e.key==='Escape'){e.preventDefault();hide();return}if(e.key!=='Tab')return;const f=Array.from(overlay.querySelectorAll('button,select,a[href],pre[tabindex]')).filter(b=>b.offsetParent!==null);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus()}});
function editing(){ $('questions').hidden=false;$('draftbox').hidden=true;$('ftitle').textContent='Your first class.';$('introform').textContent='Make a private enquiry draft. Skip anything you prefer.'}
document.querySelectorAll('.enquire').forEach(b=>b.onclick=()=>{editing();open(form)});
const daynames=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];daynames.forEach(d=>{const b=document.createElement('button');b.type='button';b.textContent=d;b.setAttribute('aria-pressed','false');b.onclick=()=>{days.has(d)?days.delete(d):days.add(d);b.setAttribute('aria-pressed',String(days.has(d)))};$('days').appendChild(b)});
cls.addEventListener('change',()=>{if(cls.value){const v=cls.value.toLowerCase();choose(v,true)}else{chosen=null;render(false)}});
function makeDraft(){const fields=[['Experience',$('experience').value],['Class',cls.value],['Days',daynames.filter(d=>days.has(d)).join(', ')],['Injury to discuss privately',$('injury').value],['First class at this studio',$('first').value]],missing=fields.filter(f=>!f[1]).map(f=>f[0].toLowerCase());let text='First-class enquiry · Pleatmere (example)\n\nI’d like to ask about a first visit.';
 for(const f of fields)if(f[1])text+='\n'+f[0]+': '+f[1]+'.';if(missing.length)text+='\n\nNot said yet: '+missing.join(', ')+'.';return text}
$('review').onclick=()=>{const value=makeDraft();$('questions').hidden=true;$('draftbox').hidden=false;$('ftitle').textContent='Your visit note.';$('introform').textContent='A draft for you to read. Nothing has been sent.';$('draft').textContent=value;$('email').href='mailto:?subject='+encodeURIComponent('First-class enquiry')+'&body='+encodeURIComponent(value);$('sms').href='sms:?body='+encodeURIComponent(value);$('draftstatus').textContent='No recipient is set. You decide whether to send.';form.querySelector('.book').scrollTop=0;$('draft').focus()};
$('back').onclick=()=>{editing();$('experience').focus()};
$('copy').onclick=async()=>{let ok=false;try{if(navigator.clipboard){await navigator.clipboard.writeText($('draft').textContent);ok=true}}catch(e){}
 if(!ok){const area=document.createElement('textarea');area.value=$('draft').textContent;area.style.cssText='position:fixed;top:0;left:0;opacity:0';form.appendChild(area);area.select();try{ok=document.execCommand('copy')}catch(e){}area.remove()}if(!ok){const range=document.createRange();range.selectNodeContents($('draft'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range)}$('draftstatus').textContent=ok?'Draft copied. Nothing has been sent.':'Draft selected. Use your device’s Copy command.'};
function loadJS(name){return new Promise((ok,no)=>{const s=document.createElement('script');s.onload=ok;s.onerror=no;s.src=name;document.head.appendChild(s)})}
function still(){live=false;stage.classList.remove('live');if(engine)engine.pause();surface.hidden=true;picture.hidden=false;$('walkhelp').hidden=true;walk.textContent='Enter 3D walk';render(false)}
try{const cn=document.createElement('canvas');ctx=cn.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});canWalk=!!ctx}catch(e){canWalk=false}
walk.hidden=!canWalk;surface.hidden=true;function mark(){document.body.classList.toggle('pin-notice',stage.getBoundingClientRect().top < -8)}window.addEventListener('scroll',mark,{passive:true});mark();
walk.onclick=async()=>{endShow();if(loading)return;if(live){still();return}try{loading=true;walk.textContent='Opening walk…';if(!engine){await loadJS('three.min.js');await loadJS('walk.js');surface.hidden=false;engine=studioWalk(surface,ctx,D,{room(id){room=id;render(true)}});ctx.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canWalk=false;still();walk.hidden=true;hint.textContent='3D paused. The room pictures still work.'})}
 live=true;surface.hidden=false;stage.classList.add('live');engine.resume();render(false);picture.hidden=true;$('walkhelp').hidden=false;walk.textContent='Still room views';stage.focus({preventScroll:true});
 }catch(e){canWalk=false;still();walk.hidden=true;hint.textContent='The 3D walk is unavailable here. Explore with Rooms.'}finally{loading=false}};
function enterPicture(){if(live||overlay||loading)return;if(canWalk)walk.click();else{addRooms();open(dir)}}
stage.addEventListener('click',e=>{if(!e.target.closest('button'))enterPicture()});stage.addEventListener('keydown',e=>{if(!live&&e.target===stage&&(e.key==='Enter'||e.key===' ')){e.preventDefault();enterPicture()}});
['pointerdown','keydown','click','wheel','touchstart'].forEach(e=>window.addEventListener(e,endShow,{capture:true,once:true,passive:true}));render(false);
if(!reduced.matches){const b=document.querySelector('[data-mode="mat"]');timers.push(setTimeout(()=>{if(showEnded)return;b.classList.add('preview');mode='mat';room='yoga';render(false);hint.textContent='Example: the room set for mat practice.'},900),setTimeout(()=>{if(showEnded)return;b.classList.remove('preview');mode='reformer';room='reformer';render(false);showEnded=true},2350))}else showEnded=true;
if(reduced.addEventListener)reduced.addEventListener('change',e=>{if(e.matches)endShow()})
})();
