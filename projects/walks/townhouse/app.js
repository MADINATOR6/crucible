(function(){
'use strict';
const $=id=>document.getElementById(id),P=window.WALK_PLAN;if(!P)return;
const R=P.rooms,order=R.map(r=>r.id),Q=[
 ['rooms','Rooms that matter',['Living room','Kitchen','Walled garden','Laundry','Stair & landing','Front bedroom','Bathroom','Garden bedroom','Entry'],true],
 ['beds','Bedrooms needed',['One','Two','Three or more']],
 ['car','Car space',['No car space needed','Space for one car','Space for two cars']],
 ['move','Move timing',['Within 3 months','3–6 months','6–12 months','Later than a year']],
 ['talk','Good time to talk',['Morning','Afternoon','Evening','Weekends']]
];
let choices={},roomId='living',hour=17,engine=null,guide=false,dialog=false,page='edit',lastFocus=null,introFrame=0,introTimer=0,interacted=false,mode='pictures',lastPicture='';
let soft=null;const hints={simple:'Lightweight 3D. Tap the floor to walk or drag to turn.',pictures:'Room pictures on this device. Choose a room or drag the sun.',walk:'Tap the floor to walk. Drag to look, or use WASD and arrows.'};
const body=$('sheetbody'),veil=$('veil'),clock=$('clock'),base=$('base'),blend=$('blend'),cv=$('walk');
function make(t,content,cls){let e=document.createElement(t);if(content!==undefined)e.textContent=content;if(cls)e.className=cls;return e}
function announce(t){$('hint').textContent=t}
function timeText(h){let mins=Math.round(h*60),hours=Math.floor(mins/60);return (hours%12||12)+':'+String(mins%60).padStart(2,'0')+(hours>=12?' pm':' am')}
function picture(){
 let r=R.find(r=>r.id===roomId),mid='views/'+r.id+'-'+(hour===17?'late':hour===8?'early':'mid')+'.webp',side='views/'+r.id+'-'+(hour<12?'early':'late')+'.webp';
 if(base.getAttribute('src')!==mid){base.src=mid;base.alt='Eye-level 3D model of '+r.label.toLowerCase()+'. '+r.desc}
 let k=(hour===8||hour===17)?0:hour<12?(12-hour)/4:(hour-12)/5;
 if(k>.002){if(blend.getAttribute('src')!==side)blend.src=side;blend.style.opacity=String(k)}else blend.style.opacity='0';
}
function setTime(h){
 hour=Math.max(8,Math.min(17,Math.round(h*4)/4));let t=(hour-8)/9;
 $('hour').value=String(hour);clock.value=timeText(hour);clock.textContent=timeText(hour);$('hour').setAttribute('aria-valuetext',timeText(hour));
 $('sun').style.left=(2+t*96)+'%';$('sun').style.top=(77-45*4*t*(1-t))+'%';
 if(engine)engine.time(hour);else picture()
}
function showRoom(id,fromWalk=false){let r=R.find(x=>x.id===id);if(!r)return;
 roomId=r.id;$('room').value=id;$('caption').textContent=r.label;$('counter').firstChild.textContent=String(order.indexOf(id)+1).padStart(2,'0')+' ';$('floorlabel').textContent=r.level?'Upper floor':id==='stairs'?'Ground to upper':'Ground floor';
 if(!fromWalk&&engine)engine.jump(id);if(!engine)picture();announce(hints[mode])
}
function change(n){let i=order.indexOf(roomId);showRoom(order[(i+n+order.length)%order.length])}
$('room').addEventListener('change',e=>showRoom(e.target.value));$('next').onclick=()=>change(1);
$('hour').addEventListener('input',e=>setTime(Number(e.target.value)));
function stopIntro(){if(interacted)return;interacted=true;clearTimeout(introTimer);if(introFrame)cancelAnimationFrame(introFrame);introFrame=0;if(!dialog)setTime(Math.round(hour*4)/4)}
for(let ev of ['pointerdown','keydown','click','focusin','touchstart'])window.addEventListener(ev,stopIntro,{once:true,capture:true,passive:true});
function intro(){if(interacted||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return;let s=performance.now();
 function tick(now){if(interacted||document.hidden)return;let t=(now-s)/1650;if(t>=1){setTime(17);introFrame=0;return}setTime(17-1.5*Math.sin(t*Math.PI)**2);introFrame=requestAnimationFrame(tick)}introFrame=requestAnimationFrame(tick)
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)introTimer=setTimeout(intro,650);
function fail(){if(soft)soft.leave();engine=null;$('cpu').hidden=true;$('modebtn').hidden=false;$('modebtn').textContent='Walk in 3D';mode='pictures';cv.hidden=true;base.hidden=false;blend.hidden=false;picture();announce(hints.pictures);document.body.dataset.mode='pictures'}
function load(src){return new Promise((res,rej)=>{let a=document.createElement('script');a.src=src;a.onload=res;a.onerror=rej;document.head.appendChild(a)})}
$('modebtn').onclick=async()=>{
 if(mode==='simple'){fail();return}
 let b=$('modebtn');b.disabled=true;b.textContent='Opening…';
 try{
  if(!soft){await Promise.all([window.makeWalkPoly?null:load('geometry.js'),window.WalkNav?null:load('navigation.js'),load('softwalk.js')]);}
  let cr=$('cpu');cr.hidden=false;if(!soft)soft=window.startSoftWalk(P,cr,roomId,{location:id=>showRoom(id,true),blocked:()=>dialog,hint:announce});else soft.enter();
  engine=soft;mode='simple';soft.jump(roomId);soft.time(hour);base.hidden=true;blend.hidden=true;b.textContent='Room pictures';document.body.dataset.mode='software3d';announce(hints.simple);cr.focus({preventScroll:true})
 }catch(e){fail();announce('Lightweight walk unavailable. Room pictures still work.')}finally{b.disabled=false}
};
async function gpu(){
 let ctx=null;try{ctx=cv.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})}catch(e){}
 if(!ctx){fail();return}
 try{await Promise.all([load('three.min.js'),load('geometry.js'),load('navigation.js')]);await load('walk.js');
  cv.hidden=false;engine=window.startTownWalk(P,cv,ctx,roomId,{location:id=>showRoom(id,true),blocked:()=>dialog,hint:announce,fail});mode='walk';
  base.hidden=true;blend.hidden=true;engine.time(hour);announce(hints.walk);document.body.dataset.mode='webgl2'
 }catch(e){fail()}
}
function previewText(){
 let out=['Wattlefold Mews · Example townhouse enquiry'],om=[];
 for(let [id,label,opts,multi] of Q){let v=choices[id];if(v&&(multi?v.length:true))out.push(label+': '+(multi?v.join(', '):v));else om.push(label.toLowerCase())}
 out.push('Not said yet: '+(om.length?om.join(', '):'nothing')+'.');return out.join('\n')
}
function btn(txt,fn,cls='minor'){let b=make('button',txt,cls);b.type='button';b.onclick=fn;return b}
function modal(panel){
 stopIntro();if(!dialog)lastFocus=document.activeElement;dialog=true;page=panel;veil.hidden=false;document.body.style.overflow='hidden';
 if(engine)engine.pause();$('main').setAttribute('aria-hidden','true');paint();$('close').focus()
}
function close(){dialog=false;veil.hidden=true;document.body.style.overflow='';$('main').removeAttribute('aria-hidden');if(lastFocus&&lastFocus.focus)lastFocus.focus();if(engine)engine.request()}
function title(t){let h=make('h2',t);h.id='dialogtitle';body.appendChild(h)}
function paint(){
 body.textContent='';
 if(page==='guide'){
  body.appendChild(make('div','FIELD NOTES','eyebrow'));title('Walk guide');let dl=make('dl');let pairs=mode!=='pictures'?[['Move','Tap or click an open patch of floor. W and S walk forward or back, A and D step sideways. Up and Down also walk; Left and Right turn.'],['Look','Drag the model to turn and tilt. A room jump places you at that room’s measured eye point.']]:[['Room pictures','This browser is showing room pictures. Choose Walk in 3D for a lighter software-rendered walk, or jump between nine eye-level renders with the room menu.']];
  pairs.push(['Move the light','Drag the sun from 8:00 am to 5:00 pm. In picture mode the slider blends between three rendered light studies per room.'],['The model','An invented 6 m-wide NSW townhouse. Camera eye height 1.6 m; 820 mm door openings; 900 mm kitchen worktops. Dimensions are modelled, not surveyed.'],['The enquiry','Choose only what you want to tell a builder. Nothing is stored or sent here.']);
  for(let [a,b] of pairs){dl.append(make('dt',a),make('dd',b))}body.append(dl,btn('Back to rooms',close,'action'));return
 }
 if(page==='edit'){
  body.append(make('div','YOUR NOTES / 01','eyebrow'));title('What would you need?');body.append(make('p','Skip anything you’re unsure of. Your choices stay on this page.'));
  for(let [id,label,opts,multi] of Q){let f=make('fieldset'),lg=make('legend',label+(multi?' · choose any':'')),wrap=make('div',undefined,'choices');f.append(lg,wrap);
   for(let opt of opts){let b=btn(opt,()=>{if(multi){let a=choices[id]||[];choices[id]=a.includes(opt)?a.filter(s=>s!==opt):a.concat(opt)}else choices[id]=choices[id]===opt?null:opt;
    [...wrap.children].forEach(v=>v.setAttribute('aria-pressed',String(multi?(choices[id]||[]).includes(v.textContent):choices[id]===v.textContent)))},'choice');
    b.setAttribute('aria-pressed',String(multi?(choices[id]||[]).includes(opt):choices[id]===opt));wrap.append(b)}body.append(f)
  }
  let actions=make('div',undefined,'actions');actions.append(btn('Back to rooms',close,'back'),btn('Review my enquiry',()=>{page='review';paint();body.parentElement.scrollTop=0;$('dialogtitle').setAttribute('tabindex','-1');$('dialogtitle').focus()},'action'));body.append(actions)
 }else{
  body.append(make('div','YOUR NOTES / 02','eyebrow'));title('Your enquiry');body.append(make('p','Read it before copying or opening a draft. Add the recipient yourself; nothing is sent by this page.'));
  let pre=make('pre',previewText());pre.id='preview';pre.tabIndex=0;body.append(pre);
  let actions=make('div',undefined,'actions'),val=previewText();
  let copy=btn('Copy text',async()=>{let ok=false,s=getSelection(),rg=document.createRange();rg.selectNodeContents(pre);s.removeAllRanges();s.addRange(rg);
   // Keep the trusted gesture for local-file/older browser clipboard handling.
   try{ok=document.execCommand('copy')}catch(e){}
   if(!ok)try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(val);ok=true}}catch(e){}
   if(ok)s.removeAllRanges();$('copymsg').textContent=ok?'Enquiry copied.':'Your enquiry is selected. Copy the selected text manually.'},'action');actions.append(copy);
  for(let [label,href] of [['Email draft','mailto:?subject='+encodeURIComponent('Townhouse enquiry')+'&body='+encodeURIComponent(val)],['Text draft','sms:?body='+encodeURIComponent(val)]]){let a=make('a',label,'linkbutton');a.href=href;actions.append(a)}
  let msg=make('p');msg.id='copymsg';msg.setAttribute('aria-live','polite');body.append(actions,msg,btn('Back to my choices',()=>{page='edit';paint();body.parentElement.scrollTop=0},'back'))
 }
}
$('enquire').onclick=()=>modal('edit');$('how').onclick=()=>modal('guide');$('close').onclick=close;veil.addEventListener('click',e=>{if(e.target===veil)close()});
window.addEventListener('keydown',e=>{if(!dialog)return;if(e.key==='Escape'){e.preventDefault();close();return}if(e.key==='Tab'){let controls=Array.from(veil.querySelectorAll('button,a[href],pre[tabindex]')),i=controls.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();controls[controls.length-1].focus()}else if(!e.shiftKey&&i===controls.length-1){e.preventDefault();controls[0].focus()}}});
setTime(17);showRoom('living');gpu()
})();
