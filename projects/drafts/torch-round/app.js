(function () {
  'use strict';
  const { spots, toggle, resting, message } = window.TorchData;
  const el = id => document.getElementById(id);
  const house = el('house');
  const board = el('board');
  const world = el('world');
  const lens = el('lens');
  const keep = el('keep');
  const collect = el('collect');
  const draft = el('draft');
  const pins = Array.from(document.querySelectorAll('[data-pin]'));
  const tags = Array.from(document.querySelectorAll('[data-tag]'));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const upright = window.matchMedia('(max-aspect-ratio: 5/4)');

  const answers = {};
  let kept = [];          // the signs this visitor tagged, in their order
  let open = 1;           // the sign in the close-up, or -1
  let answered = -1;      // a sign just answered: it stays closed until the beam has left it
  let example = true;     // until the first touch, key or wheel
  let beam = at(1);       // where the light is
  let goal = at(1);       // where it is going
  let frame = 0;
  let last = 0;
  let timers = [];

  function layout() {
    return upright.matches ? 'tall' : 'wide';
  }

  function at(id) {
    return spots[id][layout()].slice();
  }

  /* ---- the light ---- */

  function paint() {
    world.style.setProperty('--bx', beam[0].toFixed(4));
    world.style.setProperty('--by', beam[1].toFixed(4));
    // The torch stands outside the picture, so it gets the same two numbers.
    house.style.setProperty('--bx', beam[0].toFixed(4));
    house.style.setProperty('--by', beam[1].toFixed(4));
  }

  function step(now) {
    // A frame may carry a time from before the last call: never step backwards.
    const seconds = Math.min(0.05, Math.max(0, (now - last) / 1000));
    const share = 1 - Math.exp(-13 * seconds);
    last = now;
    beam = beam.map((value, i) => value + (goal[i] - value) * share);
    const arrived = Math.abs(goal[0] - beam[0]) + Math.abs(goal[1] - beam[1]) < 0.0008;
    if (arrived) beam = goal.slice();
    paint();
    frame = arrived ? 0 : requestAnimationFrame(step);
  }

  function shine(point) {
    goal = point.map(value => Math.min(1, Math.max(0, value)));
    if (calm.matches) {
      beam = goal.slice();
      paint();
      return;
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  /* ---- the close-up ---- */

  function look(id) {
    open = id;
    if (id >= 0) {
      world.dataset.sign = id;
      el('name').textContent = spots[id].sign;
      keep.textContent = kept.includes(id) ? 'Take it off' : 'I have seen this';
    }
    world.dataset.open = id >= 0 ? 'yes' : 'no';
  }

  // Light falls on a point of the picture; near a sign it settles on the sign.
  function aim(x, y) {
    const box = world.getBoundingClientRect();
    const id = resting(x, y, box.width, box.height, layout());
    if (id !== answered) answered = -1;
    if (id >= 0 && id !== answered) {
      shine(at(id));
      if (id !== open) look(id);
      return;
    }
    shine([x, y]);
    if (open >= 0) look(-1);
  }

  function aimAt(event) {
    const box = world.getBoundingClientRect();
    aim((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
  }

  function visit(id) {
    answered = -1;
    shine(at(id));
    look(id);
  }

  /* ---- the tags ---- */

  function showTags() {
    tags.forEach((tag, id) => {
      const on = kept.includes(id);
      tag.hidden = !on;
      world.style.setProperty('--k' + id, on ? 'calc(var(--beam) * .62)' : '0px');
      pins[id].setAttribute('aria-pressed', String(on));
    });
    const many = kept.length;
    const words = many ? many + (many === 1 ? ' tag' : ' tags') : 'none yet';
    el('count').textContent = words;
    collect.dataset.count = many;
    document.querySelector('.big').dataset.count = many;
  }

  function answer() {
    const id = open;
    if (id < 0) return;
    kept = toggle(kept, id);
    const on = kept.includes(id);
    showTags();
    if (on && !calm.matches) tags[id].animate(
      [{ transform: 'rotate(-26deg)' }, { transform: 'rotate(15deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'none' }],
      { duration: 900, delay: 90, fill: 'backwards', easing: 'ease-in-out' }
    );
    el('say').textContent = (on ? 'Tagged: ' : 'Taken off: ') + spots[id].phrase + '. ' + el('count').textContent + '.';
    const hadFocus = document.activeElement === keep;
    answered = id;
    look(-1);
    if (hadFocus) pins[id].focus({ preventScroll: true });
  }

  /* ---- the example, once ---- */

  function begin() {
    if (!example) return;
    example = false;
    timers.forEach(clearTimeout);
    el('stamp').hidden = true;
    el('turn').style.visibility = 'hidden';
    showTags();
  }

  function show() {
    if (!example || calm.matches || document.hidden) return;
    const later = (ms, run) => timers.push(setTimeout(run, ms));
    el('turn').textContent = 'Example: the torch looks around by itself.';
    look(-1);
    later(120, () => shine(upright.matches ? [0.52, 0.62] : [0.60, 0.62]));
    later(620, () => shine(at(4)));
    later(1050, () => look(4));
    later(2900, () => look(-1));
    later(3000, () => shine(upright.matches ? [0.55, 0.70] : [0.62, 0.72]));
    later(3500, () => shine(at(1)));
    later(3950, () => look(1));
    later(4700, () => { el('turn').textContent = 'Your turn: move the torch.'; });
  }

  /* ---- hand and keys ---- */

  let finger = false;
  house.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' && !finger) return;
    if (event.pointerType === 'mouse' && !event.movementX && !event.movementY) return;
    begin();
    if (event.target.closest('#lens') || event.target.closest('#collect')) return;
    aimAt(event);
  });
  house.addEventListener('pointerdown', event => {
    begin();
    if (event.target.closest('#lens') || event.target.closest('#collect')) return;
    finger = true;
    // A second tap on a place that was just answered opens it again.
    answered = -1;
    aimAt(event);
    const tag = event.target.closest('[data-tag]');
    if (tag && open < 0) visit(Number(tag.dataset.tag));
  });
  window.addEventListener('pointerup', () => { finger = false; });
  window.addEventListener('pointercancel', () => { finger = false; });
  window.addEventListener('wheel', begin, { passive: true });
  document.addEventListener('dragstart', event => event.preventDefault());

  pins.forEach((pin, id) => {
    pin.addEventListener('focus', () => {
      if (!pin.matches(':focus-visible') || id === answered) return;
      begin();
      visit(id);
    });
    pin.addEventListener('click', event => {
      if (event.detail) return;   // a finger or mouse: pointerdown has answered already
      begin();
      visit(id);
      keep.focus({ preventScroll: true });
    });
  });
  keep.addEventListener('click', () => {
    begin();
    answer();
  });

  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  document.addEventListener('keydown', event => {
    if (house.hidden) return;
    begin();
    if (event.key === 'Escape' && open >= 0) {
      const id = open;
      answered = id;
      look(-1);
      if (lens.contains(document.activeElement)) pins[id].focus({ preventScroll: true });
    }
    const way = arrows[event.key];
    if (!way) return;
    event.preventDefault();
    const box = world.getBoundingClientRect();
    const stride = box.height * 0.045;
    const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
    // The light stays on the screen, also where the picture is cut off.
    const x = clamp(goal[0] * box.width + way[0] * stride, -box.left, window.innerWidth - box.left);
    const y = clamp(goal[1] * box.height + way[1] * stride, -box.top, window.innerHeight - box.top);
    // From a sign, one stride must lead out of its reach.
    if (open >= 0) {
      const id = open;
      answered = id;
      look(-1);
      if (lens.contains(document.activeElement)) pins[id].focus({ preventScroll: true });
      shine([x / box.width, y / box.height]);
      return;
    }
    aim(x / box.width, y / box.height);
  });

  // The two pictures have their signs in different places.
  upright.addEventListener('change', () => {
    goal = open >= 0 ? at(open) : [0.5, 0.6];
    beam = goal.slice();
    paint();
  });

  /* ---- the message ---- */

  function write() {
    const text = message(kept, answers);
    draft.textContent = text;
    const body = encodeURIComponent(text);
    el('mail').href = 'mailto:?subject=' + encodeURIComponent('Pest inspection') + '&body=' + body;
    el('sms').href = 'sms:?&body=' + body;
  }

  function status(text) {
    el('status').textContent = text;
  }

  const home = 'This page sends and stores nothing. You choose who gets it.';

  collect.addEventListener('click', () => {
    begin();
    write();
    status(home);
    house.hidden = true;
    board.hidden = false;
    window.scrollTo(0, 0);
    el('board-title').focus({ preventScroll: true });
  });
  el('back').addEventListener('click', () => {
    board.hidden = true;
    house.hidden = false;
    look(-1);
    window.scrollTo(0, 0);
    collect.focus({ preventScroll: true });
  });

  board.addEventListener('input', event => {
    const key = event.target.dataset.field;
    if (!key) return;
    answers[key] = event.target.value;
    write();
    status(home);
  });
  board.addEventListener('click', event => {
    const button = event.target.closest('button[data-field]');
    if (!button) return;
    const { field, value } = button.dataset;
    // A second press takes the answer back.
    answers[field] = answers[field] === value ? '' : value;
    board.querySelectorAll('button[data-field="' + field + '"]').forEach(other => {
      other.setAttribute('aria-pressed', String(answers[field] === other.dataset.value));
    });
    write();
    status(home);
  });

  function select() {
    const range = document.createRange();
    range.selectNodeContents(draft);
    const chosen = window.getSelection();
    chosen.removeAllRanges();
    chosen.addRange(range);
  }

  el('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.textContent);
      status('Copied. Paste it wherever you write to your inspector.');
      return;
    } catch (refused) {
      select();
    }
    let done = false;
    try {
      done = document.execCommand('copy');
    } catch (refused) {
      done = false;
    }
    if (done) status('Copied. Paste it wherever you write to your inspector.');
    else status('Copying is blocked here. The message is selected: press Ctrl+C, or hold it and choose Copy.');
  });

  board.querySelectorAll('button[data-field]').forEach(button => button.setAttribute('aria-pressed', 'false'));
  pins.forEach(pin => pin.setAttribute('aria-pressed', 'false'));
  setTimeout(show, 1000);
})();
