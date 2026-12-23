// node projects/demos/tools/truth.mjs [name ...]      no name: every demo that has a truth.json
// Does the page send what the customer chose, and nothing else? page-check.mjs sees how a page looks; this sees what it says.
// truth.json in the demo's folder: { draft, own, one: [steps], fact, never: [example words], two: [steps], fact2, gone: [words of the old answer], still }
//   one    the customer sets one single answer; `fact` must then be sent, nothing from `never` may be
//   two    they set another answer, or change the first; `fact2` must be sent, nothing from `gone`, and their own sentence is still there
//   still  an answer nobody gave, as the page names it in "Still open" (left out: any will do)
//   blank  for a page that starts as an empty form, without an example: words that stand in the untouched message (then `never` is [])
//   more   faults somebody found by using the page, one case each: [{ what, steps, has: [words in the message], not: [words], says: [words above Send], shows: [words anywhere on the page], hides: [words] }]; with now: "2026-12-23T15:00" the clock is set after `steps`, and `then` follows
//   Every page is also tried with a long note with a change after Copy, with a day typed key by key, with the mouse wheel over a number, with a tap that leaves a field, and, when it asks for a date, with a tab left open until that day is over.
//   steps  ["tap", selector, how often] ["fill", selector, text, or "today" for the date of today] ["type", selector, text] (key by key, and the field stays open) ["choose", selector, value] ["at", selector, x, y] (parts of its size) ["key", selector, key] ["file", selector, name] (a small picture; no picture when the name says "broken") ["wait", ms]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), home = process.env.CRUCIBLE_PLAYWRIGHT_DIR || path.join(process.env.USERPROFILE || process.env.HOME || '', 'mcp-stack', 'node_modules', 'playwright');
const { chromium } = createRequire(import.meta.url)(fs.existsSync(home) ? home : 'playwright'), chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const WORDS = 'Gate code 12, please ring after six.', names = process.argv.slice(2).filter(a => !a.startsWith('--')), list = names.length ? names : fs.readdirSync(root).filter(n => fs.existsSync(path.join(root, n, 'truth.json')));
const browser = await chromium.launch({ executablePath: fs.existsSync(chrome) ? chrome : undefined }); let bad = 0;

