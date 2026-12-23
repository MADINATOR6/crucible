'use strict';
/* letter.js: the message a customer sends, the same way in every demo.
   - An example is never sent as the customer's wish: an answer counts once they set it, or once they press "Keep what is shown".
   - The page writes its lines, the customer's own words stand in their own box. So no answer goes stale and no sentence is lost.
   - A reload keeps answers and own words, in this tab only. Name, phone and suburb (#who-...) are never stored.

   const L = Letter({ key: 'cake-tiers', draft: $('draft'), own: $('own'), rest: $('rest'),
     parts: { icing: { ask: 'the icing', shown: () => state.icing }, date: { ask: 'the date' }, allergy: { ask: 'allergies', line: true } },
                                                     // no `shown`: only the customer can answer it. line: the message has its own line for it, answered or not
     notes: () => [['Typed, but not added yet: piano.', 'Add it', () => add()]],   // optional: what the customer may believe is in the message and is not; stands above Send
     fields: ['date', 'which'],                      // ids of plain fields to keep over a reload. A date on the page that is over or half typed is named above Send
     place: () => 'suburb',                          // optional: where to, when the business has to come or deliver; '' when it does not matter. Named above Send while #who-place is empty
     head: () => [example, replaces, full],          // optional, for a page in another language: the three sentences this file puts into the message; {} is where the box ended
     state: () => state, restore: o => { ... },      // restore checks what it gets and throws when it is no good
     compose: (has, own, open) => 'the text' });     // has('icing'): may it stand there? own: their words. open: "Still open: ..." or ''
   L.load()          once, when the page can draw: brings the answers back and writes the message; true when something came back
   L.mine('icing')   in every handler where the customer sets an answer, never in one the page runs by itself
   L.drop('icing')   the answer is taken back        L.write()   after every other change of what the page shows
   L.fresh()         nobody has chosen anything yet: the whole example stands, and the message says so */
