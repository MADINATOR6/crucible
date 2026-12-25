// Adapted Showpiece essentials: first contact cancels the single show; one pointer owns a stroke.
(function(w){'use strict';
function singleShow(draw,from,to){var media=w.matchMedia('(prefers-reduced-motion: reduce)');var frame=0,done=false,t0=0;var events=['pointerdown','keydown','wheel','touchstart'];function stop(){if(done)return;done=true;w.cancelAnimationFrame(frame);events.forEach(function(t){w.removeEventListener(t,stop,true)});document.removeEventListener('visibilitychange',stop);if(media.removeListener)media.removeListener(stop)}
 if(media.matches||document.hidden){draw(to);return stop}events.forEach(function(t){w.addEventListener(t,stop,{capture:true,passive:true})});document.addEventListener('visibilitychange',stop);if(media.addListener)media.addListener(stop);
 function step(t){if(done)return;if(!t0)t0=t;var u=Math.max(0,Math.min(1,(t-t0-660)/1200));if(u>0)draw(Math.round(from+(to-from)*(u*u*(3-2*u))));if(u>=1){stop();return}frame=w.requestAnimationFrame(step)}frame=w.requestAnimationFrame(step);return stop}
function hand(el,start,move,end){var hold=null;el.addEventListener('pointerdown',function(e){if(hold!==null||e.button!==0)return;hold=e.pointerId;try{el.setPointerCapture(hold)}catch(_){}start(e)});el.addEventListener('pointermove',function(e){if(e.pointerId===hold)move(e)});el.addEventListener('pointerup',function(e){if(e.pointerId===hold){end(e);hold=null}});['lostpointercapture','pointercancel'].forEach(function(t){el.addEventListener(t,function(){hold=null})})}
w.WrapKit={singleShow:singleShow,hand:hand};
})(window);
