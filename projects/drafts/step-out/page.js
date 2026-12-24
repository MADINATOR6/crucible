// PAGE: one value, how far out. Everything on the screen is worked out from it.
document.fonts.load('700 40px "Zilla Slab"').catch(() => {}).then(() => {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const yard = buildYard($('scene')), out = spring(DECK.yard.initialDepth);
  let depth = DECK.yard.initialDepth, mine = false, held = null;
  const sheet = noteSheet({
    greet: 'Hi, I am thinking about a deck behind the house. Could you tell me if a site visit would help?',
    subject: 'A deck behind the house', title: 'One message for the builder', back: 'Back to the deck',
    intro: 'Tap what you know and skip the rest.', fields: DECK.questions
  }, () => [{ line: mine ? `Out from the house: about ${depth.toFixed(1)} m, tried on a sketch` : '', miss: 'distance out from the house' }]);

  function words() {
    const m = DECK.model(depth), far = depth.toFixed(1);
    $('out').textContent = far + ' m';
    $('who').textContent = mine ? 'Your deck comes out' : 'This deck comes out';
    $('size').textContent = far + ' m';
    $('fits').textContent = 'Room for ' + DECK.furniture[m.fits].name;
    $('tag-steps').textContent = m.steps + ' steps';
    $('tag-drop').textContent = m.drop.toFixed(2) + ' m high';
    $('grip').setAttribute('aria-valuenow', far);
    $('grip').setAttribute('aria-valuetext', `${far} metres, ${m.steps} steps, room for ${DECK.furniture[m.fits].name}`);
    $('range').value = far;
    yard?.sets.forEach((f, i) => f.k.set(i === m.fits ? 1 : 0, PRESS));
  }
  function pull(to, how) {
    const next = DECK.snap(to);
    out.set(how === HAND ? clamp(to, DECK.yard.depthMin, DECK.yard.depthMax) : next, how);
    if (next !== depth) { depth = next; words(); }
  }
  const take = () => { if (!mine) { mine = true; words(); } };

  $('grip').addEventListener('pointerdown', e => {
    if (!yard || held || e.button) return;
    const at = yard.s.ground(e);
    if (!at) return;
    held = { id: e.pointerId, off: out.x - at.z };
    $('grip').setPointerCapture(e.pointerId);
  });
  $('grip').addEventListener('pointermove', e => {
    if (held?.id !== e.pointerId) return;
    const at = yard.s.ground(e);
    if (at) { take(); pull(at.z + held.off, HAND); }
  });
  const drop = e => { if (held?.id === e.pointerId) { held = null; pull(depth, PRESS); } };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('grip').addEventListener(t, drop);
  $('grip').addEventListener('keydown', e => {
    const to = { ArrowRight: depth + .1, ArrowDown: depth + .1, ArrowLeft: depth - .1, ArrowUp: depth - .1, PageDown: depth + .5, PageUp: depth - .5, Home: DECK.yard.depthMin, End: DECK.yard.depthMax }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    take();
    pull(to, PRESS);
  });
  $('range').addEventListener('input', e => { take(); pull(+e.target.value, PRESS); });
  $('open').addEventListener('click', () => sheet.open($('open')));

  if (!yard) {
    $('plain').hidden = false;
    $('grip').hidden = true;
    return;
  }
  const place = (e, p) => { e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; };
  function draw(dt) {
    let moves = out.step(dt);
    for (const f of yard.sets) {
      moves = f.k.step(dt) || moves;
      f.g.visible = f.k.x > .02;
      f.g.scale.setScalar(Math.max(.02, f.k.x));
      f.g.position.set(.45 * (1 - f.k.x), 0, .9 * (1 - f.k.x));
    }
    yard.deck(Math.round(out.x * 500) / 500);
    yard.s.render();
    const p = yard.spots(out.x);
    place($('grip'), p.grip);
    place($('tag-steps'), p.steps);
    place($('tag-drop'), p.drop);
    return moves;
  }
  const frame = () => {
    const wide = innerWidth > 760 || innerHeight < 500;
    yard.s.aim({ box: wide ? [[-2.7, -1.05, 0], [3.5, 1.7, 3.9]] : [[-2.4, -1.05, 0], [3.3, 2, 4.2]], yaw: wide ? .5 : .42, pitch: wide ? .24 : .32, slot: $('slot') });
    if (innerHeight < 500) yard.plant(0, -9); else if (wide) yard.plant(-4.75, 2.9); else yard.plant(1.9, 6.6);
    const far = yard.s.camera.position.length();
    yard.s.scene.fog.near = far + 3;
    yard.s.scene.fog.far = far + 34;
  };
  addEventListener('resize', () => { frame(); wake(); });
  words();
  yard.sets.forEach(f => { f.k.x = f.k.to; });
  surface($('scene'), (w, h, r) => { yard.s.size(w, h, r); frame(); });
  loop(thrift(yard.s, draw));
  document.fonts.ready.then(() => { draw(0); root.classList.add('live'); });
  // the page shows itself once; a touch elsewhere brings the example home, a touch on the grip takes over from there
  let showing = true;
  show([800, () => pull(3.7, SHOW)], [3100, () => { showing = false; pull(DECK.yard.initialDepth, SHOW); }]);
  for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, e => { if (showing && !e.target.closest?.('#grip')) pull(DECK.yard.initialDepth, PRESS); showing = false; }, { capture: true, passive: true, once: true });
});
