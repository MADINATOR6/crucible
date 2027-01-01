// node projects/share-house-bill/test.mjs : uses the page like a person would and counts every shown number again, with fractions of whole numbers.
// One line per check, exit code 1 on a fault, under a minute. Needs Playwright with its Chromium.
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright'), URL_ = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html')).href, KEY = 'share-house-bill-2';
let bad = 0, good = 0; const ok = (yes, t, more = '') => { yes ? good++ : bad++; console.log((yes ? 'ok    ' : 'FAULT ') + t + (yes || more === '' ? '' : '  -> ' + (typeof more === 'string' ? more : JSON.stringify(more)).slice(0, 300))); };

/* ---- the second count: every day is walked, shares are fractions of whole numbers ---- */
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; };
const fr = (n, d = 1n) => { const g = gcd(n, d) || 1n; return [n / g, d / g]; }, plus = (x, y) => fr(x[0] * y[1] + y[0] * x[1], x[1] * y[1]), minus = (x, y) => plus(x, [-y[0], y[1]]), floor = x => x[0] / x[1], nearest = x => Number((2n * x[0] + x[1]) / (2n * x[1]));
const cents = t => { const m = /^(\d*)(?:\.(\d{1,2}))?$/.exec(String(t || '0')); return +(m[1] || 0) * 100 + +((m[2] || '') + '00').slice(0, 2); };
function second(bill, people) {
  const total = cents(bill.total), fixed = cents(bill.fixed), all = []; for (let d = new Date(bill.from + 'T00:00Z'), e = new Date(bill.to + 'T00:00Z'); d <= e; d.setUTCDate(d.getUTCDate() + 1)) all.push(d.toISOString().slice(0, 10));
  const lived = people.map(p => all.filter(d => (!p.from || d >= p.from) && (!p.to || d <= p.to)).length), home = people.map((p, i) => lived[i] - (+p.away || 0)), sum = a => a.reduce((x, y) => x + y, 0), L = sum(lived), H = sum(home); if (!L) return null;
  const fx = lived.map(n => fr(BigInt(fixed) * BigInt(n), BigInt(L))), us = (H ? home : lived).map(n => fr(BigInt(total - fixed) * BigInt(n), BigInt(H || L))), exact = fx.map((x, i) => plus(x, us[i])), share = exact.map(x => Number(floor(x)));
  let left = total - sum(share); const cut = exact.map((x, i) => ({ i, c: minus(x, [floor(x), 1n]) })); const extra = [];
  while (left-- > 0) { let best = null; for (const q of cut) if (!extra.includes(q.i) && (!best || q.c[0] * best.c[1] > best.c[0] * q.c[1])) best = q; extra.push(best.i); share[best.i]++; }
  return { total, fixed, lived, home, L, H, fx, us, exact, share, extra, paid: people.map(p => cents(p.paid)), n: lived.filter(Boolean).length, span: all.length };
}

