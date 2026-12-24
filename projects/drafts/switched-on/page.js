// PAGE: one value, the list of marks. Light, symbols, counts, words and message are worked out from it.
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement, P = planData.picture;
  const canvas = $('scene'), pen = canvas.getContext('2d'), glow = document.createElement('canvas'), wash = glow.getContext('2d'), plan = $('plan');
  const TAGS = { living: [252, 330], bedroom: [398, 212], study: [392, 292] }, TURNED = { living: [262, 330], bedroom: [354, 118], study: [354, 372] };
  let mine = null, type = 'light', view = null, held = null, serial = 0;   // mine: null while the example is lit
  const dress = m => ({ ...m, id: ++serial, on: spring(calm.matches ? 1 : 0) });
  let marks = planData.example.map(dress);
  for (const m of marks) m.on = spring(1);
  const list = () => mine ? marks : [];
  const sheet = noteSheet({
    greet: 'Hi Afterfern Electrics, I would like some electrical work done. Could you tell me if a visit would help?',
    subject: 'Lights and power points', title: 'One list for the electrician', back: 'Back to the house',
    intro: 'Tap what you know and skip the rest.', fields: planData.questions
  }, () => [{ line: PLAN.line(list()) ? 'Wanted, marked on a sample plan: ' + PLAN.line(list()) : '', miss: 'where lights and power points should go' }]);

  // where a point of the plan lies on the screen; on an upright phone the house is turned by a quarter
  function look() {
    const s = $('slot').getBoundingClientRect(), c = canvas.getBoundingClientRect(), h = planData.house, t = h.wall, w = h.right - h.left + 2 * t, d = h.bottom - h.top + 2 * t;
    const turned = innerWidth <= 1000 && innerHeight >= 500, k = turned ? Math.min(s.width / d, s.height / w) : Math.min(s.width / w, s.height / d);
    const cx = s.left - c.left + s.width / 2, cy = s.top - c.top + s.height / 2, mx = (h.left + h.right) / 2, my = (h.top + h.bottom) / 2;
    view = turned
      ? { k, turned, to: (x, y) => [cx - (y - my) * k, cy + (x - mx) * k], from: (X, Y) => [mx + (Y - cy) / k, my - (X - cx) / k], set: (g, r) => g.setTransform(0, k * r, -k * r, 0, (cx + my * k) * r, (cy - mx * k) * r) }
      : { k, turned, to: (x, y) => [cx + (x - mx) * k, cy + (y - my) * k], from: (X, Y) => [mx + (X - cx) / k, my + (Y - cy) / k], set: (g, r) => g.setTransform(k * r, 0, 0, k * r, (cx - mx * k) * r, (cy - my * k) * r) };
    for (const r of planData.rooms) { const [x, y] = view.to(...(turned ? TURNED : TAGS)[r.id]), b = $('room-' + r.id); b.style.left = x + 'px'; b.style.top = y + 'px'; }
    place();
  }
  const place = () => { for (const m of marks) if (m.el) { const [x, y] = view.to(m.x, m.y); m.el.style.left = x + 'px'; m.el.style.top = y + 'px'; } };

  // LIGHT. Night is a dark blue wash; each lamp adds what it can see, from a few points close together, so shadows get soft edges.
  const FAR = 430, NEAR = [[0, 0], [5, 2], [-4, 4], [-2, -5], [4, -4]];
  function shapes(m) {
    const at = m.x + ',' + m.y;
    if (m.at !== at) { m.at = at; m.shape = NEAR.map(([a, b]) => { const p = new Path2D(); PLAN.seen(m.x + a, m.y + b, FAR).forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); return p; }); }
    return m.shape;
  }
  function light(ratio) {
    const r = ratio * .5;
    glow.width = Math.ceil(canvas.clientWidth * r); glow.height = Math.ceil(canvas.clientHeight * r);
    wash.setTransform(1, 0, 0, 1, 0, 0); wash.globalCompositeOperation = 'source-over'; wash.fillStyle = '#2a3a63'; wash.fillRect(0, 0, glow.width, glow.height);
    view.set(wash, r); wash.globalCompositeOperation = 'lighter';
    for (const m of ghost ? [...marks, ghost] : marks) {
      if (m.type !== 'light' || m.on.x < .01) continue;
      const g = wash.createRadialGradient(m.x, m.y, 0, m.x, m.y, FAR), b = Math.max(0, m.on.x) / NEAR.length * 1.3;
      for (const [q, a] of [[0, 1], [.12, .86], [.28, .58], [.48, .3], [.72, .1], [1, 0]]) g.addColorStop(q, `rgba(255,${212 - q * 40 | 0},${150 - q * 70 | 0},${a * b})`);
      wash.fillStyle = g;
      for (const p of shapes(m)) wash.fill(p);
    }
  }
  let ratio = 1, ghost = null;   // ghost: a faint lamp under the mouse, to try a place before it is put there
  function draw(dt) {
    let moves = false;
    for (const m of marks) moves = m.on.step(dt) || moves;
    if (!view || !plan.naturalWidth) return moves;
    light(ratio);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    pen.globalCompositeOperation = 'source-over'; pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.fillStyle = '#4e5e3f'; pen.fillRect(0, 0, w, h);
    view.set(pen, ratio); pen.drawImage(plan, P.x, P.y, P.width, P.height);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.globalCompositeOperation = 'multiply'; pen.drawImage(glow, 0, 0, w, h);
    pen.globalCompositeOperation = 'screen';
    for (const m of marks) if (m.type === 'light') { const [x, y] = view.to(m.x, m.y), R = 95 * view.k, g = pen.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,214,140,${.5 * clamp(m.on.x)})`); g.addColorStop(1, 'rgba(255,170,70,0)'); pen.fillStyle = g; pen.fillRect(x - R, y - R, 2 * R, 2 * R); }
    // the garden sinks into the night towards the edges, where the words are
    pen.globalCompositeOperation = 'source-over';
    const top = pen.createLinearGradient(0, 0, 0, h); top.addColorStop(0, '#0c1322f2'); top.addColorStop(view.turned ? .13 : .2, '#0c132266'); top.addColorStop(view.turned ? .17 : .3, '#0c132200'); top.addColorStop(view.turned ? .72 : .9, '#0c132200'); top.addColorStop(view.turned ? .84 : 1, view.turned ? '#0c1322' : '#0c132288'); pen.fillStyle = top; pen.fillRect(0, 0, w, h);
    if (!view.turned) { const side = pen.createLinearGradient(0, 0, w, 0); side.addColorStop(0, '#0c1322e6'); side.addColorStop(.2, '#0c132200'); side.addColorStop(.8, '#0c132200'); side.addColorStop(1, '#0c1322f2'); pen.fillStyle = side; pen.fillRect(0, 0, w, h); }
    return moves;
  }

  function words() {
    const rooms = planData.rooms.map(r => [r.name, PLAN.inRoom(marks, r.id)]);
    $('whose').textContent = mine ? 'Your list' : 'Example list';
    $('rows').replaceChildren(...rooms.map(([n, t]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = n; b.textContent = t || 'nothing yet'; if (!t) b.className = 'none'; d.append(a, b); return d; }));
    $('undo').hidden = !mine || !marks.length;
    for (const r of planData.rooms) $('room-' + r.id).setAttribute('aria-label', `${r.name}: put a ${planData.types[type].singular} here`);
  }
  function show_(m, fresh) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `mark ${m.type}${fresh ? ' new' : ''}`; b.append(document.createElement('i'));
    if (m.type === 'point') b.firstChild.innerHTML = '<svg viewBox="0 0 34 24"><path d="M10 5 13 11.5M24 5 21 11.5M17 14v6.5"/></svg>';
    b.setAttribute('aria-label', `${planData.types[m.type].singular} in the ${planData.rooms.find(r => r.id === m.room).name.toLowerCase()}. Press to take it away, drag to move it.`);
    b.addEventListener('pointerdown', e => { if (held || e.button) return; held = { id: e.pointerId, m, x: e.clientX, y: e.clientY, far: false }; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', e => {
      if (held?.id !== e.pointerId || held.m !== m) return;
      if (!(held.far ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6)) return;
      own(m);
      const c = canvas.getBoundingClientRect(), to = PLAN.settle(m.type, ...view.from(e.clientX - c.left, e.clientY - c.top));
      if (to) { const was = m.room; Object.assign(m, to); if (was !== m.room) words(); place(); wake(); }
    });
    b.addEventListener('click', e => { if (held?.far) { held = null; return; } held = null; own(); if (marks.includes(m)) take(m); });
    for (const t of ['pointercancel', 'lostpointercapture']) b.addEventListener(t, () => setTimeout(() => { if (held?.m === m) held = null; }));
    m.el = b;
    $('marks').append(b);
  }
  // the first own mark sends the example away; an example lamp that the visitor drags becomes the first own one
  function own(keep) { if (mine) return; for (const m of marks) if (m !== keep) m.el?.remove(); marks = keep ? [keep] : []; mine = true; words(); wake(); }
  function take(m) { const i = marks.indexOf(m); marks.splice(i, 1); m.el.remove(); $('say').textContent = `${planData.types[m.type].singular} taken away.`; words(); wake(); (marks.at(-1)?.el || $('open')).focus({ preventScroll: true }); }
  function put(x, y) {
    const at = PLAN.settle(type, x, y);
    if (!at) return;
    own();
    if (marks.length >= planData.most) { $('say').textContent = 'That is plenty for a first message.'; return; }
    const m = dress(at);
    ghost = null;
    marks.push(m); show_(m, true); m.on.set(1, PRESS);
    place(); words(); wake();
    $('say').textContent = `${planData.types[type].singular} added in the ${planData.rooms.find(r => r.id === at.room).name.toLowerCase()}.`;
  }
  for (const r of planData.rooms) {
    const b = document.createElement('button'), s = document.createElement('span');
    b.type = 'button'; b.className = 'room'; b.id = 'room-' + r.id; s.textContent = r.name + ' +'; b.append(s);
    b.addEventListener('click', () => { const n = mine ? PLAN.count(marks, type, r.id) : 0, [x, y] = r.target; put(...(type === 'light' ? [x + (n % 3 - (n ? 1 : 0)) * 46, y + (n / 3 | 0) * 44 - (n ? 30 : 0)] : [r.box[0] + r.box[2] * (.3 + .2 * (n % 4)), r.box[1] + (n % 8 < 4 ? r.box[3] - 4 : 4)])); });
    $('rooms').append(b);
  }
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const c = canvas.getBoundingClientRect(), at = type === 'light' && PLAN.settle('light', ...view.from(e.clientX - c.left, e.clientY - c.top));
    ghost = at ? { ...ghost, ...at, on: { x: .32 } } : null;
    wake();
  });
  canvas.addEventListener('pointerleave', () => { ghost = null; wake(); });
  canvas.addEventListener('click', e => { const c = canvas.getBoundingClientRect(); put(...view.from(e.clientX - c.left, e.clientY - c.top)); });
  const choose = t => { type = t; for (const k of ['light', 'point']) { $(k).setAttribute('aria-checked', k === t); $(k).tabIndex = k === t ? 0 : -1; } $('thing').textContent = t === 'light' ? 'light' : 'power'; $('todo').textContent = `Tap a room to add a ${planData.types[t].singular}.`; words(); };
  for (const k of ['light', 'point']) { $(k).addEventListener('click', () => choose(k)); $(k).addEventListener('keydown', e => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); const o = k === 'light' ? 'point' : 'light'; choose(o); $(o).focus(); }); }
  $('undo').addEventListener('click', () => { const m = marks.at(-1); if (m) { take(m); (marks.length ? $('undo') : $('open')).focus({ preventScroll: true }); } });
  $('open').addEventListener('click', () => sheet.open($('open')));

  for (const m of marks) show_(m);
  choose('light');
  surface(canvas, (w, h, r) => { ratio = r; canvas.width = w * r; canvas.height = h * r; look(); });
  addEventListener('resize', () => { look(); wake(); });
  loop(draw);
  plan.decode().catch(() => {}).then(() => { draw(0); root.classList.add('live'); });
  // the show: the study goes dark and its lamp is switched on again
  const study = marks[2];
  show([900, () => { study.on.set(0, PRESS); study.el.style.opacity = 0; }], [2100, () => { study.on.set(1, PRESS); study.el.style.opacity = ''; study.el.classList.add('new'); }]);
  for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, () => { if (!mine) { study.on.set(1, PRESS); study.el.style.opacity = ''; } }, { capture: true, passive: true, once: true });
})();
