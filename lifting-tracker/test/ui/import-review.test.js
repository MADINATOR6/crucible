import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createApp } from '../../src/ui/state.js';
import { buildExampleProgramme } from '../../src/ui/example-data.js';
import { dataView } from '../../src/ui/views/data.js';
import { makeXlsx } from '../helpers/make-xlsx.js';

globalThis.fetch = async (path) => {
  const text = await readFile(new URL('../../' + path, import.meta.url), 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(text) };
};

async function readyApp() {
  const app = await createApp();
  const programme = buildExampleProgramme(); programme.isExample = false;
  await app.setProgramme(programme);
  return app;
}

function syntheticWorkbook() {
  const c = (r, col, v) => ({ r, c: col, v });
  return makeXlsx({ sheets: [{ name: 'Block 2 - Synthetic', cells: [
    c(0, 0, 'Week 1'), c(3, 0, 'Day 1'), c(4, 1, 'Reps'), c(4, 2, 'Target RPE'), c(4, 3, 'Load'),
    c(5, 0, 'Competition Bench Press'), c(5, 1, 5), c(5, 2, 7.5), c(5, 3, 80),
  ] }] });
}

function fakeDom() {
  const previous = globalThis.document;
  const sheets = [];
  const element = () => ({ disabled: false, value: '', textContent: '', addEventListener(type, fn) { this[type] = fn; }, setAttribute() {}, append() {}, remove() { this.removed = true; }, click() {}, focus() {} });
  globalThis.document = {
    querySelector() { return null; },
    createElement() {
      const controls = new Map();
      const sheet = {
        innerHTML: '', removed: false, addEventListener() {}, setAttribute() {}, append() {}, click() {}, remove() { this.removed = true; },
        querySelector(selector) { if (!controls.has(selector)) controls.set(selector, element()); return controls.get(selector); },
      };
      sheet.firstElementChild = sheet;
      sheets.push(sheet);
      return sheet;
    },
    addEventListener() {}, removeEventListener() {},
    body: { append() {} }, activeElement: null,
  };
  return { sheets, restore() { globalThis.document = previous; } };
}

function bindData(app, ui = {}) {
  const controls = new Map();
  const root = { querySelector(selector) { if (!controls.has(selector)) controls.set(selector, { value: '', files: null, addEventListener(type, fn) { this[type] = fn; } }); return controls.get(selector); }, querySelectorAll() { return []; } };
  let renders = 0;
  const view = dataView(app, ui);
  view.bind(root, () => { renders++; });
  return { view, root, controls, get renders() { return renders; } };
}