/* ---- hands and eyes ---- */
const money = t => { const m = /(−|-)?\+?\$([\d,]+\.\d\d)(?!\d)/.exec(t); return m ? (m[1] ? -1 : 1) * Math.round(+m[2].replace(/,/g, '') * 100) : NaN; }, usd = c => '$' + (Math.abs(c) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const browser = await chromium.launch(), noise = [];
async function open({ w = 360, h = 740, phone = true, share, saved, dark, motion = 'reduce' } = {}) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone, locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme: dark ? 'dark' : 'light', reducedMotion: motion, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage();
  p.setDefaultTimeout(8000); p.on('pageerror', e => noise.push('error: ' + e.message)); p.on('console', e => e.type() === 'error' && noise.push('console: ' + e.text())); p.on('request', r => !r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('sms:') && noise.push('request: ' + r.url()));
  await p.addInitScript(kind => { window.__sent = []; Object.defineProperty(navigator, 'share', { configurable: true, value: kind ? async d => { window.__sent.push(d); if (kind !== 'ok') throw Object.assign(new Error(kind), { name: kind }); } : undefined }); }, share);
  if (saved !== undefined) await p.addInitScript(([k, v]) => { if (!sessionStorage.seen) { localStorage.setItem(k, v); sessionStorage.seen = 1; } }, [KEY, saved]);
  await p.goto(URL_); return p;
}
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
async function choose(p, iso) {   // in the calendar, by its arrows
  const [y, m, d] = iso.split('-').map(Number);
  for (let i = 0; i < 60; i++) { const [mo, yr] = (await p.textContent('#calmonth')).split(' '), diff = (y - yr) * 12 + m - 1 - MON.indexOf(mo); if (!diff) break; await p.click(diff < 0 ? '#calprev' : '#calnext'); }
  await p.locator('#calbody button', { hasText: new RegExp(`^${d}$`) }).click();
}
// a new saved state; a fresh page may read the storage before the last write has arrived there, so look and try again
async function put(p, v) { for (let i = 0; i < 10; i++) { await p.evaluate(([k, x]) => localStorage.setItem(k, x), [KEY, v]); await p.reload(); if (await p.evaluate(k => localStorage.getItem(k), KEY) === v) return; } throw new Error('the storage does not keep the state'); }
const floorOf = (p, name) => p.locator('.floor').filter({ has: p.locator('.nm', { hasText: new RegExp(`^${name}$`) }) });
async function stay(p, name, { from, to, away }) {
  const f = floorOf(p, name); await f.locator('.l2 .link').last().click();
  if (from) { await f.locator('.date').first().click(); await choose(p, from); } if (to) { await f.locator('.date').last().click(); await choose(p, to); }
  if (away !== undefined) await f.locator('.step .in').fill(String(away)); await f.locator('.editend .btn').click();
}
// everything the page shows as an answer
const see = p => p.evaluate(() => {
  const T = e => e ? e.textContent.trim() : '', V = e => !!e && e.getClientRects().length > 0, line = li => ({ a: T(li.querySelector('b')), b: T(li.querySelectorAll('b')[1]), t: T(li), x: T(li.querySelector('.num')) });
  return { top: T(document.querySelector('#ansh')), lines: [...document.querySelectorAll('#ansbody > .pay li')].map(line), open: T(document.querySelector('.open strong')), openLines: [...document.querySelectorAll('.open .pay li')].map(line), sum: T(document.querySelector('.sum')), reason: T(document.querySelector('#reason')), needs: [...document.querySelectorAll('.needs button')].map(T), body: T(document.querySelector('#ansbody')),
    floors: [...document.querySelectorAll('.floor')].map(f => ({ name: T(f.querySelector('.nm')), amt: T(f.querySelector('.l1 .num')), meta: T(f.querySelector('.l2 span')) })), prices: [...document.querySelectorAll('#prices li')].map(T), msg: T(document.querySelector('#msg')), take: V(document.querySelector('#take')), rule: T(document.querySelector('#rule')) };
});
// shown numbers against the second count; returns the list of faults
async function compare(p, bill, people, { sheets = true } = {}) {
  const w = second(bill, people), s = await see(p), f = [], N = people.map(x => x.name), want = (got, exp, t) => { if (got !== exp) f.push(`${t}: shows ${got}, wanted ${exp}`); };
  if (!w) { if (s.take || s.lines.length || s.top !== 'No result') f.push('should show no result, shows ' + s.top); return f; }
  s.floors.forEach((x, i) => { want(money(x.amt), w.share[i], 'house, ' + N[i]); const d = /home (?:all )?(\d+) day/i.exec(x.meta); want(d ? +d[1] : 0, w.home[i], 'days at home, ' + N[i]); });
  const parts = s.sum.split('=')[0].match(/\$[\d,]+\.\d\d/g).map(money); want(parts.join(), w.share.join(), 'line of shares'); want(money(s.sum.split('=')[1]), w.total, 'total under the shares'); want(parts.reduce((a, b) => a + b, 0), w.total, 'shares added up');
  const bal = w.paid.map((x, i) => x - w.share[i]), open = w.total - w.paid.reduce((a, b) => a + b, 0), pays = new Set(), gets = new Set();
  for (const l of s.lines) { const a = N.indexOf(l.a), b = N.indexOf(l.b); if (a < 0 || b < 0) { f.push('unknown name in ' + l.t); continue; } bal[a] += money(l.x); bal[b] -= money(l.x); pays.add(a); gets.add(b); if (!(money(l.x) > 0)) f.push('empty line'); }
  if (s.lines.length > Math.max(0, N.length - 1)) f.push('too many lines'); if ([...pays].some(x => gets.has(x))) f.push('somebody pays and receives');
  want(open ? Math.abs(money(s.open)) : s.open, open ? Math.abs(open) : '', 'open to the company'); if (open > 0 && !/still open/.test(s.open) || open < 0 && !/too much/.test(s.open)) f.push('words for the open amount: ' + s.open);
  for (const l of s.openLines) bal[N.indexOf(l.a)] += (open > 0 ? 1 : -1) * money(l.x); if (bal.some(Boolean)) f.push('somebody is not settled: ' + bal);
  const even = nearest(fr(BigInt(w.total), BigInt(w.n))), max = Math.max(...w.share), who = N.findIndex(n => s.reason.startsWith(n + ' ') || s.reason.startsWith(n + '’'));
  if (w.n > 1 && /more than an even split/.test(s.reason)) { if (w.share[who] < max - 1) f.push('the reason is about ' + N[who] + ', who does not pay the most'); want(money(s.reason), w.share[who] - even, 'more than an even split'); want(money(/\((.*?) each/.exec(s.reason)[1]), even, 'even split'); }
  const rate = (x, d) => d ? nearest(fr(x, BigInt(d))) : 0, F = BigInt(w.fixed), U = BigInt(w.total - w.fixed); if (w.H) { const home = nearest(plus(fr(F, BigInt(w.L)), fr(U, BigInt(w.H)))); if (home) want(money(s.prices[0]), home, 'price of a day at home'); if (rate(F, w.L)) want(money(s.prices[1]), rate(F, w.L), 'price of a day away'); }
  for (const [i, x] of w.share.entries()) if (!s.msg.includes(`${N[i]} ${usd(x)}: `)) f.push('message without the share of ' + N[i]); for (const l of [...s.lines, ...s.openLines]) if (!s.msg.includes(usd(money(l.x)))) f.push('message without ' + l.t); if (/NaN|undefined|null|Infinity/.test(JSON.stringify(s))) f.push('a word from the machine');
  if (!s.take) { f.push('no answer: ' + s.top + ' ' + s.needs); return f; }
  if (sheets) for (const i of N.keys()) {   // everybody's own sum
    const r = await p.evaluate(k => { const c = document.querySelectorAll('#whychips .chip')[k]; if (c.getClientRects().length) c.click(); const D = document.querySelector('#sheet details'); return { rows: [...document.querySelectorAll('#sheet dl > div')].map(d => [d.querySelector('dt').firstChild.textContent, d.querySelector('dd').textContent, (d.querySelector('small') || {}).textContent]), text: document.querySelector('#sheet').textContent, plain: [...document.querySelectorAll('#sheet > p, #sheet dl')].map(x => x.textContent).join(' ') }; }, i);
    if (!w.lived[i]) { if (!/nothing to pay/.test(r.text)) f.push('no word for ' + N[i]); continue; }
    const v = r.rows.map(x => money(x[1])), last = v.pop(); want(last, w.share[i], 'own sum, ' + N[i]); want(v.reduce((a, b) => a + b, 0), last, 'rows of the own sum added up, ' + N[i]); if (/\d\.\d{3}/.test(r.plain)) f.push('more than whole cents in the sum of ' + N[i]);
    if (w.fixed) want(v[0], nearest(w.fx[i]), 'fixed part, ' + N[i]); if (w.total > w.fixed) want(v[w.fixed ? 1 : 0], nearest(w.us[i]), 'the rest, ' + N[i]);
    const four = /about \$([\d,]+)\.(\d{4})\D/.exec(r.text); if (w.exact[i][1] !== 1n) want(four && four[1].replace(/,/g, '') + four[2], String(floor(fr(w.exact[i][0] * 100n, w.exact[i][1]))).padStart(5, '0'), 'exact share, ' + N[i]); else if (four) f.push('explains a rounding that is none');
  }
  return f;
}
const match = async (p, t, b, ps, o) => { const f = await compare(p, b, ps, o); ok(!f.length, t, f.join('; ')); };
const P = (name, x) => ({ name, from: '', to: '', away: '', paid: '', ...x });

/* ---- 1: from the example to an own bill, three steps ---- */
async function own() {
  const p = await open(), EX = { total: '412.37', fixed: '98.20', from: '2026-08-01', to: '2026-10-31' }, exP = [P('Priya', { paid: '412.37' }), P('Tom'), P('Mei', { from: '2026-09-07' }), P('Jack', { away: 14 })];
  await match(p, 'example: every shown number', EX, exP); const ex = await see(p);
  ok(/^Tom pays \$15\.38 more than an even split \(\$103\.09 each\)/.test(ex.reason) && /Mei for 37 days before moving in/.test(ex.reason) && /Jack/.test(ex.reason), 'example: one sentence tells Tom why', ex.reason);
  ok(/Example/.test(await p.textContent('#mark')) && ex.msg.startsWith('EXAMPLE') && /supply charge \(the part that is the same however much is used\)/.test(ex.rule), 'example is marked, on the page and in the message; the supply charge has its meaning beside it');
  const fold = await p.evaluate(() => Object.fromEntries(['clear', 'reason', 'send', 'copy'].map(i => [i, Math.round(document.getElementById(i).getBoundingClientRect().bottom)]))); ok(Object.values(fold).every(y => y > 0 && y <= 740), 'first phone screen holds own bill, reason, Send and Copy', fold);
  const tall = await p.evaluate(() => document.documentElement.scrollHeight / 740); ok(tall <= 4.1, `the whole page is ${tall.toFixed(1)} phone screens`);

  await p.click('#clear'); const vis = () => p.evaluate(() => ['paper', 'housewrap', 'payers', 'answer', 'why', 'fine'].filter(i => document.getElementById(i).getClientRects().length).join()); const room = () => p.evaluate(() => document.querySelector('#next').getBoundingClientRect().bottom + scrollY);
  ok(await vis() === 'paper' && await p.inputValue('#total') === '' && await room() <= 740, 'own bill: step 1 is the empty bill alone, on one screen', await vis());
  await p.click('#next'); ok(await p.locator('#totalerr').isVisible() && await p.locator('#dateerr').isVisible() && await vis() === 'paper', 'an empty bill does not go on and says what is missing');
  await p.fill('#total', '100'); await p.fill('#fixed', '120'); ok(/more than the total/.test(await p.textContent('#fixederr')), 'a supply charge above the total is refused, with a reason'); await p.click('#next'); ok(await vis() === 'paper', 'and the page does not go on with it');
  await p.fill('#total', '$1,236.55'); await p.fill('#fixed', '181,40'); await p.click('#from'); await choose(p, '2026-09-14'); await p.click('#to'); await choose(p, '2026-12-10');
  ok(await p.textContent('#from') === 'Mon 14 Sep 2026' && await p.textContent('#to') === 'Thu 10 Dec 2026', 'dates read like Mon 14 Sep 2026'); await p.click('#next'); ok(await vis() === 'housewrap', 'step 2 is the people alone', await vis());
  await p.fill('#newname', 'Ana, Ben; Chloe and Dev'); await p.click('#add button'); await p.fill('#newname', 'Eli'); await p.click('#next');
  ok(await vis() === 'payers' && await p.locator('#paychips .chip').count() === 7, 'five names, several at once, the last one without Add; step 3 is who paid', await vis());
  await p.click('#back'); await stay(p, 'Chloe', { from: '2026-10-05' }); await stay(p, 'Dev', { away: 9 }); await stay(p, 'Eli', { to: '2026-11-20', away: 3 }); await p.click('#next'); await p.click('#paychips .chip:has-text("Ben")'); await p.click('#next');
  const B = { total: '1236.55', fixed: '181.40', from: '2026-09-14', to: '2026-12-10' }, H = [P('Ana'), P('Ben', { paid: '1236.55' }), P('Chloe', { from: '2026-10-05' }), P('Dev', { away: 9 }), P('Eli', { to: '2026-11-20', away: 3 })];
  await match(p, 'own bill: moved in, moved out, away, one payer', B, H); ok(!/example/i.test(await p.textContent('#mark') + (await see(p)).msg), 'own bill is not called an example'); ok(await vis() === 'paper,housewrap,payers,answer,why,fine', 'after step 3 the whole page is there', await vis());

  const pays = async (o, t) => { if (await p.getAttribute('[data-c=split]', 'aria-pressed') !== 'true') await p.click('[data-c=split]'); for (const i of H.keys()) await p.locator('.payrow input').nth(i).fill(o[i] || ''); const ps = H.map((x, i) => ({ ...x, paid: o[i] || '' })); await match(p, t, B, ps); return ps; };
  await pays({ 0: '700', 3: '536.55' }, 'two payers'); await pays({ 0: '500.10', 1: '200' }, 'too little paid: the open amount stands there'); const much = await pays({ 1: '1236.55', 2: '80' }, 'too much paid: it says so and who gets it back');
  await p.locator('.payrow input').nth(2).fill('8o'); ok(/Check what Chloe has paid/.test((await see(p)).needs.join()), 'an amount that is no number is asked for again'); await p.locator('.payrow input').nth(2).fill('80');
  await p.waitForTimeout(400); await p.reload(); await match(p, 'after a reload everything is still there', B, much);
  await p.click('[data-c=none]'); await match(p, 'nobody has paid yet: everybody pays the company', B, H.map(x => ({ ...x, paid: '' }))); await p.click('#undo'); await match(p, 'undo brings the payments back', B, much);

  await floorOf(p, 'Dev').locator('.l2 .link').last().click(); await floorOf(p, 'Dev').locator('.danger').click(); await match(p, 'Dev taken out: counted again without', B, much.filter(x => x.name !== 'Dev')); await p.click('#toastundo'); await match(p, 'undo in the notice brings Dev back', B, much);
  await stay(p, 'Eli', { away: 99 }); ok(/Check Eli’s days away/.test((await see(p)).needs.join()), 'more days away than days here is asked for again'); await p.click('#undo'); await match(p, 'undo takes one typed field back in one go', B, much);
  const before = await see(p); await p.click('#billbtn'); await p.click('#kinds [data-c=water]'); const after = await see(p), nums = s => (s.body + s.floors.map(f => f.amt) + s.prices).replace(/[^\d.,$]/g, '');
  ok(nums(before) === nums(after) && !/power|supply/i.test(after.body + after.rule + after.msg) && /water company/.test(after.body), 'water instead of power changes the words and no number'); await p.click('#kinds [data-c=power]'); await p.click('#billdone');
  await floorOf(p, 'Chloe').locator('.l2 .link').first().click(); ok(/^Moved in Mon 5 Oct 2026/.test(await p.textContent('#sheet')) && /Chloe’s share/.test(await p.textContent('#sheet')), '“Why?” on a floor opens that person’s own sum', await p.textContent('#sheet'));
  await p.click('#clear'); ok(await vis() === 'paper' && await p.inputValue('#total') === '' && await p.locator('.floor').count() === 0, 'clear empties everything in one step'); await p.click('#undo'); await match(p, 'and undo brings all of it back', B, much);
  await p.click('#example'); await match(p, 'the example can be opened again', EX, exP); await p.context().close();
}

/* ---- 2: rare bills, typed at a desk with the keyboard ---- */
async function rare() {
  const p = await open({ w: 1280, h: 800, phone: false }); await p.click('#clear'); await p.keyboard.type('99.99'); ok(await p.inputValue('#total') === '99.99', 'at a desk the cursor stands in the total');
  await p.click('#from'); await choose(p, '2026-11-02'); await p.focus('#to'); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Enter'); ok(await p.textContent('#to') === 'Sat 30 Jan 2027', 'a date by the keys: three months, two days back', await p.textContent('#to'));
  await p.click('#next'); await p.keyboard.type('Ana, Ben, Cam'); await p.keyboard.press('Enter'); await p.click('#next'); await p.click('#paychips .chip'); await p.click('#next');
  const B = { total: '99.99', fixed: '', from: '2026-11-02', to: '2027-01-30' }, T = [P('Ana', { paid: '99.99' }), P('Ben'), P('Cam')]; await match(p, 'no supply charge, everybody the same', B, T); ok(/Everybody pays the same/.test((await see(p)).reason), 'and the reason says so', (await see(p)).reason);
  await p.click('#billbtn'); await p.fill('#total', '100'); await match(p, 'one cent left over goes to the first in the list', { ...B, total: '100' }, [P('Ana', { paid: '100' }), P('Ben'), P('Cam')]); await p.fill('#fixed', '100'); await match(p, 'only a supply charge', { ...B, total: '100', fixed: '100' }, [P('Ana', { paid: '100' }), P('Ben'), P('Cam')]);
  await p.fill('#fixed', '100.01'); const s = await see(p); ok(!s.take && /Check the supply charge/.test(s.needs.join()), 'a supply charge above the total gives no answer and says where to look', s.needs); await p.fill('#fixed', '30');
  for (const n of ['Ana', 'Ben', 'Cam']) await stay(p, n, { away: 90 }); const all = [P('Ana', { paid: '100', away: 90 }), P('Ben', { away: 90 }), P('Cam', { away: 90 })]; await match(p, 'everybody away the whole time: by days living here', { ...B, total: '100', fixed: '30' }, all); ok(/Nobody was home/.test((await see(p)).rule), 'and the rule says so');
  await p.click('#billdone'); await p.keyboard.press('Control+z'); ok((await see(p)).floors[2].meta === 'Home all 90 days', 'Ctrl+Z takes the last step back', (await see(p)).floors[2].meta); await p.context().close();
}
const save = (bill, people, x) => JSON.stringify({ example: false, step: 0, split: true, kind: 'power', ...bill, people: people.map(p => ({ ...p, away: String(p.away || ''), all: false })), ...x });
async function nobody() {
  const B = { total: '80.00', fixed: '20', from: '2026-08-01', to: '2026-10-31' }, ps = [P('Ana', { from: '2026-11-05' }), P('Ben', { to: '2026-07-20', paid: '80' })], p = await open({ saved: save(B, ps) }), s = await see(p);
  ok(!s.take && s.top === 'No result' && /Nobody in the list lived here on any day/.test(s.body) && await p.locator('#why').isHidden(), 'nobody lived there: no result, and the page says why', s.body); await p.context().close();
}
/* ---- 3: many bills, each opened from the saved state, all shown numbers compared ---- */
async function many() {
  let seed = 11; const R = n => (seed = (seed * 48271) % 2147483647) % n, day = (s, n) => { const d = new Date(s + 'T00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, p = await open(), faults = []; const c = x => (x / 100).toFixed(2); let count = 0;
  for (let q = 0; q < 40; q++) {
    const from = day('2026-01-01', R(700)), len = 14 + R(90), to = day(from, len - 1), total = 1000 + R(120000), fixed = R(4) ? R(total) : 0, names = ['Ana', 'Ben', 'Cam', 'Dee', 'Eli', 'Fay', 'Gus'].slice(0, 2 + R(6)), B = { from, to, total: c(total), fixed: fixed ? c(fixed) : '' };
    const ps = names.map(n => { const a = R(3) ? 0 : R(len), z = R(4) ? len - 1 : a + R(len - a), lived = z - a + 1; return P(n, { from: a ? day(from, a) : '', to: z < len - 1 ? day(from, z) : '', away: R(3) ? '' : R(Math.min(lived, 25) + 1) }); });
    let rest = R(5) ? total : R(total + 5000); for (let i = 0; i < 1 + R(3); i++) { const x = i ? R(rest + 1) : rest, k = R(ps.length); if (!ps[k].paid) { ps[k].paid = c(x); if (i) break; rest -= x; if (R(2)) break; } }
    await put(p, save(B, ps)); const f = await compare(p, B, ps); count++; if (f.length) faults.push(`bill ${q}: ${f.slice(0, 2).join('; ')}`);
  }
  ok(!faults.length, `${count} more bills with 2 to 7 people: lines, shares, open amount, reason, prices, message and everybody’s own sum`, faults.slice(0, 3).join(' | ')); await p.context().close();
}
/* ---- 4: a saved state that is broken ---- */
async function broken() {
  const good1 = JSON.parse(save({ total: '50', fixed: '', from: '2026-08-01', to: '2026-08-31' }, [P('Ana')])), odd = ['', 'null', '{', '[]', '7', '"x"', '{"people":[null],"kind":"power"}', '{"people":{},"kind":"power"}', '{"people":[],"kind":"constructor"}', JSON.stringify({ ...good1, people: [7, 'a', {}] }), JSON.stringify({ ...good1, total: { a: 1 }, from: 5, to: '2026-99-99', step: 'x' }), JSON.stringify({ ...good1, people: [{ name: 'A', from: '2026-13-01', away: '-3', paid: 'abc', all: 'yes' }] }), JSON.stringify({ ...good1, step: 9, total: '1e9' }), JSON.stringify({ ...good1, people: Array(500).fill({ name: 'Zed' }) })], blank = [], n0 = noise.length;
  const p = await open(); for (const v of odd) { await put(p, v); const s = await p.evaluate(() => ({ h: document.querySelector('h1').getClientRects().length, t: document.querySelector('#paper').innerText.length + document.querySelector('#housewrap').innerText.length, b: document.querySelector('#clear').getClientRects().length })); if (!s.h || s.t < 60 || !s.b) blank.push(v.slice(0, 60)); }
  ok(!blank.length && noise.length === n0, `${odd.length} broken saved states: the page always opens`, blank.concat(noise.slice(n0))); await p.context().close();
  const c = await browser.newContext(), q = await c.newPage(); q.on('pageerror', e => noise.push('error: ' + e.message)); await q.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('no'); } }); }); await q.goto(URL_); await q.click('#clear'); await q.fill('#total', '12'); ok(/does not let the page keep/.test(await q.textContent('#kept')) && await q.inputValue('#total') === '12', 'a browser that keeps nothing: the page works and says so'); await c.close();
}
/* ---- 5: the message goes out ---- */
async function message() {
  const text = p => p.textContent('#msg'), said = p => p.textContent('#toasttext'), clip = p => p.evaluate(() => navigator.clipboard.readText());
  let p = await open({ share: 'ok' }); await p.click('#send'); let sent = await p.evaluate(() => window.__sent); ok(sent.length === 1 && sent[0].text === await text(p) && /Tom pays Priya \$118\.47/.test(sent[0].text) && /not a legal rule/.test(sent[0].text), 'Send gives the whole message to the phone’s share menu', sent);
  await p.click('#copy'); await p.waitForTimeout(150); ok(await clip(p) === await text(p) && /Copied/.test(await said(p)), 'Copy puts the whole message on the clipboard and says so'); const box = await p.evaluate(() => ['send', 'copy'].map(i => document.getElementById(i).getBoundingClientRect().toJSON())); ok(box.every(b => b.height >= 44 && b.left >= 0 && b.right <= 360) && box[0].top === box[1].top, 'Send and Copy stand side by side, big enough'); await p.click('#readbtn'); ok(await p.locator('#msg').isVisible(), 'the message can be read first'); await p.context().close();
  p = await open({ share: 'NotAllowedError' }); await p.click('#send'); await p.waitForTimeout(200); ok(/blocked here.*Copied/.test(await said(p)) && await clip(p) === await text(p), 'where sharing is forbidden the message is copied instead', await said(p)); await p.context().close();
  p = await open({ share: 'AbortError' }); await p.click('#send'); await p.waitForTimeout(150); ok(await p.locator('#toast').isHidden(), 'closing the share menu changes nothing'); await p.context().close();
  p = await open(); const go = [], cdp = await p.context().newCDPSession(p); await cdp.send('Page.enable'); for (const e of ['Page.frameRequestedNavigation', 'Page.frameScheduledNavigation']) cdp.on(e, x => go.push(x.url)); const whole = await text(p); await p.click('#send'); await p.waitForTimeout(500); ok(go.some(u => u.startsWith('sms:') && decodeURIComponent(u.split('body=')[1] || '') === whole), 'a phone without a share menu: the messages app is asked, with the text', go); await p.context().close();
  p = await open({ w: 1280, h: 800, phone: false }); ok(await p.locator('#send').isHidden() && /group chat/.test(await p.textContent('#copy')), 'at a desk without a share menu there is Copy alone'); await p.context().close();
}
/* ---- 6: every size, light and dark ---- */
async function sizes() {
  const wide = [], small = []; for (const [w, h] of [[320, 640], [360, 740], [390, 844], [844, 390], [1280, 800]]) {
    const p = await open({ w, h, phone: w < 900, dark: w === 390, motion: 'no-preference', saved: save({ total: '1204.10', fixed: '98', from: '2026-08-01', to: '2026-10-31' }, [P('Maximiliana-Alexandrina Featherstone', { paid: '800' }), P('Bo', { from: '2026-08-20', to: '2026-10-02', away: 3 }), P('Wolfeschlegelsteinhausenbergerdorffwelch', { paid: '100' })]) });
    const look = async t => { const r = await p.evaluate(() => ({ s: document.documentElement.scrollWidth, tiny: [...document.querySelectorAll('button,input,summary')].filter(e => e.getClientRects().length && !e.closest('dialog') && e.getBoundingClientRect().height < 43.5).map(e => e.textContent || e.id), type: [...document.querySelectorAll('.page *')].filter(e => e.getClientRects().length && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.textContent) })); if (r.s > w) wide.push(`${w} ${t}: ${r.s}`); if (r.tiny.length || r.type.length) small.push(`${w} ${t}: ${r.tiny.concat(r.type).slice(0, 3)}`); };
    await look('answer'); await p.locator('.floor .l2 .link').last().click(); await p.click('#billbtn'); await look('open'); await p.click('#clear'); await look('step 1'); await p.click('#steps li:nth-child(2) button'); await look('step 2'); await p.click('#steps li:nth-child(3) button'); await look('step 3'); await p.context().close();
  }
  ok(!wide.length, 'nothing goes sideways from 320 to 1280 px, also with very long names', wide); ok(!small.length, 'every button is 44 px high, no letters under 13 px', small);
}
const run = (f, n) => f().catch(e => ok(false, n + ' stopped', e.message.split('\n').slice(0, 4).join(' ')));
await Promise.all([run(own, 'own bill'), run(async () => { await rare(); await nobody(); }, 'rare bills'), run(many, 'many bills'), run(async () => { await broken(); await message(); await sizes(); }, 'the rest')]);
{ /* two amounts in one box are no amount; half a cent goes up in the price of a day too */
  const p = await open(), two = [P('Ana', { all: true }), P('Ben')], at = total => save({ total, fixed: '', from: '2026-08-01', to: '2026-08-02' }, two);
  for (const t of ['$12 $34', '12 34', '1 2', '100 200', '$$5']) { await put(p, at(t)); const r = await see(p); ok(!r.lines.length && /Check the total/.test(r.needs.join()), `"${t}" is asked for again`, [r.top, r.needs, r.lines]); }
  for (const t of ['$1,234.50', ' $ 1234.50 ', '1234.50$', '$1\u00a0234.50', '1\u202f234.50']) { await put(p, at(t)); const r = await see(p); ok(money(r.sum.split('=')[1]) === 123450, `"${t}" is $1,234.50`, r.sum); }
  await put(p, at('4.02')); { const r = await see(p); ok(money(r.prices[0]) === 101, '$4.02 over four days is $1.01 a day, as half a cent goes up', r.prices); } await p.context().close();
}
ok(!noise.length, 'no error in the page, and nothing asked from the network', noise.slice(0, 4)); await browser.close();
console.log(`${good} right, ${bad} wrong`); process.exit(bad ? 1 : 0);
