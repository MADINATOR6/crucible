'use strict';

// Current dial position is a preview. Only a pinned hour belongs to the visitor.
const state = {
  ...GYM.initial,
  windows: new Map(),
  showTimers: [],
  pointer: null
};
const byId = id => document.getElementById(id);
const clock = byId('clock');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const dayButtons = Array.from(document.querySelectorAll('[data-day]'));

function two(value) {
  return String(value).padStart(2, '0');
}

function formatTime(minutes) {
  return two(Math.floor(minutes / 60)) + ':' + two(minutes % 60);
}

function hourText(hour) {
  return formatTime(hour * 60) + '–' + formatTime((hour + 1) * 60);
}

function key(day, hour) {
  return day * GYM.hourCount + hour;
}

function sessionFor(day, hour) {
  const start = hour * 60;
  const end = start + GYM.windowMinutes;
  return GYM.sessions.find(session =>
    session.days.includes(day) && session.start >= start && session.start + session.length <= end
  );
}

function sessionTime(session) {
  return formatTime(session.start) + '–' + formatTime(session.start + session.length);
}

function sortedWindows() {
  return [...state.windows.values()].sort((a, b) => key(a.day, a.hour) - key(b.day, b.hour));
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function replace(node, ...children) {
  node.textContent = '';
  node.append(...children);
}

function renderClock() {
  const { day, hour } = state;
  const dayName = GYM.days[day];
  const windowText = hourText(hour);
  const rotation = 'rotate(' + hour * 15 + ')';
  const session = sessionFor(day, hour);
  const pinned = state.windows.has(key(day, hour));

  byId('sector').setAttribute('transform', rotation);
  byId('hand').setAttribute('transform', rotation);
  clock.setAttribute('aria-valuenow', String(hour));
  clock.setAttribute('aria-valuetext', dayName + ', ' + windowText.replace('–', ' to '));
  byId('contextDay').textContent = dayName.toUpperCase();
  byId('window').textContent = windowText;
  dayButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === day)));
  document.querySelector('.match').classList.toggle('empty', !session);

  if (session) {
    replace(byId('fit'), element('b', session.title), ' · ' + sessionTime(session));
    byId('host').textContent = 'At the door: ' + session.host + '.';
  } else {
    byId('fit').textContent = 'No session in this hour.';
    byId('host').textContent = 'Ask the desk about a walk-through.';
  }

  replace(byId('pin'), pinned ? 'Remove this hour ' : 'Add this free hour ');
  const sign = element('span', pinned ? '−' : '＋');
  sign.setAttribute('aria-hidden', 'true');
  byId('pin').append(sign);
}

function setDial(day, hour) {
  state.day = day;
  state.hour = (hour + GYM.hourCount) % GYM.hourCount;
  renderClock();
}

function renderWeek() {
  const windows = sortedWindows();
  const quantity = windows.length;
  byId('count').textContent = quantity + (quantity === 1 ? ' free hour added' : ' free hours added');

  for (const [day, slot] of Array.from(byId('weekGrid').children).entries()) {
    const dayWindows = windows.filter(window => window.day === day);
    const matches = dayWindows.filter(window => sessionFor(day, window.hour)).length;
    const value = slot.lastElementChild;
    value.textContent = matches ? matches + ' fit' : 'Rest';
    value.className = matches ? 'slot-count' : 'rest';
    value.setAttribute('aria-label', matches ? matches + ' fitting sessions' : 'Rest: no session planned');
  }

  const ledger = byId('ledger');
  ledger.textContent = '';
  windows.forEach(({day, hour}) => {
    const session = sessionFor(day, hour);
    const label = GYM.days[day] + ' ' + hourText(hour);
    const item = element('li', '');
    const info = element('div', '');
    info.append(element('b', label));
    const detail = session ? session.title + ' · ' + sessionTime(session) + ' · Meet the ' + session.host + '.' : 'No sample session fits. Ask about a visit instead.';
    info.append(element('span', detail));
    const remove = element('button', 'Remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove ' + label);
    remove.addEventListener('click', () => {
      state.windows.delete(key(day, hour));
      renderWeek();
      renderClock();
      const next = ledger.querySelector('button') || byId('pin');
      next.focus();
      byId('pinFeedback').textContent = label + ' removed.';
    });
    item.append(info, remove);
    ledger.append(item);
  });
}

function toggleHour() {
  const {day, hour} = state;
  const slot = key(day, hour);
  const removing = state.windows.has(slot);
  if (removing) {
    state.windows.delete(slot);
  } else {
    state.windows.set(slot, { day, hour });
  }
  renderClock();
  renderWeek();
  byId('pinFeedback').textContent = GYM.days[day] + ' ' + hourText(hour) + (removing ? ' removed.' : ' added to your week.');
}

