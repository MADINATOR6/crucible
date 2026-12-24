// PAGE: one value per fitting, its place along its wall. Pipes, floor, words and message follow it.
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const EXAMPLE = .75, state = defaultState();
  shift(state, 'shower', EXAMPLE);
  const room = buildRoom($('scene')), at = Object.fromEntries(FITS.map(k => [k, spring(state.at[k])])), touched = new Set();
  let held = null, last = null, showing = true;
  const name = k => BATH.fittings[k].name.toLowerCase(), far = k => travel(state, k), changed = () => FITS.filter(k => touched.has(k) && moved(state, k));
  const sentence = k => `${name(k)} about ${far(k).metres.toFixed(1)}\u00a0m ${far(k).way}`;
  const sheet = noteSheet({
    greet: 'Hi Splayfin, I would like to change our bathroom. Could you tell me if a visit would help?',
    subject: 'Our bathroom', title: 'One message for the renovator', back: 'Back to the room',
    intro: 'Tap what you know and skip the rest.', fields: BATH.questions
  }, () => [{ line: changed().length ? 'On your sketch I moved the ' + changed().map(sentence).join(', and the ') : '', miss: 'what should move' }]);

  function words() {
    const list = FITS.filter(k => moved(state, k)), eg = touched.size ? '' : ' in this example';
    $('pipes').textContent = ['No pipe', 'One pipe', 'Two pipes', 'Three pipes'][list.length];
    $('what').textContent = list.length ? (list.length > 1 ? 'move: ' : `moves${eg}: `) + list.map(sentence).join('; ') + '.' : 'moves. Everything is where it was.';
    for (const k of FITS) {
      const g = $('g-' + k), f = footprint(state, k), m = BATH.fittings[k].axis === 'x' ? BATH.startRoom[0] - f.x - f.w : f.y;
      g.classList.toggle('gone', moved(state, k));
      g.setAttribute('aria-label', `${BATH.fittings[k].name}, along the ${BATH.fittings[k].wall}`);
      g.setAttribute('aria-valuemin', 0); g.setAttribute('aria-valuemax', 100);
      g.setAttribute('aria-valuenow', Math.round(state.at[k] * 100));
      g.setAttribute('aria-valuetext', moved(state, k) ? sentence(k) : `${m.toFixed(1)} m from the ${BATH.fittings[k].axis === 'x' ? 'left' : 'back'}, not moved`);
    }
    $('undo').disabled = !changed().length;
  }
  function slide(k, to, how) {
    const start = BATH.fittings[k].start;
    if (Math.abs(to - start) < .035) to = start;   // it clicks back into its old place
    shift(state, k, to);
    at[k].set(state.at[k], how);
    words();
  }
  const span = k => { const [w, d] = BATH.fittings[k].size; return BATH.fittings[k].axis === 'x' ? BATH.startRoom[0] - w : BATH.startRoom[1] - d; };
  const along = (k, p) => BATH.fittings[k].axis === 'x' ? -p.x / span(k) : p.z / span(k);
  // the example move is not the visitor's: it goes home when they start with another fitting
  const take = k => { if (!touched.size && k !== 'shower') { shift(state, 'shower', 0); at.shower.set(0, PRESS); } touched.add(k); last = k; };
  function grab(e, k, el) {
    if (held || e.button || !room) return;
    const p = room.s.ground(e, .4);
    if (!p) return;
    held = { id: e.pointerId, k, off: state.at[k] - along(k, p), x: e.clientX, y: e.clientY, far: false };
    el.setPointerCapture(e.pointerId);
  }
  function follow(e) {
    if (held?.id !== e.pointerId) return;
    if (!held.far && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 5) return;
    held.far = true;
    const p = room.s.ground(e, .4);
    if (p) { take(held.k); slide(held.k, along(held.k, p) + held.off, HAND); }
  }
  const drop = e => { if (held?.id === e.pointerId) held = null; };
  const hold = el => { el.addEventListener('pointermove', follow); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, drop); };
  for (const k of FITS) {
    const g = $('g-' + k);
    hold(g);
    g.addEventListener('pointerdown', e => grab(e, k, g));
    g.addEventListener('keydown', e => {
      const flip = BATH.fittings[k].axis === 'x' ? -1 : 1, d = { ArrowRight: .05, ArrowDown: .05, ArrowLeft: -.05, ArrowUp: -.05, PageDown: .25, PageUp: -.25 }[e.key], end = { Home: 0, End: 1 }[e.key];
      if (d === undefined && end === undefined) return;
      e.preventDefault();
      take(k);
      const to = d === undefined ? end : state.at[k] + d * flip, start = BATH.fittings[k].start;
      shift(state, k, Math.abs(to - start) < .02 ? start : to);
      at[k].set(state.at[k], PRESS);
      words();
    });
  }
  const scene = $('scene'), under = e => room?.s.pick(e, FITS.map(k => room.fits[k]))?.object.userData.fit;
  hold(scene);
  scene.addEventListener('pointerdown', e => { const k = under(e); if (k) grab(e, k, scene); });
  scene.addEventListener('pointermove', e => { if (!held && e.pointerType === 'mouse') scene.style.cursor = under(e) ? 'grab' : ''; });
  $('undo').addEventListener('click', () => {
    const k = changed().includes(last) ? last : changed()[0];
    if (!k) return;
    slide(k, BATH.fittings[k].start, PRESS);
    if ($('undo').disabled) $('open').focus();
  });
  $('open').addEventListener('click', () => sheet.open($('open')));
  words();
  if (!room) {   // no WebGL: the picture stands still, a press moves a fitting on by a quarter of its wall
    $('room').classList.add('flat');
    for (const k of FITS) $('g-' + k).addEventListener('click', () => { take(k); const { low, high } = BATH.fittings[k], to = state.at[k] + .25; state.at[k] = to > high + .01 ? low : to; words(); });
    return;
  }

  const seen = { ...state, at: { ...state.at } };
  function draw(dt) {
    let moves = false;
    for (const k of FITS) { moves = at[k].step(dt) || moves; seen.at[k] = clamp(at[k].x); }
    room.place(seen);
    moves = room.floor(seen, dt) || moves;
    room.s.render();
    for (const k of FITS) { const p = room.spot(seen, k); $('g-' + k).style.left = p.x + 'px'; $('g-' + k).style.top = p.y + 'px'; }
    return moves;
  }
  const frame = () => { const up = innerWidth <= 760 && innerHeight >= 500; room.s.aim({ box: [[-1.3, -.15, 0], [1.3, up ? 1.5 : 1.75, 2.1]], yaw: up ? -.4 : -.46, pitch: up ? .72 : .62, slot: $('slot') }); };
  addEventListener('resize', () => { frame(); wake(); });
  surface(scene, (w, h, r) => { room.s.size(w, h, r); frame(); });
  room.place(seen); room.floor(seen, 0);
  loop(thrift(room.s, draw));
  document.fonts.ready.then(() => { draw(0); root.classList.add('live'); });
  const go = (to, how) => { shift(state, 'shower', to); at.shower.set(state.at.shower, how); words(); };
  show([900, () => go(0, SHOW)], [3000, () => { showing = false; go(EXAMPLE, SHOW); }]);
  for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, () => { if (showing && state.at.shower !== EXAMPLE) go(EXAMPLE, PRESS); showing = false; }, { capture: true, passive: true, once: true });
})();