test('workbook preview separates planned and logged sets; Cancel and backup leave data intact', async () => {
  const dom = fakeDom();
  try {
    const app = await readyApp(), ui = {}, bound = bindData(app, ui);
    const before = app.programme;
    const bytes = syntheticWorkbook();
    const input = bound.root.querySelector('#xlsx');
    input.files = [{ name: 'synthetic.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }];
    await input.change({ target: input });
    const sheet = dom.sheets.at(-1);
    assert.match(sheet.innerHTML, /Planned programme:/);
    assert.match(sheet.innerHTML, /Kept:<\/b> 0 logged sets/);
    assert.match(sheet.innerHTML, /Warnings:/);
    assert.strictEqual(app.programme, before, 'preview does not import');
    await sheet.querySelector('#review-backup').click({ currentTarget: sheet.querySelector('#review-backup') });
    assert.equal(sheet.removed, false, 'backup leaves review open');
    assert.strictEqual(app.programme, before);
    sheet.querySelector('#review-cancel').click();
    assert.equal(sheet.removed, true);
    assert.strictEqual(app.programme, before);
    const bad = Uint8Array.of(1, 2, 3);
    input.files = [{ name: 'bad.xlsx', arrayBuffer: async () => bad.buffer }];
    await input.change({ target: input });
    assert.match(bound.root.querySelector('#import-status').innerHTML, /Could not import/);
    assert.strictEqual(app.programme, before);
  } finally { dom.restore(); }
});

test('the import review says that skips and session swaps only stay where the day is the same', async () => {
  const dom = fakeDom();
  try {
    const app = await readyApp(), bound = bindData(app), bytes = syntheticWorkbook();
    const input = bound.root.querySelector('#xlsx');
    const preview = async () => {
      input.files = [{ name: 'synthetic.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }];
      await input.change({ target: input });
      return dom.sheets.at(-1);
    };
    assert.doesNotMatch((await preview()).innerHTML, /Skipped days/, 'nothing to say without any');
    await app.skipDay(app.nextSession());
    const sheet = await preview();
    assert.match(sheet.innerHTML, /Skipped days and one-session swaps stay only where the new plan has the same exercises that day\./);
    await sheet.querySelector('#review-apply').click();
    assert.deepEqual(app.settings.skippedDays, {});
  } finally { dom.restore(); }
});

test('on example data the import review says that swaps and skips are not kept', async () => {
  const dom = fakeDom();
  try {
    const app = await createApp(), bytes = syntheticWorkbook();
    const preview = async () => {
      const input = bindData(app).root.querySelector('#xlsx');
      input.files = [{ name: 'synthetic.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }];
      await input.change({ target: input });
      return dom.sheets.at(-1);
    };
    const note = /and your settings\. Swaps and skipped days are not kept: they go with the example data\./;
    assert.equal(app.usingExample, true);
    assert.doesNotMatch((await preview()).innerHTML, /not kept/, 'nothing to say without any');
    const next = app.nextSession();
    await app.skipDay(next);
    assert.match((await preview()).innerHTML, note);
    await app.unskipDay(next);
    await app.swapExercise({ ...next, entryIndex: 0 }, 'high_bar_squat', { always: true });
    assert.equal(Object.keys(app.settings.exerciseSwaps).length, 1);
    const sheet = await preview();
    assert.match(sheet.innerHTML, note, 'an every-time swap alone is reason enough');
    await sheet.querySelector('#review-apply').click();
    assert.equal(app.usingExample, false);
    assert.deepEqual(app.settings.exerciseSwaps, {});
    // On the athlete's own programme a standing swap stays, so there is nothing to say.
    const own = app.programme.blocks[0], ref = { blockNumber: own.number, weekNumber: 1, dayNumber: 1, entryIndex: 0 };
    await app.swapExercise(ref, 'paused_bench', { always: true });
    assert.doesNotMatch((await preview()).innerHTML, /not kept|Skipped days/);
  } finally { dom.restore(); }
});

test('an import over the app\'s limits says so in the review and gives the counts that are really stored', async () => {
  const dom = fakeDom();
  try {
    const app = await readyApp(), input = bindData(app).root.querySelector('#xlsx');
    const c = (r, col, v) => ({ r, c: col, v });
    const preview = async (sets) => {
      const bytes = makeXlsx({ sheets: [{ name: 'Block 2 - Synthetic', cells: [
        c(0, 0, 'Week 1'), c(3, 0, 'Day 1'), c(4, 1, 'Reps'), c(4, 2, 'Target RPE'), c(4, 3, 'Load'), c(5, 0, 'Competition Bench Press'),
        ...Array.from({ length: sets }, (_, i) => [c(5 + i, 1, 5), c(5 + i, 2, 7.5), c(5 + i, 3, 80)]).flat(),
      ] }] });
      input.files = [{ name: 'synthetic.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }];
      await input.change({ target: input });
      return dom.sheets.at(-1);
    };
    const full = (await preview(120)).innerHTML;
    assert.match(full, /→ 1 blocks and 120 planned sets\./);
    assert.doesNotMatch(full, /Left out/);
    const sheet = await preview(123);
    assert.match(sheet.innerHTML, /→ 1 blocks and 120 planned sets\./);
    assert.match(sheet.innerHTML, /<b>Left out:<\/b> 3 planned sets\. .*120 sets an exercise/);
    await sheet.querySelector('#review-apply').click();
    assert.equal(app.programme.blocks[0].weeks[0].days[0].entries[0].sets.length, 120);
  } finally { dom.restore(); }
});

test('workbook Apply writes once; a changed source makes a preview stale', async () => {
  const dom = fakeDom();
  try {
    const app = await readyApp(), ui = {}, bound = bindData(app, ui), bytes = syntheticWorkbook();
    const input = bound.root.querySelector('#xlsx');
    const file = { name: 'synthetic.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
    input.files = [file]; await input.change({ target: input });
    let sheet = dom.sheets.at(-1);
    await sheet.querySelector('#review-apply').click();
    assert.equal(sheet.removed, true);
    assert.equal(app.programme.blocks[0].number, 2);
    const after = app.programme;
    input.files = [file]; await input.change({ target: input });
    sheet = dom.sheets.at(-1);
    await app.logSet({ date: '2026-10-26', programmeRef: null, plannedRef: null, exerciseId: 'comp_bench', weight: { value: 80, unit: 'kg' }, reps: 5, rpe: 8 });
    await sheet.querySelector('#review-apply').click();
    assert.strictEqual(app.programme, after);
    assert.equal(sheet.querySelector('#review-apply').disabled, true);
    assert.match(sheet.querySelector('#review-error').textContent, /changed since this preview/);
  } finally { dom.restore(); }
});

test('the import review asks whether the workbook\'s history counts, keeps the current choice as the default, and saves it with the programme', async () => {
  const dom = fakeDom();
  try {
    const app = await readyApp(), ui = {}, bytes = syntheticWorkbook();
    const file = { name: 'synthetic.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
    const preview = async () => { const input = bindData(app, ui).root.querySelector('#xlsx'); input.files = [file]; await input.change({ target: input }); return dom.sheets.at(-1); };
    let sheet = await preview();
    assert.match(sheet.innerHTML, /id="keep-history" type="checkbox" checked/);
    sheet.querySelector('#keep-history').checked = false; // the athlete unticks it: a clean start
    await sheet.querySelector('#review-apply').click();
    assert.equal(app.programme.workbookHistory, false);
    assert.match(dataView(app, ui).html, /id="workbook-history" type="checkbox" >/, 'Data shows the switch, off');
    sheet = await preview();
    assert.match(sheet.innerHTML, /id="keep-history" type="checkbox" >/, 'a new import starts from the choice already made');
    sheet.querySelector('#keep-history').checked = true;
    await sheet.querySelector('#review-apply').click();
    assert.equal(app.programme.workbookHistory, true);
  } finally { dom.restore(); }
});

test('Apply ignores a second click while the workbook write is pending', async () => {
  const dom = fakeDom();
  try {
    const app = await readyApp(), bound = bindData(app), bytes = syntheticWorkbook();
    const input = bound.root.querySelector('#xlsx');
    input.files = [{ name: 'synthetic.xlsx', arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }];
    await input.change({ target: input });
    const sheet = dom.sheets.at(-1), button = sheet.querySelector('#review-apply');
    let release, writes = 0, expectedRevision;
    const original = app.setProgramme;
    app.setProgramme = async (programme, options) => { writes++; expectedRevision = options?.expectedRevision; await new Promise((resolve) => { release = resolve; }); return original(programme, options); };
    const first = button.click();
    await button.click();
    assert.equal(button.disabled, true);
    assert.equal(writes, 1);
    assert.equal(expectedRevision, app.dataRevision);
    release(); await first;
    assert.equal(sheet.removed, true);
  } finally { dom.restore(); }
});

test('backup preview validates before Apply, and handles cancellation and failed writes', async () => {
  const dom = fakeDom();
  try {
    const app = await readyApp(), ui = {}, bound = bindData(app, ui);
    const text = JSON.stringify(await app.exportBackup());
    const input = bound.root.querySelector('#import-json');
    input.files = [{ name: 'invalid.json', size: 2, text: async () => '{}' }];
    await input.change({ target: input });
    assert.match(bound.root.querySelector('#restore-status').innerHTML, /Could not preview backup/);
    input.files = [{ name: 'backup.json', size: text.length, text: async () => text }];
    await input.change({ target: input });
    let sheet = dom.sheets.at(-1);
    assert.match(sheet.innerHTML, /passed backup validation/);
    assert.match(sheet.innerHTML, /No current logged records are kept/);
    sheet.querySelector('#review-cancel').click();
    assert.equal(sheet.removed, true);
    input.files = [{ name: 'backup.json', size: text.length, text: async () => text }];
    await input.change({ target: input });
    sheet = dom.sheets.at(-1);
    await app.logSet({ date: '2026-10-26', programmeRef: null, plannedRef: null, exerciseId: 'comp_bench', weight: { value: 80, unit: 'kg' }, reps: 5, rpe: 8 });
    await sheet.querySelector('#review-apply').click();
    assert.match(sheet.querySelector('#review-error').textContent, /changed since this preview/);
    assert.equal(app.sets.length, 1);
    const original = app.importBackup;
    app.importBackup = async () => { throw new Error('synthetic storage failure'); };
    input.files = [{ name: 'backup.json', size: text.length, text: async () => text }];
    await input.change({ target: input });
    sheet = dom.sheets.at(-1);
    const before = app.programme;
    await sheet.querySelector('#review-apply').click();
    assert.match(sheet.querySelector('#review-error').textContent, /synthetic storage failure/);
    assert.equal(sheet.removed, false);
    assert.strictEqual(app.programme, before);
    app.importBackup = original;
    await sheet.querySelector('#review-apply').click();
    assert.equal(sheet.removed, true);
    assert.equal(app.sets.length, 0, 'validated backup replaces existing logged sets only after Apply');
  } finally { dom.restore(); }
});

test('Data shows version and leaves update activation to an explicit action', async () => {
  const dom = fakeDom();
  try {
    const app = await readyApp();
    let checks = 0, activations = 0;
    const updates = { status: 'available', version: 'lt-v99', async check() { checks++; }, async apply() { activations++; } };
    const bound = bindData(app, { updates });
    assert.match(bound.view.html, /App version/);
    assert.match(bound.view.html, /An update is ready/);
    assert.match(bound.view.html, /Apply update and reload/);
    assert.equal(activations, 0);
    await bound.root.querySelector('#check-update').click();
    assert.equal(checks, 1);
    assert.equal(activations, 0);
    await bound.root.querySelector('#apply-update').click();
    assert.equal(activations, 1);
  } finally { dom.restore(); }
});
