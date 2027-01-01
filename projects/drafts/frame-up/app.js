(() => {
  'use strict';
  const D = FrameData;
  const $ = id => document.getElementById(id);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const s = { ...D.example, kind: '', date: '' };
  const picked = new Set();
  const scene = $('scene');
  const grip = $('grip');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let room = false;
  let imageVersion = 0;
  let userImage = false;
  let demoPlayed = false;
  let demoTimer = 0;
  let demoFrame = 0;
  let mountDuringDemo = null;
  let hand = null;
  function geom(node, attrs) {
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  }
  function pressed(node, value) {
    node.setAttribute('aria-pressed', String(value));
  }
  function positionGrip() {
    if (room || $('bench').hidden) return;
    const m = scene.getScreenCTM();
    if (!m) return;
    const r = $('stage').getBoundingClientRect();
    const w = D.outside(s)[0];
    grip.style.left = (Math.max(2, Math.min(r.width - 46, w * m.a + m.e - r.left - 21))) + 'px';
    grip.style.top = (Math.max(2, Math.min(r.height - 46, m.f - r.top - 18))) + 'px';
    grip.style.right = 'auto';
  }
  function display() {
    const [w, h] = D.outside(s);
    const profile = D.profiles[s.profile];
    const t = profile.face;
    const edge = s.mount + t;
    const rw = D.fitWall(w, h);
    const rim = Math.max(w * .044, h * .044, .7);
    // Leave travel around the example so the mount opens around a steady print.
    const travel = Math.max(0, 5.5 - s.mount);
    const pad = rim + travel;
    const box = room ? [rw.x, rw.y, rw.span, rw.height] : [-pad,-pad,w+pad*2,h+pad*2];
    scene.setAttribute('viewBox', box.join(' '));
    scene.setAttribute('aria-label', profile.name + ' frame, ' + w + ' by ' + h + ' centimetres' + (room ? ', above a two-metre example sofa.' : '.'));
    const edges = [
      [[0,0],[w,0],[w-t,t],[t,t]],
      [[w,0],[w,h],[w-t,h-t],[w-t,t]],
      [[0,h],[t,h-t],[w-t,h-t],[w,h]],
      [[0,0],[t,t],[t,h-t],[0,h]]
    ];
    const shapes = $$('.edge');
    const patterns = $$('.grain');
    edges.forEach((edge, i) => {
      const points = edge.map(p => p.join(',')).join(' ');
      shapes[i].setAttribute('points', points);
      patterns[i].setAttribute('points', points);
    });
    profile.colours.forEach((colour, i) => {
      $$('.c' + i).forEach(stop => stop.setAttribute('stop-color', colour));
    });
    geom($('shadow'), { width: w, height: h, x: rim*.16, y: rim*.38 });
    geom($('matboard'), { width: w, height: h });
    for (const id of ['printing','bevel','photoArt']) {
      geom($(id), { x: edge, y: edge, width: s.width, height: s.height });
    }
    geom($('glazing'), { x: t, y: t, width: w-2*t, height: h-2*t, visibility: s.glass === 'Glass' ? 'visible' : 'hidden' });
    geom($('sofa'), { visibility: room ? 'visible' : 'hidden', transform: 'translate(' + rw.sofaX + ' ' + rw.sofaY + ')' });
    $('outer').textContent = w + ' × ' + h;
    $('mountVal').textContent = s.mount + ' cm';
    $('mount').value = s.mount;
    geom(grip, { 'aria-valuenow': s.mount, 'aria-valuetext': s.mount + ' centimetres' });
    grip.hidden = room;
    $('view-caption').textContent = room ? 'Sofa · 200 cm wide' : 'Slide the brass corner';
    $('caption').textContent = userImage ? 'Your photo · local preview' : 'Studio drawing · Example';
    $('selection').textContent = 'Shown: ' + s.width + ' × ' + s.height + ' cm piece. This button adds its size, moulding, mount and glazing.';
    positionGrip();
  }
  function choose(key, value) {
    s[key] = value;
    picked.add(key);
  }
  function setMount(value, deliberate = true) {
    const m = Math.min(D.limits.mount[1], Math.max(D.limits.mount[0], Math.round(value*2)/2));
    if (deliberate) choose('mount', m);
    else s.mount = m;
    display();
  }
  function adjust(key) {
    return key === 'ArrowUp' || key === 'ArrowRight' ? .5 : key === 'ArrowDown' || key === 'ArrowLeft' ? -.5 : 0;
  }
  function stopDemo() {
    demoPlayed = true;
    window.clearTimeout(demoTimer);
    window.cancelAnimationFrame(demoFrame);
    if (mountDuringDemo !== null) {
      s.mount = mountDuringDemo;
      mountDuringDemo = null;
      display();
    }
  }
  for (const event of ['pointerdown','keydown','wheel','touchstart','mousedown']) {
    document.addEventListener(event, stopDemo, { capture: true, passive: true });
  }
  function showDemo() {
    if (demoPlayed || calm.matches || document.hidden) return;
    mountDuringDemo = s.mount;
    const start = performance.now();
    let last = -1;
    function step(now) {
      if (demoPlayed || document.hidden || calm.matches) {
        stopDemo();
        return;
      }
      const t = Math.min(1, (now-start)/1500);
      const m = mountDuringDemo + 2 * Math.sin(Math.PI*t)**2;
      const next = Math.round(m*2)/2;
      if (next !== last) {
        setMount(next, false);
        last = next;
      }
      if (t < 1) demoFrame = requestAnimationFrame(step);
      else stopDemo();
    }
    demoFrame = requestAnimationFrame(step);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopDemo(); });
  if (calm.addEventListener) calm.addEventListener('change', stopDemo);
  else calm.addListener(stopDemo);
  $('mount').addEventListener('input', e => {
    stopDemo();
    setMount(+e.target.value);
  });
  $('less').onclick = () => setMount(s.mount-.5);
  $('more').onclick = () => setMount(s.mount+.5);
  const bump = () => setMount(s.mount >= D.limits.mount[1] ? 0 : s.mount + .5);
  grip.addEventListener('pointerdown', e => {
    if (hand || e.button !== 0) return;
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, initial: s.mount, moved: false, scale: Math.max(.5, scene.getScreenCTM().a) };
    grip.setPointerCapture(e.pointerId);
  });
  grip.addEventListener('pointermove', e => {
    if (!hand || e.pointerId !== hand.id) return;
    const dx = e.clientX - hand.x;
    const dy = e.clientY - hand.y;
    if (Math.hypot(dx,dy) < 4 && !hand.moved) return;
    hand.moved = true;
    setMount(hand.initial + (dx-dy) / (2*hand.scale));
  });
  grip.addEventListener('pointerup', e => {
    if (!hand || e.pointerId !== hand.id) return;
    const dx = e.clientX - hand.x;
    const dy = e.clientY - hand.y;
    if (hand.moved || Math.hypot(dx,dy) >= 4) {
      setMount(hand.initial + (dx-dy) / (2*hand.scale));
    } else bump();
    hand = null;
  });
  grip.addEventListener('lostpointercapture', () => { hand = null; });
  grip.addEventListener('pointercancel', () => { hand = null; });
  grip.addEventListener('keydown', e => {
    const n = adjust(e.key);
    if (n) setMount(s.mount + n);
    else if (e.key === 'Home') setMount(0);
    else if (e.key === 'End') setMount(12);
    else if (e.key === ' ' || e.key === 'Enter') bump();
    else return;
    e.preventDefault();
  });
  grip.addEventListener('click', e => { if (!e.detail) { if (!e.pointerType) bump(); } });
  $$('[data-profile]').forEach(button => {
    button.onclick = () => {
      choose('profile', button.dataset.profile);
      $$('[data-profile]').forEach(b => pressed(b, b === button));
      display();
    };
  });
  $$('[data-glass]').forEach(button => {
    button.onclick = () => {
      choose('glass', button.dataset.glass);
      $$('[data-glass]').forEach(b => pressed(b, b === button));
      display();
    };
  });
  function setRoom(next) {
    room = next;
    pressed($('closeview'), !room);
    pressed($('wallview'), room);
    display();
  }
  $('closeview').onclick = () => setRoom(false);
  $('wallview').onclick = () => setRoom(true);
  for (const k of ['width','height']) {
    $(k).addEventListener('input', () => {
      const input = $(k);
      const n = input.valueAsNumber;
      if (input.value && input.validity.valid) choose(k, D.tidy(n));
      else {
        picked.delete(k);
        s[k] = D.example[k];
      }
      display();
    });
  }
  $('adopt').onclick = () => {
    if (!validSize()) return;
    for (const k of ['width','height','profile','mount','glass']) picked.add(k);
    $('width').value = s.width;
    $('height').value = s.height;
    $('selection').textContent = 'Added: piece size, moulding, mount and glazing.';
  };
  function validSize() {
    for (const k of ['width','height']) {
      if (!$(k).validity.valid) {
        $(k).reportValidity();
        $(k).focus();
        return false;
      }
    }
    return true;
  }
  for (const k of ['kind','date']) {
    $(k).addEventListener('change', () => {
      if ($(k).value) choose(k, $(k).value);
      else picked.delete(k);
    });
  }
  function resetPhoto(message) {
    imageVersion++;
    userImage = false;
    picked.delete('photo');
    $('file').value = '';
    $('remove').hidden = true;
    $('photoArt').removeAttribute('href');
    $('photoArt').setAttribute('visibility','hidden');
    $('printing').setAttribute('visibility','visible');
    $('fileStatus').textContent = message;
    display();
  }
  $('remove').onclick = () => resetPhoto('Photo removed. The studio drawing is back.');
  $('file').addEventListener('change', async () => {
    const file = $('file').files[0];
    if (!file) return;
    const version = ++imageVersion;
    try {
      if (file.size > 20*1024*1024) throw new Error('Choose a photo smaller than 20 MB.');
      const bytes = new Uint8Array(await file.slice(0,16).arrayBuffer());
      const hex = Array.from(bytes, x => x.toString(16).padStart(2,'0')).join('');
      const type = hex.startsWith('89504e470d0a1a0a') ? 'image/png' : hex.startsWith('ffd8ff') ? 'image/jpeg' : hex.startsWith('47494638') ? 'image/gif' : hex.startsWith('52494646') && hex.slice(16,24)==='57454250' ? 'image/webp' : '';
      if (!type) throw new Error('Choose a JPEG, PNG, WebP or GIF photo.');
      const uri = await new Promise((resolve,reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file.slice(0,file.size,type));
      });
      const img = new Image();
      await new Promise((resolve,reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = uri;
      });
      if (version !== imageVersion) return;
      $('photoArt').setAttribute('href', uri);
      $('photoArt').setAttribute('visibility','visible');
      $('printing').setAttribute('visibility','hidden');
      userImage = true;
      picked.add('photo');
      $('remove').hidden = false;
      $('fileStatus').textContent = 'Photo previewed only on this device. Attach it yourself if you send the message.';
      display();
    } catch (error) {
      if (version === imageVersion) resetPhoto(error instanceof Error ? error.message : 'Could not open that image. Try a JPEG or PNG.');
    }
  });
  function openNote() {
    stopDemo();
    if (!validSize()) return;
    const text = D.draft(s, picked);
    $('messageText').textContent = text;
    $('mail').href = 'mailto:?subject=Framing%20enquiry&body=' + encodeURIComponent(text);
    $('sms').href = 'sms:?body=' + encodeURIComponent(text);
    $('copyStatus').textContent = '';
    $('bench').hidden = true;
    $('read').hidden = true;
    $('note').hidden = false;
    $('backTop').hidden = false;
    window.scrollTo(0,0);
    $('backTop').focus();
  }
  function closeNote() {
    $('note').hidden = true;
    $('backTop').hidden = true;
    $('bench').hidden = false;
    $('read').hidden = false;
    window.scrollTo(0,0);
    display();
    $('read').focus();
  }
  $('read').onclick = openNote;
  $('edit').onclick = closeNote;
  $('backTop').onclick = closeNote;
  $('copy').onclick = async () => {
    const value = $('messageText').textContent;
    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        ok = true;
      } catch (_) { /* Sandboxed previews may deny clipboard permission. */ }
    }
    if (!ok) {
      const range = document.createRange();
      range.selectNodeContents($('messageText'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { ok = document.execCommand('copy'); } catch (_) { /* Keep the text selected. */ }
    }
    $('copyStatus').textContent = ok ? 'Message copied.' : 'Message selected. Use your device’s Copy command.';
  };
  addEventListener('resize', positionGrip);
  if (window.ResizeObserver) new ResizeObserver(positionGrip).observe(scene);
  display();
  if (!calm.matches) demoTimer = window.setTimeout(showDemo, 900);
})();
