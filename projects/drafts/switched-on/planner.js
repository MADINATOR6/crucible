'use strict';

(() => {
  const byId = (id) => document.getElementById(id);
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const svgNS = 'http://www.w3.org/2000/svg';
  const points = [];
  const timers = [];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const roomFor = (id) => planData.rooms.find((room) => room.id === id);
  const countOf = (list, type) => list.filter((entry) => entry.type === type).length;
  let activeType = 'light';
  let demonstrating = true;

  function svg(name, attributes) {
    const element = document.createElementNS(svgNS, name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }

  function quantity(number, type) {
    const names = planData.types[type];
    return number + ' ' + (number === 1 ? names.singular : names.plural);
  }

  function replaceContents(container, children) {
    container.textContent = '';
    container.appendChild(children);
  }

  // Both the visual and audible descriptions derive from this same mark list.
  function draw(list, example = false) {
    const fields = document.createDocumentFragment();
    const pins = document.createDocumentFragment();
    for (const mark of list) {
      const light = mark.type === 'light';
      const group = svg('g', { 'clip-path': 'url(#clip-' + mark.room + ')' });
      group.append(svg('circle', {
        cx: mark.x,
        cy: mark.y,
        r: light ? 160 : 35,
        fill: 'url(#' + (light ? 'light' : 'point') + '-field)'
      }));
      fields.append(group);
      pins.append(svg('use', {
        href: '#' + (light ? 'lamp' : 'point') + '-pin',
        x: mark.x,
        y: mark.y
      }));
    }
    replaceContents(byId('surface-light'), fields.cloneNode(true));
    replaceContents(byId('illumination'), fields);
    replaceContents(byId('pins'), pins);
    for (const type of Object.keys(planData.types)) {
      const n = countOf(list, type);
      byId(type + '-count').textContent = String(n).padStart(2, '0');
      byId(type + '-unit').textContent = n === 1 ? planData.types[type].singular : planData.types[type].plural;
    }
    byId('drawing-state').textContent = example ? 'Example marks' : 'Your marks';
    byId('tally-label').textContent = example ? 'EXAMPLE COUNT' : 'YOUR COUNT';
    byId('undo').disabled = points.length === 0;
    const summary = planData.rooms.map((room) => {
      const marks = list.filter((mark) => mark.room === room.id);
      return room.name + ': ' + quantity(countOf(marks, 'light'), 'light') + ', ' + quantity(countOf(marks, 'point'), 'point');
    });
    byId('plan-desc').textContent = (example ? 'Example. ' : 'Your sketch. ') + summary.join('. ') + '.';
    all('.room-hit').forEach((hit) => {
      const room = roomFor(hit.dataset.room);
      hit.firstElementChild.setAttribute('aria-label', 'Place a ' + planData.types[activeType].singular + ' in the ' + room.name.toLowerCase());
    });
  }

  // Adapted from the guide's one-shot show. Sample marks never enter the enquiry.
  const firstEvents = ['pointerdown', 'keydown', 'wheel'];
  function finishShow() {
    if (!demonstrating) return;
    demonstrating = false;
    timers.forEach(window.clearTimeout);
    firstEvents.forEach((name) => window.removeEventListener(name, finishShow, true));
    draw(points);
  }

  function setType(type) {
    finishShow();
    activeType = type;
    for (const key of Object.keys(planData.types)) {
      byId(key).setAttribute('aria-pressed', String(key === type));
    }
    byId('hint').textContent = 'Tap the plan to place a ' + planData.types[type].singular + '.';
    draw(points);
  }

  function addMark(event, room) {
    finishShow();
    const rect = byId('floorplan').getBoundingClientRect();
    const keyboard = event.detail === 0;
    const localCount = points.filter((p) => p.room === room.id).length;
    const [left, top, width, height] = room.box;
    const x = keyboard ? room.target[0] + (localCount % 3) * 17 : (event.clientX - rect.left) / rect.width * planData.view.width;
    const y = keyboard ? room.target[1] + (Math.floor(localCount / 3) % 3) * 17 : (event.clientY - rect.top) / rect.height * planData.view.height;
    points.push({
      room: room.id,
      type: activeType,
      x: Math.round(Math.max(left + 12, Math.min(left + width - 12, x))),
      y: Math.round(Math.max(top + 12, Math.min(top + height - 12, y)))
    });
    draw(points);
    byId('notice').textContent = room.name + ': added one ' + planData.types[activeType].singular + '. Total: '
      + quantity(countOf(points, 'light'), 'light') + ' and ' + quantity(countOf(points, 'point'), 'point') + '.';
  }

  function undo() {
    const last = points.pop();
    if (!last) return;
    draw(points);
    byId('notice').textContent = 'Removed the last ' + planData.types[last.type].singular + ' from the ' + roomFor(last.room).name.toLowerCase() + '.';
  }

  function choices(id, values) {
    values.slice(1).forEach((value) => byId(id).add(new Option(value, value)));
  }

  function compose() {
    const lines = ['Hi, could you give me a rough price or arrange a visit for electrical work?'];
    const notSaid = [];
    if (points.length) {
      lines.push('', 'Marked on the sample plan:');
      for (const room of planData.rooms) {
        const list = points.filter((point) => point.room === room.id);
        if (!list.length) continue;
        const requested = Object.keys(planData.types)
          .filter((type) => countOf(list, type) > 0)
          .map((type) => quantity(countOf(list, type), type));
        lines.push(room.name + ': ' + requested.join(', ') + '.');
      }
      lines.push('Total marked: ' + quantity(countOf(points, 'light'), 'light') + ', ' + quantity(countOf(points, 'point'), 'point') + '.');
    } else {
      notSaid.push(planData.missing.rooms);
    }
    const extra = [];
    const labels = { storeys: 'Storeys', board: 'Switchboard age', photos: 'Photos' };
    Object.keys(labels).forEach((key) => {
      const value = byId(key).value.trim();
      if (value) {
        extra.push(labels[key] + ': ' + value + '.');
      } else {
        notSaid.push(planData.missing[key]);
      }
    });
    if (extra.length) lines.push('', ...extra);
    if (notSaid.length) lines.push('', 'Not said yet: ' + notSaid.join(', ') + '.');
    const message = lines.join('\n');
    byId('message').textContent = message;
    const body = encodeURIComponent(message);
    byId('mail').href = 'mailto:?subject=' + encodeURIComponent('Electrical work enquiry') + '&body=' + body;
    const appleMobile = /iP(hone|od|ad)/.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    byId('sms').href = 'sms:' + (appleMobile ? '&' : '?') + 'body=' + body;
    byId('copy-status').textContent = '';
  }

  function review() {
    finishShow();
    compose();
    byId('workspace').hidden = true;
    byId('enquiry').hidden = false;
    window.scrollTo(0, 0);
    byId('enquiry-title').focus({ preventScroll: true });
  }

  function back() {
    byId('enquiry').hidden = true;
    byId('workspace').hidden = false;
    byId('review').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function selectMessage() {
    const select = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(byId('message'));
    select.removeAllRanges();
    select.addRange(range);
  }

  async function copy() {
    const text = byId('message').textContent;
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      // File previews and some private browsers disallow the async clipboard.
    }
    if (!copied) {
      selectMessage();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
    }
    byId('copy-status').textContent = copied ? 'Message copied.' : 'Select Copy in your browser to copy the highlighted message.';
  }

  choices('storeys', planData.storeys);
  choices('photos', planData.photos);
  Object.keys(planData.types).forEach((type) => byId(type).addEventListener('click', () => setType(type)));
  all('.room-hit').forEach((hit) => {
    hit.firstElementChild.addEventListener('click', (e) => addMark(e, roomFor(hit.dataset.room)));
  });
  byId('undo').addEventListener('click', undo);
  byId('review').addEventListener('click', review);
  byId('back').addEventListener('click', back);
  byId('copy').addEventListener('click', copy);
  ['storeys', 'board', 'photos'].forEach((id) => byId(id).addEventListener('input', compose));
  if (calm.matches) {
    finishShow();
  } else {
    firstEvents.forEach((name) => window.addEventListener(name, finishShow, { capture: true, passive: true }));
    timers.push(window.setTimeout(() => draw(planData.example, true), 900));
    timers.push(window.setTimeout(finishShow, 3000));
  }
  calm.addEventListener('change', () => {
    if (calm.matches) finishShow();
  });
})();
