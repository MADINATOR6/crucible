// PAGE: one value, the free hours. Plates, words and message are worked out from the list [day, hour].
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement, IRON = '#17191b';
  const rack = buildRack($('scene')), hand = spring(7);
  let hour = 7, mine = false, held = null, plates = [], order = [];
  const list = () => plates.map(p => [p.day, p.hour]), small = () => innerWidth <= 1000 || innerHeight < 500;
  const sheet = noteSheet({
    greet: 'Hi Splitwhistle, I would like to come by for the first time. Which of these hours would suit you?',
    subject: 'My first visit', title: 'One message for the front desk', back: 'Back to the week',
    intro: 'Tap what you want to say and skip the rest.', fields: GYM.questions
  }, () => [{ line: mine && plates.length ? 'I am free: ' + WEEK.line(list()) : '', miss: 'when you are free' }]);

  // one button for each day: it adds the hour on the clock, or takes it away when it is there already
  const buttons = GYM.days.map((name, d) => {
    const b = document.createElement('button'), n = document.createElement('span'), p = document.createElement('span');
    b.type = 'button'; b.className = 'day'; n.className = 'name'; n.textContent = GYM.shortDays[d]; p.className = 'plus'; b.append(n, p);
    b.addEventListener('click', () => toggle(d));
    $('days').append(b);
    return { b, p };
  });
  const has = d => plates.find(p => p.day === d && p.hour === hour), stack = d => plates.filter(p => p.day === d).sort((a, b) => a.hour - b.hour);
  function settle(how) { for (let d = 0; d < 7; d++) stack(d).forEach((p, i) => p.y.set(rack ? rack.level(i) : 0, how)); }
  function add(d, h, still) {
    const session = WEEK.session(d, h), colour = session?.colour || IRON, label = document.createElement('span');
    const p = { day: d, hour: h, session, label, mesh: rack?.plate(d, colour), y: spring(still || calm.matches ? 0 : 2.1) };
    label.className = 'plate'; label.style.color = ['#f6c21c', '#f4f1ea', '#f08a24'].includes(colour) ? '#1b1d20' : '#fff';
    buttons[d].b.append(label); plates.push(p); order.push(p);
    settle([9.5, .62]);
    if (still) p.y.x = p.y.to;
    return p;
  }
  function remove(p) { plates = plates.filter(q => q !== p); order = order.filter(q => q !== p); p.label.remove(); if (p.mesh) rack.drop(p.mesh); settle([9.5, .7]); }
  function own() { if (mine) return; for (const p of [...plates]) remove(p); mine = true; }
  function toggle(d) {
    own();
    const there = has(d);
    if (there) remove(there);
    else if (stack(d).length < GYM.most) add(d, hour);
    words(); wake();
  }
  function words() {
    const n = plates.length, fit = plates.filter(p => p.session).length, w = $('week');
    w.firstElementChild.textContent = mine ? 'Your week' : 'Example week';
    w.lastElementChild.textContent = n ? `${n} free hour${n > 1 ? 's' : ''}, ${fit ? (fit === n && n > 1 ? 'a class fits in each' : `${fit} with a class that fits`) : 'no class fits yet'}` : 'No free hour yet. Tap a day.';
    const runs = WEEK.runs(hour), line = $('runs');
    line.replaceChildren(`At ${WEEK.hour(hour)}: `, ...(runs.length ? runs.flatMap(([t, d], i) => { const b = document.createElement('b'); b.textContent = t; return [i ? '; ' : '', b, ' on ' + d]; }) : ['no class, a free hour counts all the same']));
    $('undo').hidden = !mine || !n;
    $('now').textContent = WEEK.span(hour);
    $('clock').setAttribute('aria-valuenow', hour);
    $('clock').setAttribute('aria-valuetext', WEEK.span(hour));
    buttons.forEach(({ b, p }, d) => {
      const s = WEEK.session(d, hour), on = has(d), full = !on && stack(d).length >= GYM.most;
      p.textContent = small() ? (on ? '\u2212' : '+') : on ? 'Take off' : full ? 'Full' : s ? '+ ' + s.short : '+ ' + WEEK.hour(hour);
      p.style.background = s && !on ? s.colour : ''; p.style.color = s && !on && !['#f6c21c', '#f4f1ea', '#f08a24'].includes(s.colour) ? '#fff' : '';
      const inside = stack(d).map(q => WEEK.hour(q.hour) + (q.session ? ' ' + q.session.title : '')).join(', ');
      b.setAttribute('aria-label', `${GYM.days[d]}, ${WEEK.span(hour)}${s ? ', ' + s.title + ' ' + WEEK.clock(s.start) : ''}: ${on ? 'take off' : full ? 'this day is full' : 'add'}.${inside ? ' On this day: ' + inside + '.' : ''}`);
    });
    for (const p of plates) p.label.textContent = WEEK.hour(p.hour) + (small() || !p.session ? '' : ' ' + p.session.short);
  }
  function turn(h, how) {   // the short way round
    h = (h % 24 + 24) % 24;
    if (h === hour) return;
    const d = ((h - hour + 12) % 24 + 24) % 24 - 12;
    hour = h; hand.set(Math.round(hand.to) + d, how); words();
  }
  const point = e => { const c = $('clock').getBoundingClientRect(); return WEEK.fromAngle(Math.atan2(e.clientX - c.left - c.width / 2, c.top + c.height / 2 - e.clientY) - Math.PI / 24); };   // the hand stands in the middle of its hour
  $('clock').addEventListener('pointerdown', e => { if (held !== null || e.button) return; held = e.pointerId; $('clock').setPointerCapture(held); turn(point(e), PRESS); });
  $('clock').addEventListener('pointermove', e => { if (held === e.pointerId) turn(point(e), HAND); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('clock').addEventListener(t, e => { if (held === e.pointerId) held = null; });
  $('clock').addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[e.key], to = { Home: 0, End: 23 }[e.key];
    if (d === undefined && to === undefined) return;
    e.preventDefault();
    turn(d === undefined ? to : hour + d, PRESS);
  });
  $('undo').addEventListener('click', () => { if (order.length) remove(order.at(-1)); words(); wake(); if ($('undo').hidden) $('open').focus(); });
  $('open').addEventListener('click', () => sheet.open($('open')));

  const spin = () => $('hand').setAttribute('transform', `rotate(${((hand.x + .5) * 15).toFixed(2)} 200 200)`);
  function draw(dt) {
    let moves = hand.step(dt);
    spin();
    for (const p of plates) { moves = p.y.step(dt) || moves; if (rack) { p.mesh.position.y = Math.max(p.y.x, rack.level(0)); p.mesh.scale.y = rack.thick * .97; } }
    if (!rack) { for (let d = 0; d < 7; d++) stack(d).forEach((k, i) => { k.label.style.bottom = 30 + i * 27 + 'px'; k.label.style.background = k.session?.colour || IRON; }); return false; }
    rack.s.render();
    buttons.forEach(({ b, p }, d) => {
      const [l, q] = rack.side(d), foot = rack.at(d, 0), top = rack.at(d, rack.level(GYM.most) + .22), h = foot.y - top.y + (small() ? 24 : 34);
      b.style.left = l.x + 'px'; b.style.width = q.x - l.x + 'px'; b.style.top = top.y + 'px'; b.style.height = h + 'px';
      p.style.top = rack.at(d, rack.level(stack(d).length) + rack.thick * (small() ? .35 : .3)).y - top.y + 'px';
      for (const k of stack(d)) k.label.style.top = rack.at(d, k.mesh.position.y).y - top.y + 'px';
    });
    return moves;
  }
  const frame = () => { const up = innerWidth <= 1000 && innerHeight >= 500, low = innerHeight < 500; rack.size(up ? .5 : low ? .22 : .155); rack.s.aim({ box: [[-2.78, 0, 1.1], [2.78, rack.level(GYM.most) + .15, 1.6]], yaw: 0, pitch: up ? .1 : .13, slot: $('slot') }); settle(PRESS); for (const p of plates) if (!held) p.y.x = p.y.to; };
  for (const [d, h] of GYM.example) add(d, h, true);
  words();
  if (!rack) { root.classList.add('live'); $('gym').classList.add('flat'); buttons.forEach(({ b }, d) => { Object.assign(b.style, { left: 4 + d * 13.2 + '%', width: '13%', top: '62%', height: '130px' }); }); loop(draw); return; }
  addEventListener('resize', () => { frame(); words(); wake(); });
  surface($('scene'), (w, h, r) => { rack.s.size(w, h, r); frame(); });
  loop(thrift(rack.s, draw));
  document.fonts.ready.then(() => { draw(0); root.classList.add('live'); });
  // the page shows itself once: the clock turns to 6 pm, and Wednesday gets its plate
  const [day, h] = GYM.show, last = () => { if (!mine && !plates.some(p => p.day === day && p.hour === h)) { add(day, h, calm.matches); words(); wake(); } };
  if (calm.matches) turn(h, SHOW);
  show([900, () => turn(h, SHOW)], [1900, last]);
})();
