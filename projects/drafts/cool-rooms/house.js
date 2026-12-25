(function(){
 const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),data=window.CoolRooms;
 const s=data.blank();let sample=true,shown=['living'],stop=function(){},lastRooms='';
 const feedback=$('#feedback'),out=$('#output');
 function roomsOn(){return sample?shown:s.selected;}
 function paint(){
  const on=roomsOn();
  data.rooms.forEach(r=>{
   const active=on.includes(r.id);
   $('#art-'+r.id).classList.toggle('open',active);
   all('[data-room="'+r.id+'"]').forEach(b=>{b.setAttribute('aria-pressed',String(active));const sub=b.querySelector('small');if(sub)sub.textContent=active?'Open':'Closed';});
  });
  const names=data.rooms.filter(r=>on.includes(r.id)).map(r=>r.name);
  $('#scene-state').textContent=sample?'Example · '+(names.length?names.join(' + ')+' open':'All doors closed'):'Your rooms · '+(names.length?names.join(' + '):'None selected');
 }
 function preview(){
  const d=data.draft(s),u=data.links(d.text);out.textContent=d.has?d.text:'Nothing selected yet. Choose a room or add a house detail.';
  $('#copy').disabled=!d.has;
  ['email','sms'].forEach(k=>{const a=$('#'+k);a.setAttribute('aria-disabled',String(!d.has));if(d.has)a.setAttribute('href',u[k]);else a.removeAttribute('href');});
  feedback.textContent='';
 }
 function sizeFields(){
  const key=s.selected.join(',');if(key===lastRooms)return;lastRooms=key;
  const host=$('#sizes');host.textContent='';
  const chosen=data.rooms.filter(r=>s.selected.includes(r.id));
  $('#brief-rooms').textContent=chosen.length?'Approximate floor area, if you know it.':'No rooms chosen. Choose doors in the house to add rooms here.';
  chosen.forEach(r=>{const l=document.createElement('label');l.textContent=r.name+' (m²)';const i=document.createElement('input');i.name='size-'+r.id;i.type='number';i.min='0.01';i.step='any';i.inputMode='decimal';i.autocomplete='off';i.placeholder='Optional';i.value=s.sizes[r.id]||'';const warn=document.createElement('span');warn.className='size-error';warn.id='size-error-'+r.id;i.setAttribute('aria-describedby',warn.id);i.addEventListener('input',()=>{const invalid=i.validity.badInput||(i.value!==''&&(!i.validity.valid||Number(i.value)<=0));s.sizes[r.id]=invalid?'':i.value;i.setAttribute('aria-invalid',String(invalid));warn.textContent=invalid?'Enter a positive area, or leave this blank.':'';preview();});l.appendChild(i);l.appendChild(warn);host.appendChild(l);});
 }
 function choose(id,want){
  stop();const was=sample?false:s.selected.includes(id);sample=false;const open=typeof want==='boolean'?want:!was;
  if(open&&!s.selected.includes(id))s.selected.push(id);
  else if(!open){s.selected=s.selected.filter(v=>v!==id);delete s.sizes[id];}
  paint();sizeFields();preview();
 }
 all('[data-room]').forEach(b=>{
  b.disabled=false;
  if(b.classList.contains('door-hit'))HouseKit.drag(b,w=>choose(b.dataset.room,w));
  else b.addEventListener('click',()=>choose(b.dataset.room));
  b.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choose(b.dataset.room,e.key==='ArrowRight');}});
 });
 $('#details').addEventListener('input',e=>{if(e.target.name){s[e.target.name]=e.target.value;preview();}});
 $('#details').addEventListener('change',e=>{if(e.target.name){s[e.target.name]=e.target.value;preview();}});
 $('#details').addEventListener('submit',e=>e.preventDefault());
 $('#copy').addEventListener('click',async()=>{
  if(!data.draft(s).has)return;const text=out.textContent;
  try{
   let ok=false;if(navigator.clipboard&&navigator.clipboard.writeText){try{await navigator.clipboard.writeText(text);ok=true;}catch(_){}}
   if(!ok){const range=document.createRange();range.selectNodeContents(out);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);ok=document.execCommand('copy');if(ok)sel.removeAllRanges();}
   feedback.textContent=ok?'Brief copied.':'Select and copy the preview above.';
  }catch(_){feedback.textContent='Select and copy the preview above.';}
 });
 function route(focus){
  const b=location.hash==='#brief';document.body.classList.toggle('briefing',b);
  if(b){stop();sizeFields();preview();}
  if(focus){window.scrollTo(0,0);if(b)$('#brief-title').focus();else $('.room-switch').focus();}
 }
 window.addEventListener('hashchange',()=>route(true));paint();preview();route(false);
 if(location.hash!=='#brief')stop=HouseKit.show([[1000,()=>{shown=['living','bedroom'];paint();}],[2850,()=>{shown=['living'];paint();}]],()=>{shown=['living'];paint();});
})();
