/* Static HTML is the first exposure. JavaScript only changes a study already on screen. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const model = { ...STUDY.sample };
  const chosen = { bearing: false };
  const picture = byId('picture');
  const frame = byId('miniature');
  const hour = byId('hour');
  const dialog = byId('enquiry');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ctx = Sun.context(model.site, model.date);
  let samples = Sun.daySamples(ctx);
  let lastModel = '';
  let showTimer = 0;
  let showFrame = 0;
  let ending = false;
  let activeDrag = null;
  let userMessage = '';

  function bearingLabel() {
    return Sun.direction(model.bearing) + ' · ' + String(model.bearing).padStart(3, '0') + '°';
  }

  function roomOrder() {
    const list = byId('room-order');
    const names = Sun.order(samples, model.bearing).map(room => room.name);
    [...list.children].forEach((li, i) => { li.textContent = names[i]; });
  }

  function draw(force = false) {
    const key = [model.site, model.date, model.bearing, model.minutes].join(':');
    if (!force && key === lastModel) return;
    lastModel = key;
    const sun = Sun.at(ctx, model.minutes);
    frame.innerHTML = Stage.render(model.bearing, sun);
    const status = sun.up <= 0 ? 'Sun below horizon' : Sun.facing(sun, model.bearing) > 0 ? 'Front in sun' : 'Front in shade';
    byId('lit').textContent = status;
    picture.classList.toggle('night', sun.up <= 0);
    byId('bearing-text').textContent = bearingLabel();
    byId('use-bearing-label').textContent = 'Use model bearing: ' + bearingLabel();
    picture.setAttribute('aria-valuenow', String(model.bearing));
    picture.setAttribute('aria-valuetext', Sun.direction(model.bearing) + ', ' + model.bearing + ' degrees');
    const stamp = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'UTC', day: 'numeric', month: 'short', year: '2-digit'
    }).format(new Date(model.date + 'T12:00:00Z'));
    byId('frame-site').textContent = (model.site === 'sydney' ? 'Sydney' : 'Cebu') + ' · ' + stamp;
    byId('window').textContent = Sun.span(Sun.windowFor(samples, model.bearing));
    byId('clock').textContent = Sun.clock(model.minutes);
    hour.value = String(model.minutes);
    hour.setAttribute('aria-valuetext', Sun.clock(model.minutes) + ' local time');
    roomOrder();
  }

  function stopShow() {
    ending = true;
    clearTimeout(showTimer);
    cancelAnimationFrame(showFrame);
  }

  function bearing(value, userSelected) {
    model.bearing = Sun.mod(Math.round(value), 360);
    if (userSelected) {
      chosen.bearing = true;
      byId('use-bearing').checked = true;
    }
    draw();
  }

  function setSiteDate() {
    const value = byId('study-date').value;
    model.site = byId('location').value;
    model.date = value && byId('study-date').validity.valid ? value : STUDY.sample.date;
    byId('study-date').value = model.date;
    ctx = Sun.context(model.site, model.date);
    samples = Sun.daySamples(ctx);
    draw(true);
  }

  // One cancellable motion, using precisely the same bearing/render path as a visitor.
  function startShow() {
    if (ending || document.hidden || reduced.matches) return;
    const start = performance.now();
    let previous = 0;
    function tick(t) {
      if (ending || document.hidden || reduced.matches) return;
      const ratio = Math.min(1, (t - start) / 1750);
      if (t - previous >= 45 || ratio === 1) {
        previous = t;
        bearing(STUDY.sample.bearing - 51 * Math.sin(Math.PI * ratio) ** 2, false);
      }
      if (ratio < 1) showFrame = requestAnimationFrame(tick);
    }
    showFrame = requestAnimationFrame(tick);
  }

  for (const event of ['pointerdown','keydown','wheel','touchstart','focusin']) {
    window.addEventListener(event, stopShow, { capture: true, passive: true, once: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopShow();
  });
  reduced.addEventListener('change', stopShow);
  if (!reduced.matches) showTimer = setTimeout(startShow, 790);

  picture.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    activeDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, base: model.bearing, moved: false };
    picture.setPointerCapture(event.pointerId);
  });
  picture.addEventListener('pointermove', event => {
    if (activeDrag?.id !== event.pointerId) return;
    const dx = event.clientX - activeDrag.x;
    const dy = event.clientY - activeDrag.y;
    if (!activeDrag.moved && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy))) return;
    activeDrag.moved = true;
    bearing(activeDrag.base + dx * 0.67, true);
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    picture.addEventListener(event, e => {
      if (activeDrag?.id === e.pointerId) activeDrag = null;
    });
  }
  picture.addEventListener('dragstart', e => e.preventDefault());
  picture.addEventListener('keydown', e => {
    const delta = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 45, PageDown: -45 }[e.key];
    if (delta !== undefined || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      bearing(e.key === 'Home' ? 0 : e.key === 'End' ? 359 : model.bearing + delta, true);
    }
  });
  byId('turn-left').addEventListener('click', () => bearing(model.bearing - 45, true));
  byId('turn-right').addEventListener('click', () => bearing(model.bearing + 45, true));
  byId('location').addEventListener('change', setSiteDate);
  byId('study-date').addEventListener('change', setSiteDate);
  hour.addEventListener('input', () => {
    model.minutes = Number(hour.value);
    draw();
  });

  function addChoices(target, list, name) {
    for (const item of list) {
      const label = document.createElement('label');
      label.className = 'check';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = name;
      input.value = item;
      label.append(input, document.createTextNode(item));
      target.append(label);
    }
  }
  addChoices(byId('room-fields'), STUDY.rooms, 'room');
  addChoices(byId('extra-fields'), STUDY.extras, 'extra');
  for (const key of STUDY.keys) byId('keys').append(new Option(key, key));
  byId('extra-fields').addEventListener('change', e => {
    if (!e.target.checked) return;
    [...byId('extra-fields').querySelectorAll('input')].forEach(box => {
      if (box !== e.target && (box.value === 'No extras' || e.target.value === 'No extras')) box.checked = false;
    });
  });
  byId('use-bearing').addEventListener('change', e => { chosen.bearing = e.target.checked; });

  function screen(review) {
    byId('fields').hidden = review;
    byId('message-view').hidden = !review;
    byId('dialog-title').textContent = review ? 'Your shoot enquiry' : 'Your shoot details';
    byId('dialog-title').tabIndex = -1;
    dialog.scrollTop = 0;
    byId('dialog-title').focus({ preventScroll: true });
  }

  function message() {
    const selected = name => [...dialog.querySelectorAll('input[name="' + name + '"]:checked')].map(el => el.value).join(', ');
    const date = byId('wanted-date').value;
    const formatted = date && byId('wanted-date').validity.valid ? new Intl.DateTimeFormat('en-AU', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
    }).format(new Date(date + 'T12:00:00Z')) : '';
    const lines = [
      ['Address area', byId('area').value.trim()],
      ['Front faces', byId('use-bearing').checked ? bearingLabel() : ''],
      ['Rooms', selected('room')],
      ['Requested date', formatted],
      ['Keys or access', byId('keys').value],
      ['Extras', selected('extra')]
    ];
    const result = ['Hi, could you give me a rough quote or suggest a visit for property photography?'];
    const missing = [];
    for (const [label, value] of lines) {
      if (value) result.push(label + ': ' + value);
      else missing.push(label === 'Front faces' ? 'front direction' : label.toLowerCase());
    }
    if (missing.length) result.push('Not said yet: ' + missing.join(', ') + '.');
    return result.join('\n');
  }

  byId('open-enquiry').addEventListener('click', () => {
    byId('use-bearing').checked = chosen.bearing;
    byId('status').textContent = '';
    dialog.showModal();
    screen(false);
  });
  byId('exit-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => byId('open-enquiry').focus());
  byId('edit').addEventListener('click', () => screen(false));
  byId('review').addEventListener('click', () => {
    if (!byId('wanted-date').reportValidity()) return;
    userMessage = message();
    byId('message').textContent = userMessage;
    const encoded = encodeURIComponent(userMessage);
    byId('mail').href = 'mailto:?subject=Property%20photography%20enquiry&body=' + encoded;
    const apple = /iP(?:hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    byId('sms').href = 'sms:' + (apple ? '&' : '?') + 'body=' + encoded;
    byId('status').textContent = '';
    screen(true);
  });

  byId('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(userMessage);
      byId('status').textContent = 'Message copied.';
      return;
    } catch {
      // A file opened offline may not get clipboard permission. Keep a selectable draft.
    }
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(byId('message'));
    selection.removeAllRanges();
    selection.addRange(range);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    byId('status').textContent = copied ? 'Message copied.' : 'Message selected. Use your device’s Copy command.';
  });
})();
