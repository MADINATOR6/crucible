const el=id=>document.getElementById(id),rail=el('rail');let dragging=false;
function light(high){el('home').dataset.high=high;rail.setAttribute('aria-valuenow',high?'1':'0');el('level').textContent=high?'High light':'Low light';el('note').textContent='The sample bench lamp is at '+(high?'high':'low')+' light. No details leave this page.';}
function spot(e){const r=rail.getBoundingClientRect();light(e.clientX>r.left+r.width/2);}
rail.addEventListener('pointerdown',e=>{dragging=true;rail.setPointerCapture(e.pointerId);spot(e);});rail.addEventListener('pointermove',e=>{if(dragging)spot(e);});
rail.addEventListener('pointerup',e=>{dragging=false;spot(e);});rail.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();light(e.key==='ArrowRight');}});
el('open').addEventListener('click',()=>{el('home').hidden=true;el('detail').hidden=false;el('back').focus();});el('back').addEventListener('click',()=>{el('detail').hidden=true;el('home').hidden=false;el('open').focus();});
