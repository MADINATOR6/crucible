(function () {
  'use strict';
  const m = window.SkipModel;
  const el = id => document.getElementById(id);
  const itemButtons = Array.from(document.querySelectorAll('button.item'));
  const groups = Array.from(document.querySelectorAll('[data-group]'));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const icons = {};
  const sample = ['boxes', 'chair'];
  const load = [];
  let mode = 'sample';
  let group = 'Household';
  let draft = '';
  let timer = null;
  let lastFocus = null;
  itemButtons.forEach(button => { icons[button.dataset.id] = button.querySelector('img').src; });
  const baseWidth = { chair: 22, boxes: 18, timber: 25, bricks: 17, soil: 19 };
  // Static render layers are composited only when the chosen load changes.
  function paint(animated) {
    const ids = mode === 'sample' ? sample : load;
    const total = m.volume(ids);
    const size = m.size(total);
    const fit = size || (total ? 8 : 2);
    const level = Math.log2(fit / 2);
    el('world').style.transform = 'scale(' + m.silhouettes[fit].join(',') + ')';
    el('volume').textContent = m.m3(total) + ' m³';
    el('capacity').textContent = total ? (size ? size + ' m³' : 'Over 8 m³') : '—';
    el('fill-bar').style.width = Math.min(100, total / (10 * fit)) + '%';
    el('scene-state').textContent = mode === 'sample' ? 'Example load' : 'Your load';
    el('drop-zone').setAttribute('aria-label', (mode === 'sample' ? 'Example load: ' : 'Your load: ') +
      (ids.length ? m.describe(ids) + '; roughly ' + m.m3(total) + ' cubic metres' : 'empty skip'));
    el('undo').disabled = mode === 'sample' || !load.length;
    const heavy = ids.some(id => m.byId[id].group === 'Heavy');
    el('caution').textContent = group === 'Heavy' || heavy
      ? 'Soil and bricks add weight fast. Ask the operator about weight and separate bins. Keep paint, batteries, gas bottles and asbestos out.'
      : 'Keep out: paint, batteries, gas bottles and asbestos. Ask about separate disposal.';
    const slots = [32, 51, 68, 37, 64, 47, 33, 51, 43, 65];
    const frag = document.createDocumentFragment();
    // Once pieces overlap densely, later pieces hide earlier ones just as they do in a pile.
    const start = Math.max(0, ids.length - 40);
    for (let i = start; i < ids.length; i++) {
      const id = ids[i];
      const pile = document.createElement('div');
      const img = document.createElement('img');
      const row = Math.floor((i - start) / 3);
      pile.className = 'piece' + (animated && i === ids.length - 1 && !calm.matches ? ' fall' : '');
      pile.style.left = slots[i % slots.length] + '%';
      pile.style.top = (55 + [0, 6, 4][i % 3] - Math.min(row, 5) * 3.0) + '%';
      pile.style.width = (baseWidth[id] / (1 + level * .12)) + '%';
      img.src = icons[id];
      img.alt = '';
      img.draggable = false;
      pile.appendChild(img);
      frag.appendChild(pile);
    }
    el('objects').textContent = '';
    el('objects').appendChild(frag);
  }
  function stopShow() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(type => {
    window.addEventListener(type, stopShow, { capture: true, passive: true, once: true });
  });
  function add(id) {
    stopShow();
    mode = 'mine';
    load.push(id);
    paint(true);
    el('announce').textContent = m.byId[id].name + ' added. Rough load ' + m.m3(m.volume(load)) + ' cubic metres.';
  }
  el('undo').addEventListener('click', () => {
    const removed = load.pop();
    paint(false);
    el('announce').textContent = 'Removed ' + m.byId[removed].name + '. Rough load ' + m.m3(m.volume(load)) + ' cubic metres.';
  });
  groups.forEach(button => {
    button.addEventListener('click', () => {
      group = button.dataset.group;
      groups.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      itemButtons.forEach(b => { b.hidden = m.byId[b.dataset.id].group !== group; });
      paint(false);
    });
  });
  let drag = null;
  let suppressed = null;
  function overZone(x, y) {
    const r = el('drop-zone').getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }
  function endDrag() {
    if (drag && drag.img) {
      drag.img.remove();
    }
    drag = null;
    el('drop-zone').classList.remove('over');
  }
  itemButtons.forEach(button => {
    const id = button.dataset.id;
    button.addEventListener('click', event => {
      if (suppressed === button && event.detail !== 0) {
        suppressed = null;
        return;
      }
      add(id);
    });
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      endDrag();
      suppressed = null;
      drag = { button, x: event.clientX, y: event.clientY, pointer: event.pointerId, img: null };
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', event => {
      if (!drag || drag.pointer !== event.pointerId) return;
      if (!drag.img && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
      if (!drag.img) {
        drag.img = document.createElement('img');
        drag.img.className = 'drag-ghost';
        drag.img.src = icons[id];
        drag.img.alt = '';
        document.body.appendChild(drag.img);
      }
      drag.img.style.left = event.clientX + 'px';
      drag.img.style.top = event.clientY + 'px';
      el('drop-zone').classList.toggle('over', overZone(event.clientX, event.clientY));
    });
    button.addEventListener('pointerup', event => {
      if (!drag || drag.pointer !== event.pointerId) return;
      if (drag.img) {
        suppressed = button;
        if (overZone(event.clientX, event.clientY)) add(id);
      }
      endDrag();
    });
    button.addEventListener('pointercancel', endDrag);
    button.addEventListener('lostpointercapture', endDrag);
  });
  function refreshNote() {
    const heavy = load.some(id => m.byId[id].group === 'Heavy');
    el('heavy-field').hidden = heavy;
    const details = { noHeavy: el('no-heavy').checked, ask: el('ask').value,
      spot: el('spot').value, day: el('day').value, photos: el('photos').value };
    draft = m.draft(load, details);
    const frag = document.createDocumentFragment();
    draft.split('\n\n').forEach(line => {
      const p = document.createElement('p');
      p.textContent = line;
      if (line.startsWith('Not said yet:')) p.className = 'missing';
      frag.appendChild(p);
    });
    el('note').textContent = '';
    el('note').appendChild(frag);
    el('mail').href = 'mailto:?subject=' + encodeURIComponent('Skip load enquiry') + '&body=' + encodeURIComponent(draft);
    el('sms').href = 'sms:?body=' + encodeURIComponent(draft);
  }
  el('read').addEventListener('click', () => {
    stopShow();
    lastFocus = document.activeElement;
    refreshNote();
    el('planner').hidden = true;
    el('docket').hidden = false;
    el('note-title').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  el('back').addEventListener('click', () => {
    el('planner').hidden = false;
    el('docket').hidden = true;
    el('copy-status').textContent = '';
    (lastFocus || el('read')).focus();
  });
  ['no-heavy', 'ask', 'spot', 'day', 'photos'].forEach(id => {
    el(id).addEventListener('input', refreshNote);
    el(id).addEventListener('change', refreshNote);
  });
  el('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft);
      el('copy-status').textContent = 'Copied to your clipboard.';
      return;
    } catch (_) {
      // File previews and sandboxed iframes may disallow the clipboard API.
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
    el('copy-status').textContent = copied ? 'Copied to your clipboard.' : 'Message selected. Use your device’s Copy command.';
  });
  paint(false);
  if (!calm.matches) {
    timer = setTimeout(() => {
      if (!document.hidden && !calm.matches) {
        sample.push('timber');
        paint(true);
      }
      timer = null;
    }, 1050);
  }
})();
