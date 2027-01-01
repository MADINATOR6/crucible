// Smoke tests for the published app: the few flows that must never break, driven in a real browser.
// Everything here runs against the built-in EXAMPLE programme, so no athlete data is involved.
import { expect, test } from '@playwright/test';

// One marker per view that only that view renders, so a router that fell back to Train cannot pass.
// On example data Coach shows the starter setup (build a first block without a workbook), so that card is its view.
const VIEWS = [['train', '.train-top'], ['plan', '#starter'],
  ['progress', '#meet-date'], ['muscles', 'h1:text-is("Muscles")'], ['plates', '#target'], ['data', '#export-json']];

/** Console errors and uncaught exceptions for the whole test; the app reports real failures through both. */
function watchErrors(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

/** Log the current set through the sheet, the way the athlete does it. */
async function logCurrentSet(page, { weight = '100', reps = '3', rpe = '8' } = {}) {
  await page.locator('[data-focus-log]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]');
  await expect(sheet).toBeVisible();
  await sheet.locator('#w').fill(weight);
  await sheet.locator('#r').fill(reps);
  await sheet.locator('#e').fill(rpe);
  await sheet.locator('#save').click();
  await expect(sheet).toBeHidden();
}

/** The logged rows live inside the Full workout fold, which is closed while a set is still open. */
async function openFullWorkout(page) {
  const details = page.locator('details.train-overview');
  if (!(await details.evaluate((el) => el.open))) await details.locator('summary').click();
  await expect(details.locator('.set-row').first()).toBeVisible();
}

test('the app starts and puts the current set first', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  // The first card on the screen is the current set, above the rest of the workout.
  const cards = page.locator('#view section.card');
  await expect(cards.first()).toHaveClass(/train-focus/);
  await expect(page.locator('.train-focus-lift')).toContainText('Low Bar Squat');
  await expect(page.locator('.pill.example')).toBeVisible();
  await expect(page.locator('[data-focus-log]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('a logged set is still there, unchanged, after a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.locator('.progress')).toContainText(/0 of \d+ sets/);
  await logCurrentSet(page, { weight: '142.5', reps: '4', rpe: '8.5' });
  // The reload proves it reached IndexedDB, not just the rendered page.
  await page.reload();
  await expect(page.locator('.progress')).toContainText(/1 of \d+ sets/);
  await openFullWorkout(page);
  const row = page.locator('.set-row.is-done').first();
  await expect(row).toContainText(/4\s*×\s*142\.5/); // what was logged, not the planned 5 × 147.5
  await expect(row).toContainText(/@8\.5/);
  // The plan comparison stays, but never truncates the logged numbers (it was squeezing them on a Pixel 5).
  await expect(row.locator('.trail')).toContainText(/plan 5/);
  expect(await row.locator('.main').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('every view renders, with no console errors, no sideways scroll and no request off this device', async ({ page }) => {
  const errors = watchErrors(page);
  const offDevice = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (!['http:', 'https:'].includes(url.protocol)) return; // blob: and data: never leave the page
    if (url.hostname !== '127.0.0.1') offDevice.push(r.url());
  });
  await page.goto('/');
  for (const [tab, marker] of VIEWS) {
    // Click the navigation the athlete uses (the rail on a desktop, the tab bar or gear on a phone).
    await page.locator(`[data-tab="${tab}"]:visible`).first().click();
    await expect(page.locator(`#view ${marker}`)).toBeAttached();
    // The width the test set, not innerWidth: on an emulated phone Chromium widens that with a page that is too wide.
    const overflow = await page.evaluate((width) => document.documentElement.scrollWidth - width, page.viewportSize().width);
    expect(overflow, `#${tab} scrolls sideways`).toBeLessThanOrEqual(1);
  }
  expect(offDevice, 'the app must not talk to anything but this device').toEqual([]);
  expect(errors).toEqual([]);
});

test('an athlete with no workbook builds a starter programme, and it is still theirs after a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  // The starter and its dates are one transaction in real IndexedDB: a settings step that throws must leave no
  // programme behind. The Node suites only prove this against the in-memory store.
  const leftBehind = await page.evaluate(async () => {
    const { openStore } = await import('/src/store/db.js');
    const store = await openStore();
    try { await store.replaceProgramme('null', { blocks: [] }, [], { settings: () => { throw new Error('probe'); } }); }
    catch { return (await store.get('meta', 'programme')) ?? null; }
    return 'the write did not fail';
  });
  expect(leftBehind).toBeNull();
  await page.locator('[data-tab="plan"]:visible').first().click();
  const setup = page.locator('#starter');
  await setup.locator('#st-squat-w').fill('80');
  await setup.locator('#st-squat-r').fill('5');
  await setup.locator('#st-bench-w').fill('50');
  // Picking the days redraws the form: what was typed must still be there.
  await setup.locator('[data-start-days="4"]').click();
  await expect(setup.locator('#st-squat-w')).toHaveValue('80');
  await setup.locator('#st-build').click();
  // Straight to Train on their own block: no example label, the squat first, a load worked out from 80 × 5.
  await expect(page.locator('.train-top')).toContainText('Starter block');
  await expect(page.locator('.pill.example')).toHaveCount(0);
  await expect(page.locator('.train-focus-lift')).toContainText('Low Bar Squat');
  await expect(page.locator('.train-focus')).toContainText(/\d+(\.5)? kg/);
  await page.reload();
  await expect(page.locator('.train-top')).toContainText('Starter block');
  await expect(page.locator('.pill.example')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the service worker installs and the app opens offline', async ({ browserName, context, page }) => {
  // Offline emulation is a Chromium/Firefox capability; the iOS engine still runs every other flow.
  test.skip(browserName === 'webkit', 'WebKit does not emulate going offline');
  const errors = watchErrors(page);
  // The service worker is off on localhost unless asked for (src/ui/app.js), so this is the only page that gets it.
  await page.goto('/?sw=1');
  // `ready` only means a worker is active: wait until it actually controls this page, or the reload below
  // would go to the network and pass for the wrong reason.
  await expect.poll(() => page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) return false;
    for (const key of await caches.keys()) if (await (await caches.open(key)).match('index.html')) return true;
    return false;
  }), { message: 'the service worker never took control of the page', timeout: 20_000 }).toBe(true);

  await context.setOffline(true);
  try {
    await page.reload();
    await expect(page.locator('.train-focus-lift')).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
  expect(errors).toEqual([]);
});

