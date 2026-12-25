/* Adapted from the supplied showpiece kit: cancellable introduction and
   thresholded hand tracking. No storage, network library or sound helpers. */
(function(){
 const calm=window.matchMedia('(prefers-reduced-motion: reduce)');
 const first=['pointerdown','keydown','wheel','touchstart'];
 function show(steps,last) {
   let stopped=false,timers=[];
   const stop=()=>{if(stopped)return;stopped=true;timers.forEach(clearTimeout);first.forEach(t=>window.removeEventListener(t,stop,true));if(calm.removeListener)calm.removeListener(onCalm);};
   const onCalm=()=>{if(calm.matches&&!stopped){stop();last();}};
   if(calm.matches){last();return stop;}
   first.forEach(t=>window.addEventListener(t,stop,{capture:true,passive:true}));
   if(calm.addListener)calm.addListener(onCalm);
   timers=steps.map(s=>setTimeout(()=>{if(!stopped)s[1]();},s[0]));
   return stop;
 }
 function drag(el,choose){
   let from=null,ignore=false;
   el.addEventListener('pointerdown',e=>{
     if(e.button!==0||from)return;from={id:e.pointerId,x:e.clientX,y:e.clientY,far:false};ignore=false;
     try{el.setPointerCapture(e.pointerId);}catch(_){}
   });
   el.addEventListener('pointermove',e=>{
     if(!from||e.pointerId!==from.id)return;
     const dx=e.clientX-from.x,dy=e.clientY-from.y;
     if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.2){from.far=true;choose(dx>0);}
   });
   el.addEventListener('pointerup',e=>{if(!from||e.pointerId!==from.id)return;ignore=from.far;from=null;});
   el.addEventListener('pointercancel',()=>{from=null;ignore=false;});
   el.addEventListener('lostpointercapture',()=>{from=null;});
   el.addEventListener('click',e=>{if(ignore&&e.detail!==0){ignore=false;e.preventDefault();return;}ignore=false;choose();});
 }
 window.HouseKit={drag,show};
})();
