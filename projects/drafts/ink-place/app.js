(function () {
  'use strict';
  const D = window.InkData;
  const $ = id => document.getElementById(id);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const state = Object.assign({},D.sample);
  const chosen = {};
  const extra = { idea:'', first:'', cover:'', day:'', photos:'' };
  const surface = $('surface');
  let editScroll = 0;
  let returnControl = $('read');
  let pointer = null;
  let demoTimer = 0;
  let demoFrame = 0;
  let demoEnded = false;
  function mark(key) {
    chosen[key] = true;
    $('use-feedback').textContent='Unchosen details stay out.';
  }
  function draw() {
    $('ink').innerHTML = D.renderArt(state);
    const pos = D.project([0,0],state);
    const start = [pos[0]-77,pos[1]-49];
    const end = [pos[0]-23,pos[1]-16];
    $('locator').innerHTML = '<path d="M'+start.join(' ')+'h20L'+end.join(' ')+'"/><circle cx="'+start[0]+'" cy="'+start[1]+'" r="3" fill="#ff674f"/>';
    $('plate-result').textContent=D.drawings[state.motif]+' · '+D.stations[state.place].label+' · '+state.cm+' cm · '+state.style+(state.turn?' · '+state.turn+'°':'');
    $('sample-label').textContent=Object.keys(chosen).length?'Preview':'Example';
    $('cm-out').textContent=state.cm+' cm';
    $('turn-out').textContent=state.turn+'°';
    $('cm').value=state.cm;
    $('turn').value=state.turn;
    for(const key of ['motif','place','style']) {
      all('[data-'+key+']').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset[key]===state[key])));
    }
    const stationNo = ['forearm','upper','shoulder'].indexOf(state.place);
    const progress = Math.round((stationNo+state.along)*100/3);
    surface.setAttribute('aria-valuenow',progress);
    const edge=state.side<-.18?'left of centre':state.side>.18?'right of centre':'centre';
    surface.setAttribute('aria-valuetext',D.stations[state.place].label+', '+Math.round(state.along*100)+' percent along, '+edge);
  }
  function stopShow() {
    if(demoEnded) return;
    demoEnded=true;
    clearTimeout(demoTimer);
    cancelAnimationFrame(demoFrame);
  }
  ['pointerdown','touchstart','keydown','wheel'].forEach(name=>window.addEventListener(name,stopShow,{capture:true,passive:true}));
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stopShow();});
  const calm=window.matchMedia('(prefers-reduced-motion:reduce)');
  if(calm.addEventListener) calm.addEventListener('change',stopShow);
  else if(calm.addListener) calm.addListener(stopShow);
  if(!calm.matches) {
    demoTimer=setTimeout(()=>{
      if(demoEnded||document.hidden) return;
      const t0=performance.now();
      function demonstrate(now) {
        if(demoEnded) return;
        const t=D.clamp((now-t0)/1400,0,1);
        const arc=Math.sin(Math.PI*t)**2;
        state.along=D.sample.along-.30*arc;
        state.side=D.sample.side+.37*arc;
        draw();
        if(t<1) demoFrame=requestAnimationFrame(demonstrate);
        else demoEnded=true;
      }
      demoFrame=requestAnimationFrame(demonstrate);
    },680);
  }
  for(const key of ['motif','place','style']) {
    all('[data-'+key+']').forEach(button=>button.addEventListener('click',()=>{
      stopShow();
      state[key]=button.dataset[key];
      if(key==='place') {
        state.along=.52;
        state.side=-.03;
      }
      mark(key);
      draw();
    }));
  }
  for(const key of ['cm','turn']) {
    const range=$(key);
    const update=()=>{
      stopShow();
      state[key]=Number(range.value);
      mark(key);
      draw();
    };
    range.addEventListener('input',update);
    range.addEventListener('change',update);
    range.addEventListener('click',update);
  }
  function point(e) {
    const pt=surface.createSVGPoint();
    pt.x=e.clientX;
    pt.y=e.clientY;
    return pt.matrixTransform(surface.getScreenCTM().inverse());
  }
  function placeAt(p, first=false) {
    const pick=D.placeNear(p.x,p.y);
    if(first && pick.d>pick.radius+14) return false;
    state.place=pick.place;
    state.along=pick.along;
    state.side=pick.side;
    mark('place');
    draw();
    return true;
  }
  surface.addEventListener('pointerdown',e=>{
    if(e.button || pointer!==null) return;
    stopShow();
    if(!placeAt(point(e),true)) return;
    pointer=e.pointerId;
    surface.setPointerCapture(pointer);
  });
  surface.addEventListener('pointermove',e=>{
    if(pointer===e.pointerId) placeAt(point(e));
  });
  function release(e) {
    if(pointer!==e.pointerId) return;
    if(e.type==='pointerup') placeAt(point(e));
    pointer=null;
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>surface.addEventListener(name,release));
  surface.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End'].includes(e.key)) return;
    e.preventDefault();
    stopShow();
    if(e.key==='ArrowLeft' || e.key==='ArrowRight') state.side=D.clamp(state.side+(e.key==='ArrowRight'?.12:-.12),...D.limits.side);
    else {
      const names=['forearm','upper','shoulder'];
      const value=D.clamp(e.key==='Home'?0:e.key==='End'?3:names.indexOf(state.place)+state.along+(e.key==='ArrowUp'?.11:-.11),0,3);
      const i=Math.min(2,Math.floor(value));
      state.place=names[i];
      state.along=value-i;
    }
    mark('place');
    draw();
  });
  $('use').addEventListener('click',()=>{
    stopShow();
    for(const key of ['motif','place','cm','style','turn']) chosen[key]=true;
    draw();
    $('use-feedback').textContent='All preview choices added.';
  });
  function updateMessage() {
    const text=D.message(state,chosen,extra);
    $('message-text').textContent=text;
    const body=encodeURIComponent(text);
    $('mail').href='mailto:?subject=Tattoo%20consultation&body='+body;
    $('sms').href='sms:?body='+body;
    $('proof-caption').textContent=chosen.motif?D.drawings[state.motif]:'Studio sample';
    $('proof-art').innerHTML='<svg class="stamp" viewBox="0 0 100 100" aria-hidden="true"><g stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+D.renderArt(state,true)+'</g></svg>';
    $('copy-status').textContent='';
  }
  for(const id of ['idea','first','cover','day','photos']) {
    const el=$(id);
    const update=()=>{
      extra[id]=el.value.trim();
      updateMessage();
    };
    el.addEventListener('input',update);
    el.addEventListener('change',update);
  }
  function read(e) {
    stopShow();
    editScroll=window.pageYOffset;
    returnControl=e.currentTarget;
    updateMessage();
    $('editor').hidden=true;
    $('review').hidden=false;
    window.scrollTo(0,0);
    $('message-title').focus({preventScroll:true});
  }
  $('read').addEventListener('click',read);
  $('read-quick').addEventListener('click',read);
  $('back').addEventListener('click',()=>{
    $('review').hidden=true;
    $('editor').hidden=false;
    returnControl.focus({preventScroll:true});
    window.scrollTo(0,editScroll);
  });
  $('copy').addEventListener('click',async()=>{
    const text=$('message-text').textContent;
    try {
      if(!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('Manual selection');
      await navigator.clipboard.writeText(text);
      $('copy-status').textContent='Copied to clipboard.';
    } catch (_) {
      const range=document.createRange();
      range.selectNodeContents($('message-text'));
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      let copied=false;
      try { copied=document.execCommand('copy'); } catch (_) {}
      $('copy-status').textContent=copied?'Copied to clipboard.':'The text is selected. Use your device’s Copy command.';
    }
  });
  draw();
})();
