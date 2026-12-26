// The bench: lay a drawing on the arm, slide it, turn it, keep it.
(function () {
  'use strict';
  const D = window.InkData;
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const bench = $('bench');
  const picture = $('picture');
  const grab = $('grab');
  const handle = $('handle');
  const turner = $('turner');
  const glove = $('glove');
  const caption = $('caption');

  let now = Object.assign({}, D.sample); // what lies on the arm
  let mine = false;                      // false: it is still our example
  let past = [];                         // for Undo
  let corner = 0;                        // which corner of the drawing carries the handle
  const extra = { idea: '', first: '', cover: '', day: '', photos: '' };

  // ---------- where things are on the screen ----------
  function view() {
    const name = getComputedStyle(picture).getPropertyValue('--view').trim();
    const v = D.views[name];
    const box = picture.getBoundingClientRect();
    const a = v.roll * Math.PI / 180;
    return { v, box, cos: Math.cos(a), sin: Math.sin(a), px: box.width / v.w };
  }
  function toScreen(p, f = view()) {
    const x = p.x * f.cos - p.y * f.sin - f.v.x;
    const y = p.x * f.sin + p.y * f.cos - f.v.y;
    return { x: f.box.left + f.box.width / 2 + x * f.px, y: f.box.top + f.box.height / 2 - y * f.px };
  }
  function toArm(sx, sy, f = view()) {
    const x = (sx - f.box.left - f.box.width / 2) / f.px + f.v.x;
    const y = -(sy - f.box.top - f.box.height / 2) / f.px + f.v.y;
    return { x: x * f.cos + y * f.sin, y: y * f.cos - x * f.sin };
  }
  function put(element, p) {
    element.style.setProperty('--x', p.x.toFixed(3));
    element.style.setProperty('--y', p.y.toFixed(3));
  }

  // The two directions of the skin under the drawing: down the arm, and round it.
  function directions(s) {
    const [a, b] = [D.skin(s.along - 1, 0), D.skin(s.along + 1, 0)];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const down = { x: (b.x - a.x) / long, y: (b.y - a.y) / long };
    return { down, round: { x: -down.y, y: down.x } };
  }
  function handleAt(s, k) {
    const c = D.skin(s.along, s.side);
    const { down, round } = directions(s);
    const a = Math.PI / 4 + k * Math.PI / 2 + s.turn * Math.PI / 180;
    const r = s.cm * .58 + 1.6;
    return { x: c.x + r * (round.x * Math.cos(a) + down.x * Math.sin(a)), y: c.y + r * (round.y * Math.cos(a) + down.y * Math.sin(a)) };
  }
  // Takes the first corner whose handle and measure lie free of words, sheets and buttons.
  function chooseCorner() {
    const f = view();
    const room = bench.getBoundingClientRect();
    const taken = [all('.words > *'), all('.sheets, .finish, .foot > *')].flat()
      .filter(e => !e.hidden).map(e => e.getBoundingClientRect());
    const middle = toScreen(D.skin(now.along, now.side), f).y;
    let best = [Infinity, 0];
    for (const k of [0, 3, 1, 2]) {
      const p = toScreen(handleAt(now, k), f);
      const left = p.x + 170 > room.right;
      // On an upright phone the measure hangs under the handle, elsewhere it stands beside it.
      const [l, r, t, b] = f.v === D.views.tall
        ? [p.x - 80, p.x + 28, p.y - (p.y < middle ? 62 : 27), p.y + (p.y < middle ? 27 : 62)]
        : [p.x - (left ? 165 : 30), p.x + (left ? 30 : 165), p.y - 30, p.y + 30];
      let bad = Math.max(0, room.left + 4 - l) + Math.max(0, r - room.right + 4) + Math.max(0, 4 - t) + Math.max(0, b - room.bottom + 4);
      for (const q of taken) {
        bad += Math.max(0, Math.min(r, q.right) - Math.max(l, q.left)) * Math.max(0, Math.min(b, q.bottom) - Math.max(t, q.top)) / 20;
      }
      if (bad < best[0] - 1) best = [bad, k];
    }
    corner = best[1];
  }

  // ---------- drawing ----------
  const turned = s => s.turn ? Math.abs(s.turn) + '° ' + (s.turn > 0 ? 'right' : 'left') : '';
  function draw(s = now) {
    $('skin').innerHTML = D.render(s);
    const c = D.skin(s.along, s.side);
    put(grab, c);
    grab.style.setProperty('--cm', s.cm);
    const h = handleAt(s, corner);
    put(handle, h);
    handle.classList.toggle('left', toScreen(h).x + 170 > window.innerWidth);
    handle.classList.toggle('up', toScreen(h).y < toScreen(c).y);
    $('measure').innerHTML = (mine || !caption.hidden ? '' : '<i>Example</i> ') + '<b>' + s.cm + ' cm' + (s.turn ? ', ' + Math.abs(s.turn) + '°' : '') + '</b>';
    for (const button of all('.place')) {
      const at = D.places[button.dataset.place].at;
      button.classList.toggle('here', Math.abs(at - s.along) < s.cm / 2 + 3.4);
    }
  }
  const whole = text => text.replace(/(\d) cm/, '$1\u00a0cm'); // a number never parts from its unit
  function tell() {
    const spot = D.where(now);
    const name = D.drawings[now.motif];
    $('goes').textContent = whole(D.goesIn(now, mine));
    $('keep-text').textContent = mine ? 'Keep this placement' : 'Read the message';
    $('finish').hidden = !mine;
    $('undo').hidden = !past.length;
    grab.setAttribute('aria-valuenow', Math.round(now.along));
    grab.setAttribute('aria-valuetext', (mine ? '' : 'Example: ') + name + ', ' + spot.label + ', ' + spot.part);
    turner.setAttribute('aria-valuenow', now.cm);
    turner.setAttribute('aria-valuetext', now.cm + ' cm, ' + (turned(now) ? 'turned ' + turned(now) : 'not turned'));
    for (const b of all('[data-motif]')) b.setAttribute('aria-pressed', String(b.dataset.motif === now.motif));
    for (const b of all('[data-style]')) b.setAttribute('aria-pressed', String(b.dataset.style === now.style));
  }
  function refresh() {
    chooseCorner();
    draw();
    tell();
  }

  // One change by the visitor's own hand. From here on the drawing is theirs.
  function change(next, before = now) {
    past.push({ s: before, mine });
    if (past.length > 60) past.shift();
    now = D.settle(Object.assign({}, now, next));
    mine = true;
    refresh();
  }
  $('undo').addEventListener('click', () => {
    finishMove();
    const last = past.pop();
    if (!last) return;
    now = last.s;
    mine = last.mine;
    refresh();
    if (!past.length) grab.focus({ preventScroll: true });
  });

  // ---------- one clock for every movement ----------
  let frame = 0;
  let move = null;
  let hold = null; // what the finger holds just now
  function run(seconds, step, done) {
    finishMove();
    if (calm.matches) {
      if (done) done();
      return;
    }
    move = { start: performance.now(), seconds, step, done };
    picture.classList.add('moving');
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function tick(time) {
    frame = 0;
    if (!move) return;
    const t = Math.max(0, (time - move.start) / 1000);
    if (t >= move.seconds) {
      finishMove();
      return;
    }
    move.step(t);
    if (move && !frame) frame = requestAnimationFrame(tick);
  }
  function finishMove() {
    const done = move && move.done;
    move = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!hold) picture.classList.remove('moving');
    if (done) done();
  }
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const between = (a, b, t) => a + (b - a) * ease(t);

  // The stencil paper goes on, is rubbed down and peels off; the violet lines stay.
  function layPaper(s) {
    const paper = $('paper');
    const spot = (x, y) => {
      const p = D.project([x, y], s);
      return p.x.toFixed(2) + ' ' + (-p.y).toFixed(2);
    };
    const strip = (from, to, wide = .56) => {
      const right = [];
      const left = [];
      for (let i = 0; i <= 10; i++) {
        const y = from + (to - from) * i / 10;
        right.push(spot(wide, y));
        left.unshift(spot(-wide, y));
      }
      const row = y => Array.from({ length: 9 }, (_, i) => spot(-wide + 2 * wide * i / 8, y));
      return 'M' + row(from).concat(right, row(to).reverse(), left).join('L') + 'Z';
    };
    run(1.15, t => {
      if (t < .4) {
        paper.style.opacity = ease(t / .18);
        paper.innerHTML = '<path fill="#ded4f3" d="' + strip(-.58, .58) + '"/>';
        $('skin').style.opacity = 0;
        return;
      }
      $('skin').style.opacity = 1;
      const edge = between(-.58, .58, (t - .4) / .72);
      const roll = Math.min(.58, edge + .11);
      paper.innerHTML = '<path fill="#ded4f3" d="' + strip(edge, .58) + '"/><path fill="#a792d8" d="' + strip(edge, roll, .575) + '"/><path fill="#f4effd" d="' + strip(edge + (roll - edge) * .25, edge + (roll - edge) * .6, .575) + '"/>';
    }, () => {
      paper.innerHTML = '';
      $('skin').style.opacity = '';
    });
  }

  // ---------- the example shows itself once ----------
  let show = 0;
  let shown = false;
  function endShow() {
    if (shown) return;
    shown = true;
    clearTimeout(show);
    finishMove();
  }
  for (const name of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    window.addEventListener(name, endShow, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) endShow(); });

  function point(at, seen) {
    put(glove, at);
    glove.style.opacity = seen;
  }
  function say(text) {
    if (caption.dataset.text === text) return;
    caption.dataset.text = text;
    caption.innerHTML = '<b>Example</b> ' + text;
  }
  function demonstrate() {
    if (shown || document.hidden || mine) return;
    const home = D.sample;
    glove.hidden = false;
    caption.hidden = false;
    corner = 0;
    run(8.2, t => {
      const s = Object.assign({}, home);
      const down = home.along + 23;
      s.along = t < 2.6 ? between(home.along, down, (t - .8) / 1.6) : between(down, home.along, (t - 2.9) / 1.4);
      s.side = home.side - 1.6 * Math.sin(Math.PI * ease((t - .8) / 1.6)) * (t < 2.6 ? 1 : 0);
      const pull = t < 5.6 ? ease((t - 5) / .8) : t < 6.5 ? 1 : 1 - ease((t - 6.5) / .8);
      if (t > 5) {
        s.turn = Math.round(-38 * (t < 5.8 ? ease((t - 5) / .8) : pull));
        s.cm = Math.round((home.cm - 3.5 * (t < 5.8 ? ease((t - 5) / .8) : pull)) * 2) / 2;
      }
      draw(s);
      const c = D.skin(s.along, s.side);
      const f = view();
      // The finger rests on the lower right part of the drawing, as seen on the screen.
      const e = toArm(0, 0, f);
      const g = toArm(1.7 * f.px, 1.7 * f.px, f);
      const on = { x: c.x + g.x - e.x, y: c.y + g.y - e.y };
      const h = handleAt(s, corner);
      const over = ease((t - 4.3) / .6);
      const at = { x: on.x + (h.x - on.x) * over, y: on.y + (h.y - on.y) * over };
      point(at, ease(t / .45) * (1 - ease((t - 7.5) / .5)));
      say(t < 4.5 ? 'Your finger slides the drawing along the arm.' : 'This handle turns it and sets the size.');
      caption.style.opacity = ease((t - .2) / .3) * (1 - ease((t - 7.5) / .5));
    }, () => {
      shown = true;
      glove.hidden = true;
      caption.hidden = true;
      refresh();
    });
  }
  if (!calm.matches) show = setTimeout(demonstrate, 1000);

  // ---------- hand ----------
  const slideTo = (from, sx, sy) => {
    const a = toArm(sx, sy);
    const near = D.nearest(a.x, a.y);
    return near ? D.settle(Object.assign({}, from, { along: near.along, side: near.side })) : from;
  };
  function press(e, kind) {
    if (e.button || hold) return;
    finishMove();
    const c = toScreen(D.skin(now.along, now.side));
    hold = { kind, id: e.pointerId, before: now, mine, x: e.clientX, y: e.clientY, c, moved: false };
    hold.off = { x: c.x - e.clientX, y: c.y - e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
  }
  function drag(e) {
    if (!hold || hold.id !== e.pointerId) return;
    if (!hold.moved && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 5) return;
    hold.moved = true;
    picture.classList.add('moving');
    if (hold.kind === 'slide') {
      now = slideTo(hold.before, e.clientX + hold.off.x, e.clientY + hold.off.y);
    } else {
      const [ax, ay, bx, by] = [hold.x - hold.c.x, hold.y - hold.c.y, e.clientX - hold.c.x, e.clientY - hold.c.y];
      const grow = Math.hypot(bx, by) / Math.hypot(ax, ay);
      let turn = hold.before.turn + (Math.atan2(by, bx) - Math.atan2(ay, ax)) * 180 / Math.PI;
      if (Math.abs(((turn % 360) + 540) % 360 - 180) < 4) turn = 0; // straight is easy to find again
      now = D.settle(Object.assign({}, hold.before, { cm: hold.before.cm * grow, turn }));
    }
    mine = true;
    draw();
    $('goes').textContent = whole(D.goesIn(now, true));
  }
  function release(e) {
    if (!hold || hold.id !== e.pointerId) return;
    const last = hold;
    hold = null;
    picture.classList.remove('moving');
    if (!last.moved) return;
    past.push({ s: last.before, mine: last.mine });
    refresh();
  }
  for (const [element, kind] of [[grab, 'slide'], [turner, 'turn']]) {
    element.addEventListener('pointerdown', e => press(e, kind));
    element.addEventListener('pointermove', drag);
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) element.addEventListener(name, release);
  }
  document.addEventListener('dragstart', e => e.preventDefault());

  // A tap on a bare part of the arm brings the drawing there.
  function glideTo(next) {
    const from = now;
    change(next);
    const to = now;
    run(.4, t => {
      const f = ease(t / .4);
      draw(Object.assign({}, to, { along: from.along + (to.along - from.along) * f, side: from.side + (to.side - from.side) * f }));
    }, () => draw());
  }
  function tap(target, x, y) {
    const button = target.closest('button, .grab');
    if (button && button.dataset.place) {
      glideTo({ along: D.places[button.dataset.place].at, side: 0 });
      return;
    }
    if (button) return;
    const a = toArm(x, y);
    const near = D.nearest(a.x, a.y);
    if (near && near.over < .8) glideTo({ along: near.along, side: near.side });
  }
  // Read from the finger itself: right after a drag, Chrome keeps back the click of a quick tap.
  // The click that follows is for keyboards and screen readers only.
  let down = null;
  let tapped = -1e9;
  picture.addEventListener('pointerdown', e => {
    down = e.button ? null : { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  picture.addEventListener('pointerup', e => {
    if (!down || down.id !== e.pointerId || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    down = null;
    tapped = e.timeStamp;
    tap(e.target, e.clientX, e.clientY);
  });
  picture.addEventListener('click', e => {
    if (e.timeStamp - tapped > 700) tap(e.target, e.clientX, e.clientY);
  });

  $('sheets').addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    change({ motif: button.dataset.motif });
    layPaper(now);
  });
  $('finish').addEventListener('click', e => {
    const button = e.target.closest('button');
    if (button && button.dataset.style !== now.style) change({ style: button.dataset.style });
  });

  // ---------- keys ----------
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  function sizeKeys(e) {
    if (e.key === '+' || e.key === '=') change({ cm: now.cm + .5 });
    else if (e.key === '-' || e.key === '_') change({ cm: now.cm - .5 });
    else if (e.key === ']') change({ turn: now.turn + 5 });
    else if (e.key === '[') change({ turn: now.turn - 5 });
    else return false;
    e.preventDefault();
    return true;
  }
  grab.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || sizeKeys(e) || !arrows[e.key]) return;
    e.preventDefault();
    // Arrows go the way they point on the screen, whichever way the arm lies.
    const f = view();
    const [x, y] = arrows[e.key];
    const d = { x: x * f.cos + y * f.sin, y: y * f.cos - x * f.sin };
    const { down, round } = directions(now);
    change({ along: now.along + d.x * down.x + d.y * down.y, side: now.side + d.x * round.x + d.y * round.y });
  });
  turner.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || sizeKeys(e) || !arrows[e.key]) return;
    e.preventDefault();
    change({ cm: now.cm + (e.key === 'ArrowRight' || e.key === 'ArrowUp' ? .5 : -.5) });
  });

  // ---------- the message ----------
  function write() {
    const text = D.message(now, mine, extra);
    $('message').textContent = text;
    $('mail').href = 'mailto:?subject=' + encodeURIComponent('Tattoo idea') + '&body=' + encodeURIComponent(text);
    $('sms').href = 'sms:?body=' + encodeURIComponent(text);
    $('copied').textContent = '';
    $('stencil').innerHTML = mine ? '<svg viewBox="-54 -54 108 108"><g transform="rotate(' + now.turn + ')">' + D.render(now, true) + '</g></svg>' : '';
  }
  $('keep').addEventListener('click', () => {
    finishMove();
    write();
    bench.hidden = true;
    $('letter').hidden = false;
    window.scrollTo(0, 0);
    $('letter-title').focus({ preventScroll: true });
  });
  $('back').addEventListener('click', () => {
    $('letter').hidden = true;
    bench.hidden = false;
    refresh();
    $('keep').focus({ preventScroll: true });
  });
  for (const button of all('[data-ask]')) {
    button.addEventListener('click', () => {
      const { ask, say } = button.dataset;
      extra[ask] = extra[ask] === say ? '' : say;
      for (const b of all('[data-ask="' + ask + '"]')) b.setAttribute('aria-pressed', String(b.dataset.say === extra[ask]));
      write();
    });
  }
  for (const id of ['day', 'idea']) {
    $(id).addEventListener('input', () => {
      extra[id] = $(id).value.trim();
      write();
    });
  }
  $('copy').addEventListener('click', async () => {
    const text = $('message').textContent;
    let done = false;
    try {
      await navigator.clipboard.writeText(text);
      done = true;
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents($('message'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        done = document.execCommand('copy');
      } catch (_) {
        done = false;
      }
    }
    $('copied').textContent = done ? 'Copied.' : 'The text is selected: copy it with your device.';
  });

  let wait = 0;
  window.addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(() => { if (!bench.hidden && !move) refresh(); }, 80);
  });

  // The live drawing takes the place of the still one, line for line.
  draw();
  tell();
  $('first').hidden = true;
})();
