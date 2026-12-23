import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { trainView } from '../../src/ui/views/train.js';
import { todayIso } from '../../src/ui/dom.js';
import { setDraftToken } from '../../src/ui/drafts.js';
import { stopRest } from '../../src/ui/rest-timer.js';
import { createApp } from '../../src/ui/state.js';

function fixture(draft = null) {
  const app = {
    programme: { blocks: [{ number: 1, name: 'Synthetic block', weeks: [{ number: 1, days: [{ number: 1, entries: [
      { exerciseId: 'squat', name: 'Squat', sets: [{ load: { value: 100, unit: 'kg' }, repsMin: 3, repsMax: 3, targetRpe: 8 }] },
    ] }] }] }] },
    settings: { unit: 'kg', keepAwake: false, lastBackupAt: todayIso() },
    catalogue: { exercises: [{ id: 'squat', name: 'Squat' }] },
    sets: [], sessions: [], usingExample: true, dataRevision: 0,
    datesKnown: () => true, dateFor: () => '2020-01-06', nextSession: () => null,
    exercise: () => ({ name: 'Squat' }), loggedFor: () => null, getDraft: () => draft,
  };
  return { app, ui: {} };
}

function rootFor(controls = {}) {
  return {
    querySelector: (selector) => controls[selector] || null,
    querySelectorAll: (selector) => controls[selector] || [],
  };
}

function control(value = '') {
  return { value, disabled: false, listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; },
    fire(type, detail = {}) { return this.listeners[type]?.({ target: this, currentTarget: this, ...detail }); },
    getAttribute: () => 'false' };
}

function sheetDocument() {
  let html = '';
  let toastAction = null;
  const fields = new Map();
  const field = (selector) => {
    if (!fields.has(selector)) fields.set(selector, { value: '', checked: false, textContent: '', disabled: false, innerHTML: '',
      listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; }, fire(type) { return this.listeners[type]?.({ target: this, currentTarget: this }); },
      focus() { this.focused = true; }, remove() {} });
    return fields.get(selector);
  };
  const sheet = { querySelector: field, querySelectorAll: () => [], setAttribute() {}, removeAttribute() {}, focus() {} };
  const back = { set innerHTML(value) { html = value; }, get firstElementChild() { return sheet; },
    querySelector: () => null, setAttribute() {}, append() {}, addEventListener() {}, remove() {} };
  const rest = { classList: { add() {}, remove() {} }, querySelector: () => ({ textContent: '' }), remove() {} };
  const document = { activeElement: null, body: { append() {} }, addEventListener() {}, removeEventListener() {}, querySelector: () => null,
    getElementById: (id) => id === 'rest-timer' ? rest : null,
    createElement(tag) {
      if (tag === 'div') return back;
      return { setAttribute() {}, append() {}, addEventListener(type, fn) { if (this.className === 'toast-action') toastAction = fn; }, remove() {} };
    } };
  return { document, field, html: () => html, toastAction: () => toastAction };
}

test('Use last numbers fills weight and reps, converts units, and leaves effort for the new set', () => {
  const { app, ui } = fixture();
  app.sessions = [{ id: 'old', date: '2020-01-01' }];
  app.sets = [{ id: 'previous', sessionId: 'old', exerciseId: 'squat', isWarmup: false, weight: { value: 220, unit: 'lb' }, reps: 5, rpe: 9 }];
  app.exerciseName = () => 'Squat'; app.saveDraft = async () => {};
  const fake = sheetDocument(), prior = globalThis.document;
  globalThis.document = fake.document;
  try {
    const button = control(); button.dataset = { focusLog: '0:0' };
    const view = trainView(app, ui);
    view.bind(rootFor({ '[data-focus-log]': [button] }), () => {});
    button.fire('click');
    assert.match(fake.html(), /Use last numbers/);
    fake.field('#use-last').fire('click');
    assert.equal(fake.field('#w').value, 99.8);
    assert.equal(fake.field('#r').value, 5);
    assert.equal(fake.field('#e').value, '');
    assert.equal(fake.field('#e').focused, true);
  } finally { globalThis.document = prior; }
});

