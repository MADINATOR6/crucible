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
     state: () => state, restore: o => { ... },      // restore checks what it gets and throws when it is no good
     compose: (has, own, open) => 'the text' });     // has('icing'): may it stand there? own: their words. open: "Still open: ..." or ''
   L.load()          once, when the page can draw: brings the answers back and writes the message; true when something came back
   L.mine('icing')   in every handler where the customer sets an answer, never in one the page runs by itself
   L.drop('icing')   the answer is taken back        L.write()   after every other change of what the page shows
   L.fresh()         nobody has chosen anything yet: the whole example stands, and the message says so */
window.Letter = ({ key, draft, own, rest, parts, fields = [], state = () => null, restore = () => {}, notes = () => [], compose }) => {
  const KEY = 'demo-letter-' + key, set = new Set(), $ = id => document.getElementById(id); let back = false, loaded = false;
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
  const fresh = () => !set.size && !own.value.trim(), has = k => fresh() || set.has(k);
  const left = () => Object.keys(parts).filter(k => !set.has(k) && (!parts[k].when || parts[k].when())), shown = k => parts[k].shown ? String(parts[k].shown() ?? '') : '';
  const open = () => { const l = fresh() ? [] : left().filter(k => !parts[k].line); return l.length ? `Still open: ${list(l.map(k => parts[k].ask))}.` : ''; };
  const known = k => { if (!parts[k]) throw Error('letter.js: no part called ' + k); return k; };
  function save() {
    try { fresh() ? sessionStorage.removeItem(KEY) : sessionStorage.setItem(KEY, JSON.stringify({ set: [...set], own: own.value, state: state(), fields: fields.map(f => $(f).type === 'checkbox' ? $(f).checked : $(f).value) })); } catch {}
  }
  function line(text, label, act) {
    const p = document.createElement('p'); p.textContent = text + (label ? ' ' : '');
    if (label) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = act; p.append(b); } rest.append(p);
  }
  // a day can pass while the page stays open or the tab comes back later: the page's own handler judges every date again
  const dates = () => [...document.querySelectorAll('input[type=date]')], today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const judge = () => { for (const e of dates()) { e.min = today(); if (e.value) for (const t of ['input', 'change']) e.dispatchEvent(new Event(t)); } write(); };
  const bad = e => { const v = e.value, busy = document.activeElement === e; return v.length === 10 && v < today() && (v > '1000' || !busy) ? 'The day you picked has passed, so it is not in the message.' : !busy && (e.validity.badInput || v.length > 10) ? 'The date is only half typed, so it is not in the message.' : ''; };
  function tell() {   // what still belongs to the example, right above Send
    rest.textContent = ''; const l = left(), keep = l.filter(shown), ask = l.filter(k => !shown(k)), take = () => { L.mine(...keep); rest.tabIndex = -1; rest.style.outline = 'none'; rest.focus({ preventScroll: true }); };
    if (back) line('Your answers from before are back.', 'Start again', () => { try { sessionStorage.removeItem(KEY); } catch {} own.value = ''; set.clear(); location.reload(); });
    for (const e of dates()) if (bad(e)) line(bad(e), 'Choose a day', () => { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); });
    for (const n of notes()) line(...n);
    for (const e of boxes) if (e.value.length >= e.maxLength) line(`A box is full. What comes after “${e.value.slice(-12).trim()}” is not in the message.`);
    if (own.value.length >= own.maxLength) line('The box for your own words is full. What comes after that is not in the message.');
    if (fresh()) line('This is an example. Nothing in it is your choice yet.', keep.length && 'Keep what is shown', take);
    else { if (keep.length) line(`Shown, but not chosen by you, so not in the message: ${list(keep.map(k => `${parts[k].ask} (${shown(k)})`))}.`, keep.length > 1 ? 'Keep them' : 'Keep it', take); if (ask.length) line(`You can still add: ${list(ask.map(k => parts[k].ask))}.`); }
    if ($('who-name') && !$('who-name').value.trim() && !$('who-phone')?.value.trim()) line('No name or phone in it yet.');
  }
  function write() {
    if (!loaded) return; draft.value = ((fresh() ? 'Example only: nobody has chosen this yet.\n\n' : '') + compose(has, own.value.trim(), open())).replace(/\n{3,}/g, '\n\n').trim();
    draft.style.height = 'auto'; draft.style.height = draft.scrollHeight + 4 + 'px'; tell(); save();
  }
  const L = {
    has, fresh, write, open, mine: (...k) => { k.forEach(x => set.add(known(x))); write(); }, drop: (...k) => { k.forEach(x => set.delete(known(x))); write(); },
    load() {
      try {
        const o = JSON.parse(sessionStorage.getItem(KEY));
        if (o) { if (!Array.isArray(o.set) || typeof o.own !== 'string' || !Array.isArray(o.fields)) throw 0; restore(o.state); o.set.filter(k => parts[k]).forEach(k => set.add(k)); own.value = o.own; fields.forEach((f, i) => { const e = $(f), v = o.fields[i]; if (e.type === 'checkbox') e.checked = v === true; else if (typeof v === 'string') { e.value = v; if (e.tagName === 'SELECT' && e.selectedIndex < 0) e.selectedIndex = 0; } }); back = !fresh(); }
      } catch { set.clear(); own.value = ''; try { sessionStorage.removeItem(KEY); } catch {} }
      loaded = true; for (const e of dates()) e.addEventListener('blur', write); back ? judge() : write(); return back;
    } };
  // no box cuts a name or an allergy short in silence: there is room, and a full box says so
  const boxes = [...document.querySelectorAll('input[maxlength]')]; for (const e of boxes) { e.maxLength = Math.max(e.maxLength, 120); e.addEventListener('input', () => tell()); }
  own.maxLength = 2000; draft.readOnly = true; draft.spellcheck = false; own.addEventListener('input', write); addEventListener('resize', () => loaded && write()); addEventListener('pageshow', e => e.persisted && loaded && judge()); document.addEventListener('visibilitychange', () => !document.hidden && loaded && judge());
  document.fonts?.ready.then(() => write());
  for (const e of document.querySelectorAll('input,select,textarea')) if (!/^who-/.test(e.id)) e.autocomplete = 'off';   // the browser's own memory of a field would not tell the message
  return L;
};