test('a restored backup brings back a set that was deleted after the export', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await logCurrentSet(page, { weight: '123.5', reps: '2', rpe: '9' });

  await page.locator('[data-tab="data"]:visible').first().click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export-json').click()]);
  const file = await download.path();
  expect(file).toBeTruthy();

  // Delete the set, so a restore that writes nothing cannot pass.
  await page.locator('[data-tab="train"]:visible').first().click();
  await openFullWorkout(page);
  await page.locator('[data-set="0:0"]').click();
  const sheet = page.locator('.sheet[role="dialog"]');
  await sheet.locator('#del').click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('.progress')).toContainText(/0 of \d+ sets/);

  await page.locator('[data-tab="data"]:visible').first().click();
  await page.locator('#import-json').setInputFiles(file);
  await expect(sheet).toContainText('Restore backup?');
  await sheet.locator('#review-apply').click();
  await expect(sheet).toBeHidden();

  await page.locator('[data-tab="train"]:visible').first().click();
  await page.reload();
  await expect(page.locator('.progress')).toContainText(/1 of \d+ sets/);
  await openFullWorkout(page);
  const row = page.locator('.set-row.is-done').first();
  await expect(row).toContainText(/2\s*×\s*123\.5/);
  await expect(row).toContainText(/@9/);
  expect(errors).toEqual([]);
});