test('an open set form refuses to save after its programme source changes', async () => {
  const { app, ui } = fixture();
  app.exerciseName = () => 'Squat';
  let saves = 0; app.logSet = async () => { saves++; };
  const fake = sheetDocument(), prior = globalThis.document;
  globalThis.document = fake.document;
  try {
    const button = control(); button.dataset = { focusLog: '0:0' };
    trainView(app, ui).bind(rootFor({ '[data-focus-log]': [button] }), () => {});
    button.fire('click');
    app.programme.blocks[0].weeks[0].days[0].entries[0].exerciseId = 'bench';
    await fake.field('#save').fire('click');
    assert.equal(saves, 0);
    assert.equal(fake.field('#save').disabled, false);
  } finally { globalThis.document = prior; }
});

test('new selected session date defaults to today, not the old planned date', () => {
  const { app, ui } = fixture();
  const { html } = trainView(app, ui);
  assert.equal(ui.train.actualDate, todayIso());
  assert.match(html, new RegExp(`id="session-date" type="date" value="${todayIso()}"`));
  assert.match(html, /Training today · Planned/);
  assert.match(html, /Planned Mon, 6 Jan|Planned/);
});

test('selected backdated and future dates are labelled explicitly, and Done uses the actual date', async () => {
  const { app, ui } = fixture();
  trainView(app, ui);
  ui.train.actualDate = '2000-01-01';
  assert.match(trainView(app, ui).html, /Backdated session/);
  ui.train.actualDate = '2099-01-01';
  assert.match(trainView(app, ui).html, /Future session/);

  const selected = control(todayIso()), status = { textContent: '' }, done = control();
  done.dataset = { done: '0:0' };
  let request;
  app.logAsPlanned = async (input) => { request = input; return { set: { id: 'synthetic' }, newPRs: [], undoToken: 'receipt' }; };
  const previousDocument = globalThis.document;
  globalThis.document = {
    querySelector: () => null,
    createElement: () => ({ setAttribute() {}, append() {}, addEventListener() {}, remove() {} }),
    body: { append() {} },
  };
  try {
    const view = trainView(app, ui);
    view.bind(rootFor({ '#session-date': selected, '#session-date-status': status, '[data-done]': [done] }), () => {});
    selected.value = '2000-01-01'; selected.fire('change');
    assert.equal(status.textContent.startsWith('Backdated session'), true);
    done.fire('click');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(request.date, '2000-01-01');
    assert.deepEqual(request.plannedRef, { entryIndex: 0, setIndex: 0 });
  } finally { globalThis.document = previousDocument; }
});

test('malformed saved set drafts cannot resume or attach to a planned set', () => {
  const { app, ui } = fixture({ value: { kind: 'planned', unit: 'lb', fields: {} }, savedAt: todayIso() });
  const { html } = trainView(app, ui);
  assert.match(html, /UNSAVED set inputs/);
  assert.match(html, /no longer matches/);
  assert.doesNotMatch(html, /id="resume-draft"/);
  assert.match(html, /id="discard-draft"/);
});

test('a bounded quick-log draft offers an explicit Resume without logging', () => {
  const fields = { w: '102.5', r: '5', e: '8.5', d: todayIso(), ex: 'squat', wu: false };
  const { app, ui } = fixture({ value: { kind: 'quick', unit: 'kg', exerciseId: 'squat', fields }, savedAt: todayIso() });
  const { html } = trainView(app, ui);
  assert.match(html, /UNSAVED set inputs/);
  assert.match(html, /Ready to resume; nothing was logged/);
  assert.match(html, /id="resume-draft"/);
  assert.equal(app.sets.length, 0);
});