async function open(name, seed, draft, desk) {
  const c = await browser.newContext(desk ? { viewport: { width: 1366, height: 768 }, locale: 'en-US' } : { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(20000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.addInitScript(() => { window.sent = []; Object.defineProperty(navigator, 'share', { configurable: true, value: async d => { window.sent.push(d.text); } }); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => {} } }); });
  if (seed) await p.addInitScript(([k, v]) => { if (!sessionStorage.length && !localStorage.length) { sessionStorage.setItem(k, v); localStorage.setItem(k, v); } }, seed);
  // the opening may play with other numbers, and any resize writes the message anew: do that until the message changes, then keep still and see whether a wrong one stays
  if (draft) await p.addInitScript(s => { let first = ''; const again = setInterval(() => { const e = document.querySelector(s); if (!e?.value) return; first ||= e.value; dispatchEvent(new Event('resize')); if (e.value !== first) clearInterval(again); }, 200); window.truthRests = () => clearInterval(again); }, draft);
  await p.goto(pathToFileURL(path.join(root, name, 'index.html')).href, { timeout: 90000 }); await p.waitForTimeout(6500);   // the opening has played: what it moved is not the customer's
  if (draft) [p.stands, p.right] = await p.evaluate(s => { truthRests(); const e = document.querySelector(s), stands = e.value; dispatchEvent(new Event('resize')); return [stands, e.value]; }, draft); return p;
}
const iso = days => { const d = new Date(Date.now() + days * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };   // that day here, as a date field wants it
const act = async (p, steps) => { for (const [how, s, a, b] of steps) {
  if (how === 'wait') { await p.waitForTimeout(s); continue; } const e = p.locator(s).first();
  if (how === 'tap') for (let i = 0; i < (a || 1); i++) { if (i) await p.waitForTimeout(90); await e.tap(); } else if (how === 'type') { await e.tap(); await p.keyboard.press('Control+A'); await p.keyboard.type(a, { delay: 50 }); }
  else if (how === 'fill') { await e.fill(a === 'today' ? iso(0) : a); await e.dispatchEvent('change'); } else if (how === 'choose') await e.selectOption(a); else if (how === 'key') await e.press(a);
  else if (how === 'file') await p.locator(s).setInputFiles({ name: a, mimeType: 'image/png', buffer: Buffer.from(/broken/.test(a) ? 'no picture' : 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAADUlEQVR4nGM4oOAARAAI5wJB0I4OwgAAAABJRU5ErkJggg==', /broken/.test(a) ? 'utf8' : 'base64') });
  else if (how === 'at') { await e.scrollIntoViewIfNeeded(); const r = await e.boundingBox(); await p.touchscreen.tap(r.x + r.width * a, r.y + r.height * b); } else throw Error('unknown step ' + how); await p.waitForTimeout(500); } };
const send = async p => { await p.evaluate(() => document.querySelector('#share').click()); await p.waitForTimeout(200); return p.evaluate(() => window.sent.at(-1) || ''); };

async function check(name) {
  const t = JSON.parse(fs.readFileSync(path.join(root, name, 'truth.json'), 'utf8')), out = [], ok = (good, what, more = '') => { if (!good) bad++; out.push(`${good ? 'ok   ' : 'WRONG'} ${name}: ${what}${good ? '' : `  <- ${JSON.stringify(more).slice(0, 700)}`}`); };
  const said = (text, words) => (words || []).filter(w => text.includes(w)), OPEN = /still open|not (yet )?(chosen|answered|specified)/i;
  try {
    let p = await open(name, null, t.draft); ok(p.stands === p.right, 'the opening show leaves nothing wrong in the message', [p.stands, p.right]); const example = await send(p);
    const unmarked = m => t.blank ? !m.includes(t.blank) : !/^Example only/m.test(m.split('\n').slice(0, 3).join('\n'));
    ok(!unmarked(example), t.blank ? 'an untouched form says that nothing is answered' : 'an untouched page says it is an example', example.slice(0, 160)); ok(said(example, t.never).length === t.never.length, 'truth.json: every word in `never` stands in the example', t.never.filter(w => !example.includes(w)));
    await act(p, t.one); const one = await send(p);
    ok(one.includes(t.fact), 'the first answer is sent', [t.fact, one]); ok(!said(one, t.never).length, 'nothing of the example is sent as their wish', [said(one, t.never), one]); ok(!/Example only/.test(one), 'it is no longer called an example', one.slice(0, 120));
    ok(t.still ? one.includes(t.still) : OPEN.test(one), 'what nobody answered is named as open', [t.still, one]);
    await p.fill('#who-name', 'Kim Test'); if (await p.$('#who-phone')) await p.fill('#who-phone', '0491 570 006'); await p.fill(t.own, WORDS); await act(p, t.two); const two = await send(p);
    ok(two.includes(t.fact2), 'a later answer is sent', [t.fact2, two]); ok(!said(two, t.gone).length, 'the old answer is gone', [said(two, t.gone), two]); ok(two.includes(WORDS), 'their own sentence is still there', two); ok(two.includes('Kim Test'), 'the name goes along', two.slice(0, 80));
    const kept = await p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }) + location.href + document.cookie); ok(!/Kim Test|570 006/.test(kept), 'name and phone are stored nowhere', kept);
    const covered = await p.evaluate(async () => { const off = []; for (const e of document.querySelectorAll('button,select,textarea,a[href],input,[role=slider],[role=button]')) {
      const box = /^(radio|checkbox)$/.test(e.type) ? e.closest('label') || e : e, s = getComputedStyle(box); if (e.disabled || s.visibility === 'hidden' || s.pointerEvents === 'none' || !box.getClientRects().length || box.closest('[inert],[aria-hidden=true]')) continue;
      // free where it stands, in the middle or at the top of the page (a picture that sticks while the text goes over it); a big slider at one of nine points
      const spots = box.getAttribute('role') === 'slider' ? [.5, .2, .8] : [.5], look = () => { const r = box.getBoundingClientRect(); let last = 'out'; if (r.width < 12 || r.height < 12) return last; for (const a of spots) for (const b of spots) { const x = r.left + r.width * a, y = r.top + r.height * b; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        const hit = document.elementFromPoint(x, y); if (!hit || box.contains(hit) || hit.contains(box) || hit.closest('label')?.contains(e)) return 'free'; last = hit; } return last; };
      const seen = [look()]; for (const go of [() => box.scrollIntoView({ block: 'center', behavior: 'instant' }), () => scrollTo({ top: 0, behavior: 'instant' })]) { if (seen.includes('free')) break; go(); await new Promise(r => requestAnimationFrame(r)); seen.push(look()); }
      const hit = seen.find(h => h.nodeType); if (hit && !seen.includes('free')) off.push(`${e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30)} lies under ${hit.id || hit.className || hit.tagName}`); } return off; });
    ok(!covered.length, 'every control can be reached by a finger', covered);
    await p.reload(); await p.waitForTimeout(6500); const back = await send(p), rest = x => x.replace(/^From:.*\n+/, '').trim(); ok(rest(back) === rest(two), 'a reload keeps answers and words', [rest(two), rest(back)]); ok(/are back|start again/i.test(await p.evaluate(() => document.body.innerText)), 'and says so');
    const key = await p.evaluate(() => Object.keys(sessionStorage)[0] || Object.keys(localStorage)[0]); ok(!p.errs.length, 'no script error', p.errs); await p.context().close();
    p = await open(name); await p.locator(t.own).first().tap(); await p.keyboard.insertText('I write a lot. '.repeat(90) + 'LAST WORD'); await p.waitForTimeout(400); ok((await send(p)).includes('LAST WORD'), 'a long note goes along to its last word');
    const copied = async () => /\bCopied\b/.test(await p.evaluate(() => document.body.innerText)), stale = []; for (const f of [t.own, '#who-name']) { await p.evaluate(() => document.querySelector('#copy').click()); await p.waitForTimeout(300); if (!await copied()) stale.push('Copy says nothing'); await p.fill(f, 'Changed later'); await p.waitForTimeout(300); if (await copied()) stale.push(f); }
    ok(!stale.length, '“Copied” goes away when the message changes', stale);
    const day = p.locator('input[type=date]').first(); if (await day.count()) {   // the tab stays open, and ten days later the day they picked is over
      await day.evaluate((e, v) => { e.value = v; for (const k of ['input', 'change', 'blur']) e.dispatchEvent(new Event(k)); }, iso(3)); await p.waitForTimeout(400); const before = await send(p);
      await p.clock.setFixedTime(new Date(Date.now() + 10 * 864e5)); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(400); const after = await send(p), told = await p.evaluate(() => document.body.innerText); ok(before !== after && /has passed|is over|already gone|in the past/i.test(told), 'a day that has passed leaves the message, and the page says so', [before === after ? 'the message still names it' : 'the page does not say it', after]); }
    await p.context().close();
    p = await open(name, null, null, true); { const numbers = p.locator('input[type=number]:visible'), turned = [];   // at a desk the wheel over a number that was just typed scrolls the page; it may not count the number down
      for (let i = 0; i < await numbers.count(); i++) { const e = numbers.nth(i); if (await e.evaluate(x => x.disabled || x.readOnly)) continue; await e.click(); await p.keyboard.press('Control+A'); await p.keyboard.type('7'); await e.hover(); for (let k = 0; k < 3; k++) { await p.mouse.wheel(0, 60); await p.waitForTimeout(120); } const v = await e.inputValue(); if (v !== '7') turned.push([await e.evaluate(x => x.id || x.className), v]); } ok(!turned.length, 'the mouse wheel changes no number', turned); }
    await p.context().close(); if (await (p = await open(name, null, null, true)).locator('input[type=date]').count()) {   // at a desk a day is typed key by key: the page may not touch the field meanwhile, and the first tap on a line above Send counts although it leaves the field
      const d = p.locator('input[type=date]').first(), got = [], want = [iso(40), iso(75)]; for (const v of want) { await d.focus(); await p.locator('body').press('Escape'); await d.evaluate(e => e.blur()); await d.focus(); await p.keyboard.type(v.slice(5, 7) + v.slice(8) + v.slice(0, 4), { delay: 60 }); await p.waitForTimeout(200); got.push(await d.inputValue()); } ok(got.join() === want.join(), 'a day typed on a keyboard stays the day they typed', got);
      await p.context().close(); p = await open(name); await act(p, t.one); const e = p.locator('input[type=date]').first(), keep = p.locator('#rest button', { hasText: /^Keep/ });
      if (await keep.count()) { await e.focus(); await e.evaluate((x, v) => { x.value = v; for (const k of ['input', 'change']) x.dispatchEvent(new Event(k, { bubbles: true })); }, iso(40)); await keep.first().tap(); await p.waitForTimeout(700); const left = await p.locator('#rest').innerText(); ok(!/Shown, but not chosen/.test(left), 'the first tap on “Keep” counts, also right after a day was picked', left); } }
    await p.context().close();
    for (const m of t.more || []) { p = await open(name); await act(p, m.steps || []); if (m.now) { await p.clock.setFixedTime(m.now); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await act(p, m.then); } const sent = await send(p), [page, all] = await p.evaluate(() => [document.querySelector('#rest')?.innerText || '', document.body.innerText.replace(/\u00a0/g, ' ')]), wrong = [...(m.has || []).filter(w => !sent.includes(w)).map(w => 'missing: ' + w), ...said(sent, m.not).map(w => 'still there: ' + w), ...(m.says || []).filter(w => !page.includes(w)).map(w => 'the page does not say: ' + w), ...(m.shows || []).filter(w => !all.includes(w)).map(w => 'nowhere on the page: ' + w), ...said(all, m.hides).map(w => 'the page still says: ' + w)]; ok(!wrong.length, m.what, [wrong, sent]); await p.context().close(); }
    if (key) { const w = []; for (const junk of ['{', 'null', '[]', '{"set":["x"],"own":"","fields":[],"state":{}}', '{"s":{},"own":7}']) { p = await open(name, [key, junk]); const m = await send(p); if (p.errs.length || unmarked(m)) w.push([junk, p.errs, m.slice(0, 80)]); await p.context().close(); } ok(!w.length, 'broken stored answers: the example, no error', w); }
  } catch (e) { ok(false, 'the check could run', e.message.split('\n')[0]); }
  return out;
}
for (const n of list) console.log((await check(n)).join('\n'));
await browser.close(); console.log(bad ? `${bad} WRONG` : `all right: ${list.join(', ')}`); process.exit(bad ? 1 : 0);