test('an exercise swap and a skipped session survive a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.locator('.train-focus-lift')).toContainText('Low Bar Squat');
  const title = await page.locator('.day-switch h1').textContent();

  // Swap the current exercise for this session: the planned weight goes, the substitute's name shows.
  await page.locator('.train-focus-more [data-swap]').click();
  const sheet = page.locator('.sheet[role="dialog"]');
  await expect(sheet).toContainText('Swap exercise');
  await sheet.locator('[data-to="high_bar_squat"]').click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('.train-focus-lift')).toContainText('High Bar Squat');
  await expect(page.locator('.train-swap-note')).toContainText('Instead of Low Bar Squat');
  await expect(page.locator('.train-focus-prescription')).not.toContainText('kg');

  await logCurrentSet(page, { weight: '120', reps: '5', rpe: '7' });
  await page.reload();
  // The swap and the set both reached storage: the next set is still the substitute, and the row names it.
  await expect(page.locator('.train-focus-lift')).toContainText('High Bar Squat');
  await openFullWorkout(page);
  await expect(page.locator('.set-row.is-done').first()).toContainText(/5\s*×\s*120.*High Bar Squat/);

  // Skip the rest: Train moves to the next session and stays there after a reload.
  await page.locator('#skip-day').click();
  await expect(page.locator('.day-switch h1')).not.toHaveText(title);
  const moved = await page.locator('.day-switch h1').textContent();
  await page.reload();
  await expect(page.locator('.day-switch h1')).toHaveText(moved);

  // The skipped day says so in the picker and can be reopened.
  await page.locator('#pick').click();
  await sheet.locator('.chip:has-text("skipped")').click();
  await expect(page.locator('.day-switch h1')).toHaveText(title);
  await page.locator('#unskip-day').click();
  await expect(page.locator('#unskip-day')).toHaveCount(0);
  await expect(page.locator('#skip-day')).toBeVisible();

  // Training a skipped day reopens it without that button, in storage too, and later sets still save.
  await page.locator('#skip-day').click();
  await expect(page.locator('.day-switch h1')).toHaveText(moved);
  await page.locator('#pick').click();
  await sheet.locator('.chip:has-text("skipped")').click();
  await logCurrentSet(page, { weight: '121', reps: '5', rpe: '7' });
  await expect(page.locator('#unskip-day')).toHaveCount(0);
  // Undo takes back both: the set and the reopening.
  await page.locator('.toast button:has-text("Undo")').click();
  await expect(page.locator('#unskip-day')).toBeVisible();
  await page.reload();
  await expect(page.locator('.day-switch h1')).toHaveText(moved);
  await page.locator('#pick').click();
  await sheet.locator('.chip:has-text("skipped")').click();
  await logCurrentSet(page, { weight: '121', reps: '5', rpe: '7' });
  await expect(page.locator('#unskip-day')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.day-switch h1')).toHaveText(title);
  await logCurrentSet(page, { weight: '122', reps: '5', rpe: '7' });
  expect((await storedSets(page)).map((s) => s[1]).sort()).toEqual([120, 121, 122]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'Train scrolls sideways').toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

/** What is really in IndexedDB: [exercise, weight, reps] of every logged set. */
const storedSets = (page) => page.evaluate(async () => {
  const { openStore } = await import('/src/store/db.js');
  return (await (await openStore()).getAll('sets')).map((s) => [s.exerciseId, s.weight.value, s.reps]);
});

test('unsaved inputs are never saved under another exercise after a swap', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const sheet = page.locator('.sheet[role="dialog"]');
  const lift = page.locator('.train-focus-lift');
  const typeAndLosePage = async (weight) => {
    await page.locator('[data-focus-log]').first().click();
    await sheet.locator('#w').fill(weight);
    await sheet.locator('#r').fill('5');
    await expect.poll(() => page.evaluate(async () => {
      const { openStore } = await import('/src/store/db.js');
      const { w, r } = (await (await openStore()).get('meta', 'draft:set'))?.value?.value?.fields ?? {};
      return `${w} x ${r}`;
    }), { message: 'the draft never reached IndexedDB' }).toBe(`${weight} x 5`);
    await page.reload();
    await expect(page.locator('#resume-draft')).toBeVisible();
  };
  const swapTo = async (id, name) => {
    await page.locator('.train-focus-more [data-swap]').click();
    await sheet.locator(`[data-to="${id}"]`).first().click();
    await expect(sheet).toBeHidden();
    await expect(lift).toContainText(name);
  };

  // Typed for the low bar squat, then swapped: the numbers cannot come back as a high bar squat.
  await expect(lift).toContainText('Low Bar Squat');
  await typeAndLosePage('147.5');
  await swapTo('high_bar_squat', 'High Bar Squat');
  await expect(page.locator('#view')).toContainText('This draft no longer matches the programme or set.');
  await expect(page.locator('#resume-draft')).toHaveCount(0);

  // The other way round, and back again: they resume for the exercise they were typed for.
  await typeAndLosePage('60');
  await swapTo('low_bar_squat', 'Low Bar Squat');
  await expect(page.locator('#resume-draft')).toHaveCount(0);
  await swapTo('high_bar_squat', 'High Bar Squat');
  await page.locator('#resume-draft').click();
  await expect(sheet.locator('h2')).toHaveText('High Bar Squat');
  await expect(sheet.locator('#w')).toHaveValue('60');
  await sheet.locator('#save').click();
  await expect(sheet).toBeHidden();
  expect(await storedSets(page)).toEqual([['high_bar_squat', 60, 5]]);
  expect(errors).toEqual([]);
});