function stopShow() {
  state.showTimers.forEach(clearTimeout);
  state.showTimers = [];
}

function showOnce() {
  if (motion.matches || document.hidden) return;
  const go = ({day, hour}) => setDial(day, hour);
  state.showTimers = [
    setTimeout(() => go(GYM.show), 950),
    setTimeout(() => go(GYM.initial), 2200)
  ];
}

// First contact stops the sample. Reduced motion and hidden tabs stay still.
['pointerdown', 'keydown', 'wheel', 'focusin'].forEach(type =>
  window.addEventListener(type, stopShow, { capture: true, passive: true })
);
motion.addEventListener('change', stopShow);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopShow();
});

function pointToHour(event) {
  const box = clock.getBoundingClientRect();
  const x = event.clientX - box.left - box.width / 2;
  const y = event.clientY - box.top - box.height * 247 / 500;
  if (Math.hypot(x, y) < box.width * .12) return;
  const angle = Math.atan2(x, -y);
  setDial(state.day, Math.round(angle / (Math.PI * 2) * GYM.hourCount));
}

clock.addEventListener('pointerdown', event => {
  if (event.button !== 0 || state.pointer !== null) return;
  state.pointer = event.pointerId;
  clock.setPointerCapture(event.pointerId);
  pointToHour(event);
});
clock.addEventListener('pointermove', event => {
  if (state.pointer === event.pointerId) pointToHour(event);
});
clock.addEventListener('lostpointercapture', () => {
  state.pointer = null;
});
clock.addEventListener('keydown', event => {
  const moves = { ArrowLeft: -1, ArrowDown: -1, ArrowUp: 1, ArrowRight: 1, PageDown: -3, PageUp: 3 };
  if (event.key in moves) {
    setDial(state.day, state.hour + moves[event.key]);
  } else if (event.key === 'Home' || event.key === 'End') {
    setDial(state.day, event.key === 'Home' ? 0 : 23);
  } else {
    return;
  }
  event.preventDefault();
});

dayButtons.forEach(button => {
  button.addEventListener('click', () => setDial(Number(button.dataset.day), state.hour));
});
byId('dec').addEventListener('click', () => setDial(state.day, state.hour - 1));
byId('inc').addEventListener('click', () => setDial(state.day, state.hour + 1));
byId('pin').addEventListener('click', toggleHour);

function addOptions(id, options) {
  options.forEach(text => byId(id).add(new Option(text, text)));
}

function freeHourLine() {
  const groups = [];
  for (const {day, hour} of sortedWindows()) {
    const previous = groups[groups.length - 1];
    if (previous && previous.day === day && previous.end === hour) {
      previous.end = hour + 1;
    } else {
      groups.push({day, start: hour, end: hour + 1});
    }
  }
  return groups.map(group => GYM.days[group.day] + ' ' + formatTime(group.start * 60) + '–' + formatTime(group.end * 60)).join('; ');
}

function makeMessage() {
  const lines = ['Hi, could you help me plan a first visit?'];
  const missing = [];
  const fields = [
    ['Free hours', 'free hours', freeHourLine()],
    ['Previous experience', 'previous experience', byId('experience').value],
    ['What worries me', 'worries', byId('worry').value.trim()],
    ['First visit preference', 'first visit preference', byId('visit').value]
  ];
  for (const [label, absent, value] of fields) {
    if (value) {
      lines.push(label + ': ' + value);
    } else {
      missing.push(absent);
    }
  }
  if (missing.length) lines.push('Not said yet: ' + missing.join(', ') + '.');
  return lines.join('\n');
}

function openMessage() {
  const message = makeMessage();
  const encoded = encodeURIComponent(message);
  byId('message').textContent = message;
  byId('mail').setAttribute('href', 'mailto:?subject=First%20gym%20visit&body=' + encoded);
  byId('sms').setAttribute('href', 'sms:?body=' + encoded);
  byId('copyStatus').textContent = 'This page sends and stores nothing.';
  byId('messageDialog').showModal();
  byId('message').focus();
}

async function copyMessage() {
  const node = byId('message');
  let copied = false;
  try {
    await navigator.clipboard.writeText(node.textContent);
    copied = true;
  } catch {
    // Plain file previews or locked-down browsers may require manual copying.
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    if (!copied) node.focus();
  }
  byId('copyStatus').textContent = copied ? 'Message copied.' : 'Message selected. Use your device’s Copy command.';
}

byId('review').addEventListener('click', openMessage);
byId('back').addEventListener('click', () => {
  byId('messageDialog').close();
  byId('review').focus();
});
byId('messageDialog').addEventListener('close', () => byId('review').focus());
byId('copy').addEventListener('click', copyMessage);
addOptions('experience', GYM.experience);
addOptions('visit', GYM.visits);
showOnce();
