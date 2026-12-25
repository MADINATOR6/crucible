(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const q = selector => Array.from(document.querySelectorAll(selector));
  const d = window.RoundData;
  const s = d.initial();
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const timers = [];
  let previewing = true;
  let mode = 'swap';
  let isMessage = false;
  let previousScroll = 0;
  let returnFocus = null;
  let cleanupDrag = null;
  const source = {};
  for (const t of d.types) source[t] = document.querySelector('[data-bottle="'+t+'"] img').src;
  for (const day of d.days) $('day').add(new Option(day, day));
  function bottle(type, index, animate, method) {
    const img = document.createElement('img');
    img.className = 'bottle '+ type.charAt(0) + index + (animate ? ' placing' : '');
    img.src = $(type+'-'+(method || 'swap')).src;
    img.alt = '';
    return img;
  }
  function cycle() {
    if (calm.matches || document.hidden) return;
    $('bike').classList.remove('arriving');
    void $('bike').offsetWidth;
    $('bike').classList.add('arriving');
  }
  function showSample(n) {
    if (!previewing) return;
    $('landing').textContent = '';
    if (n) $('landing').appendChild(bottle('round',0,!calm.matches));
    $('frame-label').textContent = 'Street example';
    $('scene-caption').textContent = n ? '1 round empty at the gate' : 'Cycle approaching the gate';
  }
  function render(animatedType) {
    const n = d.totals(s);
    $('landing').textContent = '';
    for (const t of d.types) {
      $(t+'-count').textContent = s[mode][t];
      document.querySelector('[data-minus="'+t+'"]').disabled = !s[mode][t];
      document.querySelector('[data-plus="'+t+'"]').disabled = s[mode][t] === d.maximumPerLine;
      const handle = document.querySelector('[data-bottle="'+t+'"]');
      handle.disabled = s[mode][t] === d.maximumPerLine;
      const count = Math.min(3, n[t]);
      for (let i = 0; i < count; i++) {
        $('landing').appendChild(bottle(t, i, animatedType === t && i === count-1, i < s.swap[t] ? 'swap' : 'new'));
      }
    }
    if (n.round>3 || n.slim>3) {
      const label = document.createElement('span');
      label.className = 'extra';
      label.textContent = n.round+' round · '+n.slim+' slim';
      $('landing').appendChild(label);
    }
    $('load-total').textContent = 'Your load: '+n.count;
    $('frame-label').textContent = n.count ? 'Your stop' : 'Street example';
    $('scene-caption').textContent = n.count ? n.swap+' to swap · '+n.fresh+' new' : 'No containers chosen';
    for (const b of q('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    const route = [s.street, s.drop, s.day, s.time, s.repeat].map(t => t.trim()).filter(Boolean);
    $('route-summary').textContent = route.length ? 'Requested stop: '+route.join(' · ') : '';
    $('route-summary').hidden = !route.length;
    if (isMessage) drawMessage();
  }
  function stop() {
    if (!previewing) return;
    previewing = false;
    for (const timer of timers) clearTimeout(timer);
    $('bike').classList.remove('arriving');
    render();
  }
  // Adapted from the showpiece kit: only one show; first real input cancels it.
  for (const event of ['pointerdown','keydown','wheel','touchstart']) {
    window.addEventListener(event, stop, {capture:true,passive:true,once:true});
  }
  function speak() {
    const n = d.totals(s);
    $('status').textContent = n.round+' round and '+n.slim+' slim containers. '+n.swap+' to swap; '+n.fresh+' new.';
  }
  function update(t, change) {
    stop();
    const before = d.totals(s).count;
    d.change(s,mode,t,change);
    render(change > 0 ? t : null);
    if (before === 0 && change > 0) cycle();
    speak();
  }
  for (const b of q('[data-mode]')) {
    b.addEventListener('click', () => {
      stop();
      mode = b.dataset.mode;
      render();
      $('status').textContent = mode === 'swap' ? 'Adding refills with matching empties.' : 'Adding new filled containers.';
    });
  }
  for (const b of q('[data-plus]')) b.addEventListener('click', () => update(b.dataset.plus,1));
  for (const b of q('[data-minus]')) b.addEventListener('click', () => update(b.dataset.minus,-1));
  // Native buttons give tap and keyboard parity. A cancelled drag cannot add a bottle.
  for (const b of q('[data-bottle]')) {
    let skipClick = false;
    b.addEventListener('click', event => {
      if (skipClick && event.detail) {
        skipClick = false;
        return;
      }
      update(b.dataset.bottle, 1);
    });
    b.addEventListener('pointerdown', event => {
      if (event.button !== 0 || b.disabled || !event.isPrimary) return;
      if (cleanupDrag) cleanupDrag();
      const pointer = event.pointerId;
      const startX = event.clientX;
      const startY = event.clientY;
      let ghost = null;
      skipClick = false;
      b.setPointerCapture(pointer);
      function move(e) {
        if (e.pointerId !== pointer) return;
        if (!ghost && Math.hypot(e.clientX-startX,e.clientY-startY)>6) {
          ghost = document.createElement('img');
          ghost.src = source[b.dataset.bottle];
          ghost.className = 'drag-ghost';
          ghost.alt = '';
          document.body.appendChild(ghost);
          $('picture').classList.add('drop-target');
          skipClick = true;
        }
        if (ghost) {
          ghost.style.left = e.clientX+'px';
          ghost.style.top = e.clientY+'px';
        }
      }
      function clean() {
        if (ghost) ghost.remove();
        $('picture').classList.remove('drop-target');
        b.removeEventListener('pointermove',move);
        b.removeEventListener('pointerup',end);
        b.removeEventListener('lostpointercapture',clean);
        b.removeEventListener('pointercancel',clean);
        cleanupDrag = null;
      }
      function end(e) {
        if (e.pointerId !== pointer) return;
        const box = $('picture').getBoundingClientRect();
        const hit = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
        if (ghost && hit) update(b.dataset.bottle,1);
        clean();
      }
      cleanupDrag = clean;
      b.addEventListener('pointermove',move);
      b.addEventListener('pointerup',end);
      b.addEventListener('pointercancel',clean);
      b.addEventListener('lostpointercapture',clean);
    });
  }
  for (const k of ['street','landmark','drop','person','day','time','repeat']) {
    const input = $(k);
    const sync = () => {
      stop();
      s[k] = input.value;
      render();
    };
    input.addEventListener('input',sync);
    input.addEventListener('change',sync);
  }
  function drawMessage() {
    const msg = d.message(s);
    const lines = msg.split('\n');
    const final = lines[lines.length-1];
    const missing = final.indexOf('Not said yet:') === 0;
    if (missing) lines.pop();
    $('message').textContent = lines.join('\n');
    if (missing) {
      const span = document.createElement('span');
      span.className = 'missing';
      span.textContent = final;
      $('message').appendChild(span);
    }
    $('mail').href = 'mailto:?subject='+encodeURIComponent('Water delivery enquiry')+'&body='+encodeURIComponent(msg);
    $('sms').href = 'sms:?body='+encodeURIComponent(msg);
  }
  function read(event) {
    stop();
    returnFocus = event.currentTarget;
    previousScroll = window.scrollY;
    isMessage = true;
    drawMessage();
    $('build').hidden = true;
    $('preview').hidden = false;
    window.scrollTo(0,0);
    $('message-heading').focus({preventScroll:true});
  }
  for (const id of ['read','read-bottom']) $(id).addEventListener('click', read);
  $('back').addEventListener('click', () => {
    isMessage = false;
    $('build').hidden = false;
    $('preview').hidden = true;
    if (returnFocus) returnFocus.focus({preventScroll:true});
    window.scrollTo(0,previousScroll);
  });
  $('copy').addEventListener('click', async () => {
    const msg = d.message(s);
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(msg);
        ok = true;
      }
    } catch (e) { /* File views and embedded pages may deny clipboard access. */ }
    if (!ok) {
      const field = document.createElement('textarea');
      field.value = msg;
      field.setAttribute('aria-label','Copy delivery request');
      field.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0';
      document.body.appendChild(field);
      field.select();
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      field.remove();
      $('copy').focus();
    }
    if (!ok) {
      const range = document.createRange();
      range.selectNodeContents($('message'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    $('share-note').textContent = ok ? 'Copied. Paste it into a conversation with your station.' : 'Copy is blocked here. The message is selected; use your device’s Copy command.';
  });
  if (!calm.matches) {
    timers.push(setTimeout(() => {
      if (previewing) {
        showSample(0);
        cycle();
      }
    },650));
    timers.push(setTimeout(() => showSample(1),1550));
  }
  const changeMotion = () => {
    if (calm.matches && previewing) {
      for (const timer of timers) clearTimeout(timer);
      $('bike').classList.remove('arriving');
      showSample(1);
    }
  };
  if (calm.addEventListener) calm.addEventListener('change',changeMotion);
  else if (calm.addListener) calm.addListener(changeMotion);
})();
