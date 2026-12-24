// PAGE: one value, the way the front door faces. The hour moves the sun along the day; the best hour is worked out by sun.js.
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement, YAW = .3;
  const house = buildHouse($('scene'));
  const now = { ...STUDY.sample }, turn = spring(now.bearing), time = spring(now.minutes);   // turn is not wrapped, so it takes the short way
  let ctx = Sun.context(now.site, now.date), samples = Sun.daySamples(ctx), mine = false, held = null, queue = [], stale = true, best = null, followed = true;
  const FROM = STUDY.strip.from, TO = STUDY.strip.to, phone = () => innerWidth < 760;
  const name = () => Sun.direction(now.bearing), deg = () => Sun.mod(Math.round(now.bearing), 360);
  const sheet = noteSheet({
    greet: 'Hi Tilt & Sill, I would like photos of a home. Could you tell me how you work and when you have time?',
    subject: 'Photos of a home', title: 'One message for the photographer', back: 'Back to the house',
    intro: 'Tap what you know and skip the rest.', fields: STUDY.questions
  }, () => [{ line: mine ? `The front door faces: ${name().toLowerCase()} (about ${deg()} degrees)` : '', miss: 'which way the front door faces' }, { line: followed ? '' : `Time of day I like: around ${Sun.clock(now.minutes)}, looked up for ${now.site === 'sydney' ? 'Sydney' : 'Mactan, Cebu'} on ${new Date(now.date + 'T12:00:00Z').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}`, miss: 'time of day' }]);

  function words() {
    best = Sun.windowFor(samples, deg());
    $('faces').textContent = `${name()}, ${deg()}°`;
    $('dial').setAttribute('aria-valuenow', deg());
    $('dial').setAttribute('aria-valuetext', `${name()}, ${deg()} degrees`);
    $('what').textContent = (mine ? '' : 'Example: ') + (best ? 'best sun on the front' : 'no direct sun on the front');
    $('what').textContent = $('what').textContent.replace(/^./, c => c.toUpperCase());
    $('window').textContent = best ? Sun.span(best) : 'that day';
    const p = $('pencil');
    p.style.display = best ? '' : 'none';
    if (best) { const a = (best.start - FROM) / (TO - FROM) * 100, b = (best.end - FROM) / (TO - FROM) * 100, w = Math.max(b - a + 2.6, phone() ? 15 : 7); p.style.left = (a + b) / 2 - w / 2 + '%'; p.style.width = w + '%'; }
    { const sun = Sun.at(ctx, now.minutes); $('clock').textContent = Sun.clock(now.minutes) + (sun.up <= 0 ? ', dark' : Sun.facing(sun, deg()) > 0 ? ', sun' : ', shade'); }
    $('hour').setAttribute('aria-valuetext', Sun.clock(now.minutes));
  }
  function face(to, how) {   // to: degrees, not wrapped
    now.bearing = Sun.mod(Math.round(to), 360);
    turn.set(to, how);
    stale = true;
    words();
    if (followed && best) at(best.best, how === HAND ? HAND : SHOW, true);   // the sun waits at the best hour until the visitor picks one
  }
  function at(minutes, how, own) {
    now.minutes = clamp(Math.round(minutes / 15) * 15, FROM, TO);
    if (!own) followed = false;
    $('hour').value = now.minutes;
    time.set(now.minutes, how);
    words();
  }
  const pencil = () => { root.classList.remove('drawn'); void $('pencil').getBoundingClientRect(); root.classList.add('drawn'); };

  // the hand on the compass; the ring lies flat, so its height on the screen is stretched back to a circle
  const angle = e => { const b = $('dial').getBoundingClientRect(); return Math.atan2((e.clientY - b.top - b.height / 2) * b.width / b.height, e.clientX - b.left - b.width / 2) * 180 / Math.PI; };
  $('dial').addEventListener('pointerdown', e => { if (held || e.button) return; held = { id: e.pointerId, last: angle(e), far: 0 }; $('dial').setPointerCapture(e.pointerId); });
  $('dial').addEventListener('pointermove', e => {
    if (held?.id !== e.pointerId) return;
    const a = angle(e), d = Sun.mod(a - held.last + 180, 360) - 180;
    held.last = a; held.far += Math.abs(d);
    if (held.far < 2) return;
    mine = true;
    face(turn.to - d, HAND);
  });
  $('scene').addEventListener('pointerdown', e => { if (held || e.button) return; held = { id: e.pointerId, x: e.clientX, wide: true }; $('scene').setPointerCapture(e.pointerId); });
  $('scene').addEventListener('pointermove', e => { if (held?.id !== e.pointerId || !held.wide) return; const d = e.clientX - held.x; if (Math.abs(d) < 3) return; held.x = e.clientX; mine = true; face(turn.to - d * .35, HAND); });
  for (const el of ['dial', 'scene']) for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $(el).addEventListener(t, e => { if (held?.id === e.pointerId) { held = null; pencil(); } });
  $('dial').addEventListener('keydown', e => {
    const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 45, PageDown: -45 }[e.key], fix = { Home: 0, End: 359 }[e.key];
    if (d === undefined && fix === undefined) return;
    e.preventDefault();
    mine = true;
    face(d === undefined ? fix : turn.to + d, PRESS);
    pencil();
  });
  $('hour').addEventListener('input', e => at(+e.target.value, HAND));
  function study() {
    const d = $('date').value;
    now.site = $('place').value;
    if (d && $('date').validity.valid) now.date = d;
    ctx = Sun.context(now.site, now.date);
    samples = Sun.daySamples(ctx);
    face(turn.to, SHOW);
    pencil();
  }
  $('place').addEventListener('change', study);
  $('date').addEventListener('change', study);
  $('open').addEventListener('click', () => sheet.open($('open')));

  // the contact strip
  const strip = $('strip'), pen = strip.getContext('2d');
  function film() {   // empties the strip and orders new photographs
    const k = Math.min(2, devicePixelRatio || 1), w = strip.clientWidth * k, h = strip.clientHeight * k, n = strip.clientWidth < 560 ? 6 : strip.clientWidth < 900 ? 8 : 12;
    if (strip.width !== Math.round(w) || strip.height !== Math.round(h)) { strip.width = Math.round(w); strip.height = Math.round(h); pen.fillStyle = '#241d19'; pen.fillRect(0, 0, w, h); }
    const edge = Math.round(h * .12), cell = w / n, gap = Math.round(3 * k);
    pen.fillStyle = '#241d19'; pen.fillRect(0, 0, w, edge); pen.fillRect(0, h - edge, w, edge);
    pen.fillStyle = '#d9cdbb'; for (let x = cell * .06; x < w; x += edge * 1.75) for (const y of [edge * .22, h - edge * .78]) { pen.beginPath(); pen.roundRect(x, y, edge * .85, edge * .56, edge * .14); pen.fill(); }
    queue = Array.from({ length: n }, (_, i) => ({ x: i * cell + gap / 2, y: edge, w: cell - gap, h: h - edge * 2, m: FROM + (i + .5) * (TO - FROM) / n }));
    stale = false;
  }
  $('frame').style.left = (now.minutes - FROM) / (TO - FROM) * 100 + '%';
  words();
  if (!house) {   // no WebGL: the picture stands still, compass, marker and words still work
    const flat = () => { words(); const swing = 180 - turn.to + YAW * 57.3; $('ring').setAttribute('transform', `rotate(${swing} 150 150)`); $('sunmark').setAttribute('transform', `rotate(${swing + Sun.at(ctx, now.minutes).azimuth} 150 150)`); $('frame').style.left = (now.minutes - FROM) / (TO - FROM) * 100 + '%'; };
    for (const t of ['pointermove', 'keyup', 'input', 'change', 'resize']) addEventListener(t, flat);
    flat();
    return;
  }

  function draw(dt) {
    let moves = turn.step(dt);
    moves = time.step(dt) || moves;
    const b = Sun.mod(turn.x, 360), sun = Sun.at(ctx, time.x), swing = 180 - turn.x + YAW * 57.3;
    $('ring').setAttribute('transform', `rotate(${swing.toFixed(2)} 150 150)`);
    $('sunmark').setAttribute('transform', `rotate(${(swing + sun.azimuth).toFixed(2)} 150 150)`);
    $('sunmark').style.opacity = sun.elevation > -1 ? 1 : 0;
    $('front').setAttribute('transform', `rotate(${(YAW * 57.3).toFixed(1)} 150 150)`);
    $('frame').style.left = (time.x - FROM) / (TO - FROM) * 100 + '%';
    $('dial').style.setProperty('--day', clamp(.62 + sun.elevation / 25, .62, 1).toFixed(2));
    root.classList.toggle('night', sun.elevation < 1.5);
    if (!moves && !held) {
      if (stale) film();
      for (let i = 0; i < 2 && queue.length; i++) { const q = queue.shift(); house.snap(pen, q.x, q.y, q.w, q.h, Sun.at(ctx, q.m), b); }
      moves = queue.length > 0;
    } else queue.length && (stale = true);
    house.shine(sun, b);
    house.s.render();
    return moves;
  }
  const frame = () => { const low = innerHeight < 500, p = phone() && !low; house.s.aim({ box: p ? [[-5.2, 0, -1], [6.2, 6.3, 0]] : [[-5.6, 0, -1], [7.3, 6.3, 0]], yaw: YAW, pitch: p ? .13 : .11, slot: $('slot') }); };
  addEventListener('resize', () => { frame(); stale = true; words(); wake(); });
  surface($('scene'), (w, h, r) => { house.s.size(w, h, r); frame(); });
  loop(thrift(house.s, draw));
  document.fonts.ready.then(() => { draw(0); root.classList.add('live'); pencil(); });
  let showing = true;
  show([900, () => face(STUDY.sample.bearing + 160, SHOW)], [3300, () => { showing = false; face(STUDY.sample.bearing, SHOW); pencil(); }]);
  for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, e => { if (showing && !e.target.closest?.('#dial, #scene')) face(STUDY.sample.bearing, PRESS); showing = false; }, { capture: true, passive: true, once: true });
})();
