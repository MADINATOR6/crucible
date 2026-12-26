/* The shaping bay: the hand, the weight, the pencil and the order card. */
(function () {
  'use strict';
  const data = window.BoardData;
  const foam = window.Foam;
  const get = id => document.getElementById(id);
  const keys = Object.keys(data.limits);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const standing = window.matchMedia('(max-aspect-ratio: 1/1)');
  const example = data.shapes[1];

  const board = get('board');
  const canvas = get('foam');
  const grips = Array.from(document.querySelectorAll('.grip'));
  const tailButtons = Array.from(document.querySelectorAll('.tail'));
  const startButtons = Array.from(document.querySelectorAll('[data-start]'));

  const pick = from => ({
    length: from.length,
    width: from.width,
    noseWidth: from.noseWidth,
    tailWidth: from.tailWidth,
    tail: from.tail,
    thickness: from.thickness
  });
  let target = pick(example); // where the outline is going
  let now = pick(example); // what is on the racks at this moment
  let end = Object.assign({}, data.tails[now.tail]); // the tail end, blended
  let speed = {length: 0, width: 0, noseWidth: 0, tailWidth: 0};
  let chosen = false; // true once the visitor has pulled or tapped
  const before = []; // for Undo
  let hold = null; // the running drag
  let showing = false; // the example is being pulled by itself
  let feel = [6.2, 0.8]; // speed and damping of the foam

  /* ---- Drawing ---- */

  const context = canvas.getContext('2d');
  const pictures = {};
  function paint(sharp) {
    const box = board.getBoundingClientRect();
    if (!context || !box.width) return;
    const upright = standing.matches;
    const size = box.width * box.height;
    const most = sharp ? 2300000 : 620000;
    const scale = Math.min(sharp ? window.devicePixelRatio || 1 : 1, Math.sqrt(most / size));
    const w = Math.round(box.width * scale);
    const h = Math.round(box.height * scale);
    const kind = sharp ? 'sharp' : 'quick';
    let picture = pictures[kind];
    if (!picture || picture.width !== w || picture.height !== h) {
      picture = context.createImageData(w, h);
      pictures[kind] = picture;
    }
    const view = {along: upright ? h : w, across: upright ? w : h, ppi: (upright ? h : w) / 86, upright};
    foam.paint(Object.assign({}, now, {tailEnd: end}), data, view, picture.data);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    context.putImageData(picture, 0, 0);
    board.classList.add('drawn');
  }

  const pencil = text => text.replace(/′/g, "'").replace(/″/g, '"');
  const cm = data.cm;
  const put = (id, text) => {
    const el = get(id);
    if (el.textContent !== text) el.textContent = text;
  };
  const place = (el, x, y) => {
    el.style.setProperty('--x', x.toFixed(3));
    el.style.setProperty('--y', y.toFixed(3));
  };

  /* Everything written follows the outline that lies there now. */
  function write() {
    const m = data.measured(now);
    put('pLength', pencil(data.feet(m.length)));
    put('pWidth', pencil(data.width(m.width)));
    put('pThick', pencil(data.width(m.thickness)));
    put('cLength', cm(m.length));
    put('cWidth', cm(m.width));
    put('cThick', cm(m.thickness));
    put('pLitres', String(data.litres(m)));
    put('sNose', pencil(data.width(m.noseWidth)));
    put('sTail', pencil(data.width(m.tailWidth)));
    put('waveWords', data.waveWords(m));
    get('example').hidden = chosen;

    const half = now.length / 2;
    place(get('gLength'), half, 0);
    place(get('gWidth'), data.widePoint(now), now.width / 2);
    place(get('gNose'), half - 12, now.noseWidth / 2);
    place(get('gTail'), 12 - half, now.tailWidth / 2);
    place(get('sNose').parentNode, half - 12, now.noseWidth / 2);
    place(get('sTail').parentNode, 12 - half, now.tailWidth / 2);
    place(get('sWidth').parentNode, data.widePoint(now), now.width / 2);

    // The mark on the tape slides from the first outline to the last.
    const at = data.steepness(now) * 2;
    const i = Math.min(1, Math.floor(at));
    const a = startButtons[i];
    const b = startButtons[i + 1];
    const upright = standing.matches;
    const middle = el => upright ? el.offsetTop + el.offsetHeight / 2 : el.offsetLeft + el.offsetWidth / 2;
    const spot = middle(a) + (middle(b) - middle(a)) * (at - i);
    get('mark').style.left = upright ? '' : spot.toFixed(1) + 'px';
    get('mark').style.top = upright ? spot.toFixed(1) + 'px' : '';
  }

  /* What is settled: spoken values and pressed states follow the target. */
  function settleControls() {
    const m = data.measured(target);
    for (const grip of grips) {
      const key = grip.dataset.key;
      const value = m[key];
      const said = key === 'length' ? data.feet(value).replace('′', ' foot').replace('″', ' inches') : data.width(value).replace('″', ' inches');
      grip.setAttribute('aria-valuenow', value);
      grip.setAttribute('aria-valuetext', said + ', ' + data.metric(value));
    }
    for (const button of tailButtons) button.setAttribute('aria-pressed', String(button.dataset.tail === target.tail));
    startButtons.forEach((button, i) => {
      const s = data.shapes[i];
      const same = s.tail === target.tail && s.thickness === target.thickness && keys.every(key => s[key] === m[key]);
      button.setAttribute('aria-pressed', String(same));
    });
    get('undo').hidden = before.length === 0;
    get('again').hidden = !chosen;
  }

  /* ---- One loop, only while the foam moves ---- */

  let frame = 0;
  let last = 0;
  function wake() {
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  function tick(time) {
    frame = 0;
    const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
    last = time;
    let moving = Boolean(hold);
    const steps = 4;
    const s = dt / steps;
    for (let n = 0; n < steps; n += 1) {
      for (const key of keys) {
        const pull = feel[0] * feel[0] * (target[key] - now[key]) - 2 * feel[1] * feel[0] * speed[key];
        speed[key] += pull * s;
        now[key] += speed[key] * s;
      }
    }
    for (const key of keys) {
      if (Math.abs(target[key] - now[key]) > 0.012 || Math.abs(speed[key]) > 0.05) moving = true;
    }
    const goal = data.tails[target.tail];
    const share = 1 - Math.exp(-9 * dt);
    for (const part of ['end', 'round', 'notch']) {
      end[part] += (goal[part] - end[part]) * share;
      if (Math.abs(goal[part] - end[part]) > 0.02) moving = true;
    }
    if (!moving) {
      land();
      return;
    }
    now.tail = target.tail;
    now.thickness = target.thickness;
    write();
    paint(false);
    if (!frame) frame = requestAnimationFrame(tick);
  }
  /* Arrive exactly and draw the sharp picture. */
  function land() {
    now = pick(target);
    end = Object.assign({}, data.tails[now.tail]);
    for (const key of keys) speed[key] = 0;
    write();
    paint(true);
  }
  function go(weight) {
    feel = weight || [6.2, 0.8];
    settleControls();
    if (calm.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      land();
    } else wake();
  }

  /* ---- Choosing ---- */

  const remember = () => before.push({target: pick(target), chosen});
  const limit = (key, value) => Math.min(data.limits[key].max, Math.max(data.limits[key].min, value));
  function say() {
    const m = data.measured(target);
    get('live').textContent = data.feet(m.length) + ' by ' + data.width(m.width) + ', ' + m.tail + ' tail, about ' + data.litres(m) + ' litres. Often drawn for ' + data.waveWords(m) + '.';
  }
  function choose(change) {
    stopShow();
    remember();
    Object.assign(target, change);
    chosen = true;
    go();
    say();
  }
  startButtons.forEach((button, i) => button.addEventListener('click', () => choose(pick(data.shapes[i]))));
  tailButtons.forEach(button => button.addEventListener('click', () => choose({tail: button.dataset.tail})));
  get('undo').addEventListener('click', () => {
    stopShow();
    const old = before.pop();
    if (!old) return;
    target = old.target;
    chosen = old.chosen;
    go();
    say();
    if (get('undo').hidden) get('gWidth').focus();
  });
  get('again').addEventListener('click', () => {
    remember();
    target = pick(example);
    chosen = false;
    go();
    say();
    get('undo').focus();
  });

  /* ---- The hand ---- */

  /* A point on the screen in inches: along from the middle to the nose, across. */
  function spot(e) {
    const r = board.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    const ppi = Math.max(r.width, r.height) / 86;
    return standing.matches ? {x: -y / ppi, y: x / ppi, ppi} : {x: x / ppi, y: y / ppi, ppi};
  }
  /* Which measure lies under this point, and which way is "more". */
  function measureAt(p) {
    const half = now.length / 2;
    if (Math.abs(p.x) > half + 4) return null;
    const rail = data.outline(Object.assign({}, now, {tailEnd: end}))(p.x + half);
    if (Math.abs(p.y) > rail + 3.5) return null;
    if (p.x > half - 4 || p.x < 2.5 - half) return {key: 'length', side: p.x > 0 ? 1 : -1, off: Math.abs(p.x) - half};
    const key = p.x > half - 24 ? 'noseWidth' : p.x < 22 - half ? 'tailWidth' : 'width';
    return {key, side: p.y < 0 ? -1 : 1, off: Math.abs(p.y) - rail};
  }
  board.addEventListener('pointerdown', e => {
    if (hold || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = spot(e);
    const grip = e.target.closest('.grip');
    let found = measureAt(p);
    if (grip) {
      const key = grip.dataset.key;
      const rail = key === 'length' ? now.length / 2 : now[key] / 2;
      found = {key, side: 1, off: (key === 'length' ? p.x : p.y) - rail};
    }
    if (!found) return;
    stopShow();
    hold = Object.assign(found, {id: e.pointerId, from: p, start: now[found.key], old: {target: pick(target), chosen}, moved: false});
    try {
      board.setPointerCapture(e.pointerId);
    } catch (_) { /* The drag still works inside the board. */ }
    grips.forEach(g => g.classList.toggle('held', g.dataset.key === found.key));
  });
  board.addEventListener('pointermove', e => {
    const p = spot(e);
    if (!hold) {
      const found = e.pointerType === 'mouse' ? measureAt(p) : null;
      board.classList.toggle('over', Boolean(found) && found.key !== 'length');
      board.classList.toggle('overEnd', Boolean(found) && found.key === 'length');
      return;
    }
    if (e.pointerId !== hold.id) return;
    const dx = p.x - hold.from.x;
    const dy = p.y - hold.from.y;
    if (!hold.moved && Math.hypot(dx, dy) * p.ppi < 6) return;
    hold.moved = true;
    const out = (hold.key === 'length' ? dx : dy) * hold.side;
    target[hold.key] = limit(hold.key, hold.start + 2 * out);
    chosen = true;
    go([13, 1]);
  });
  function release(e, dropped) {
    if (!hold || e.pointerId !== hold.id) return;
    const h = hold;
    hold = null;
    grips.forEach(g => g.classList.remove('held'));
    // A tap beside the edge brings the edge to the finger.
    if (!h.moved && !dropped && Math.abs(h.off) > 0.3 && Math.abs(h.off) < 4.5) {
      target[h.key] = limit(h.key, h.start + 2 * h.off);
      chosen = true;
    }
    target[h.key] = data.measured(target)[h.key];
    const same = keys.every(key => target[key] === h.old.target[key]);
    if (same) chosen = h.old.chosen;
    else before.push(h.old);
    go();
    if (!same) say();
  }
  board.addEventListener('pointerup', e => release(e, false));
  board.addEventListener('pointercancel', e => release(e, true));
  board.addEventListener('lostpointercapture', e => release(e, true));
  document.addEventListener('dragstart', e => e.preventDefault());

  for (const grip of grips) {
    grip.addEventListener('keydown', e => {
      const key = grip.dataset.key;
      const l = data.limits[key];
      const step = key === 'length' ? 0.5 : 0.25;
      const move = {ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 4, PageDown: -step * 4}[e.key];
      let value = null;
      if (move) value = target[key] + move;
      if (e.key === 'Home') value = l.min;
      if (e.key === 'End') value = l.max;
      if (value === null) return;
      e.preventDefault();
      value = limit(key, value);
      if (value === target[key]) return;
      stopShow();
      // Several presses in a row on one measure are one step for Undo.
      const top = before[before.length - 1];
      if (!top || top.run !== key || grip.dataset.run !== String(before.length)) {
        before.push({target: pick(target), chosen, run: key});
        grip.dataset.run = String(before.length);
      }
      target[key] = value;
      chosen = true;
      go();
    });
    grip.addEventListener('blur', () => { grip.dataset.run = ''; });
  }

  /* ---- It shows itself once ---- */

  let timers = [];
  /* While it pulls itself, a hand is on the edge and the pencil says so. */
  function label(on) {
    get('gWidth').classList.toggle('shown', on);
    put('example', on ? 'our example, pulling the width' : 'our example');
  }
  function stopShow() {
    timers.forEach(clearTimeout);
    timers = [];
    grips.forEach(g => g.classList.remove('held'));
    if (!showing) return;
    showing = false;
    label(false);
    target = pick(example);
    go();
  }
  function show() {
    if (chosen || hold || document.hidden || !get('order').hidden) return;
    showing = true;
    label(true);
    get('gWidth').classList.add('held');
    target.width = 22;
    feel = [4.6, 0.9];
    wake();
    timers.push(setTimeout(() => {
      target.width = example.width;
      wake();
    }, 1150));
    timers.push(setTimeout(() => {
      showing = false;
      label(false);
      get('gWidth').classList.remove('held');
    }, 2300));
  }
  const firstTouch = () => {
    stopShow();
    for (const kind of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(kind, firstTouch, true);
  };
  for (const kind of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(kind, firstTouch, {capture: true, passive: true});

  /* ---- The order card ---- */

  const hints = {surfed: 'e.g. two summers', water: 'e.g. soft beach breaks', current: 'its shape and size', colour: 'e.g. clear, or a tint', when: 'e.g. before Easter', height: 'in cm', weight: 'in kg'};
  for (const field of data.fields) {
    const label = document.createElement('label');
    const name = document.createElement('span');
    const input = document.createElement('input');
    name.textContent = field[1];
    input.id = field[0];
    input.type = 'text';
    input.maxLength = 90;
    input.autocomplete = 'off';
    input.placeholder = hints[field[0]];
    if (field[3]) input.inputMode = 'decimal';
    input.addEventListener('input', fillCard);
    label.append(name, input);
    get('lines').append(label);
  }
  const answers = () => {
    const out = {};
    for (const field of data.fields) out[field[0]] = get(field[0]).value;
    return out;
  };
  let message = '';
  function fillCard() {
    const said = answers();
    message = data.docket(chosen ? target : null, said);
    put('greeting', data.greeting);
    put('missing', data.missingLine(chosen ? target : null, said));
    get('mail').href = 'mailto:?subject=' + encodeURIComponent('A custom surfboard') + '&body=' + encodeURIComponent(message);
    const apple = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    get('sms').href = (apple ? 'sms:&body=' : 'sms:?body=') + encodeURIComponent(message);
    get('plain').hidden = true;
    put('status', 'You choose who gets it. This page sends and stores nothing.');
  }
  function drawCard() {
    get('noBoard').hidden = chosen;
    get('boardLines').hidden = !chosen;
    get('drawing').toggleAttribute('hidden', !chosen);
    get('boardLines').textContent = '';
    if (!chosen) return;
    for (const line of data.boardLines(target)) {
      const item = document.createElement('li');
      item.textContent = pencil(line).replace(/×/g, 'x');
      get('boardLines').append(item);
    }
    // The same outline, in pencil.
    const m = data.measured(target);
    const half = m.length / 2;
    const rail = data.outline(m);
    const cut = data.tails[m.tail].notch;
    const top = [];
    const low = [];
    for (let i = 0; i <= 140; i += 1) {
      const x = m.length * (0.5 - 0.5 * Math.cos(Math.PI * i / 140));
      const y = rail(Math.min(m.length - 0.0001, Math.max(0.0001, x)));
      if (y < data.notchAt(m, x)) continue;
      top.push((x - half).toFixed(2) + ' ' + (-y).toFixed(2));
      low.unshift((x - half).toFixed(2) + ' ' + y.toFixed(2));
    }
    get('dOutline').setAttribute('d', 'M' + top.concat(low).join('L') + (cut ? 'L' + (cut - half) + ' 0' : '') + 'Z');
    const across = (x, w) => 'M' + x + ' ' + (-w / 2) + 'V' + w / 2;
    get('dLines').setAttribute('d', 'M' + (cut - half) + ' 0H' + half + across(half - 12, m.noseWidth) + across(12 - half, m.tailWidth) + across(data.widePoint(m), m.width));
  }
  get('write').addEventListener('click', () => {
    stopShow();
    drawCard();
    fillCard();
    get('bay').hidden = true;
    get('order').hidden = false;
    window.scrollTo(0, 0);
    get('cardTitle').focus({preventScroll: true});
  });
  get('back').addEventListener('click', () => {
    get('order').hidden = true;
    get('bay').hidden = false;
    window.scrollTo(0, 0);
    land();
    get('write').focus({preventScroll: true});
  });
  get('copy').addEventListener('click', async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(message);
      ok = true;
    } catch (_) { /* Refused, or not there: show the text itself. */ }
    if (!ok) {
      const plain = get('plain');
      plain.value = message;
      plain.hidden = false;
      plain.focus();
      plain.select();
      try {
        ok = document.execCommand('copy');
      } catch (_) {
        ok = false;
      }
      if (ok) {
        plain.hidden = true;
        get('copy').focus();
      }
    }
    put('status', ok ? 'Copied. Paste it wherever you talk to your shaper.' : 'This browser would not copy by itself. The text is selected below: use Copy.');
  });

  /* ---- Start ---- */

  let wait = 0;
  window.addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      if (!get('bay').hidden && !frame) land();
    }, 90);
  });
  settleControls();
  land();
  if (!calm.matches) timers.push(setTimeout(show, 1000));
})();
