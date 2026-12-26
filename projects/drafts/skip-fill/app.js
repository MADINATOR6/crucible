(function () {
  'use strict';
  const m = window.SkipModel;
  const el = id => document.getElementById(id);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Each piece: four turns, once in the sun and once in the shade.
  const pictures = {
    chair: [['pictures/chair0.webp', 'pictures/chair0s.webp'], ['pictures/chair1.webp', 'pictures/chair1s.webp'],
      ['pictures/chair2.webp', 'pictures/chair2s.webp'], ['pictures/chair3.webp', 'pictures/chair3s.webp']],
    boxes: [['pictures/boxes0.webp', 'pictures/boxes0s.webp'], ['pictures/boxes1.webp', 'pictures/boxes1s.webp'],
      ['pictures/boxes2.webp', 'pictures/boxes2s.webp'], ['pictures/boxes3.webp', 'pictures/boxes3s.webp']],
    timber: [['pictures/timber0.webp', 'pictures/timber0s.webp'], ['pictures/timber1.webp', 'pictures/timber1s.webp'],
      ['pictures/timber2.webp', 'pictures/timber2s.webp'], ['pictures/timber3.webp', 'pictures/timber3s.webp']],
    bricks: [['pictures/bricks0.webp', 'pictures/bricks0s.webp'], ['pictures/bricks1.webp', 'pictures/bricks1s.webp'],
      ['pictures/bricks2.webp', 'pictures/bricks2s.webp'], ['pictures/bricks3.webp', 'pictures/bricks3s.webp']],
    soil: [['pictures/soil0.webp', 'pictures/soil0s.webp'], ['pictures/soil1.webp', 'pictures/soil1s.webp'],
      ['pictures/soil2.webp', 'pictures/soil2s.webp'], ['pictures/soil3.webp', 'pictures/soil3s.webp']]
  };
  const words = {
    chair: ['Armchair', 'is'],
    boxes: ['Boxes', 'are'],
    timber: ['Offcuts', 'are'],
    bricks: ['Bricks', 'are'],
    soil: ['Soil', 'is']
  };
  const things = Array.from(document.querySelectorAll('.thing'));
  const thingFor = id => things.find(t => t.dataset.id === id);

  // The load is a list of { key, id }. The example is never part of it.
  let mode = 'example';
  let load = [];
  let example = m.sample.slice(0, 4).map((id, i) => ({ key: 'e' + i, id, number: i }));
  let past = [];
  let made = 0;
  let fit = 2;
  let boxes = new Map();
  const nodes = new Map();
  const flying = new Set();
  const flights = new Set();
  const shown = () => (mode === 'example' ? example : load);
  const total = list => m.volume(list.map(p => p.id));
  const isHeavy = p => m.byId[p.id].group === 'Heavy';

  // ---------- painting ----------
  function metre() {
    return el('pile').getBoundingClientRect().width;
  }
  function makePiece(piece) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'piece';
    button.innerHTML = '<img alt="" draggable="false"><img class="shade" alt="" draggable="false"><i></i>';
    wirePiece(button, piece);
    return button;
  }
  function paintPiece(piece, box, order, list) {
    let node = nodes.get(piece.key);
    if (!node) {
      node = makePiece(piece);
      nodes.set(piece.key, node);
      el('pile').appendChild(node);
    }
    const at = m.place(box);
    const turn = box.turn + (piece.number % 2) * 2;
    const [light, dark] = pictures[piece.id][turn];
    const [first, second, hit] = node.children;
    if (first.getAttribute('src') !== light) {
      first.src = light;
      second.src = dark;
    }
    second.style.opacity = String(Math.round((1 - m.sunlit(box, list, fit)) * 85) / 100);
    node.style.setProperty('--x', at.x.toFixed(4));
    node.style.setProperty('--y', at.y.toFixed(4));
    node.style.setProperty('--w', at.w.toFixed(4));
    node.style.setProperty('--h', at.h.toFixed(4));
    node.style.zIndex = String(order + 1);
    hit.style.clipPath = 'polygon(' + m.outline(box).map(p => p[0].toFixed(1) + '% ' + p[1].toFixed(1) + '%').join(',') + ')';
    node.style.visibility = flying.has(piece.key) ? 'hidden' : '';
    node.setAttribute('aria-label', mode === 'example'
      ? words[piece.id][0] + ', part of the example. Clear the example.'
      : words[piece.id][0] + ' in the skip. Take ' + (words[piece.id][1] === 'is' ? 'it' : 'them') + ' out.');
    return node;
  }
  function paint(glide) {
    const list = shown();
    const litres = total(list);
    const before = fit;
    fit = m.size(litres) || (litres ? 8 : 2);
    const placed = m.pack(list.map(p => p.id), fit);
    const order = m.paintOrder(placed);
    boxes = new Map();
    const moving = glide && !calm.matches;
    el('pile').classList.toggle('glide', moving);
    nodes.forEach((node, key) => {
      if (!list.some(p => p.key === key)) {
        node.remove();
        nodes.delete(key);
      }
    });
    order.forEach((box, i) => {
      const piece = list[box.index];
      boxes.set(piece.key, box);
      const old = nodes.get(piece.key);
      const was = old && old.style.getPropertyValue('--x') + old.style.getPropertyValue('--y');
      const node = paintPiece(piece, box, i, placed);
      const now = node.style.getPropertyValue('--x') + node.style.getPropertyValue('--y');
      // A piece that finds a new place is lifted over the others on its way.
      if (moving && old && was !== now) {
        Array.from(node.children).slice(0, 2).forEach(img => {
          img.animate([{ transform: 'none' }, { transform: 'translateY(-22%)', offset: 0.4 }, { transform: 'none' }], { duration: 560, easing: 'ease-in-out' });
        });
      }
    });
    if (fit !== before) resize(before, moving);
    // The element is 7.025 by 4.55 m, its corner 2.4 m left of and 3.7 m above the rig, as the style sheet says.
    el('front-wall').style.clipPath = 'polygon(' + m.frontWall(fit).map(([x, y]) => ((x + 2.4) / 7.025 * 100).toFixed(1) + '% ' + ((y + 3.7) / 4.55 * 100).toFixed(1) + '%').join(',') + ')';
    const height = m.level(fit, litres);
    const half = m.halfLength(fit, height);
    const [u, v] = m.project([-half, m.skips[fit].width, height]);
    el('fill').hidden = !litres || height > m.skips[fit].low;
    el('fill').style.setProperty('--x', u.toFixed(4));
    el('fill').style.setProperty('--y', (-v).toFixed(4));
    el('fill').style.setProperty('--w', (half * 2).toFixed(4));
    el('size').textContent = fit + ' m³ skip';
    el('amount').textContent = litres > 8000 ? m.m3(litres) + ' m³, over' : litres ? m.m3(litres) + ' m³ in it' : 'empty';
    el('undo').disabled = !past.length;
  }
  // The new skip takes the old one's place and swells to its own size.
  function resize(before, moving) {
    el('rig').dataset.fit = String(fit);
    const from = m.skips[before].rim / m.skips[fit].rim;
    ['skip-back', 'skip-front'].forEach(id => {
      const old = el(id).querySelector('.s' + before);
      const next = el(id).querySelector('.s' + fit);
      el(id).querySelectorAll('img').forEach(img => {
        img.classList.toggle('on', img === next);
        img.classList.remove('going');
      });
      if (!moving) return;
      old.classList.add('going');
      next.animate([{ transform: 'scale(' + from + ')', opacity: 0 }, { opacity: 1, offset: 0.25 },
        { transform: 'scale(1.025)', offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'ease-out' })
        .finished.then(() => old.classList.remove('going'), () => old.classList.remove('going'));
    });
    if (moving) {
      el('size').animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.18)', offset: 0.6 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
    }
  }

  // ---------- flying ----------
  function finishFlights() {
    Array.from(flights).forEach(flight => flight.land());
  }
  // An arc through the air for a picture of width w, from one middle to another.
  function arc(src, w, from, to, ms, after, fade) {
    if (calm.matches || document.hidden) {
      after();
      return;
    }
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.style.width = w + 'px';
    el('air').appendChild(img);
    const peak = Math.min(from[1], to[1]) - 50 - Math.abs(from[0] - to[0]) * 0.12;
    const steps = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = from[0] + (to[0] - from[0]) * t;
      const control = 2 * peak - (from[1] + to[1]) / 2;
      const y = (1 - t) * (1 - t) * from[1] + 2 * t * (1 - t) * control + t * t * to[1];
      const spin = Math.sin(t * Math.PI) * (to[0] > from[0] ? 13 : -13);
      steps.push({ transform: 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) rotate(' + spin + 'deg)', opacity: fade && t > 0.7 ? (1 - t) / 0.3 : 1 });
    }
    const run = img.animate(steps, { duration: ms, easing: 'cubic-bezier(.35,.1,.65,1)', fill: 'forwards' });
    let done = false;
    const flight = {
      land() {
        if (done) return;
        done = true;
        flights.delete(flight);
        run.cancel();
        img.remove();
        after();
      }
    };
    flights.add(flight);
    run.finished.then(flight.land, () => {});
  }
  const centre = node => {
    const r = node.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  function dust(box) {
    const [u, v] = m.project([(box.x0 + box.x1) / 2, box.y0, box.z0]);
    const w = (box.x1 - box.x0) * metre();
    const r = el('rig').getBoundingClientRect();
    [-0.42, 0, 0.42].forEach((side, i) => {
      const puff = document.createElement('i');
      puff.className = 'puff';
      puff.style.left = r.left + u * metre() + side * w + 'px';
      puff.style.top = r.top - v * metre() - 4 + 'px';
      el('air').appendChild(puff);
      puff.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0.75 },
        { transform: 'translate(calc(-50% + ' + side * 60 + 'px),-95%) scale(1.5)', opacity: 0 }], { duration: 560 + i * 60, easing: 'ease-out' })
        .finished.then(() => puff.remove(), () => puff.remove());
    });
  }
  function throwIn(piece, from) {
    // Where it will lie: the arithmetic is asked first, the picture follows when it lands.
    const list = shown();
    const target = m.size(total(list)) || 8;
    const placed = m.pack(list.map(p => p.id), target);
    const box = placed.find(b => list[b.index] === piece);
    const at = m.place(box);
    const px = metre();
    const rig = el('rig').getBoundingClientRect();
    const to = [rig.left + (at.x + at.w / 2) * px, rig.top + (at.y + at.h / 2) * px - 46];
    const src = pictures[piece.id][box.turn + (piece.number % 2) * 2][0];
    flying.add(piece.key);
    arc(src, at.w * px, from, to, 470, () => {
      flying.delete(piece.key);
      const grew = (m.size(total(shown())) || 8) !== fit;
      paint(true);
      const node = nodes.get(piece.key);
      if (!node || calm.matches) return;
      node.classList.add('landing');
      Array.from(node.children).slice(0, 2).forEach(img => {
        img.animate([{ transform: 'translateY(-46px)' }, { transform: 'none' }], { duration: 130, easing: 'ease-in' });
      });
      setTimeout(() => {
        node.classList.remove('landing');
        if (!nodes.has(piece.key)) return;
        dust(boxes.get(piece.key));
        const deep = m.litres(piece.id) > 450 || isHeavy(piece) ? 5 : 3;
        if (!grew) {
          el('rig').animate([{ transform: 'none' }, { transform: 'translateY(' + deep + 'px)', offset: 0.3 }, { transform: 'translateY(-1px)', offset: 0.7 }, { transform: 'none' }], { duration: 210 });
        }
      }, 130);
    });
  }
  function throwOut(piece) {
    const node = nodes.get(piece.key);
    if (!node || flying.has(piece.key)) return;
    const src = node.children[0].src;
    const from = centre(node);
    const w = node.getBoundingClientRect().width;
    arc(src, w, from, centre(thingFor(piece.id).querySelector('img')), 430, () => {}, true);
  }

  // ---------- saying it ----------
  function say(head, text) {
    const b = document.createElement('b');
    const span = document.createElement('span');
    b.textContent = head;
    span.textContent = text;
    el('say').replaceChildren(b, ' ', span);
  }
  function sayLoad(head, before) {
    const litres = total(load);
    const size = m.size(litres);
    const was = m.size(before) || (before ? 9 : 2);
    let title = head;
    let text = '';
    if (!litres) {
      title = 'The skip is empty';
      text = 'Tap or drag a thing to throw it in.';
    } else if (!size) {
      title = m.m3(litres) + ' m³ is over 8 m³';
      text = 'Ask the operator about a second skip.';
    } else {
      if (before && size > was) title = 'Now a ' + size + ' m³ skip';
      if (size < was) title = 'Back to a ' + size + ' m³ skip';
      text = m.m3(litres) + ' m³ so far.';
      if (load.some(isHeavy)) {
        text = 'Bricks and soil are heavy. Ask if they need their own skip.';
      } else if (load.length === 1) {
        text += ' The dashed line shows how full that is.';
      } else if (load.length === 2) {
        text += ' Tap a thing in the skip to take it out.';
      }
    }
    say(title, text);
  }

  // How many of each thing are in: some lie hidden under others.
  function count() {
    for (const item of m.items) {
      const n = load.filter(p => p.id === item.id).length;
      const thing = thingFor(item.id);
      if (n) thing.dataset.in = n + ' in';
      else delete thing.dataset.in;
    }
  }

  // ---------- changing the load ----------
  function change(next, head, from) {
    finishFlights();
    const before = total(load);
    const old = shown();
    const gone = old.filter(p => !next.includes(p));
    const fresh = next.filter(p => !old.includes(p));
    if (!calm.matches) gone.forEach(throwOut);
    mode = 'mine';
    load = next;
    el('take').classList.add('ready');
    if (fresh.length && !calm.matches) {
      // What leaves goes at once, what comes is painted when it lands.
      if (gone.length) {
        fresh.forEach(p => flying.add(p.key));
        paint(true);
      }
      fresh.forEach(p => throwIn(p, from || centre(thingFor(p.id).querySelector('img'))));
    } else {
      paint(true);
    }
    el('undo').disabled = !past.length;
    count();
    sayLoad(head, before);
  }
  function add(id, from) {
    const list = mode === 'example' ? [] : load;
    if (total(list) + m.litres(id) > m.limit) {
      say('This page stops at 10 m³', 'Take the docket and tell the operator there is more.');
      return;
    }
    past.push(list);
    change(list.concat({ key: 'p' + made, id, number: made++ }), words[id][0] + ' in', from);
  }
  function takeOut(piece) {
    if (mode === 'example') {
      const had = document.activeElement;
      change([], '');
      say('Example cleared', 'The skip is yours. Tap or drag a thing to throw it in.');
      if (had && !had.isConnected) things[0].focus({ preventScroll: true });
      return;
    }
    const focused = document.activeElement === nodes.get(piece.key);
    past.push(load);
    change(load.filter(p => p !== piece), words[piece.id][0] + ' out');
    if (focused) {
      (el('pile').querySelector('.piece') || thingFor(piece.id)).focus({ preventScroll: true });
    }
  }
  el('undo').addEventListener('click', () => {
    if (!past.length) return;
    change(past.pop(), 'Undone');
    if (el('undo').disabled) things[0].focus({ preventScroll: true });
  });

  // ---------- the hand ----------
  function overSkip(x, y) {
    const r = el('rig').getBoundingClientRect();
    const px = metre();
    const s = m.skips[fit];
    return x > r.left - (s.rim / 2 + 0.2) * px && x < r.left + (s.rim / 2 + 0.75) * px && y > r.top - 3.4 * px && y < r.top + 0.45 * px;
  }
  // One drag for things on the driveway and for pieces in the skip.
  function wireDrag(node, picture, width, drop) {
    let start = null;
    let ghost = null;
    let moved = false;
    const stop = () => {
      if (ghost) ghost.remove();
      if (ghost) node.classList.remove('lifted');
      ghost = null;
      start = null;
      el('rig').classList.remove('over');
    };
    node.addEventListener('pointerdown', event => {
      moved = false;
      if (event.button !== 0 || !event.isPrimary) return;
      start = [event.clientX, event.clientY];
      node.setPointerCapture(event.pointerId);
    });
    node.addEventListener('pointermove', event => {
      if (!start) return;
      if (!ghost) {
        if (Math.hypot(event.clientX - start[0], event.clientY - start[1]) < 7) return;
        moved = true;
        finishFlights();
        ghost = document.createElement('img');
        ghost.src = picture();
        ghost.alt = '';
        ghost.className = 'held';
        ghost.style.width = width() + 'px';
        el('air').appendChild(ghost);
        node.classList.add('lifted');
      }
      ghost.style.transform = 'translate(' + event.clientX + 'px,' + event.clientY + 'px) translate(-50%,-58%) rotate(-3deg)';
      el('rig').classList.toggle('over', overSkip(event.clientX, event.clientY));
    });
    node.addEventListener('pointerup', event => {
      const held = Boolean(ghost);
      stop();
      if (held) drop(event.clientX, event.clientY);
    });
    node.addEventListener('pointercancel', stop);
    // The click that a browser sends after a drag is not a tap.
    node.addEventListener('click', event => {
      if (moved && event.detail !== 0) {
        moved = false;
        event.stopImmediatePropagation();
      }
    });
  }
  const pictureWidth = id => {
    const [left, right] = m.frame(...m.byId[id].dims);
    return (right - left) * metre();
  };
  things.forEach(thing => {
    const id = thing.dataset.id;
    wireDrag(thing, () => pictures[id][0][0], () => pictureWidth(id), (x, y) => {
      if (overSkip(x, y)) {
        add(id, [x, y]);
      } else {
        say(words[id][0] + ' ' + words[id][1] + ' still on the driveway', 'Let go over the skip to throw ' + (words[id][1] === 'is' ? 'it' : 'them') + ' in.');
      }
    });
    thing.addEventListener('click', () => add(id));
  });
  function wirePiece(button, piece) {
    wireDrag(button, () => button.children[0].src, () => button.getBoundingClientRect().width, (x, y) => {
      if (!overSkip(x, y)) takeOut(piece);
    });
    button.addEventListener('click', () => takeOut(piece));
  }
  document.addEventListener('dragstart', event => event.preventDefault());

  // ---------- the show ----------
  let timer = null;
  function stopShow() {
    clearTimeout(timer);
    timer = null;
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(type => {
    window.addEventListener(type, stopShow, { capture: true, passive: true, once: true });
  });
  function show() {
    timer = null;
    if (calm.matches || document.hidden || mode !== 'example') return;
    const id = m.sample[4];
    const piece = { key: 'e4', id, number: 4 };
    example = example.concat(piece);
    thingFor(id).animate([{ transform: 'none' }, { transform: 'translateY(4px)' }, { transform: 'none' }], { duration: 220 });
    throwIn(piece, centre(thingFor(id).querySelector('img')));
    say('Example load', m.m3(total(example)) + ' m³ needs a 4 m³ skip. Tap a thing to start your own.');
  }

  // ---------- the docket ----------
  let draft = '';
  function refresh() {
    const heavy = load.some(isHeavy);
    el('heavy-field').hidden = heavy;
    draft = m.draft(load.map(p => p.id), {
      noHeavy: el('no-heavy').checked,
      ask: el('ask').value,
      spot: el('spot').value,
      day: el('day').value,
      photos: el('photos').value
    });
    el('note').replaceChildren(...draft.split('\n\n').map(line => {
      const p = document.createElement('p');
      p.textContent = line;
      if (line.startsWith('Not said yet:')) p.className = 'missing';
      return p;
    }));
    el('mail').href = 'mailto:?subject=' + encodeURIComponent('Skip load enquiry') + '&body=' + encodeURIComponent(draft);
    el('sms').href = 'sms:?body=' + encodeURIComponent(draft);
    el('copy-status').textContent = '';
  }
  // The slip hangs on the same wire: it swings up from the small docket, and back.
  function swing(open) {
    const small = el('take').getBoundingClientRect();
    const big = el('slip').getBoundingClientRect();
    const from = 'translate(' + (small.left + small.width / 2 - big.left - big.width / 2) + 'px,' + (small.top - big.top) + 'px) scale(' + small.width / big.width + ') rotate(4deg)';
    const steps = [{ transform: from }, { transform: 'rotate(-1.6deg)', offset: 0.68 }, { transform: 'rotate(.6deg)', offset: 0.86 }, { transform: 'none' }];
    return el('slip').animate(open ? steps : [{ transform: 'none' }, { transform: from }], { duration: open ? 520 : 230, easing: open ? 'cubic-bezier(.2,.8,.3,1)' : 'ease-in' });
  }
  el('take').addEventListener('click', () => {
    stopShow();
    finishFlights();
    refresh();
    el('slip-view').hidden = false;
    el('yard').inert = true;
    el('slip-view').scrollTop = 0;
    el('slip-title').focus({ preventScroll: true });
    if (!calm.matches) swing(true);
  });
  let closing = false;
  function close() {
    if (closing || el('slip-view').hidden) return;
    const done = () => {
      closing = false;
      el('slip-view').hidden = true;
      el('yard').inert = false;
      el('take').focus({ preventScroll: true });
    };
    if (calm.matches) {
      done();
      return;
    }
    closing = true;
    swing(false).finished.then(done, done);
  }
  el('back').addEventListener('click', close);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
  ['no-heavy', 'ask', 'spot', 'day', 'photos'].forEach(id => {
    el(id).addEventListener('input', refresh);
    el(id).addEventListener('change', refresh);
  });
  el('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft);
      el('copy-status').textContent = 'Copied.';
      return;
    } catch (_) {
      // A file preview or a sandbox may refuse the clipboard. The text is selected instead.
    }
    const range = document.createRange();
    range.selectNodeContents(el('note'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (_) {
      copied = false;
    }
    el('copy-status').textContent = copied ? 'Copied.' : 'The message is selected. Use Copy on your device.';
  });

  // ---------- start ----------
  // The first picture already stands in the page. Its pieces only get their hands.
  Array.from(el('pile').children).forEach((node, i) => {
    const piece = example[Number(node.dataset.key)];
    nodes.set(piece.key, node);
    wirePiece(node, piece);
  });
  paint(false);
  if (!calm.matches) timer = setTimeout(show, 1050);
})();