window.Letter = ({ key, draft, own, rest, parts, fields = [], state = () => null, restore = () => {}, notes = () => [], place = () => '', head = () => [], compose }) => {
  const KEY = 'demo-letter-' + key, set = new Set(), $ = id => document.getElementById(id); let back = false, loaded = false, again = false;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const fresh = () => !set.size && !own.value.trim(), has = k => fresh() || set.has(k);
  const left = () => Object.keys(parts).filter(k => !set.has(k) && (!parts[k].when || parts[k].when())), shown = k => parts[k].shown ? String(parts[k].shown() ?? '') : '';
  const open = () => { const l = fresh() ? [] : left().filter(k => !parts[k].line); return l.length ? `Still open: ${list(l.map(k => parts[k].ask))}.` : ''; };
  const known = k => { if (!parts[k]) throw Error('letter.js: no part called ' + k); return k; };
  function save() {
    try { fresh() ? sessionStorage.removeItem(KEY) : sessionStorage.setItem(KEY, JSON.stringify({ set: [...set], again, own: own.value, state: state(), fields: fields.map(f => $(f).type === 'checkbox' ? $(f).checked : $(f).value) })); } catch {}
  }
  // A tap that leaves a field makes the page write its lines between finger down and finger up. So lines that say the same stay as they are, and new ones wait for the end of a tap on them: else the first tap on "Keep them" is lost.
  let lines = [], seen = '', held = false; const line = (text, label, act) => lines.push([text, label || '', act]);
  function paint() {
    const key = document.documentElement.lang + JSON.stringify(lines.map(l => l.slice(0, 2))), old = [...rest.querySelectorAll('button')], on = document.activeElement;
    if (key === seen) { lines.filter(l => l[1]).forEach((l, i) => { old[i].onclick = l[2]; }); return; } if (held) return; seen = key;
    rest.replaceChildren(...lines.map(([text, label, act]) => { const p = document.createElement('p'); p.textContent = text + (label ? ' ' : ''); if (label) { const i = old.findIndex(b => b.dataset.is === label), b = i < 0 ? document.createElement('button') : old.splice(i, 1)[0]; b.type = 'button'; b.dataset.is = b.textContent = label; b.onclick = act; p.append(b); } return p; }));
    if (on !== document.activeElement && rest.contains(on)) on.focus({ preventScroll: true });
  }
  const free = () => { if (held) { held = false; tell(); } };
  rest.addEventListener('pointerdown', () => { held = true; }); document.addEventListener('click', free); addEventListener('pointercancel', free); addEventListener('pointerup', () => held && setTimeout(free, 500));
  // a day can pass while the page stays open or the tab comes back later: the page's own handler judges every date again
  const dates = () => [...document.querySelectorAll('input[type=date]')], today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const judge = () => { for (const e of dates()) { if (e.min !== today()) e.min = today(); if (e.value) for (const t of ['input', 'change']) e.dispatchEvent(new Event(t)); } write(); };
  const bad = e => { const v = e.value, busy = document.activeElement === e; return v.length === 10 && v < today() && (v > '1000' || !busy) ? 'The day you picked has passed, so it is not in the message.' : !busy && (e.validity.badInput || v.length > 10) ? 'The date is only half typed, so it is not in the message.' : ''; };
  let day = today(); addEventListener('click', () => { if (loaded && today() !== day) { day = today(); judge(); } }, true);   // left in view overnight, nothing wakes the page: the first tap, also the one on Send, asks for the date before the button answers
  // "Copied" must not outlive the message it was said about: an old copy may still say "no allergies"
  let took = null, old = false; const now = () => [draft, ...['name', 'phone', 'place'].map(k => $('who-' + k))].map(e => e?.value).join('\n'), said = [...document.querySelectorAll('[role=status]')].find(e => $('copy')?.compareDocumentPosition(e) & 4);
  for (const k of ['copy', 'share']) $(k)?.addEventListener('click', () => setTimeout(() => { took = now(); old = false; tell(); }));
  function tell() {   // what still belongs to the example, right above Send
    if (!loaded) return; lines = []; if (took !== null && !old && took !== now()) { old = true; if (said) said.textContent = ''; } if (old && took === now()) old = false;
    // a correction, or a second order? Only the customer knows
    if (old) line('The message has changed since you last pressed Copy or Send.', again || fresh() ? '' : 'Say it replaces the first', () => { again = true; write(); });
    const l = left(), keep = l.filter(shown), ask = l.filter(k => !shown(k)), take = () => { L.mine(...left().filter(shown)); rest.tabIndex = -1; rest.style.outline = 'none'; rest.focus({ preventScroll: true }); };
    if (back) line('Your answers from before are back, but no name or phone: those are never kept.', 'Start again', () => { try { sessionStorage.removeItem(KEY); } catch {} own.value = ''; set.clear(); location.reload(); });
    for (const e of dates()) if (bad(e)) line(bad(e), 'Choose a day', () => { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); });
    for (const n of notes()) line(...n);
    if (odd && odd.v !== null && odd.v !== odd.e.value) odd = null;
    if (odd) line(`A number box took only part of what you typed and now says: ${odd.e.value}.`, 'Look at it', () => { const { e } = odd; e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); });
    for (const e of boxes) if (e.value.length >= e.maxLength) line(`A box is full. What comes after “${e.value.slice(-12).trim()}” is not in the message.`);
    if (own.value.length >= own.maxLength) line('The box for your own words is full. What comes after that is not in the message.');
    if (fresh()) line('This is an example. Nothing in it is your choice yet.', keep.length && 'Keep what is shown', take);
    else { if (keep.length) line(`Shown, but not chosen by you, so not in the message: ${list(keep.map(k => `${parts[k].ask} (${shown(k)})`))}.`, keep.length > 1 ? 'Keep them' : 'Keep it', take); if (ask.length) line(`You can still add: ${list(ask.map(k => parts[k].ask))}.`); }
    const empty = k => $('who-' + k) && !$('who-' + k).value.trim(), phone = $('who-phone') ? empty('phone') : true;
    if (empty('name') && phone) line('No name or phone in it yet.'); else if (empty('phone')) line('No phone number in it yet.');
    if (!fresh() && empty('place') && place()) line(`No ${place()} in it yet.`);
    paint();
  }
  // whoever reads the message must know when a box ran out of room: half a list of allergies looks like a whole one
  const full = () => { const e = [...boxes.filter(e => !/^who-/.test(e.id)), own].find(e => e.value.length >= e.maxLength); return e ? '\n\n' + (head()[2] || 'A box ran out of room after “{}”, so something is missing here. Please ask me.').replace('{}', () => e.value.slice(-24).trim()) : ''; };
  function write() {
    if (!loaded) return; draft.value = ((fresh() ? (head()[0] || 'Example only: nobody has chosen this yet.') + '\n\n' : again ? (head()[1] || 'This replaces my earlier message.') + '\n\n' : '') + compose(has, own.value.trim(), open()) + full()).replace(/\n{3,}/g, '\n\n').trim();
    draft.style.height = 'auto'; draft.style.height = draft.scrollHeight + 4 + 'px'; tell(); save();
  }
  const L = {
    has, fresh, write, open, mine: (...k) => { k.forEach(x => set.add(known(x))); write(); }, drop: (...k) => { k.forEach(x => set.delete(known(x))); write(); },
    load() {
      try {
        const o = JSON.parse(sessionStorage.getItem(KEY));
        if (o) { if (!Array.isArray(o.set) || typeof o.own !== 'string' || !Array.isArray(o.fields)) throw 0; restore(o.state); o.set.filter(k => parts[k]).forEach(k => set.add(k)); own.value = o.own; again = o.again === true; fields.forEach((f, i) => { const e = $(f), v = o.fields[i]; if (e.type === 'checkbox') e.checked = v === true; else if (typeof v === 'string') { e.value = v; if (e.tagName === 'SELECT' && e.selectedIndex < 0) e.selectedIndex = 0; } }); back = !fresh(); }
      } catch { set.clear(); own.value = ''; try { sessionStorage.removeItem(KEY); } catch {} }
      loaded = true; for (const e of dates()) e.addEventListener('blur', write); back ? judge() : write(); return back;
    } };
  // no box cuts a name or an allergy short in silence: there is room, and a full box says so
  const boxes = [...document.querySelectorAll('input[maxlength]')]; for (const e of boxes) { if (e.maxLength < 120) e.maxLength = 400; e.addEventListener('input', () => write()); }   // a page that asks for 120 or more has its reason, a picture for example
  // the number that already stands there, typed by hand, is a choice too, but the browser reports no change: then this does
  let digits = null; addEventListener('focusin', e => { digits = e.target.type === 'number' ? { e: e.target, v: e.target.value, typed: false } : null; }); addEventListener('input', e => { if (digits?.e === e.target) digits.typed = true; }, true); addEventListener('change', e => { if (digits?.e === e.target) digits = { e: e.target, v: e.target.value, typed: false }; }, true);
  const same = e => { const d = digits; if (d?.typed && d.e === e.target && d.v === d.e.value && d.v) d.e.dispatchEvent(new Event('change', { bubbles: true })); }; addEventListener('focusout', same); addEventListener('keydown', e => e.key === 'Enter' && same(e));
  // "40-50" goes into a number box as 40 and "5 1/2" as 512, because the browser drops the rest without a word: then the page says so. A decimal comma is a point; a comma among whole numbers may be a thousand, so that one is left alone
  let odd = null; addEventListener('beforeinput', e => { const n = e.target; if (n.type !== 'number' || !e.data) return; if (e.data === ',' && n.inputMode === 'decimal') { e.preventDefault(); document.execCommand('insertText', false, '.'); } else if (/[^\d.,\s]/.test(e.data)) odd = { e: n, v: null }; }, true); addEventListener('focusin', e => { if (e.target === odd?.e) { odd = null; write(); } }); addEventListener('focusout', e => { if (e.target === odd?.e) { odd.v = odd.e.value; write(); } });
  // Leaving a field makes the page write, and the button moves away under the finger: so the field is left first, and the page moves along with the button. What the end of the page does not let move is caught when the finger lifts.
  let press = null; for (const k of ['copy', 'share']) $(k)?.addEventListener('pointerdown', e => { const b = e.currentTarget, on = document.activeElement, top = b.getBoundingClientRect().top; press = e.button ? null : { b, x: e.clientX, y: e.clientY }; if (!on || on === b || !on.matches('input,select,textarea')) return; on.blur(); const by = b.getBoundingClientRect().top - top; if (by) scrollBy({ top: by, behavior: 'instant' }); });
  addEventListener('pointerup', e => { const p = press; press = null; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 12 && !p.b.contains(document.elementFromPoint(e.clientX, e.clientY))) p.b.click(); }, true);
  // a number that was just typed keeps the cursor: the mouse wheel over it would count it down instead of scrolling the page
  addEventListener('wheel', e => { if (e.target === document.activeElement && e.target.type === 'number') e.target.blur(); }, { capture: true, passive: true });
  own.maxLength = 2000; draft.readOnly = true; draft.spellcheck = false; own.addEventListener('input', write); addEventListener('resize', () => loaded && write()); addEventListener('pageshow', e => e.persisted && loaded && judge()); document.addEventListener('visibilitychange', () => !document.hidden && loaded && judge());
  document.fonts?.ready.then(() => write());
  for (const e of document.querySelectorAll('input,select,textarea')) if (!/^who-/.test(e.id)) e.autocomplete = 'off';   // the browser's own memory of a field would not tell the message
  return L;
};
