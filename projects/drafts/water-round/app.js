(function () {
  'use strict';

  const d = window.RoundData;
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = d.initial();
  const pictures = {
    swap: { round: 'round-empty.webp', slim: 'slim-empty.webp' },
    new: { round: 'round-full.webp', slim: 'slim-full.webp' }
  };
  const shades = {
    swap: { round: 'round-empty-shade.webp', slim: 'slim-empty-shade.webp' },
    new: { round: 'round-full-shade.webp', slim: 'slim-full-shade.webp' }
  };

  let example = null;       // the order shown by the example, never the visitor's
  let showing = true;       // true until the visitor touches anything
  const timers = [];

  for (const day of d.days) $('day').add(new Option(day, day));
  document.addEventListener('dragstart', event => event.preventDefault());

  // One metre in pixels, read from the layout itself.
  function unit() {
    return $('swap-round').offsetWidth / 0.66;
  }

  // ---------- the cycle ----------
  const rig = {
    spokes: all('.spokes'),
    crankNear: document.querySelector('.crank.near'),
    crankFar: document.querySelector('.crank.far'),
    thighNear: document.querySelector('.thigh.near'),
    thighFar: document.querySelector('.thigh.far'),
    shinNear: document.querySelector('.shin.near'),
    shinFar: document.querySelector('.shin.far')
  };
  const ride = { at: 0, from: 0, to: 0, began: 0, lasts: 0, frame: 0 };

  function metres(x, z) {
    return 'translate(calc(' + x.toFixed(4) + ' * var(--u)), calc(' + (-z).toFixed(4) + ' * var(--u)))';
  }

  function drawLeg(thigh, shin, leg) {
    const hip = d.cycle.hip;
    thigh.style.transform = metres(hip.x, hip.z) + ' rotate(' + (-leg.thigh).toFixed(4) + 'rad)';
    shin.style.transform = metres(leg.knee.x, leg.knee.z) + ' rotate(' + (-leg.shin).toFixed(4) + 'rad)';
  }

  function drawCycle(sway) {
    const pose = d.pose(ride.at);
    $('cycle').style.transform = 'translateX(' + (ride.at * unit()).toFixed(2) + 'px)';
    $('rig').style.transform = 'translateY(' + (sway * unit()).toFixed(2) + 'px)';
    for (const wheel of rig.spokes) wheel.style.transform = 'rotate(' + pose.wheel.toFixed(4) + 'rad)';
    rig.crankNear.style.transform = 'rotate(' + (-pose.near).toFixed(4) + 'rad)';
    rig.crankFar.style.transform = 'rotate(' + (-pose.far).toFixed(4) + 'rad)';
    drawLeg(rig.thighNear, rig.shinNear, pose.nearLeg);
    drawLeg(rig.thighFar, rig.shinFar, pose.farLeg);
  }

  // How far the waiting place lies before the stop, in metres.
  function wait() {
    return Math.max(0, ($('mark').offsetLeft - $('cycle').offsetLeft) / unit());
  }

  function step(now) {
    ride.frame = 0;
    const t = (now - ride.began) / ride.lasts;
    if (t < 1) {
      const eased = t * t * (3 - 2 * t);
      ride.at = ride.from + (ride.to - ride.from) * eased;
      drawCycle(0.004 * Math.sin(ride.at * 17));
    } else {
      // the load settles after braking
      ride.at = ride.to;
      const after = (now - ride.began - ride.lasts) / 1000;
      const settle = after < 0.5 ? 0.009 * Math.sin(after * 24) * Math.exp(-after * 8) : 0;
      drawCycle(settle);
      if (after >= 0.5) return;
    }
    ride.frame = requestAnimationFrame(step);
  }

  function rollTo(target) {
    if (ride.to === target && (ride.frame || ride.at === target)) return;
    ride.to = target;
    if (calm.matches || document.hidden) {
      ride.at = target;
      drawCycle(0);
      return;
    }
    ride.from = ride.at;
    ride.began = performance.now();
    ride.lasts = 700 + 900 * Math.abs(target - ride.at);
    if (!ride.frame) ride.frame = requestAnimationFrame(step);
  }

  // ---------- bottles at the kerb ----------
  const stands = new Map();
  const groups = new Map();

  function picture(source, name) {
    const img = document.createElement('img');
    img.src = source;
    img.alt = '';
    img.className = name;
    return img;
  }

  function place(element, slot) {
    const u = unit();
    element.style.transform = 'translate(' + (slot.x * u).toFixed(1) + 'px,' + (-slot.y * 0.342 * u).toFixed(1) + 'px)';
  }

  function drawKerb() {
    const u = unit();
    const shown = example || state;
    const count = d.totals(shown).count;
    const kinds = d.methods.reduce((n, m) => n + d.types.filter(t => shown[m][t]).length, 0);
    const tight = kinds > 3;
    const label = (tight ? Math.max(72, 0.46 * u) : Math.max(100, 0.62 * u)) / u;
    const plan = d.arrange(shown, 2.70, label);
    const used = new Set();
    const kept = new Set();
    $('kerb').classList.toggle('tight', tight);
    for (const g of plan.groups) {
      const key = g.method + '-' + g.type;
      kept.add(key);
      drawGroup(key, g, u);
      g.slots.forEach((slot, i) => {
        const name = key + '-' + i;
        used.add(name);
        let stand = stands.get(name);
        if (!stand) {
          stand = document.createElement('div');
          stand.className = 'stand';
          stand.append(picture(shades[g.method][g.type], 'shade'), picture(pictures[g.method][g.type], 'body'));
          stands.set(name, stand);
          $('kerb').append(stand);
        }
        stand.style.zIndex = 3 - slot.row;
        place(stand, slot);
      });
    }
    for (const [name, stand] of stands) {
      if (!used.has(name)) {
        stand.remove();
        stands.delete(name);
      }
    }
    for (const [key, group] of groups) {
      if (!kept.has(key)) {
        group.remove();
        groups.delete(key);
      }
    }
    $('count').textContent = count;
    $('slip-example').hidden = !example;
    $('count-word').textContent = count === 1 ? 'bottle' : 'bottles';
    for (const button of all('.source')) {
      button.disabled = !example && state[button.dataset.method][button.dataset.type] === d.maximumPerLine;
    }
  }

  function drawGroup(key, g, u) {
    let button = groups.get(key);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'group';
      button.dataset.method = g.method;
      button.dataset.type = g.type;
      const words = document.createElement('span');
      words.className = 'chalk';
      const top = document.createElement('b');
      const under = document.createElement('i');
      const minus = document.createElement('span');
      minus.className = 'minus';
      words.append(top, under, minus);
      button.append(words);
      groups.set(key, button);
      // keep the tab order the same as the order on the kerb
      const rank = item => d.methods.indexOf(item.method) * 2 + d.types.indexOf(item.type);
      const after = all('.group').find(other => rank(other.dataset) > rank(g));
      $('kerb').insertBefore(button, after || null);
      hold(button, { method: g.method, type: g.type, out: false });
    }
    const kind = g.method === 'new' ? 'new, full' : g.count === 1 ? 'empty' : 'empties';
    button.querySelector('b').textContent = g.count + ' ' + g.type;
    button.querySelector('i').textContent = kind;
    button.style.left = (g.x * u).toFixed(1) + 'px';
    button.style.width = (g.width * u).toFixed(1) + 'px';
    button.style.zIndex = 4;
    button.setAttribute('aria-label', g.count + ' ' + g.type + ' ' + kind + ' at the kerb. Take one back');
  }

  // ---------- a bottle on its way ----------
  function centre(element) {
    const r = element.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // The middle of the bottle in a source button; bottles on the cycle stand higher.
  function sourcePoint(method, type) {
    const button = $(method + '-' + type);
    if (method === 'swap') return centre(button.querySelector('.body'));
    const r = button.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + 0.42 * unit() };
  }

  function fly(method, type, from, to, done) {
    if (calm.matches || !document.body.animate) {
      if (done) done();
      return;
    }
    const wrap = document.createElement('div');
    wrap.className = 'flying';
    wrap.append(picture(pictures[method][type], ''));
    $('scene').append(wrap);
    const u = unit();
    const half = { x: 0.20 * u, y: 0.28 * u };
    const at = (x, y) => 'translate(' + (x - half.x).toFixed(1) + 'px,' + (y - half.y).toFixed(1) + 'px)';
    const frames = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const lift = 0.34 * u * 4 * t * (1 - t);
      frames.push({ transform: at(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - lift) });
    }
    const motion = wrap.animate(frames, { duration: 480, easing: 'cubic-bezier(.35,.1,.5,1)' });
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      wrap.remove();
      if (done) done();
    };
    motion.onfinish = finish;
    motion.oncancel = finish;
  }

  function newest(method, type) {
    let last = null;
    for (const [name, stand] of stands) {
      if (name.indexOf(method + '-' + type + '-') === 0) last = stand;
    }
    return last;
  }

  function sendOut(method, type, from) {
    const before = newest(method, type);
    drawKerb();
    const stand = newest(method, type);
    if (!stand || stand === before) return;
    stand.classList.add('coming');
    fly(method, type, from || sourcePoint(method, type), centre(stand.querySelector('.body')), () => stand.classList.remove('coming'));
  }

  // ---------- the visitor's own order ----------
  function tell() {
    const n = d.totals(state);
    $('status').textContent = n.count
      ? n.count + (n.count === 1 ? ' bottle' : ' bottles') + ' in your order: ' + n.swap + ' to swap, ' + n.fresh + ' new.'
      : 'Nothing in your order.';
  }

  function add(method, type, from) {
    endShow();
    if (state[method][type] >= d.maximumPerLine) return;
    d.change(state, method, type, 1);
    sendOut(method, type, from);
    rollTo(wait());
    tell();
  }

  function takeBack(method, type, from) {
    endShow();
    if (!state[method][type]) return;
    const stand = newest(method, type);
    const start = from || (stand ? centre(stand.querySelector('.body')) : sourcePoint(method, type));
    d.change(state, method, type, -1);
    drawKerb();
    fly(method, type, start, sourcePoint(method, type));
    if (!state[method][type]) $(method + '-' + type).focus({ preventScroll: true });
    if (!d.totals(state).count) rollTo(0);
    tell();
  }

  // Tap, drag and keyboard on one button. A drag carries a picture of the bottle.
  function hold(button, item) {
    let skipClick = false;
    button.addEventListener('click', event => {
      if (skipClick && event.detail) {
        skipClick = false;
        return;
      }
      if (item.out) add(item.method, item.type);
      else takeBack(item.method, item.type);
    });
    button.addEventListener('pointerdown', event => {
      skipClick = false;
      if (event.button !== 0 || !event.isPrimary || button.disabled) return;
      const start = { x: event.clientX, y: event.clientY };
      let carried = null;
      const u = unit();

      function move(e) {
        if (e.pointerId !== event.pointerId) return;
        if (!carried && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
          if (!item.out && !state[item.method][item.type]) return;
          carried = picture(pictures[item.method][item.type], 'carried');
          document.body.append(carried);
          skipClick = true;
        }
        if (carried) {
          carried.style.transform = 'translate(' + (e.clientX - 0.20 * u) + 'px,' + (e.clientY - 0.30 * u) + 'px)';
        }
      }

      function stop() {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', stop);
        if (carried) carried.remove();
        carried = null;
      }

      function end(e) {
        if (e.pointerId !== event.pointerId) return;
        const dropped = Boolean(carried);
        stop();
        if (!dropped) return;
        const point = { x: e.clientX, y: e.clientY };
        const home = $('kerb').getBoundingClientRect();
        const onKerb = point.y > home.top - 0.05 * u && point.y < home.top + 1.25 * u && point.x > home.left - 0.25 * u;
        if (item.out && onKerb) add(item.method, item.type, point);
        if (!item.out && !onKerb) takeBack(item.method, item.type, point);
      }

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', stop);
    });
  }
  for (const button of all('.source')) {
    hold(button, { method: button.dataset.method, type: button.dataset.type, out: true });
  }

  // ---------- the example: a hand puts one round empty out, and the cycle comes ----------
  function endShow() {
    if (!showing) return;
    showing = false;
    timers.forEach(clearTimeout);
    $('hand').setAttribute('hidden', '');
    $('plate').hidden = true;
    example = null;
    drawKerb();
    if (!d.totals(state).count) rollTo(0);
  }

  function say(words) {
    $('plate').textContent = words;
    $('plate').hidden = false;
  }

  function moveHand(x, y, press) {
    // the finger tip is at 24, 8 in the drawing
    const u = unit();
    const size = 0.46 * u / 120;
    $('hand').style.transform = 'translate(' + (x * u - 24 * size) + 'px,' + (-y * u - 8 * size) + 'px) scale(' + (press ? 0.9 : 1) + ')';
  }

  function show() {
    const later = (ms, job) => timers.push(setTimeout(() => {
      if (showing) job();
    }, ms));
    later(900, () => {
      $('hand').removeAttribute('hidden');
      $('hand').style.transformOrigin = '20% 5%';
      moveHand(1.35, -0.10, false);
      say('Example: tap an empty and it goes out to the kerb.');
      $('hand').getBoundingClientRect();
      $('hand').style.transition = 'transform .7s cubic-bezier(.3,.1,.2,1), opacity .4s';
      moveHand(0.50, 0.68, false);
    });
    later(1850, () => {
      $('hand').style.transition = 'transform .12s, opacity .4s';
      moveHand(0.50, 0.68, true);
    });
    later(2050, () => {
      moveHand(0.50, 0.68, false);
      example = d.initial();
      example.swap.round = 1;
      sendOut('swap', 'round');
    });
    later(2750, () => {
      say('Example: the cycle comes to swap it for a full one.');
      rollTo(wait());
    });
    later(6400, () => {
      $('hand').style.opacity = '0';
      say('That was an example. Now tap a bottle of your own.');
    });
  }

  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    window.addEventListener(type, endShow, { capture: true, passive: true });
  }

  // ---------- the slip ----------
  function drawMessage() {
    const lines = d.message(state).split('\n');
    const last = lines[lines.length - 1];
    const open = last.indexOf('Not said yet:') === 0;
    if (open) lines.pop();
    $('message').textContent = lines.join('\n');
    $('missing').textContent = open ? last : '';
    const words = encodeURIComponent(d.message(state));
    $('mail').href = 'mailto:?subject=' + encodeURIComponent('Water delivery') + '&body=' + words;
    $('sms').href = 'sms:?body=' + words;
  }

  const quietNote = $('note').textContent;

  function openSheet() {
    endShow();
    drawMessage();
    $('note').textContent = quietNote;
    $('sheet').hidden = false;
    $('sheet').scrollTop = 0;
    $('scene').inert = true;
    $('sheet-title').focus({ preventScroll: true });
  }

  function closeSheet() {
    $('sheet').hidden = true;
    $('scene').inert = false;
    drawKerb();
    drawCycle(0);
    $('open').focus({ preventScroll: true });
  }

  $('open').addEventListener('click', openSheet);
  $('back').addEventListener('click', closeSheet);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('sheet').hidden) closeSheet();
  });

  for (const key of ['street', 'landmark', 'person', 'day', 'time']) {
    $(key).addEventListener('input', () => {
      state[key] = $(key).value;
      drawMessage();
    });
  }
  for (const button of all('[data-key]')) {
    button.addEventListener('click', () => {
      const key = button.dataset.key;
      state[key] = state[key] === button.dataset.value ? '' : button.dataset.value;
      for (const other of all('[data-key="' + key + '"]')) {
        other.setAttribute('aria-pressed', String(other.dataset.value === state[key]));
      }
      drawMessage();
    });
  }

  $('copy').addEventListener('click', async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(d.message(state));
      copied = true;
    } catch (error) {
      // An embedded page may be refused the clipboard: select the words instead.
      const range = document.createRange();
      range.setStartBefore($('message'));
      range.setEndAfter($('missing'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        copied = document.execCommand('copy');
      } catch (refused) {
        copied = false;
      }
    }
    $('note').textContent = copied
      ? 'Copied. Daghang salamat, thank you! Paste it into a message to the station.'
      : 'The order is selected. Press Copy on your phone or keyboard.';
  });

  // ---------- start ----------
  window.addEventListener('resize', () => {
    if (ride.to) {
      ride.to = wait();
      if (!ride.frame) ride.at = ride.to;
    }
    drawKerb();
    drawCycle(0);
  });
  drawKerb();
  if (calm.matches) showing = false;
  else show();
})();