test('a finished workbook set stays with its own exercise under an every-time swap', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const sheet = page.locator('.sheet[role="dialog"]');
  await page.locator('.train-focus-more [data-swap]').click();
  await sheet.locator('[data-scope="always"]').click();
  await sheet.locator('[data-to="high_bar_squat"]').first().click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('.train-focus-lift')).toContainText('High Bar Squat');

  // Week 1 day 1 is history: the workbook says it was done, as low bar squats.
  await page.locator('#pick').click();
  await sheet.locator('[data-w="1"][data-d="1"]').click();
  await expect(page.locator('.day-switch h1')).toHaveText('Week 1 · Day 1');
  await openFullWorkout(page);
  await page.locator('[data-set="0:0"]').click();
  await expect(sheet.locator('h2')).toHaveText('Low Bar Squat');
  await sheet.locator('#w').fill('140');
  await sheet.locator('#save').click();
  await expect(sheet).toBeHidden();
  expect(await storedSets(page)).toEqual([['low_bar_squat', 140, 5]]);
  expect(errors).toEqual([]);
});

test('an interrupted workout: unsaved inputs resume without logging, the rest timer keeps its deadline, Undo restores the old numbers', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  const sheet = page.locator('.sheet[role="dialog"]');

  // 1. Type a set but do not save it, then lose the page.
  await page.locator('[data-focus-log]').first().click();
  await sheet.locator('#w').fill('111.5');
  await sheet.locator('#r').fill('3');
  await sheet.locator('#e').fill('8');
  await expect.poll(() => page.evaluate(async () => {
    const { openStore } = await import('/src/store/db.js');
    return !!(await (await openStore()).get('meta', 'draft:set'));
  }), { message: 'the draft never reached IndexedDB' }).toBe(true);
  await page.reload();

  // Recovery offers the inputs back; it never logs them by itself.
  await expect(page.locator('#view')).toContainText('UNSAVED set inputs');
  await expect(page.locator('.progress')).toContainText(/0 of \d+ sets/);
  await page.locator('#resume-draft').click();
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('#w')).toHaveValue('111.5');
  await expect(sheet.locator('#r')).toHaveValue('3');
  await expect(sheet.locator('#e')).toHaveValue('8');
  await sheet.locator('#save').click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('.progress')).toContainText(/1 of \d+ sets/);

  // 2. Saving started the rest timer. A reload keeps its original deadline instead of restarting it.
  await expect(page.locator('#rest-timer')).toBeVisible();
  const deadline = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('lifting-tracker-rest') ?? 'null')?.end ?? null);
  const end = await deadline();
  expect(end).toBeGreaterThan(Date.now());
  await page.reload();
  // Saving once, then reloading, leaves exactly one set and no draft banner behind.
  await expect(page.locator('.progress')).toContainText(/1 of \d+ sets/);
  await expect(page.locator('#view')).not.toContainText('UNSAVED set inputs');
  await expect(page.locator('#rest-timer')).toBeVisible();
  // Restoring recomputes the deadline from the seconds left, so allow a few ms of rounding; a restarted timer would be minutes off.
  expect(Math.abs((await deadline()) - end)).toBeLessThan(50);
  await page.locator('#rest-timer [data-rt="skip"]').click();
  await expect(page.locator('#rest-timer')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.progress')).toContainText(/1 of \d+ sets/);
  await expect(page.locator('#rest-timer')).toHaveCount(0);

  // 3. Edit the saved set, then Undo from the receipt: the stored numbers come back, and stay after a reload.
  await openFullWorkout(page);
  await page.locator('[data-set="0:0"]').click();
  await sheet.locator('#w').fill('130');
  await sheet.locator('#save').click();
  await expect(sheet).toBeHidden();
  await openFullWorkout(page);
  await expect(page.locator('.set-row.is-done').first()).toContainText(/3\s*×\s*130/);
  await page.locator('.toast .toast-action', { hasText: 'Undo' }).click();
  await expect(page.locator('.set-row.is-done').first()).toContainText(/3\s*×\s*111\.5/);
  await page.reload();
  await expect(page.locator('.progress')).toContainText(/1 of \d+ sets/);
  await openFullWorkout(page);
  await expect(page.locator('.set-row.is-done').first()).toContainText(/3\s*×\s*111\.5/);
  expect(errors).toEqual([]);
});

