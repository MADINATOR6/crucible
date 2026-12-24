// NOTE: the enquiry sheet. It writes one message from what the visitor said and from nothing else.
// compose() is plain text work, so check.mjs can run it without a browser.
const NOTE = {
  // said: { id: 'value' } ; picture: lines the visitor made by hand in the scene, [{ line, miss }], line is '' when not said
  compose(spec, said, picture = []) {
    const lines = [spec.greet];
    const missing = [];
    for (const p of picture) {
      if (p.line) lines.push(p.line);
      else missing.push(p.miss);
    }
    for (const f of spec.fields) {
      const v = said[f.id];
      const text = Array.isArray(v) ? v.join(', ') : (v || '').trim();
      if (text) lines.push(f.say + ': ' + text);
      else if (f.miss) missing.push(f.miss);
    }
    if (missing.length) lines.push('Not said yet: ' + missing.join(', ') + '.');
    return lines.join('\n');
  }
};
if (typeof module !== 'undefined') module.exports = NOTE;

// noteSheet(spec, picture): fills <dialog id="note">. spec = { greet, subject, title, intro, back, fields: [{ id, label, say, miss, kind, options, hint, alone }] }
// alone: in a 'many' field, the one option that excludes the others
// kind: 'one' (default), 'many' or 'text'. picture() answers the lines from the scene. Returns { open, refresh }.
function noteSheet(spec, picture) {
  const box = document.getElementById('note');
  const said = {};
  const make = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const back = make('button', { type: 'button', className: 'note-back', textContent: spec.back });
  const title = make('h2', { id: 'note-title', textContent: spec.title, tabIndex: -1 });
  const intro = make('p', { className: 'note-intro', textContent: spec.intro });
  const fields = make('div', { className: 'note-fields' });
  const letter = make('p', { className: 'note-letter', id: 'note-letter' });
  const status = make('p', { className: 'note-status', textContent: 'Nothing is sent or stored. You choose who gets it.' });
  status.setAttribute('role', 'status');
  const copy = make('button', { type: 'button', className: 'note-copy', textContent: 'Copy message' });
  const mail = make('a', { className: 'note-mail', textContent: 'Email it' });
  const text = make('a', { className: 'note-text', textContent: 'Text it' });
  const refresh = () => {
    const body = NOTE.compose(spec, said, picture());
    letter.replaceChildren(...body.split('\n').map(l => make('span', { textContent: l })));
    letter.dataset.body = body;
    mail.href = 'mailto:?subject=' + encodeURIComponent(spec.subject) + '&body=' + encodeURIComponent(body);
    text.setAttribute('href', 'sms:?&body=' + encodeURIComponent(body));   // as an attribute: the packer (projects/demos/tools/build.mjs) takes .href = for a file
  };
  for (const f of spec.fields) {
    if (f.kind === 'text') {
      const input = make('input', { id: 'f-' + f.id, maxLength: 120, placeholder: f.hint || '', autocomplete: 'off' });
      const label = make('label', { htmlFor: input.id, textContent: f.label });
      input.addEventListener('input', () => { said[f.id] = input.value; refresh(); });
      fields.append(make('div', { className: 'note-field' }, label, input));
      continue;
    }
    const group = make('fieldset', { className: 'note-field' }, make('legend', { textContent: f.label }));
    const row = make('div', { className: 'note-chips' });
    const chips = f.options.map(o => {
      const b = make('button', { type: 'button', textContent: o });
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        if (f.kind === 'many') {
          b.setAttribute('aria-pressed', on);
          if (on && f.alone) for (const c of chips) if (c !== b && (o === f.alone || c.textContent === f.alone)) c.setAttribute('aria-pressed', false);
          said[f.id] = chips.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.textContent);
        } else {
          for (const c of chips) c.setAttribute('aria-pressed', c === b && on);
          said[f.id] = on ? o : '';
        }
        refresh();
      });
      return b;
    });
    row.append(...chips);
    group.append(row);
    fields.append(group);
  }
  const paper = make('section', { className: 'note-paper' }, make('h3', { textContent: 'Your message' }), letter,
    make('div', { className: 'note-send' }, copy, mail, text), status);
  paper.setAttribute('aria-label', 'Your message');
  box.setAttribute('aria-labelledby', 'note-title');
  // on a phone the message lies below the questions, so Copy also stays at the foot of the screen
  const bar = make('div', { className: 'note-bar' }), copy2 = make('button', { type: 'button', className: 'note-copy', textContent: 'Copy message' });
  copy2.addEventListener('click', () => copy.click());
  bar.append(copy2);
  box.append(make('div', { className: 'note-head' }, back, title, intro), fields, paper, bar);
  let opener = null;
  back.addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => { document.documentElement.classList.remove('noting'); opener?.focus({ preventScroll: true }); });
  copy.addEventListener('click', async () => {
    let done = false;
    try { await navigator.clipboard.writeText(letter.dataset.body); done = true; } catch {
      const area = make('textarea', { value: letter.dataset.body });
      box.append(area);
      area.select();
      try { done = document.execCommand('copy'); } catch { done = false; }
      area.remove();
      if (!done) { const r = document.createRange(); r.selectNodeContents(letter); getSelection().removeAllRanges(); getSelection().addRange(r); }
    }
    status.textContent = done ? 'Copied. Paste it wherever you like.' : 'The message is marked. Choose Copy on your device.';
    copy2.textContent = done ? 'Copied' : 'Message marked';
    setTimeout(() => { copy2.textContent = 'Copy message'; }, 2500);
  });
  refresh();
  return {
    refresh,
    open(from) {
      opener = from;
      refresh();
      document.documentElement.classList.add('noting');
      box.showModal();
      box.scrollTop = 0;
      title.focus({ preventScroll: true });
    }
  };
}
