// PAGE: one value, where the mark is. The opening, the words, the photo and the message follow it.
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement, OPEN = .6, { reach, start } = LEAK;
  const top = buildCeiling($('scene')), X = spring(start[0]), Z = spring(start[1]), hole = spring(OPEN);
  let mark = [...start], mine = false, held = null, showing = true;
  const sheet = noteSheet({
    greet: 'Hi Foldfin, there is a mark on our ceiling. Could you tell me when you could have a look?',
    subject: 'A mark on the ceiling', title: 'One message for the roofer', back: 'Back to the ceiling',
    intro: 'Tap what you know and skip the rest. Photos from the ground only: never climb onto the roof.', fields: LEAK.questions
  }, () => [{ line: mine ? DRIP.line(mark[0]) : '', miss: 'where the mark is' }]);
  function words() {
    const p = DRIP.place(mark[0]);
    $('where').textContent = p.name;
    $('photo').textContent = p.photo;
    $('finder').style.transform = `translate(${p.frame[0]}px, ${p.frame[1]}px)`;
    $('mark').setAttribute('aria-valuenow', Math.round((mark[0] - reach.x[0]) / (reach.x[1] - reach.x[0]) * 100));
    $('mark').setAttribute('aria-valuetext', p.name);
  }
  const narrow = () => innerWidth <= 760 && innerHeight >= 500;   // an upright phone shows less of the ceiling
  function move(x, z, how) { mark = DRIP.hold(narrow() ? clamp(x, -1.45, 1.45) : x, z); X.set(mark[0], how); Z.set(mark[1], how); words(); }
  const over = e => top?.s.ground(e, LEAK.room.ceiling);
  function grab(e, el) { const p = over(e); if (held || e.button || !p) return; held = { id: e.pointerId, dx: mark[0] - p.x, dz: mark[1] - p.z, x: e.clientX, y: e.clientY, far: false }; el.setPointerCapture(e.pointerId); }
  function follow(e) {
    if (held?.id !== e.pointerId) return;
    if (!(held.far ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) > 5)) return;
    const p = over(e);
    if (!p || p.z > 4) return;
    mine = true;
    hole.set(.3, HAND);
    move(p.x + held.dx, p.z + held.dz, HAND);
  }
  const drop = e => { if (held?.id !== e.pointerId) return; held = null; hole.set(OPEN, PRESS); };
  for (const el of [$('mark'), $('scene')]) { el.addEventListener('pointermove', follow); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, drop); }
  $('mark').addEventListener('pointerdown', e => grab(e, $('mark')));
  // a press anywhere on the ceiling puts the mark there
  $('scene').addEventListener('pointerdown', e => {
    const p = over(e);
    if (held || e.button || !p || p.z > reach.z[1] + .8 || p.z < LEAK.room.back || Math.abs(p.x) > LEAK.room.right) return;
    mine = true;
    move(p.x, p.z, PRESS);
    grab(e, $('scene'));
    if (held) { held.dx = 0; held.dz = 0; }
  });
  $('mark').addEventListener('keydown', e => {
    const d = { ArrowRight: [.2, 0], ArrowLeft: [-.2, 0], ArrowUp: [0, .2], ArrowDown: [0, -.2], PageUp: [.8, 0], PageDown: [-.8, 0], Home: [-9, 0], End: [9, 0] }[e.key];
    if (!d) return;
    e.preventDefault();
    mine = true;
    move(mark[0] + d[0], mark[1] + d[1], PRESS);
  });
  $('open').addEventListener('click', () => {
    document.querySelector('.note-intro').textContent = `Tap what you know and skip the rest. Photo to take from the ground: ${DRIP.place(mark[0]).photo}. Never climb onto the roof.`;
    sheet.open($('open'));
  });
  words();
  if (!top) { const order = LEAK.places.map(p => p.id); $('mark').addEventListener('click', () => { mine = true; const i = order.indexOf(DRIP.place(mark[0]).id); move([-1.4, 0, 1.4][(i + 1) % 3], mark[1], PRESS); }); return; }   // without WebGL a press goes from place to place

  function draw(dt) {
    let moves = X.step(dt); moves = Z.step(dt) || moves; moves = hole.step(dt) || moves;
    top.at(X.x, Z.x, Math.max(0, hole.x));
    top.s.render();
    const p = top.handle(X.x, Z.x + .0);
    $('mark').style.left = p.x + 'px'; $('mark').style.top = p.y + 'px';
    return moves;
  }
  const frame = () => top.frame(innerWidth <= 1100 && innerHeight >= 500, innerHeight < 500);
  addEventListener('resize', () => { frame(); wake(); });
  surface($('scene'), (w, h, r) => { top.s.size(w, h, r); frame(); });
  loop(thrift(top.s, draw));
  document.fonts.ready.then(() => { draw(0); root.classList.add('live'); });
  show([900, () => { hole.set(.2, SHOW); move(-1.6, -.95, SHOW); }], [2000, () => hole.set(OPEN, SHOW)], [3700, () => { showing = false; move(...start, SHOW); }]);
  for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, e => { if (showing) { hole.set(OPEN, PRESS); if (!e.target.closest?.('#mark, #scene')) move(...start, PRESS); } showing = false; }, { capture: true, passive: true, once: true });
})();