test('a training weekday chosen in Data is still chosen after a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.locator('[data-tab="data"]:visible').first().click();
  const fold = page.locator('details[data-keep-open="training-weekdays"]');
  await fold.locator('summary').click();
  const day3 = fold.locator('[data-day-weekday="3"]');
  await expect(day3).toHaveValue('4'); // Thursday by default
  await day3.selectOption('6');
  await expect.poll(() => page.evaluate(async () => {
    const { openStore } = await import('/src/store/db.js');
    return (await (await openStore()).get('meta', 'settings'))?.value?.dayWeekdays?.[3] ?? null;
  }), { message: 'the weekday never reached IndexedDB' }).toBe(6);
  await page.reload();
  await page.locator('[data-tab="data"]:visible').first().click();
  await page.locator('details[data-keep-open="training-weekdays"] summary').click();
  await expect(page.locator('[data-day-weekday="3"]')).toHaveValue('6');
  expect(errors).toEqual([]);
});

test('a full list of own foods or meals says so, and keeps what was typed until there is room', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.train-focus-lift')).toBeVisible();
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store/db.js');
    const list = (n, make) => Array.from({ length: n }, (_, i) => make(i));
    await (await openStore()).updateMeta('settings', (current) => ({ ...(current || {}),
      customFoods: list(50, (i) => ({ id: `f${i}`, name: `Food ${i}`, kcal: 100, protein: 1, fat: 1, carbs: 1 })),
      meals: list(30, (i) => ({ id: `m${i}`, name: `Meal ${i}`, items: [{ food: 'F002593', amount: 100, unit: 'g' }] })) }));
  });
  await page.goto('/#progress');
  await page.reload();
  await page.locator('[aria-label="Progress section"] button', { hasText: 'Body' }).click();
  await page.locator('details[data-keep-open="my-foods"] > summary').click();
  const form = page.locator('#food-form');
  const typed = { name: 'My 51st bar', kcal: '400', protein: '20', fat: '10', carbs: '40' };
  const fields = async () => Object.fromEntries(await Promise.all(Object.keys(typed).map(async (k) => [k, await form.locator(`[name="${k}"]`).inputValue()])));

  // A name of spaces is no name: it was dropped after "Food added".
  for (const [k, v] of Object.entries({ ...typed, name: '   ' })) await form.locator(`[name="${k}"]`).fill(v);
  await form.locator('button[type="submit"]').click();
  await expect(page.locator('.toast')).toContainText('Name the food first');

  await form.locator('[name="name"]').fill(typed.name);
  await form.locator('button[type="submit"]').click();
  await expect(page.locator('.toast')).toContainText('Your own foods are full (50)');
  expect(await fields()).toEqual(typed);
  await expect(page.locator('[data-del-custom]')).toHaveCount(50);

  // Deleting one redraws the page; the form is still filled, with what was corrected since, so one tap adds the food.
  typed.kcal = '450';
  await form.locator('[name="kcal"]').fill(typed.kcal);
  await page.locator('[data-del-custom="f0"]').click();
  await expect(page.locator('[data-del-custom]')).toHaveCount(49);
  expect(await fields()).toEqual(typed);
  await form.locator('button[type="submit"]').click();
  await expect(page.locator('.toast')).toContainText('Food added');
  await expect(page.locator('li', { hasText: typed.name })).toContainText('450 kcal');
  expect((await fields()).name).toBe('');

  // The same for the 31st meal.
  await page.locator('details[data-keep-open="meal-builder"] > summary').click();
  await page.locator('#meal-name').fill('My meal');
  await page.locator('#meal-save').click();
  await expect(page.locator('.toast')).toContainText('Saved meals are full (30)');
  await page.locator('#meal-name').fill('My 31st meal');
  await page.locator('[data-del-meal="m0"]').click();
  await expect(page.locator('[data-del-meal]')).toHaveCount(29);
  await expect(page.locator('#meal-name')).toHaveValue('My 31st meal');
  await page.locator('#meal-save').click();
  await expect(page.locator('.toast')).toContainText('Saved "My 31st meal"');
  await expect(page.locator('#meal-name')).toHaveValue('');
  // A name outlives the redraw for another row, but not the meal it was typed for.
  await page.locator('#meal-name').fill('Plate');
  await page.locator('#meal-add-row').click();
  await expect(page.locator('#meal-name')).toHaveValue('Plate');
  await page.locator('#meal-eat').click();
  await expect(page.locator('.toast')).toContainText('Logged Plate');
  await expect(page.locator('#meal-name')).toHaveValue('');
  await page.reload();
  await page.locator('[aria-label="Progress section"] button', { hasText: 'Body' }).click();
  await expect(page.locator('[data-eat-meal]')).toHaveCount(30);
  await expect(page.locator('[data-eat-meal]').last()).toContainText('My 31st meal');
  await expect(page.locator('[data-del-custom]')).toHaveCount(50);
});