test('planned set form keeps raw inputs, focuses an invalid field, and resumes only the same set', async () => {
  const { app, ui } = fixture();
  let saved = null;
  app.exerciseName = () => 'Squat';
  app.saveDraft = async (_kind, value) => { saved = { value, savedAt: new Date().toISOString() }; };
  app.getDraft = () => saved;
  app.clearDraft = async () => { saved = null; };
  const fake = sheetDocument(), prior = globalThis.document;
  globalThis.document = fake.document;
  try {
    const log = control(); log.dataset = { focusLog: '0:0' };
    const view = trainView(app, ui);
    view.bind(rootFor({ '[data-focus-log]': [log] }), () => {});
    log.fire('click');
    assert.match(fake.html(), new RegExp(`id="d" type="date" value="${todayIso()}"`));
    fake.field('#w').value = '111.5'; fake.field('#r').value = '3'; fake.field('#e').value = '8'; fake.field('#d').value = todayIso();
    fake.field('#w').fire('input');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(saved.value.fields.w, '111.5');
    assert.equal(saved.value.sourceToken, setDraftToken(app.programme, { blockNumber: 1, weekNumber: 1, dayNumber: 1 }, { entryIndex: 0, setIndex: 0 }));
    fake.field('#w').value = '';
    fake.field('#save').fire('click');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(fake.field('#w').focused, true);
    assert.match(fake.field('[data-error="w"]').textContent, /realistic weight/);
    assert.equal(saved.value.fields.w, '111.5', 'failed validation does not overwrite a saved raw input until edited');

    const nextUi = {};
    const recovered = trainView(app, nextUi);
    assert.match(recovered.html, /UNSAVED set inputs/);
    assert.match(recovered.html, /id="resume-draft"/);
    const resume = control();
    recovered.bind(rootFor({ '#resume-draft': resume }), () => {});
    resume.fire('click');
    assert.match(fake.html(), /UNSAVED · recovered inputs/);
    assert.match(fake.html(), /id="w"[^>]*value="111.5"/);

    app.programme.blocks[0].weeks[0].days[0].entries[0].sets[0].repsMin = 4;
    assert.doesNotMatch(trainView(app, {}).html, /id="resume-draft"/, 'changed planned set cannot receive the old draft');
  } finally { globalThis.document = prior; }
});

test('editing a logged set keeps its stored date and ordinary Save exposes receipt Undo', async () => {
  const { app, ui } = fixture();
  const logged = { id: 'saved-set', sessionId: 'saved-session', reps: 3, weight: { value: 100, unit: 'kg' }, rpe: 8 };
  app.loggedFor = () => logged;
  app.sessions = [{ id: 'saved-session', date: '2020-02-03' }];
  app.exerciseName = () => 'Squat'; app.prs = () => [];
  app.getDraft = () => null; app.clearDraft = async () => {}; app.changed = () => {};
  let input, options, undone;
  app.logSet = async (i, o) => { input = i; options = o; return { set: logged, undoToken: 'edit-receipt' }; };
  app.undoSetChange = async (token) => { undone = token; };
  const fake = sheetDocument(), prior = globalThis.document;
  globalThis.document = fake.document;
  try {
    const row = control(); row.dataset = { set: '0:0' };
    trainView(app, ui).bind(rootFor({ '[data-set]': [row] }), () => {});
    row.fire('click');
    assert.match(fake.html(), /id="d" type="date" value="2020-02-03"/);
    fake.field('#w').value = '102.5'; fake.field('#r').value = '3'; fake.field('#e').value = '8.5'; fake.field('#d').value = '2020-02-03';
    fake.field('#save').fire('click');
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(input.date, '2020-02-03');
    assert.deepEqual(options, { withUndo: true, expectedRevision: 0 });
    assert.equal(typeof fake.toastAction(), 'function');
    fake.toastAction()();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(undone, 'edit-receipt');
  } finally { stopRest(); globalThis.document = prior; }
});

// ---- the set form under exercise swaps, against the real app state ----
globalThis.fetch = async (path) => ({ ok: true, status: 200, json: async () => JSON.parse(await readFile(new URL('../../' + path, import.meta.url), 'utf8')) });
const squatRef = { blockNumber: 1, weekNumber: 1, dayNumber: 1, entryIndex: 0 };
const settle = async () => { for (let i = 0; i < 5; i++) await new Promise((resolve) => setImmediate(resolve)); };
async function squatApp({ completed = false } = {}) {
  const app = await createApp();
  const set = { load: { value: 140, unit: 'kg' }, repsMin: 5, repsMax: 5, targetRpe: 8 };
  await app.setProgramme({ blocks: [{ number: 1, name: 'Synthetic', weeks: [{ number: 1, days: [{ number: 1, entries: [{ exerciseId: 'low_bar_squat', name: 'Low Bar Squat', sets: [{ ...set, completed }, set] }] }] }] }] });
  return app;
}
/** Tap set 1 in Train, fill the form and optionally save it. Returns the form's title. */
async function fillSet(app, fake, { w, r, save = false }) {
  const row = control(); row.dataset = { set: '0:0' };
  trainView(app, { train: { block: 1, week: 1, day: 1 } }).bind(rootFor({ '[data-set]': [row] }), () => {});
  row.fire('click');
  for (const [id, value] of [['w', w], ['r', r], ['e', '8'], ['d', '2026-11-10']]) fake.field('#' + id).value = value;
  fake.field('#w').fire('input');
  if (save) fake.field('#save').fire('click');
  await settle();
  return fake.html().match(/<h2>(.*?)<\/h2>/)[1];
}

