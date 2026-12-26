(() => {
  'use strict';
  const D = FrameData;
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const wall = $('wall');
  const reader = $('reader');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // What is on the wall, and which of it the visitor really chose.
  const s = { ...D.example, kind: '', date: '' };
  const picked = new Set();
  let photo = null;          // { uri, width, height, name } of the visitor's own picture
  let z = 0;                 // 0 close, 1 back in the room
  const past = [];

  // ---------- Undo ----------
  function snapshot() {
    return { s: { ...s }, picked: [...picked], photo };
  }
  function remember() {
    past.push(snapshot());
    if (past.length > 60) past.shift();
  }
  function undo() {
    const last = past.pop();
    if (!last) return;
    const profile = s.profile;
    Object.assign(s, last.s);
    picked.clear();
    last.picked.forEach(k => picked.add(k));
    photo = last.photo;
    $('width').value = picked.has('width') ? s.width : '';
    $('height').value = picked.has('height') ? s.height : '';
    $('date').value = s.date;
    showPhoto();
    if (profile !== s.profile) changeRails(profile);
    display();
    say(past.length ? 'Undone.' : 'Undone. The wall shows the example again.');
    if (!past.length && document.activeElement === document.body) $('step').focus({ preventScroll: true });
  }

  // ---------- Drawing: everything follows from s ----------
  const scale = () => $('surface').getBoundingClientRect().width / (s.width + 2 * s.mount);
  function text(id, value) {
    if ($(id).textContent !== value) $(id).textContent = value;
  }
  function display() {
    const [w, h] = D.outside(s);
    const [fw, fh] = D.reach(s);
    const profile = D.profiles[s.profile];
    const values = {
      '--w': s.width,
      '--h': s.height,
      '--mount': s.mount,
      '--face': profile.face,
      '--lift': D.lift(h),
      '--fw': fw,
      '--fh': fh,
      '--flift': D.lift(fh),
      '--span': D.fitWall(fw, fh).span
    };
    for (const [name, value] of Object.entries(values)) wall.style.setProperty(name, value);
    wall.classList.toggle('no-mount', s.mount === 0);
    wall.classList.toggle('no-glass', s.glass !== 'Glass');

    const example = picked.size === 0;
    text('across', (example ? 'Example ' : '') + w + ' cm');
    text('down', h + ' cm');
    text('pencil', 'mount ' + s.mount + ' cm');
    fitPencil();
    const mount = s.mount ? 'mount ' + s.mount + ' cm' : 'no mount';
    text('tagName', photo ? 'Your picture' : 'Finch and reeds');
    text('tagPiece', (picked.has('width') || picked.has('height') ? '' : 'Example, ') + s.width + ' × ' + s.height + ' cm');
    text('tagFrame', profile.name + ', ' + mount);
    text('tagGlass', s.glass === 'Glass' ? 'Behind glass' : 'No glass');
    text('tagOut', w + ' × ' + h + ' cm');

    const corner = $('corner');
    corner.setAttribute('aria-valuenow', s.mount);
    corner.setAttribute('aria-valuetext', s.mount ? s.mount + ' centimetres, outside ' + w + ' by ' + h : 'no mount, outside ' + w + ' by ' + h);
    $('surface').setAttribute('aria-pressed', String(s.glass === 'Glass'));
    text('pane', s.glass === 'Glass' ? 'Take glass out' : 'Put glass in');
    all('[data-profile]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.profile === s.profile)));
    $('undo').hidden = past.length === 0;
    if (!reader.hidden) displayLabel();
  }

  // The mount's own measure stands on it only where there is room for words.
  function fitPencil() {
    $('pencil').hidden = s.mount * scale() < 27;
  }
  wall.addEventListener('transitionend', e => { if (e.target === wall) fitPencil(); });
  window.addEventListener('resize', fitPencil);

  // The old moulding stays underneath until the four new sides have arrived.
  let leaving = null;
  let leavingTimer = 0;
  function clearLeaving() {
    window.clearTimeout(leavingTimer);
    if (leaving) leaving.remove();
    leaving = null;
    $('rails').classList.remove('arrive');
  }
  function changeRails(before) {
    const rails = $('rails');
    clearLeaving();
    if (!calm.matches) {
      leaving = rails.cloneNode(true);
      leaving.removeAttribute('id');
      leaving.style.setProperty('--face', D.profiles[before].face);
      rails.before(leaving);
      rails.classList.add('arrive');
      leavingTimer = window.setTimeout(clearLeaving, 900);
    }
    rails.classList.remove(...Object.keys(D.profiles));
    rails.classList.add(s.profile);
  }

  let sayTimer = 0;
  function say(message) {
    $('say').textContent = message;
    window.clearTimeout(sayTimer);
    sayTimer = window.setTimeout(() => { $('say').textContent = ''; }, 2200 + message.length * 55);
  }

  // ---------- Choosing ----------
  function setMount(value) {
    s.mount = value;
    picked.add('mount');
    display();
  }
  function setProfile(name) {
    if (name === s.profile && picked.has('profile')) return;
    remember();
    const before = s.profile;
    s.profile = name;
    picked.add('profile');
    if (before !== name) changeRails(before);
    display();
  }
  function toggleGlass() {
    remember();
    s.glass = s.glass === 'Glass' ? 'No glass' : 'Glass';
    picked.add('glass');
    display();
  }
  all('[data-profile]').forEach(b => b.addEventListener('click', () => setProfile(b.dataset.profile)));
  $('pane').addEventListener('click', toggleGlass);
  $('surface').addEventListener('click', toggleGlass);
  $('undo').addEventListener('click', undo);

  // ---------- The example shows itself once ----------
  let shown = false;
  let showTimer = 0;
  let showFrame = 0;
  let showing = false;
  function endShow() {
    shown = true;
    window.clearTimeout(showTimer);
    window.cancelAnimationFrame(showFrame);
    if (showing) {
      showing = false;
      $('corner').classList.remove('demoing');
      s.mount = D.example.mount;
      display();
    }
  }
  function show() {
    if (shown || calm.matches || document.hidden) return;
    showing = true;
    $('corner').classList.add('demoing');
    const start = performance.now();
    const frame = now => {
      if (!showing) return;
      const t = (now - start) / 2300;
      if (t >= 1) {
        endShow();
        return;
      }
      // Out to 9 cm, a short rest, and back to the true example.
      const wave = Math.min(1, 1.25 * Math.sin(Math.PI * Math.max(0, t)));
      const eased = wave * wave * (3 - 2 * wave);
      const next = Math.round((D.example.mount + 5 * eased) * 10) / 10;
      if (next !== s.mount) {
        s.mount = next;
        display();
      }
      showFrame = window.requestAnimationFrame(frame);
    };
    showFrame = window.requestAnimationFrame(frame);
  }
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    window.addEventListener(type, endShow, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) endShow(); });
  calm.addEventListener('change', endShow);

  // ---------- Pulling a corner ----------
  let hand = null;
  all('.corner').forEach(corner => {
    corner.addEventListener('pointerdown', e => {
      if (hand || pinch.size > 1 || e.button !== 0) return;
      hand = {
        id: e.pointerId, x: e.clientX, y: e.clientY, start: s.mount, moved: false, scale: scale(),
        sideX: +corner.dataset.x, sideY: +corner.dataset.y, before: snapshot()
      };
      corner.setPointerCapture(e.pointerId);
    });
    corner.addEventListener('pointermove', e => {
      if (!hand || e.pointerId !== hand.id) return;
      const dx = e.clientX - hand.x;
      const dy = e.clientY - hand.y;
      if (!hand.moved && Math.hypot(dx, dy) < 6) return;
      if (!hand.moved) {
        hand.moved = true;
        past.push(hand.before);
      }
      const next = D.pull(hand.start, dx / hand.scale, dy / hand.scale, hand.sideX, hand.sideY);
      if (next !== s.mount || !picked.has('mount')) setMount(next);
    });
    const drop = e => {
      if (!hand || e.pointerId !== hand.id) return;
      if (e.type === 'pointerup' && !hand.moved) {
        past.push(hand.before);
        setMount(D.step(s.mount));
      }
      hand = null;
    };
    corner.addEventListener('pointerup', drop);
    corner.addEventListener('pointercancel', drop);
    corner.addEventListener('lostpointercapture', drop);
  });
  const keys = { ArrowUp: .5, ArrowRight: .5, ArrowDown: -.5, ArrowLeft: -.5, PageUp: 2, PageDown: -2, Home: -99, End: 99 };
  let keyTime = 0;
  $('corner').addEventListener('keydown', e => {
    let next;
    if (e.key in keys) next = D.clampMount(s.mount + keys[e.key]);
    else if (e.key === 'Enter' || e.key === ' ') next = D.step(s.mount);
    else return;
    e.preventDefault();
    // A run of key presses is one step back.
    if (e.timeStamp - keyTime > 900 || !picked.has('mount')) remember();
    keyTime = e.timeStamp;
    setMount(next);
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/INPUT/.test(e.target.tagName)) {
      e.preventDefault();
      undo();
    }
    if (e.key === 'Escape' && !reader.hidden) closeLabel();
  });
  document.addEventListener('dragstart', e => e.preventDefault());

  // ---------- Stepping back and coming closer ----------
  function walk(next, byHand) {
    z = Math.min(1, Math.max(0, next));
    wall.classList.toggle('by-hand', Boolean(byHand));
    wall.classList.toggle('away', z > .5);
    wall.style.setProperty('--z', z.toFixed(3));
    text('step', z > .5 ? 'Come closer' : 'Step back');
    fitPencil();
  }
  $('step').addEventListener('click', () => walk(z > .5 ? 0 : 1));
  wall.addEventListener('wheel', e => {
    e.preventDefault();
    walk(z + e.deltaY * (e.deltaMode ? .03 : .0014), true);
  }, { passive: false });
  // Two fingers do the same.
  const pinch = new Map();
  let spread = 0;
  const distance = () => {
    const [a, b] = [...pinch.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  wall.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.size === 2) spread = distance();
  }, true);
  wall.addEventListener('pointermove', e => {
    if (!pinch.has(e.pointerId)) return;
    pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.size !== 2 || hand) return;
    const now = distance();
    walk(z - (now - spread) / 220, true);
    spread = now;
  }, true);
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, e => pinch.delete(e.pointerId), true);

  // ---------- The visitor's own picture: stays on this device ----------
  function showPhoto() {
    const img = $('photo');
    if (photo) img.src = photo.uri;
    else img.removeAttribute('src');
    img.hidden = !photo;
    $('finch').hidden = Boolean(photo);
    text('mineText', photo ? 'Another picture' : 'Use my picture');
  }
  async function readPhoto(file) {
    if (file.size > 20 * 1024 * 1024) throw new Error('That file is over 20 MB. Try a smaller photo.');
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const hex = Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
    let type = '';
    if (hex.startsWith('89504e470d0a1a0a')) type = 'image/png';
    else if (hex.startsWith('ffd8ff')) type = 'image/jpeg';
    else if (hex.startsWith('47494638')) type = 'image/gif';
    else if (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250') type = 'image/webp';
    if (!type) throw new Error('That is not a photo this page can open. Try a JPEG or PNG.');
    const uri = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('That photo could not be read. Try another one.'));
      r.readAsDataURL(file.slice(0, file.size, type));
    });
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('That photo could not be opened. Try a JPEG or PNG.'));
      img.src = uri;
    });
    return { uri, width: img.naturalWidth, height: img.naturalHeight };
  }
  let photoTurn = 0;
  $('file').addEventListener('change', async () => {
    const file = $('file').files[0];
    $('file').value = '';
    if (!file) return;
    const turn = ++photoTurn;
    try {
      const next = await readPhoto(file);
      if (turn !== photoTurn) return;
      remember();
      photo = next;
      picked.add('photo');
      const own = picked.has('width') || picked.has('height');
      if (!own) [s.width, s.height] = D.likePhoto(next.width, next.height);
      showPhoto();
      display();
      say(own ? 'Your picture is up. It stays on this device.' : 'Your picture is up and stays on this device. Its size here is a guess: put the real one on the label.');
    } catch (error) {
      if (turn === photoTurn) say(error.message);
    }
  });

  // ---------- The label, large ----------
  function displayLabel() {
    const profile = D.profiles[s.profile];
    text('lineProfile', profile.name + ', ' + profile.face + ' cm wide');
    text('lineMount', s.mount ? s.mount + ' cm on each side' : 'No mount');
    text('lineGlass', s.glass === 'Glass' ? 'With glass' : 'No glass');
    $('width').placeholder = s.width;
    $('height').placeholder = s.height;
    for (const line of all('[data-line]')) {
      const names = line.dataset.line === 'size' ? ['width', 'height'] : [line.dataset.line];
      line.classList.toggle('example', !names.every(k => picked.has(k)));
    }
    all('[data-kind]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === s.kind)));
    const message = D.draft(s, picked);
    if ($('message').textContent !== message) {
      $('message').textContent = message;
      $('mail').href = 'mailto:?subject=Framing%20enquiry&body=' + encodeURIComponent(message);
      $('sms').href = 'sms:?body=' + encodeURIComponent(message);
      $('copied').textContent = '';
    }
  }
  function openLabel() {
    reader.hidden = false;
    wall.inert = true;
    walk(0);
    wall.classList.add('reading');
    wall.style.setProperty('--p', 1);
    displayLabel();
    reader.scrollTop = 0;
    $('readerTitle').focus({ preventScroll: true });
  }
  function closeLabel() {
    reader.hidden = true;
    wall.inert = false;
    wall.classList.remove('reading');
    wall.style.setProperty('--p', 0);
    display();
    $('open').focus({ preventScroll: true });
  }
  $('open').addEventListener('click', openLabel);
  $('back').addEventListener('click', closeLabel);

  all('[data-keep]').forEach(button => button.addEventListener('click', () => {
    remember();
    for (const k of button.dataset.keep.split(' ')) {
      picked.add(k);
      if (k === 'width' || k === 'height') $(k).value = s[k];
    }
    checkSizes();
    display();
    // The button is gone now: the next thing to decide gets the focus.
    const next = all('.line.example .keep')[0] || $('copy');
    next.focus({ preventScroll: true });
  }));

  // While typing: a good value goes on the wall at once, anything else leaves the example there.
  function checkSizes() {
    const bad = ['width', 'height'].filter(k => !$(k).validity.valid);
    for (const k of ['width', 'height']) $(k).setAttribute('aria-invalid', String(bad.includes(k)));
    $('wrong').hidden = bad.length === 0;
    if (bad.length) {
      text('wrong', $(bad[0]).validity.rangeOverflow
        ? 'This wall has room for 200 × 150 cm. Tell the framer larger sizes yourself.'
        : 'Give the size in centimetres, from 1 up, with one decimal at most.');
    }
  }
  for (const k of ['width', 'height']) {
    const input = $(k);
    let fresh = true;
    input.addEventListener('focus', () => { fresh = true; });
    input.addEventListener('input', () => {
      if (fresh) remember();
      fresh = false;
      if (input.value && input.validity.valid) {
        s[k] = D.tidy(input.valueAsNumber);
        picked.add(k);
      } else {
        picked.delete(k);
        const guess = photo ? D.likePhoto(photo.width, photo.height) : [D.example.width, D.example.height];
        s[k] = guess[k === 'width' ? 0 : 1];
      }
      checkSizes();
      display();
    });
  }
  all('[data-kind]').forEach(b => b.addEventListener('click', () => {
    remember();
    s.kind = s.kind === b.dataset.kind ? '' : b.dataset.kind;
    if (s.kind) picked.add('kind');
    else picked.delete('kind');
    display();
  }));
  $('date').addEventListener('change', () => {
    remember();
    s.date = $('date').value;
    if (s.date) picked.add('date');
    else picked.delete('date');
    display();
  });

  $('copy').addEventListener('click', async () => {
    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText($('message').textContent);
        ok = true;
      } catch (_) { /* A sandboxed page may not use the clipboard. */ }
    }
    if (!ok) {
      const range = document.createRange();
      range.selectNodeContents($('message'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        ok = document.execCommand('copy');
      } catch (_) { /* The text stays selected. */ }
    }
    $('copied').textContent = ok ? 'Copied.' : 'The message is selected. Copy it with your device’s own Copy.';
  });

  display();
  if (!calm.matches) showTimer = window.setTimeout(show, 1000);
})();
