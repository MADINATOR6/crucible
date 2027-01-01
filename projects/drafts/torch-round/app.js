(function () {
  'use strict';
  const { spots, fields, toggle, closest, message } = window.TorchData;
  const el = id => document.getElementById(id);
  const model = el('model');
  const pins = Array.from(document.querySelectorAll('[data-pin]'));
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = 1;
  let included = [];
  let gesture = null;
  let timer = 0;
  let restoring = 0;
  let guided = true;
  let frame = 0;
  let beamX = spots[1].x;
  let beamY = spots[1].y;
  function moveBeam(x, y) {
    beamX = x;
    beamY = y;
    model.style.setProperty('--x', x + '%');
    model.style.setProperty('--y', y + '%');
    const dx = 1100 * x / 100 - 175;
    const dy = 904 * y / 100 - 800;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    const length = Math.hypot(dx, dy) + 66;
    el('torchBody').setAttribute('transform', 'translate(175 800) rotate(' + angle + ')');
    el('cone').setAttribute('d', 'M0 -6 L' + length + ' -64 L' + length + ' 64 L0 6Z');
  }
  function focusSpot(id, direct) {
    active = id;
    const spot = spots[id];
    if (direct !== false) moveBeam(spot.x, spot.y);
    pins.forEach((pin, i) => {
      pin.classList.toggle('active', i === id);
      pin.setAttribute('aria-pressed', String(i === id));
    });
    el('room').textContent = '0' + (id + 1) + ' / ' + spot.room;
    el('sign').textContent = spot.sign;
    el('spec-use').setAttribute('href', '#' + spot.glyph);
    el('area').value = String(id);
    const saved = included.indexOf(id) >= 0;
    el('keep').lastElementChild.textContent = saved ? 'Remove this sign' : 'Add this sign';
    el('keep').firstElementChild.textContent = saved ? '−' : '+';
    el('tag').textContent = saved ? 'In my notes' : guided ? 'Sample sign' : 'Not yet added';
  }
  function sweep(id) {
    if (!guided || document.hidden || media.matches) return;
    const fromX = beamX;
    const fromY = beamY;
    const target = spots[id];
    const start = performance.now();
    const bounds = model.getBoundingClientRect();
    function paint(now) {
      if (!guided || document.hidden || media.matches) return;
      const t = Math.min((now - start) / 470, 1);
      const q = t * t * (3 - 2 * t);
      const x = fromX + (target.x - fromX) * q;
      const y = fromY + (target.y - fromY) * q;
      const nearest = closest(x, y, bounds.width, bounds.height);
      if (nearest !== active) focusSpot(nearest, false);
      moveBeam(x, y);
      if (t < 1) frame = requestAnimationFrame(paint);
      else focusSpot(id);
    }
    frame = requestAnimationFrame(paint);
  }
  function stopShow() {
    if (!guided) return;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    clearTimeout(restoring);
    guided = false;
    focusSpot(active);
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
      window.removeEventListener(type, stopShow, true);
    }
  }
  function renderNotes() {
    el('notelist').textContent = '';
    included.forEach(id => {
      const item = document.createElement('li');
      item.textContent = spots[id].room + ': ' + spots[id].sign.toLowerCase();
      el('notelist').appendChild(item);
    });
    el('count').textContent = included.length + (included.length === 1 ? ' sign' : ' signs');
    pins.forEach((pin, i) => pin.classList.toggle('kept', included.indexOf(i) >= 0));
    focusSpot(active);
  }
  pins.forEach((pin, id) => {
    pin.addEventListener('click', () => {
      stopShow();
      focusSpot(id);
    });
    pin.addEventListener('keydown', event => {
      const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      stopShow();
      const next = (id + direction + pins.length) % pins.length;
      pins[next].focus();
      focusSpot(next);
    });
  });
  el('area').addEventListener('change', () => {
    stopShow();
    focusSpot(Number(el('area').value));
  });
  function aimAt(event) {
    const bounds = model.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, 100 * (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(100, 100 * (event.clientY - bounds.top) / bounds.height));
    const id = closest(x, y, bounds.width, bounds.height);
    if (id !== active) focusSpot(id, false);
    moveBeam(x, y);
  }
  model.addEventListener('pointerdown', event => {
    if (event.button !== 0 || gesture !== null) return;
    stopShow();
    gesture = { id: event.pointerId, button: event.target.closest('.pin'), x: event.clientX, y: event.clientY, moved: false };
    if (!gesture.button) {
      model.setPointerCapture(event.pointerId);
      aimAt(event);
    }
  });
  model.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 6) {
      gesture.moved = true;
      if (!model.hasPointerCapture(event.pointerId)) model.setPointerCapture(event.pointerId);
      aimAt(event);
    }
  });
  model.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    if (gesture.moved || !gesture.button) focusSpot(active);
    gesture = null;
  });
  model.addEventListener('pointercancel', () => {
    gesture = null;
    focusSpot(active);
  });
  el('keep').addEventListener('click', () => {
    stopShow();
    included = toggle(included, active);
    renderNotes();
  });
  function draft() {
    const answers = { other: el('other').value };
    fields.forEach(([key]) => { answers[key] = el(key).value; });
    const body = message(included, answers);
    el('draft').textContent = body;
    el('mail').setAttribute('href', 'mailto:?subject=Home%20pest%20inspection%20enquiry&body=' + encodeURIComponent(body));
    el('sms').setAttribute('href', 'sms:?body=' + encodeURIComponent(body));
    return body;
  }
  el('read').addEventListener('click', () => {
    stopShow();
    draft();
    el('round').hidden = true;
    el('message').hidden = false;
    el('msg-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  el('back').addEventListener('click', () => {
    el('message').hidden = true;
    el('round').hidden = false;
    el('read').focus();
  });
  el('detail-link').addEventListener('click', event => {
    event.preventDefault();
    el('visit-details').focus();
    el('visit-details').scrollIntoView({ block: 'start' });
  });
  el('review').addEventListener('click', () => el('draft').focus());
  [el('other')].concat(fields.map(([key]) => el(key))).forEach(input => {
    input.addEventListener('input', draft);
    input.addEventListener('change', draft);
  });
  function selectDraft() {
    const range = document.createRange();
    range.selectNodeContents(el('draft'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
  el('copy').addEventListener('click', async () => {
    const body = draft();
    try {
      if (!navigator.clipboard) throw new Error('Use selection');
      await navigator.clipboard.writeText(body);
      el('share-status').textContent = 'Message copied. Paste it into an enquiry when ready.';
    } catch (_) {
      selectDraft();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch (_) {}
      el('share-status').textContent = copied ? 'Message copied. Paste it into an enquiry when ready.' : 'Message selected. Use your device’s Copy command.';
    }
  });
  // One short demonstration, never recorded as an observation. No idle frame loop.
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    window.addEventListener(type, stopShow, { capture: true, passive: true });
  }
  if (!media.matches) {
    timer = setTimeout(() => sweep(0), 670);
    restoring = setTimeout(() => sweep(1), 1740);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !guided) return;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    clearTimeout(restoring);
    focusSpot(1);
  });
  media.addListener(() => {
    if (!media.matches) return;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    clearTimeout(restoring);
    if (guided) focusSpot(1);
  });
  focusSpot(1);
})();