test('the day picker offers the next session only while one is open', async () => {
  const app = await squatApp();
  const fake = sheetDocument(), prior = globalThis.document;
  globalThis.document = fake.document;
  Object.assign(fake.field('#picker'), { querySelector: () => null, querySelectorAll: () => [] });
  const picker = () => {
    const pick = control();
    trainView(app, {}).bind(rootFor({ '#pick': pick }), () => {});
    pick.fire('click');
    return fake.field('#picker').innerHTML;
  };
  try {
    assert.match(picker(), /id="go-next">Next session/);
    await app.skipDay(squatRef, '2026-11-10');
    assert.match(picker(), /Day 1<small>skipped/);
    assert.doesNotMatch(picker(), /go-next/);
  } finally { globalThis.document = prior; }
});

test('unsaved inputs only resume for the exercise they were typed for', async () => {
  const app = await squatApp();
  const banner = () => { const { html } = trainView(app, {}); return html.includes('id="resume-draft"') ? 'resume' : html.includes('This draft no longer matches the programme or set.') ? 'stale' : 'none'; };
  const fake = sheetDocument(), prior = globalThis.document;
  globalThis.document = fake.document;
  try {
    // Typed for the planned lift, then swapped.
    assert.equal(await fillSet(app, fake, { w: '147.5', r: '5' }), 'Low Bar Squat');
    await app.reload();
    assert.equal(banner(), 'resume');
    await app.swapExercise(squatRef, 'high_bar_squat');
    assert.equal(banner(), 'stale', '147.5 was not typed for the high bar squat');
    await app.swapExercise(squatRef, 'low_bar_squat');
    assert.equal(banner(), 'resume', 'back on the plan the inputs fit again');
    // Typed for the substitute, then swapped back.
    await app.swapExercise(squatRef, 'high_bar_squat');
    assert.equal(await fillSet(app, fake, { w: '60', r: '5' }), 'High Bar Squat');
    await app.reload();
    assert.equal(banner(), 'resume');
    await app.swapExercise(squatRef, 'low_bar_squat');
    assert.equal(banner(), 'stale', '60 was not typed for the low bar squat');
    // A draft from a version without the field was made for the planned exercise.
    const { resolvedId, ...old } = app.getDraft('set').value;
    await app.saveDraft('set', old);
    assert.equal(banner(), 'resume');
    await app.swapExercise(squatRef, 'high_bar_squat', { always: true });
    assert.equal(banner(), 'stale');
  } finally { globalThis.document = prior; }
});

test('unsaved edits of a logged set resume whatever the swap says now', async () => {
  const app = await squatApp();
  await app.swapExercise(squatRef, 'high_bar_squat');
  const fake = sheetDocument(), prior = globalThis.document;
  globalThis.document = fake.document;
  try {
    await fillSet(app, fake, { w: '100', r: '5', save: true });
    assert.equal(app.sets[0].exerciseId, 'high_bar_squat');
    assert.equal(await fillSet(app, fake, { w: '105', r: '5' }), 'High Bar Squat');
    await app.swapExercise(squatRef, 'low_bar_squat');
    assert.match(trainView(app, {}).html, /id="resume-draft"/, 'the set keeps the exercise it was logged with');
    const { resolvedId, ...old } = app.getDraft('set').value;
    await app.saveDraft('set', old);
    assert.match(trainView(app, {}).html, /id="resume-draft"/);
  } finally { stopRest(); globalThis.document = prior; }
});

test('a set the workbook marks done is edited as the planned exercise under a standing swap', async () => {
  const app = await squatApp({ completed: true });
  await app.swapExercise({ ...squatRef }, 'high_bar_squat', { always: true });
  const fake = sheetDocument(), prior = globalThis.document;
  globalThis.document = fake.document;
  try {
    assert.equal(await fillSet(app, fake, { w: '140', r: '5', save: true }), 'Low Bar Squat');
    assert.deepEqual(app.sets.map((s) => [s.exerciseId, s.weight.value]), [['low_bar_squat', 140]]);
  } finally { stopRest(); globalThis.document = prior; }
});