test('a restored backup brings back every kind of record, not just sets', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  // A programme of their own, so the workbook-history choice has something to live on.
  await page.locator('[data-tab="plan"]:visible').first().click();
  const setup = page.locator('#starter');
  await setup.locator('#st-squat-w').fill('80');
  await setup.locator('#st-squat-r').fill('5');
  await setup.locator('#st-bench-w').fill('50');
  await setup.locator('#st-build').click();
  await expect(page.locator('.train-top')).toContainText('Starter block');

  // Synthetic records for every part of backup format 5, written straight to IndexedDB.
  const seeded = {
    bodyweights: [{ id: 'bw-e2e', date: '2026-10-01', weight: { value: 81.5, unit: 'kg' }, calories: 2650, createdAt: '2026-10-01T08:00:00.000Z' }],
    activities: [{ id: 'act-e2e', date: '2026-10-02', kind: 'walk', minutes: 45, createdAt: '2026-10-02T09:00:00.000Z' }],
    intake: [{ id: 'food-e2e', date: '2026-10-02', label: 'Test rice', kcal: 650, protein: 12, fat: 3, carbs: 140, createdAt: '2026-10-02T12:00:00.000Z' }],
    finishedDays: [{ date: '2026-10-02', kcal: 650 }],
  };
  await page.evaluate(async (s) => {
    const { openStore } = await import('/src/store/db.js');
    const store = await openStore();
    await store.putMany('bodyweights', s.bodyweights);
    for (const k of ['activities', 'intake', 'finishedDays']) await store.put('meta', { key: k, value: s[k] });
    const settings = (await store.get('meta', 'settings')) ?? { key: 'settings', value: {} };
    await store.put('meta', { ...settings, value: { ...settings.value, shareBg: 'light' } });
    const programme = await store.get('meta', 'programme');
    await store.put('meta', { ...programme, value: { ...programme.value, workbookHistory: false } });
  }, seeded);
  await page.reload();
  await logCurrentSet(page, { weight: '123.5', reps: '2', rpe: '9' });

  /** Everything a backup is meant to carry, read back from IndexedDB. */
  const readAll = () => page.evaluate(async () => {
    const { openStore } = await import('/src/store/db.js');
    const store = await openStore();
    const meta = async (k) => (await store.get('meta', k))?.value ?? null;
    const sets = (await store.getAll('sets')).map((x) => ({ id: x.id, reps: x.reps, weight: x.weight, rpe: x.rpe }));
    return {
      bodyweights: await store.getAll('bodyweights'), activities: await meta('activities'), intake: await meta('intake'),
      finishedDays: await meta('finishedDays'), shareBg: (await meta('settings'))?.shareBg ?? null,
      workbookHistory: (await meta('programme'))?.workbookHistory ?? null, sets,
    };
  });
  const original = await readAll();
  expect(original.sets).toHaveLength(1);
  expect(original.bodyweights).toEqual(seeded.bodyweights);
  expect(original.workbookHistory).toBe(false);

  await page.locator('[data-tab="data"]:visible').first().click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export-json').click()]);
  const file = await download.path();

  // Change every part, so a restore that skips any one of them cannot pass.
  await page.evaluate(async () => {
    const { openStore } = await import('/src/store/db.js');
    const store = await openStore();
    for (const b of await store.getAll('bodyweights')) await store.delete('bodyweights', b.id);
    for (const s of await store.getAll('sets')) await store.delete('sets', s.id);
    for (const k of ['activities', 'intake', 'finishedDays']) await store.put('meta', { key: k, value: [] });
    const settings = await store.get('meta', 'settings');
    await store.put('meta', { ...settings, value: { ...settings.value, shareBg: 'dark' } });
    const programme = await store.get('meta', 'programme');
    await store.put('meta', { ...programme, value: { ...programme.value, workbookHistory: true } });
  });
  await page.reload();
  const wiped = await readAll();
  expect(wiped.sets).toHaveLength(0);
  expect(wiped.activities).toEqual([]);
  expect(wiped.workbookHistory).toBe(true);

  await page.locator('[data-tab="data"]:visible').first().click();
  await page.locator('#import-json').setInputFiles(file);
  const sheet = page.locator('.sheet[role="dialog"]');
  await expect(sheet).toContainText('Restore backup?');
  await sheet.locator('#review-apply').click();
  await expect(sheet).toBeHidden();
  await page.reload();

  const restored = await readAll();
  expect(restored.sets).toEqual(original.sets);
  expect(restored.bodyweights).toEqual(seeded.bodyweights);
  expect(restored.activities).toEqual(seeded.activities);
  expect(restored.intake).toEqual(seeded.intake);
  expect(restored.finishedDays).toEqual(seeded.finishedDays);
  expect(restored.shareBg).toBe('light');
  expect(restored.workbookHistory).toBe(false);
  expect(errors).toEqual([]);
});
