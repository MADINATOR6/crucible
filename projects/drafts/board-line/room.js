(function () {
  'use strict';
  const data = window.BoardData;
  const get = id => document.getElementById(id);
  const plate = Array.from(document.querySelectorAll('.plate'));
  const keys = Array.from(document.querySelectorAll('[data-preset]'));
  const stage = get('stage');
  const rail = get('grip');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let viewed = 1;
  let picked = null;
  let timers = [];
  let grip = null;
  let suppressTap = false;

  function paint(i, commit) {
    viewed = i;
    if (commit) picked = i;
    const s = data.shapes[viewed];
    plate.forEach((el, n) => { el.hidden = n !== viewed; });
    keys.forEach((el, n) => {
      el.classList.toggle('is-view', n === viewed);
      el.setAttribute('aria-pressed', String(n === picked));
    });
    get('serial').textContent = '0' + (i + 1) + ' / 03';
    get('caption').textContent = picked === null ? 'Example outline' : 'Your outline';
    get('model').textContent = s.name;
    document.querySelector('.mini-profile path').setAttribute('d', keys[i].querySelector('.wave path').getAttribute('d'));
    get('features').textContent = s.nose + ' nose · ' + s.tail + ' tail';
    get('length').textContent = data.feet(s.length);
    get('width').textContent = data.width(s.width);
    get('lengthcm').textContent = data.metric(s.length);
    get('widthcm').textContent = data.metric(s.width);
    get('volume').textContent = data.litres(s) + ' L';
    if (commit) {
      get('live').textContent = s.name + ', ' + s.wave + ' wave study. ' + data.feet(s.length) + ' by ' + data.width(s.width) + ', about ' + data.litres(s) + ' litres.';
    }
  }
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    rail.classList.remove('demo');
    if (picked === null) paint(1, false);
  }
  // The show is cut on first input; nothing in it counts as a customer choice.
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(t => {
    window.addEventListener(t, stop, {once: true, capture: true, passive: true});
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  const calmChanged = e => {
    if (e.matches) stop();
  };
  if (calm.addEventListener) calm.addEventListener('change', calmChanged);
  else if (calm.addListener) calm.addListener(calmChanged);
  paint(1, false);
  if (!calm.matches && !document.hidden) {
    timers.push(setTimeout(() => {
      rail.classList.add('demo');
      paint(0, false);
    }, 850));
    timers.push(setTimeout(stop, 2050));
  }

  keys.forEach((button, i) => {
    button.addEventListener('click', () => {
      stop();
      paint(i, true);
    });
    button.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const next = (i + (e.key === 'ArrowRight' ? 1 : 2)) % 3;
      keys[next].focus();
      paint(next, true);
    });
  });
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 || grip) return;
    grip = {id: e.pointerId, start: e.clientX, y: e.clientY, index: viewed, moved: false};
    suppressTap = false;
    if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!grip || e.pointerId !== grip.id) return;
    const dx = e.clientX - grip.start;
    if (Math.abs(dx) < 6) return;
    if (Math.abs(dx) < Math.abs(e.clientY - grip.y)) return;
    grip.moved = true;
    const step = Math.max(29, Math.min(100, stage.clientWidth * .12));
    const i = Math.max(0, Math.min(2, grip.index + Math.round(dx / step)));
    if (i !== viewed || (picked === null && Math.abs(dx) >= step / 2)) paint(i, true);
  });
  stage.addEventListener('pointerup', e => {
    if (!grip || e.pointerId !== grip.id) return;
    suppressTap = grip.moved;
    grip = null;
  });
  stage.addEventListener('pointercancel', () => { grip = null; });
  stage.addEventListener('lostpointercapture', () => { grip = null; });
  stage.addEventListener('click', () => {
    if (!suppressTap) {
      stop();
      paint((viewed + 1) % 3, true);
    }
    suppressTap = false;
  });
  rail.addEventListener('keydown', e => {
    const k = e.key;
    if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'Home' && k !== 'End') return;
    e.preventDefault();
    const i = k === 'Home' ? 0 : k === 'End' ? 2 : (viewed + (k === 'ArrowRight' ? 1 : 2)) % 3;
    paint(i, true);
  });

  let lastNote = '';
  function writeNote() {
    const answers = {};
    data.fields.forEach(pair => {
      const input = get(pair[0]);
      const value = input.value.trim();
      if (input.checkValidity() && value) {
        if (pair[0] === 'when') {
          const parts = value.split('-');
          const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
          answers.when = dt.toLocaleDateString('en-AU', {day:'numeric',month:'short',year:'numeric'});
        } else answers[pair[0]] = value;
      }
    });
    lastNote = data.docket(picked, answers);
    const note = get('note');
    note.textContent = '';
    lastNote.split('\n\n').forEach(text => {
      const p = document.createElement('p');
      p.textContent = text;
      if (text.indexOf('Not said yet:') === 0) p.className = 'missing';
      note.appendChild(p);
    });
    get('mail').href = 'mailto:?subject=' + encodeURIComponent('A custom surfboard enquiry') + '&body=' + encodeURIComponent(lastNote);
    // The visitor picks their own recipient and decides whether to send.
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    get('sms').href = (ios ? 'sms:&body=' : 'sms:?body=') + encodeURIComponent(lastNote);
    get('copyStatus').textContent = 'Drafts open without a recipient. Nothing is sent here.';
  }
  get('read').addEventListener('click', () => {
    stop();
    writeNote();
    get('bay').hidden = true;
    get('message').hidden = false;
    window.scrollTo(0,0);
    get('msgtitle').focus();
  });
  get('back').addEventListener('click', () => {
    get('message').hidden = true;
    get('bay').hidden = false;
    rail.focus();
    window.scrollTo(0,0);
  });
  data.fields.forEach(pair => get(pair[0]).addEventListener('input', writeNote));
  get('done').addEventListener('click', () => {
    for (const pair of data.fields) {
      const el = get(pair[0]);
      if (!el.reportValidity()) return;
    }
    writeNote();
    get('extra').open = false;
    get('msgtitle').focus();
    window.scrollTo(0,0);
  });
  get('copy').addEventListener('click', async () => {
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(lastNote);
        ok = true;
      }
    } catch (_) { /* The containing app can disable clipboard permission. */ }
    if (!ok) {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(get('note'));
      selection.removeAllRanges();
      selection.addRange(range);
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      if (ok) selection.removeAllRanges();
    }
    get('copyStatus').textContent = ok ? 'Message copied.' : 'Your message is selected. Use your device’s Copy command.';
  });
})();
