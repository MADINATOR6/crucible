// node projects/visa-hours/test.mjs [folder for pictures]
// Works the page like a student on a phone and compares every number it SHOWS with a slow count of its own, minute by minute.
// One line per check, exit code 1 on a fault. Own browser, fixed clock (Wed 3 Mar 2027, Sydney), nothing leaves this machine.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const need = createRequire(import.meta.url), dir = process.env.CRUCIBLE_PLAYWRIGHT_DIR || path.join(os.homedir(), 'mcp-stack', 'node_modules', 'playwright');
const { chromium } = fs.existsSync(dir) ? need(dir) : createRequire('/')('playwright');
const exe = process.env.CRUCIBLE_CHROME_EXE || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const page = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html'), shots = process.argv[2];
const server = http.createServer((q, r) => { r.writeHead(q.url === '/' ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); r.end(q.url === '/' ? fs.readFileSync(page) : ''); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`;
let bad = 0, n = 0;
const ok = (name, good, seen = '') => { n++; if (!good) bad++; console.log(`${good ? 'ok   ' : 'WRONG'} ${name}${good ? '' : '  <- ' + (typeof seen === 'string' ? seen : JSON.stringify(seen))}`); };

/* ---- the slow count: walks through every minute, shares no code with the page ---- */
const DAY = 864e5, WEEK = 7 * DAY, p2 = x => String(x).padStart(2, '0');
const U = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +(s.slice(11, 13) || 0), +(s.slice(14, 16) || 0));
const iso = u => new Date(u).toISOString().slice(0, 10), stamp = u => new Date(u).toISOString().slice(0, 16);
const monday = u => { const d = new Date(u); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ((d.getUTCDay() + 6) % 7) * DAY; };
const FALL = ['2026-04-05', '2027-04-04', '2028-04-02'];
function slow(shifts, breaks) {
  const min = new Map(), seen = [], off = new Set(breaks);
  for (const s of shifts) {
    const by = new Map();
    for (let t = U(s.start); t < U(s.end); t += 6e4) by.set(monday(t), (by.get(monday(t)) || 0) + 1);
    seen.push(...by.keys()); if (s.placement) continue;
    /* the night daylight saving ends in Sydney: 2:00 to 3:00 comes twice. Over Sunday midnight the unpaid break could lie in either week, so it is not taken off */
    const first = monday(U(s.start)), back = U(FALL.find(d => s.start < d + 'T03:00' && s.end >= d + 'T02:00') || '1970-01-01') > 0;
    if (back) by.set(first, by.get(first) + 60);
    for (const [m, c] of by) min.set(m, (min.get(m) || 0) + Math.max(0, c - (by.size === 1 ? s.unpaid || 0 : 0)));
  }
  const h = m => min.get(m) || 0, lim = m => !(off.has(iso(m)) && off.has(iso(m + WEEK))), sum = m => h(m) + h(m + WEEK), over = m => lim(m) && sum(m) > 2880;
  const can = m => { const c = []; if (lim(m - WEEK)) c.push(2880 - sum(m - WEEK)); if (lim(m)) c.push(2880 - sum(m)); return c.length ? Math.max(0, Math.min(...c)) : null; };
  const rows = []; if (seen.length) for (let m = Math.min(...seen); m <= Math.max(...seen); m += WEEK) rows.push({ monday: iso(m), hours: h(m) / 60, withNext: sum(m) / 60, canTake: can(m) === null ? null : can(m) / 60 });
  return { h, lim, sum, over, can, rows };
}
const same = (got, want) => Array.isArray(got) && got.length === want.length && got.every((g, i) => g.monday === want[i].monday && ['hours', 'withNext', 'canTake'].every(k => want[i][k] === null ? g[k] === null : Math.abs(g[k] - want[i][k]) < .011));

const T = (day, a, b, unpaid = 0, placement = false) => { let e = U(day + 'T' + b); if (e <= U(day + 'T' + a)) e += DAY; return { start: `${day}T${a}`, end: stamp(e), unpaid, placement }; };
const roster = (mon, hours) => { const r = []; for (let d = U(mon); hours > 0; d += DAY) { const x = Math.min(10, hours); r.push(T(iso(d), '08:00', `${p2(8 + Math.floor(x))}:${p2(Math.round(x % 1 * 60))}`)); hours -= x; } return r; };

const browser = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {});
async function open(opts = {}, where = url) {
  const c = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-AU', timezoneId: 'Australia/Sydney', reducedMotion: 'reduce', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], ...opts });
  const p = await c.newPage(); p.setDefaultTimeout(90000); p.trouble = [];
  p.on('pageerror', e => p.trouble.push(e.message)); p.on('request', r => { if (!/^(file|data|blob|sms):/.test(r.url()) && r.url() !== url) p.trouble.push('asked the network for ' + r.url()); });
  await p.clock.setFixedTime(new Date('2027-03-03T10:00:00+11:00')); await p.goto(where); return p;
}
let p;
const shot = async (name, full) => { if (shots) await p.screenshot({ path: path.join(shots, name + '.png'), fullPage: !!full }); };
const txt = async sel => (await p.locator(sel).first().innerText()).replace(/\u00a0/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
const memory = () => p.evaluate(() => JSON.parse(localStorage.getItem('visa-hours-1')));
const offer = async (day, a, b, unpaid = 0, place = false) => { await p.fill('#fDate', day); await p.fill('#fStart', a); await p.fill('#fEnd', b); await p.fill('#fBreak', String(unpaid)); await p.setChecked('#fPlace', place); };
const cell = d => `[data-cell="${U(d) / DAY - 4}"]`;
const finish = async () => { for (const b of await p.$$('[data-sun][aria-pressed=false]:not([disabled])')) await b.click(); await press('done'); };      // no night shift ran into the first of the weeks
const press = act => p.click(`[data-act=${act}]`);
const quiet = []; for (let m = U('2026-09-28'); m < U('2028-04-01'); m += WEEK) quiet.push(iso(m));      // rosters below are whole: every other week has "no shifts"
const file = (shifts, breaks = [], none = quiet) => ({ name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'visa-hours', version: 1, shifts, breaks, none })) });
const inStep = (mon, sel) => `[data-step="${mon}"] ${sel}`, tapDay = d => p.click(`[data-tap="${U(d) / DAY - 4}"]`), tick = (mon, what) => p.click(inStep(mon, `[data-${what}]`));
const times = async (a, b, unpaid = 0) => { await p.fill('#bStart', a); await p.fill('#bEnd', b); await p.fill('#bBreak', String(unpaid)); };
const start = async (shifts, breaks, none) => { if (await p.isVisible('[data-act=skip]')) await press('skip'); await p.evaluate(() => { toastT.textContent = ''; }); await p.setInputFiles('#file', file(shifts, breaks, none)); await p.waitForFunction(() => /Brought back/.test(toastT.textContent)); };

/* every number on the page against the slow count: week cards, days, fortnight bars, sums, free hours, the shorter shift, the message */
const mins = t => { let m; t = t.replace(/\u00a0/g, ' '); if ((m = /^(\d+):(\d\d)$/.exec(t))) return +m[1] * 60 + +m[2]; if ((m = /^(?:(\d+(?:\.\d+)?) h)?(?: ?(\d+) min)?$/.exec(t)) && t) return Math.round((+m[1] || 0) * 60) + (+m[2] || 0); return Math.round(+t * 60); };
async function agree(name) {
  const mem = await memory(), wrong = [], say = (c, w) => { if (!c) wrong.push(w); };
  const see = await p.evaluate(() => {
    const t = e => e ? e.innerText.replace(/\u00a0/g, ' ').replace(/\s*\n\s*/g, ' ').trim() : '';
    const vis = id => { const e = document.getElementById(id); return e && !e.hidden ? t(e) : ''; };
    return {
      day: +document.querySelector('#days [aria-pressed=true]').dataset.day, start: fStart.value, end: fEnd.value, unpaid: +fBreak.value || 0, place: fPlace.checked, editing: vis('editing'),
      verdict: vis('verdict'), side: vis('side'), fit: t(document.querySelector('.fit')), msg: vis('reply') && vis('msg'), body: vis('body'),
      sums: [...document.querySelectorAll('[data-sum]')].map(e => ({ m: e.dataset.sum, terms: [...e.querySelector('.eq').childNodes].map(x => x.textContent.replace('this shift ', '').trim()).join(' '), lime: [...e.querySelectorAll('mark')].map(x => x.lastChild.textContent), res: t(document.querySelector(`[data-res="${e.dataset.sum}"]`)) })),
      asks: [...document.querySelectorAll('#ask:not([hidden]) [data-step]')].map(e => e.dataset.step), weeks: weeksBox.hidden ? [] : [...document.querySelectorAll('[data-week]')].map(e => ({ m: e.dataset.week, h: t(e.querySelector('.h b')), text: t(e.querySelector('.h')), brk: e.querySelector('[data-brk]').getAttribute('aria-checked') === 'true', cells: [...e.querySelectorAll('.cells button:not(.plc) b')].map(t).filter(Boolean) })),
      plates: weeksBox.hidden ? [] : [...document.querySelectorAll('[data-fortnight]')].map(e => ({ m: e.dataset.fortnight, h: t(e.querySelector('b')), text: t(e), red: e.classList.contains('over') }))
    };
  });
  const day = iso((see.day + 4) * DAY), has = see.start && see.end && see.start !== see.end, o = has ? T(day, see.start, see.end, see.unpaid, see.place) : null, counted = o && !o.placement;
  const base = mem.shifts.filter((s, i) => i !== mem.draft.editAt || !o), before = slow(base, mem.breaks), after = slow(o ? [...base, o] : base, mem.breaks), now = U('2027-03-01');
  const told = m => !mem.part.includes(iso(m)) && (mem.none.includes(iso(m)) || mem.shifts.some(s => monday(U(s.start)) === m)), night = m => told(m - WEEK) || mem.sun.includes(iso(m)) || mem.shifts.some(s => s.start.slice(0, 10) === iso(m - DAY) && s.end > iso(m) + 'T00:00');
  const open = ms => { const w = ms.filter(m => after.lim(m)).flatMap(m => [m, m + WEEK]); return w.filter(m => !told(m) || !w.includes(m - WEEK) && !night(m)); };   // weeks nobody has told the page about
  const js = await p.evaluate(([s, b]) => countWeeks(s, b), [o ? [...base, o] : base, mem.breaks]); say(same(js, after.rows), 'countWeeks differs from the slow count');
  for (const w of see.weeks) {
    const m = U(w.m), free = /([\d.]+ h(?: \d+ min)?|\d+ min) free/.exec(w.text), can = after.can(m), over = after.over(m) || after.over(m - WEEK), changed = can !== before.can(m) || after.h(m) !== before.h(m) || over !== (before.over(m) || before.over(m - WEEK));
    say(/^Not filled/.test(w.h) ? !told(m) && !after.h(m) : mins(w.h) === after.h(m), `week ${w.m} shows ${w.h}`); say(Math.abs(w.cells.reduce((s, c) => s + mins(c), 0) - after.h(m)) < 1, `days of ${w.m} add up to ${w.cells}`); say(w.brk === mem.breaks.includes(w.m), `break switch of ${w.m}`);
    if (m < now) say(!free, `past week ${w.m} offers hours`);
    else if (over) say(new RegExp(after.over(m) && after.over(m - WEEK) ? 'both its fortnights are over 48 h' : 'its fortnight is over 48 h').test(w.text) && !free, `${w.m}: ${w.text}`);
    else if (open([m - WEEK, m]).length) say(/not filled in yet/i.test(w.text) && !free && !/no limit|full/.test(w.text), `${w.m} is not known: ${w.text}`);
    else if (can === null) say(/no limit/.test(w.text), `${w.m}: ${w.text}`);
    else say(can === 0 ? /full/.test(w.text) : free && mins(free[1]) === can, `${w.m}: ${w.text}, slow count ${can} min`);
    if (free) say(!counted ? !/offer|change/.test(w.text) : changed ? /with (offer|change)/.test(w.text) : /with or without/.test(w.text), `${w.m} does not say what is in it: ${w.text}`);
  }
  for (const f of see.plates) {
    const m = U(f.m), t = after.sum(m); say(mins(f.h) === t, `fortnight ${f.m} shows ${f.h}`); say(f.red === after.over(m), `fortnight ${f.m} red ${f.red}`);
    if (!after.lim(m)) say(/no limit/.test(f.text), f.text); else if (!after.over(m) && open([m]).length) say(/so far/.test(f.text) && !/of 48/.test(f.text), f.text); else say(/of 48 h/.test(f.text), f.text);
    if (after.over(m)) say(mins(/: (.+) over/.exec(f.text)?.[1] || '') === t - 2880, f.text);
    say(!/free/.test(f.text), 'a bar speaks of free hours: ' + f.text);
  }
  if (mem.setup || see.asks.length || open([monday(U(day)) - WEEK, monday(U(day))]).length) {                                  // the steps stand in place of the answer
    say(/^(First, the shifts you already have|Change this shift)/.test(see.verdict) && !see.sums.length && !see.msg && !see.side && !see.fit && !/ free|still take/.test(see.verdict + see.body), `an answer before the weeks are known: ${see.verdict} ${see.side} ${see.msg}`);
    ok(`${name}: ${see.asks.length} weeks to fill in and no answer yet`, !wrong.length, wrong.slice(0, 4)); return see;
  }
  const wk = monday(U(day)), pairs = see.sums.map(s => U(s.m)), red = pairs.filter(m => after.over(m));
  say(pairs[0] === wk - WEEK && pairs[1] === wk && pairs.length === (o && monday(U(o.end) - 1) > wk ? 3 : 2), 'sums for ' + see.sums.map(s => s.m));
  for (const s of see.sums) {
    const m = U(s.m), [l, r] = s.terms.split(' = '), t = l.split(' + ').reduce((x, y) => x + mins(y.trim()), 0);
    say(Math.abs(t - after.sum(m)) < 1 && mins(r) === after.sum(m), `sum ${s.terms}`); say(Math.abs(s.lime.reduce((x, y) => x + mins(y), 0) - (after.sum(m) - before.sum(m))) < 1, `offered part ${s.lime}`);
    const left = 2880 - after.sum(m); say(!after.lim(m) ? s.res === 'no limit' : left < 0 ? mins(s.res.replace(' over', '')) === -left : left === 0 ? /exactly full/.test(s.res) : mins(s.res.replace(' under', '')) === left, `${s.m}: ${s.res}`);
  }
  if (o) {
    const at = red.length && red.every(m => m > wk) ? wk + WEEK : wk, no = red.length && !o.placement, want = (no ? before : after).can(at), num = /^(.+?) (?:still )?free/.exec(see.side);
    say(new RegExp(no ? '^(No|Over)' : '^(Yes|Fits)').test(see.verdict), `verdict ${see.verdict}`);
    say(want === null ? /No limit/.test(see.side) : num && mins(num[1]) === want, `beside the verdict: ${see.side}, slow count ${want} min`);
    say(want === null || (o.placement ? /placement not counted/ : no ? /without this shift/ : /with this shift/).test(see.side), `does not say what is in it: ${see.side}`);
    if (see.fit) {
      const k = /by (\d+):(\d\d) ([ap]m)/.exec(see.fit), hm = `${p2(+k[1] % 12 + (k[3] === 'pm' ? 12 : 0))}:${k[2]}`, less = T(day, see.start, hm, see.unpaid), more = { ...less, end: stamp(U(less.end) + 3e5) };
      const fits = s => { const c = slow([...base, s], mem.breaks); return pairs.every(m => !c.over(m)); };
      say(fits(less) && !fits(more), `${see.fit} is not the latest finish`); say(see.msg.includes(`${k[1]}:${k[2]} ${k[3]}`), 'message lacks the shorter shift'); say(U(less.end) < U(o.end), 'not shorter');
    }
  } else if (!red.length) { const c = before.can(wk); say(c === null ? /No limit/.test(see.verdict) : mins(/^(\d+(?:\.\d+)? h(?: \d+ min)?|\d+ min)/.exec(see.verdict)?.[1] || '') === c, `verdict ${see.verdict}, slow count ${c} min`); }
  const promise = /up to (\S+) more hours?/.exec(see.msg || ''); if (promise) say(+promise[1] * 60 === (red.length ? before : after).can(wk), 'message promises ' + promise[1]);
  ok(`${name}: ${see.weeks.length} weeks, ${see.plates.length} fortnights and the answer agree`, !wrong.length, wrong.slice(0, 4));
  return see;
}

try {
/* ---- 1. the counting alone ---- */
p = await open();
{
  const c = {
    '15, 30, 30, 10: the middle fortnight has 60 h': [[...roster('2027-03-01', 15), ...roster('2027-03-08', 30), ...roster('2027-03-15', 30), ...roster('2027-03-22', 10)]],
    'exactly 48 h': [[...roster('2027-03-01', 24), ...roster('2027-03-08', 24)]], 'two break weeks beside term': [[...roster('2027-03-29', 20), ...roster('2027-04-05', 40), ...roster('2027-04-12', 45), ...roster('2027-04-19', 20)], ['2027-04-05', '2027-04-12']],
    'Sunday night, the unpaid break is not taken off': [[T('2027-03-07', '20:00', '06:00', 30)]], 'Sunday night, both parts equal': [[T('2027-03-07', '20:00', '04:00', 30)]], 'Sunday shift until midnight': [[T('2027-03-07', '16:00', '00:00', 30)]],
    'placement': [[T('2027-03-02', '07:00', '15:30', 30, true), T('2027-03-04', '09:00', '17:00', 30)]], 'empty weeks between': [[...roster('2027-03-01', 10), ...roster('2027-03-22', 12)]], 'over new year': [[T('2026-12-31', '20:00', '04:00', 30)]], 'nothing': [[]], 'unsorted, odd minutes': [[T('2027-03-20', '09:00', '12:20'), T('2027-03-01', '09:00', '12:40')]]
  };
  for (const [name, [s, b = []]] of Object.entries(c)) { const got = await p.evaluate(([s, b]) => countWeeks(s, b), [s, b]); ok('countWeeks, ' + name, same(got, slow(s, b).rows), got); }
  let seed = 7, miss = 0; const R = k => (seed = seed * 48271 % 2147483647) % k;
  for (let i = 0; i < 80; i++) {
    const s = [], b = []; for (let j = 0, k = 1 + R(14); j < k; j++) { const a = U('2027-03-01') + R(42) * DAY + R(96) * 9e5; s.push({ start: stamp(a), end: stamp(a + (8 + R(40)) * 9e5), unpaid: [0, 30, 45][R(3)], placement: R(6) === 0 }); }
    for (let j = 0; j < 6; j++) if (R(3) === 0) b.push(iso(U('2027-03-01') + j * WEEK));
    if (!same(await p.evaluate(([s, b]) => countWeeks(s, b), [s, b]), slow(s, b).rows)) miss++;
  }
  ok('countWeeks, 80 random rosters', !miss, miss + ' differ');
  const pure = await p.evaluate(() => { const s = [{ start: '2027-03-01T09:00', end: '2027-03-01T17:30', unpaid: 30, placement: false }], b = ['2027-04-05'], x = JSON.stringify([s, b]), m = localStorage.length, r = JSON.stringify(countWeeks(s, b)); return JSON.stringify([s, b]) === x && r === JSON.stringify(countWeeks(s, b)) && localStorage.length === m && r; });
  ok('countWeeks changes nothing it is given', pure === '[{"monday":"2027-03-01","hours":8,"withNext":8,"canTake":40}]', pure);
}

/* ---- 2. the first screen ---- */
{
  const top = await p.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect(); return { rule: document.querySelector('.rule').innerText, bottom: Object.fromEntries(['.rule', '#example', '#verdict', '.sums', '#term', '.fit', '#send', '#copy'].map(s => [s, Math.round(box(s).bottom)])), msg: Math.round(box('#msg').top), wide: document.documentElement.scrollWidth, closed: Math.round(box('details').top + scrollY), week: Math.round(document.querySelectorAll('.wk')[4].getBoundingClientRect().top - document.querySelectorAll('.wk')[0].getBoundingClientRect().top) }; });
  ok('first screen names the rule', /Student visa.*48 hours a fortnight.*any 14 days that start on a Monday/.test(top.rule.replace(/\u00a0/g, ' ').replace(/\n/g, ' ')), top.rule);
  ok('rule, example mark, answer, both sums, uni break switches, shorter shift, Send and Copy lie on 360 x 740', Object.values(top.bottom).every(y => y <= 740) && top.msg < 740, top); ok('no sideways scrolling at 360', top.wide === 360, top.wide);
  ok('four weeks take about one screen, the page three to four before the explanations', top.week <= 740 && top.closed <= 4 * 740, top);
}
ok('opening the page writes nothing', await p.evaluate(() => localStorage.length) === 0); await p.fill('#fEnd', '17:30');
const ex = await agree('example, offer breaks only the fortnight before');
ok('the trap: No, one fortnight looks fine, a shorter shift fits', /^No/.test(ex.verdict) && /Easy to miss/.test(ex.body) && /finish by 1:30 pm/.test(ex.fit) && /I could work 7:00 am–1:30 pm\. That is 6 hours after a 30-minute unpaid break/.test(ex.msg), ex); await shot('s-example');
ok('the No itself says it is an example', /^No ?Example/.test(ex.verdict), ex.verdict); ok('the answer says what it counts as term', /Example counted as term time\. Full uni break week\?/.test(ex.body) && await p.locator('#term [role=switch][aria-checked=false]').count() === 3, ex.body);
ok('a week card blames the fortnight, not the week', /^22 h, its fortnight is over 48 h with offer/.test(ex.weeks.find(x => x.m === '2027-03-01').text), ex.weeks);
await p.click('#term [role=switch] >> nth=0'); await p.click('#term [role=switch] >> nth=1'); { const s = await agree('two weeks switched to uni break beside the answer'); ok('uni break is one tap beside the answer and changes it', /^Yes/.test(s.verdict) && /weeks ticked as uni break/.test(s.body), s.verdict); await shot('s-term'); } await p.click('#undo'); await p.click('#undo'); await agree('uni break undone');
await press('fit'); { const s = await agree('the shorter shift'); ok('after "Try it" the answer is Yes', /^Yes/.test(s.verdict) && s.end === '13:30', s.verdict); await shot('s-fits'); }

/* ---- 3. add, change, take out, undo, clear, reload ---- */
{
  const count = async () => (await memory()).shifts.length, k = await count();
  await press('add'); ok('add', await count() === k + 1 && /Added Sat 6 Mar 2027/.test(await txt('#toastT')), await txt('#toastT')); { const s = await agree('added'); ok('the yes can still be copied after adding', /^Hi, yes, I can take the shift on Sat 6 Mar 2027/.test(s.msg), s.msg); } await shot('s-added');
  await p.reload(); ok('an added shift survives a reload, also inside the example', await count() === k + 1 && await p.isVisible('#example')); await agree('after the reload');
  await p.click(cell('2027-03-06')); ok('a tap on a day shows its shift', /7:00 am–1:30 pm/.test(await txt('.panel')), await txt('.panel')); await p.locator('.panel').scrollIntoViewIfNeeded(); await shot('s-day');
  await p.click('.panel [data-edit]'); ok('change opens the shift', /Changing your shift on Sat 6 Mar 2027/.test(await txt('#editing')) && await p.inputValue('#fEnd') === '13:30'); await agree('while changing'); await shot('s-change');
  await p.fill('#fEnd', '12:30'); await agree('changed, not saved'); await press('save'); ok('change is kept', (await memory()).shifts.some(s => s.end === '2027-03-06T12:30') && await count() === k + 1); await agree('changed');
  await p.click(cell('2027-03-06')); await p.click('.panel [data-out]'); ok('take out', await count() === k); await agree('taken out');
  await p.click('#toastU'); ok('undo brings it back', await count() === k + 1); await agree('undone'); await p.click('#undo'); ok('undo goes back step by step, to the open change', (await memory()).shifts.some(s => s.end === '2027-03-06T13:30') && await p.isVisible('#editing')); await press('cancel');
  await p.click(cell('2027-03-02')); await p.click('.panel [data-try]'); ok('an empty day leads to the form', await p.inputValue('#fDate') === '2027-03-02' && await p.evaluate(() => document.activeElement.id) === 'fStart');
}

/* ---- 4. from the example to the student's own shifts: three weeks first, then an answer ---- */
{
  const [A, B, C, D] = ['2027-02-22', '2027-03-01', '2027-03-08', '2027-03-15'], n = async () => (await memory()).shifts.length;
  await p.click('#clearEx'); ok('own shifts in one step', await n() === 0 && !await p.isVisible('#example')); { const s = await agree('empty page'); ok('asks for last week, this week and next week', s.asks.join() === [A, B, C].join(), s.asks); }
  ok('each step has seven days, "No shifts" and "Uni break"', await p.evaluate(() => [...document.querySelectorAll('[data-step]')].every(e => e.querySelectorAll('.cells [data-tap]').length === 7 && /No shifts/.test(e.innerText) && /Full uni break/.test(e.innerText)))); await shot('n1-start');
  await p.reload(); await agree('empty page after a reload'); ok('nothing to finish yet', await p.isDisabled('[data-act=done]') && /last week, this week and next week/.test(await txt('.done')), await txt('.done'));
  await tapDay('2027-02-23'); ok('a day tapped before the times waits for them', await n() === 0 && /Now put in the times/.test(await txt('#brushT'))); await times('16:00', '21:00'); await press('put'); ok('and then goes in', await n() === 1);
  await tapDay('2027-02-25'); await tapDay('2027-02-26'); ok('the same times take one tap each', await n() === 3 && /15 h/.test(await txt(inStep(A, 'h3'))), await txt(inStep(A, 'h3'))); await tapDay('2027-02-26'); ok('a second tap takes the shift out', await n() === 2); await tapDay('2027-02-26'); await agree('one of three weeks filled');
  await tick(B, 'same'); ok('"Same as the week before" copies the week', JSON.stringify((await memory()).shifts.map(s => s.start).sort().slice(3)) === '["2027-03-02T16:00","2027-03-04T16:00","2027-03-05T16:00"]', (await memory()).shifts); await agree('two of three weeks filled'); await shot('n2-half');
  ok('still no way to an answer', await p.isDisabled('[data-act=done]') && /next week/.test(await txt('.done'))); await tapDay('2027-03-05'); await tapDay('2027-03-05'); await times('08:00', '14:30', 30); await tapDay('2027-03-04'); ok('a tap on a day with other times shows its shift', /4:00 pm–9:00 pm/.test(await txt('.panel'))); await p.keyboard.press('Escape'); await tapDay('2027-03-06'); ok('other times go in the same way', (await memory()).shifts.some(s => s.start === '2027-03-06T08:00' && s.unpaid === 30));
  await tick(C, 'none'); ok('the night before the first week is still asked', await p.isDisabled('[data-act=done]') && /began on Sun 21 Feb 2027 run past midnight/.test(await txt('.sunq'))); await p.click('[data-sun]'); ok('"No shifts" closes a week', !await p.isDisabled('[data-act=done]')); await agree('all three told, not finished'); await finish();
  { const s = await agree('own shifts'); ok('now the free hours are shown, without the word example', /^12 h/.test(s.verdict) && !/Example/.test(s.verdict), s.verdict); }
  await offer('2027-03-07', '09:00', '15:00', 30); { const s = await agree('own shifts, an offer'); ok('and a Yes', /^Yes/.test(s.verdict) && !/Example/.test(s.verdict), s.verdict); await shot('n3-yes'); await shot('n3-yes-full', true); }
  await offer('2027-03-17', '09:00', '15:00', 30); { const s = await agree('an offer two weeks on'); ok('asks for the weeks around a later offer', s.asks.join() === [D, '2027-03-22'].join() && /Wed 17 Mar 2027/.test(s.verdict), s); await shot('n4-later'); }
  await tick(D, 'none'); await agree('one of them told'); await tick('2027-03-22', 'none'); await finish(); { const s = await agree('later offer'); ok('then answers', /^Yes/.test(s.verdict), s.verdict); } await press('skip');
  await start(roster(B, 20), [], []); { const s = await agree('a file from before this question'); ok('older data is asked for the weeks around it', s.asks.join() === [A, C].join(), s.asks); }
  await tick(A, 'sbrk'); { const s = await agree('uni break beside a term week'); ok('uni break beside a term week still needs its shifts', await p.isDisabled('[data-act=done]') && /hours in a uni break still count/.test(await txt(inStep(A, '.note'))), s.asks); }
  await tick(A, 'none'); await tick(C, 'none'); await finish(); await agree('answered'); await p.click('[data-cell="' + (U(B) / DAY - 4) + '"]'); await p.click('.panel [data-out]'); await p.click('[data-cell="' + (U('2027-03-02') / DAY - 4) + '"]'); await p.click('.panel [data-out]'); { const s = await agree('the last shift of a finished week taken out'); ok('a finished week without shifts stays finished', /^48 h/.test(s.verdict), s.verdict); }
  await p.click('#wipe'); for (const m of [A, B, C]) await tick(m, 'sbrk'); await finish(); { const s = await agree('three weeks of uni break'); ok('three weeks of uni break need no shifts', /^No limit/.test(s.verdict), s.verdict); }

  /* a blind student: thousands of random taps from the empty page. Whenever an answer or free hours show, every week they rest on must have been told */
  const walk = await p.evaluate(({ seeds, steps }) => {
    const DAY = 864e5, W = 7 * DAY, U = s => Date.parse(s.slice(0, 10) + 'T00:00Z'), iso = u => new Date(u).toISOString().slice(0, 10), mon = u => u - (new Date(u).getUTCDay() + 6) % 7 * DAY, out = { yes: 0, no: 0, free: 0, asked: 0, wrong: [] };
    const put = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); };
    for (let seed = 1; seed <= seeds; seed++) {
      let x = seed * 7919; const R = k => (x = x * 48271 % 2147483647) % k, log = [];
      wipe.click();
      for (let i = 0; i < steps; i++) {
        const what = R(12);
        if (what === 0) { put('bStart', ['07:00', '16:00', '22:00'][R(3)]); put('bEnd', ['12:00', '21:00', '06:00'][R(3)]); log.push('times'); }
        else if (what === 1 && !form.hidden) { put('fStart', ['07:00', '20:00'][R(2)]); put('fEnd', ['15:00', '04:00'][R(2)]); log.push('offer'); }
        else if (what === 2 && !form.hidden && R(3) === 0) { const h = R(2) ? nextW : prevW; h.click(); log.push(h.id); }
        else { const all = [...document.querySelectorAll('#undo,#ask button,#body button,#tail button,#days button,#weeks button')].filter(b => !b.disabled && b.offsetParent && b.dataset.act !== 'example'), b = all[R(all.length)], q = document.querySelector('.done:not([disabled])'), h = q && R(3) === 0 ? q : b; h.click(); log.push(h.dataset.k || h.id); }
        const m = JSON.parse(localStorage.getItem('visa-hours-1')), off = w => m.breaks.includes(iso(w)), told = w => !m.part.includes(iso(w)) && (m.none.includes(iso(w)) || m.shifts.some(s => mon(U(s.start)) === w)), holes = ps => { const ws = ps.filter(w => !(off(w) && off(w + W))).flatMap(w => [w, w + W]); return ws.filter(w => !told(w) || !ws.includes(w - W) && !told(w - W) && !m.sun.includes(iso(w)) && !m.shifts.some(s => s.start.slice(0, 10) === iso(w - DAY) && s.end > iso(w) + 'T00:00')); };
        const says = verdict.innerText.replace(/\u00a0/g, ' '), ask = /^(First|Change)/.test(says), at = mon((+document.querySelector('#days [aria-pressed=true]').dataset.day + 4) * DAY), sums = [...document.querySelectorAll('[data-sum]')].map(e => U(e.dataset.sum));
        const bad = t => { if (out.wrong.length < 3) out.wrong.push(`seed ${seed}, step ${i}: ${t} [${log.slice(-8)}]`); };
        if (ask) { out.asked++; if (!reply.hidden || sums.length) bad('a message or sums while asking'); }
        else { if (/^(Yes|Fits)/.test(says)) out.yes++; if (/^(No |No$|Over)/.test(says)) out.no++; if (m.setup || holes([at - W, at, ...sums]).length) bad(`${says} without ${holes([at - W, at, ...sums]).map(iso)}`); }
        if (!weeksBox.hidden) for (const e of document.querySelectorAll('[data-week]')) if (/ free|no limit|full/.test(e.querySelector('.h').innerText.replace(/\u00a0/g, ' '))) { out.free++; const w = U(e.dataset.week); if (holes([w - W, w]).length) bad('free hours in the week of ' + e.dataset.week); }
      }
    }
    return out;
  }, { seeds: 12, steps: 250 });
  ok(`3000 random taps from the empty page: ${walk.yes} Yes, ${walk.no} No, ${walk.free} free weeks, ${walk.asked} times asked, never before the weeks are known`, !walk.wrong.length && walk.yes > 20 && walk.no > 5 && walk.free > 100 && walk.asked > 100, walk);
  await p.click('#wipe'); await tick(A, 'none'); await times('08:00', '18:00'); for (const d of ['2027-03-01', '2027-03-02', '2027-03-08', '2027-03-09', '2027-03-10']) await tapDay(d); await finish();
}

/* ---- 5. the cases of the rule, entered by hand ---- */
await agree('20 h this week, 30 h next week, tapped in');
await offer('2027-03-05', '09:00', '17:00', 30); { const s = await agree('offer breaks only the fortnight after'); ok('No, because of next week alone', /^No/.test(s.verdict) && /over/.test(s.sums[1].res) && /under/.test(s.sums[0].res), s.sums); await shot('s-after'); }
await offer('2027-03-05', '09:00', '15:30', 0); await agree('6.5 h, 8 h 30 min over'); await offer('2027-02-24', '09:00', '15:20', 0); await agree('last week, the week before it unknown'); await tick('2027-02-15', 'none'); await finish(); await agree('last week, odd minutes'); await press('skip');
await start([...roster('2027-02-22', 28), ...roster('2027-03-01', 10), ...roster('2027-03-08', 5)]);
await offer('2027-03-06', '08:00', '18:00'); { const s = await agree('exactly 48 h'); ok('exactly 48 h is a Yes, nothing left', /^Yes/.test(s.verdict) && /^0 h/.test(s.side) && /exactly full/.test(s.sums[0].res), s); await shot('s-48'); }
await p.fill('#fEnd', '18:01'); { const s = await agree('one minute more'); ok('one minute more is a No', /^No/.test(s.verdict) && /1 min over/.test(s.verdict), s.verdict); }
await offer('2027-03-04', '09:00', '14:00'); { const s = await agree('offer that fits'); ok('a shift that fits is a Yes', /^Yes/.test(s.verdict) && /yes, I can take/.test(s.msg) && /up to 5 more hours/.test(s.msg), s.msg); }
await offer('2027-03-07', '22:00', '06:00', 30); { const s = await agree('Sunday night to Monday'); ok('the night is split between two weeks', s.sums.length === 3 && s.sums[1].lime.join() === '2,6' && /counts for the new week/.test(s.body), s.sums); await shot('s-night'); }
await press('add'); await agree('night added'); await p.click(cell('2027-03-08')); ok('the Monday shows its part of the Sunday shift', /from Sunday/.test(await txt('.panel')) && /\b6 h counts in this week.*not taken off/.test(await txt('.panel')), await txt('.panel')); await p.keyboard.press('Escape');
await start([...roster('2027-03-01', 5), ...roster('2027-03-08', 30), ...roster('2027-03-15', 12)]); await offer('2027-03-07', '22:00', '07:00'); { const s = await agree('a night that breaks only the new week\'s fortnight'); ok('says it is the new week', /^No/.test(s.verdict) && /new week/.test(s.side), s.side); }
await start([...roster('2027-02-22', 40), ...roster('2027-03-01', 8)]); await offer('2027-03-05', '07:00', '15:00', 0, true); { const s = await agree('placement'); ok('placement is a Yes and takes no hours', /^Yes/.test(s.verdict) && /not counted/.test(s.verdict) && !s.sums.some(x => x.lime.length), s); await shot('s-placement'); }
await press('add'); await agree('placement added'); ok('placement is shown, not counted', /and 8 h placement, not counted/.test(await txt('[data-week="2027-03-01"] .h')), await txt('[data-week="2027-03-01"] .h'));
await start([...roster('2027-03-01', 20), ...roster('2027-03-08', 20), ...roster('2027-03-15', 10)]); await offer('2027-03-13', '06:00', '18:00');
await p.click('[data-week="2027-03-08"] [data-brk]'); { const s = await agree('one break week'); ok('one break week changes nothing and the page says why', /^No/.test(s.verdict) && /We found no official rule on how to count that, so this page is strict/.test(s.body) && /all hours count/.test(s.plates.map(x => x.text).join()), s.body); await shot('s-break1', true); }
await p.click('[data-week="2027-03-15"] [data-brk]'); { const s = await agree('two break weeks'); ok('two break weeks have no limit, their neighbours do', /no limit/.test(s.plates.find(x => x.m === '2027-03-08').text) && /of 48/.test(s.plates.find(x => x.m === '2027-03-01').text), s.plates); }
await p.click('[data-week="2027-03-01"] [data-brk]'); { const s = await agree('three break weeks'); ok('a week inside the break has no limit', /^Yes/.test(s.verdict) && /No limit/.test(s.side) && /no hour limit/.test(s.msg), s); await shot('s-break3'); }
await p.reload(); await agree('breaks after a reload');
await start([...roster('2027-02-22', 30), ...roster('2027-03-01', 25)]); { const s = await agree('already over'); ok('already over: says so and where to get help', /over/.test(s.verdict) && /international office or a registered migration agent/.test(s.body), s.body); await shot('s-over'); }
await offer('2027-03-05', '09:00', '14:00'); { const s = await agree('already over, one more offer'); ok('no shorter shift is promised', !s.fit && /can’t take any more hours/.test(s.msg) && /even without this shift/.test(s.side), s.msg); }
await offer('2027-04-03', '22:00', '06:00'); ok('tells when the clocks change in the shift', /You really work 1 h more/.test(await txt('#body')), await txt('#body')); await press('skip');
await start([...roster('2026-10-05', 10), ...roster('2027-03-01', 10), ...roster('2028-02-07', 50)]); { const s = await agree('shifts a year apart'); ok('far weeks stay folded and overs are named', s.weeks.length < 12 && /over the limit/.test(await txt('#warn') + await txt('#later')), s.weeks.length); await p.click('[data-act=later]'); await p.click('[data-act=earlier]'); await agree('unfolded'); }

/* ---- 5b. cases in which the page once said Yes above 48 h ---- */
{
  const verdict = async (name, want, more = /./) => { const v = await agree(name); ok(name + ': ' + want.source, want.test(v.verdict) && more.test(v.body + v.msg + ' '), [v.verdict, v.body, v.msg]); return v; };
  const five = [0, 1, 2, 3, 4].map(i => T(iso(U('2027-03-29') + i * DAY), '08:00', '16:00'));
  await start(five); await offer('2027-04-03', '22:00', '06:00'); await verdict('40 h and a 9-hour night when the clocks go back', /^No ?1 h over/, /You really work 1 h more than the clock shows. It is counted here/);
  await start([...five.slice(1), T('2027-04-03', '22:00', '06:00')]); await offer('2027-04-04', '10:00', '18:00'); await verdict('the same night, already saved', /^No ?1 h over/);
  await start(roster('2027-05-10', 1)); await offer('2027-04-03', '20:00', '02:30'); { const s = await agree('a finish in the hour that comes twice'); ok('a finish at 2:30 that night is the later one', /7.5/.test(s.sums[0].lime.join()), s.sums); }
  await start(roster('2027-05-10', 1)); await offer('2027-10-02', '22:00', '06:00'); await verdict('the clocks go forward', /^Yes/, /1 h less than counted here/);
  await start([...['2027-03-08', '2027-03-09', '2027-03-10', '2027-03-15', '2027-03-16'].map(d => T(d, '08:00', '16:30'))]); await offer('2027-03-07', '22:00', '06:00', 30);
  await verdict('42.5 h and a Sunday night with an unpaid break', /^No ?0.5 h over/, /unpaid break is counted as work here/);
  await offer('2027-03-07', '22:00', '00:00', 30); await press('add'); await offer('2027-03-08', '00:00', '06:00'); await verdict('the same night as two shifts, break before midnight', /^No ?0.5 h over/);
  await start([...['2027-03-08', '2027-03-09', '2027-03-10', '2027-03-15', '2027-03-16'].map(d => T(d, '08:00', '16:30')), T('2027-03-07', '22:00', '00:00')]); await offer('2027-03-08', '00:00', '06:00', 30); await verdict('as two shifts, break after midnight', /^Yes/);

  await p.click('#wipe'); await times('08:00', '16:00'); for (const d of ['2027-02-22', '2027-02-23', '2027-02-24', '2027-03-01', '2027-03-02']) await tapDay(d); await tick('2027-03-08', 'none');
  ok('no answer before the Sunday night before is known', await p.isDisabled('[data-act=done]')); await times('22:00', '04:00'); await shot('n5-sunday'); await p.click('.sunq [data-tap]'); ok('Yes puts the night in', /Yes, it is in/.test(await txt('.sunq')) && /28 h/.test(await txt(inStep('2027-02-22', 'h3'))), await txt('.sunq')); await press('done');
  await offer('2027-03-06', '08:00', '16:00'); await verdict('24 + 4 + 16 h and 8 more', /^No ?4 h over/);
  await offer('2027-02-20', '08:00', '12:00'); { const s = await agree('the week of that Sunday'); ok('a week of which only the Sunday is known is still asked for', s.asks.includes('2027-02-15') && /^First/.test(s.verdict), s.asks); }
  await tick('2027-02-15', 'none'); await tick('2027-02-08', 'none'); await finish(); await verdict('after "No other shifts"', /^(Fits|Over)/); await press('skip');

  const six = [0, 1, 2, 3, 4, 5].map(i => T(iso(U('2027-03-01') + i * DAY), '08:00', '16:00'));
  await start(six); await p.click(cell('2027-03-06')); await p.click('.panel [data-edit]'); await p.fill('#fEnd', ''); { const s = await agree('a change without a finish'); ok('a half-made change frees no hours', /^0 h/.test(s.verdict) && /can’t take any more hours/.test(s.msg), [s.verdict, s.msg]); } await press('cancel');
  await p.click(cell('2027-03-06')); await p.click('.panel [data-edit]'); await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('visa-hours-1')); m.none = []; localStorage.setItem('visa-hours-1', JSON.stringify(m)); }); await p.reload(); await p.fill('#fDate', '2027-03-26'); await press('save');
  ok('a shift moved into a week nobody knows does not make that week known', (await memory()).part.join() === '2027-03-22', (await memory()).part);

  /* the second look: a Sunday day shift is no answer, a change keeps its shift, a file keeps what is open */
  const bring = async f => { await p.evaluate(() => { toastT.textContent = ''; }); await p.setInputFiles('#file', f); await p.waitForFunction(() => /Brought back/.test(toastT.textContent)); };
  if (await p.isVisible('[data-act=cancel]')) await press('cancel'); await p.click('#wipe'); await times('08:00', '16:00'); for (const d of ['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04', '2027-03-05']) await tapDay(d); await tick('2027-02-22', 'none'); await tick('2027-03-08', 'none');
  ok('day times cannot answer the Sunday night', await p.isDisabled('.sunq [data-tap]') && await p.isDisabled('[data-act=done]'), await txt('.sunq'));
  await p.click('[data-sun]'); await press('done');
  { const day = T('2027-02-28', '08:00', '16:00'), five5 = six.slice(0, 5); await bring({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'visa-hours', version: 1, shifts: [day, ...five5], breaks: [], none: ['2027-03-08', '2027-03-15'], sun: [], part: ['2027-02-22'] })) }); await offer('2027-03-13', '08:00', '16:00');
    { const s = await agree('a Sunday day shift before the first week'); ok('a shift that ends on Sunday leaves the night open', /^First/.test(s.verdict) && /began on Sun 28 Feb 2027/.test(await txt('.sunq')), s.verdict); }
    await times('22:00', '04:00'); await p.click('.sunq [data-tap]'); ok('the night can be put in beside it', await p.isVisible('[data-too]')); await p.click('[data-too]'); ok('then it is known', /Yes, it is in/.test(await txt('.sunq'))); await agree('both Sunday shifts'); await finish(); }
  { const seven = [T('2027-03-07', '08:00', '09:00'), ...six]; await start(seven); await p.click(cell('2027-03-07')); await p.click('.panel [data-edit]'); await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('visa-hours-1')); m.shifts.unshift({ start: 'broken' }); m.draft.editAt = 1; localStorage.setItem('visa-hours-1', JSON.stringify(m)); }); await p.reload(); await press('save');
    const now = (await memory()).shifts.map(s => s.start + s.end).sort(); ok('a damaged shift before it does not move a change to another shift', now.join() === seven.map(s => s.start + s.end).sort().join(), now); await p.evaluate(() => localStorage.removeItem('visa-hours-1-unreadable')); }
  { const get = async () => { const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); return JSON.parse((await import('node:fs')).readFileSync(await d.path(), 'utf8')); };
    await start(six.slice(0, 5)); await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('visa-hours-1')); m.ask = ['2027-03-01']; localStorage.setItem('visa-hours-1', JSON.stringify(m)); }); await p.reload(); await offer('2027-03-06', '08:00', '16:00');
    const f = await get(); ok('a file says which weeks are still open', f.part.includes('2027-03-01'), f.part); await bring({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(f)) }); await offer('2027-03-06', '08:00', '16:00'); await verdict('an unfinished week brought back from a file', /^First/);
    await start(six); const n = (await memory()).shifts.length; await p.setInputFiles('#file', { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...f, part: '2027-03-01' })) }); await p.waitForFunction(() => /not a whole file/.test(toastT.textContent)); ok('a file with a damaged list changes nothing', (await memory()).shifts.length === n); }
  { const LH = await open({ timezoneId: 'Australia/Lord_Howe' }), x = await LH.evaluate(() => [extraHour({ start: '2027-04-03T22:00', end: '2027-04-04T01:45' }), extraHour({ start: '2027-04-03T22:00', end: '2027-04-04T06:00' }), extraHour({ start: '2027-04-10T22:00', end: '2027-04-11T06:00' })]); ok('Lord Howe Island goes back by half an hour', x.join() === '30,30,0', x); await LH.context().close(); }

  { await bring({ name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'visa-hours', version: 1, shifts: [T('2027-02-28', '08:00', '09:00'), ...six.slice(0, 4)], breaks: [], none: ['2027-03-08', '2027-03-15'], sun: [], part: ['2027-02-22', '2027-03-01'] })) }); await offer('2027-03-13', '08:00', '20:00');
    await p.fill('#bStart', ''); await p.fill('#bEnd', ''); await tapDay('2027-03-05'); await times('22:00', '04:00'); await p.click('.sunq [data-tap]'); await p.click('[data-too]');
    ok('a day tapped before the Sunday night still waits for its times', await p.isDisabled('[data-act=done]').catch(() => true) && await p.isVisible('[data-act=put]')); await p.click('[data-act=put]'); ok('and goes in', (await memory()).shifts.some(s => s.start.startsWith('2027-03-05'))); }
  { await p.click('#wipe'); await tapDay('2027-03-05'); await tick('2027-03-08', 'none'); await p.click('#undo'); ok('undo does not forget a day that waits for its times', await p.$eval('[data-step="2027-03-01"]', e => /^(?!$)/.test(e.innerText)) && await p.evaluate(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }; set('bStart', '08:00'); set('bEnd', '16:00'); return !!document.querySelector('[data-act=put]'); })); await p.click('[data-act=put]'); ok('and it goes in', (await memory()).shifts.length === 1); }
  { await start(six); const n = (await memory()).shifts.length; for (const list of ['part', 'sun', 'none']) { await p.evaluate(() => { toastT.textContent = ''; }); await p.setInputFiles('#file', { name: 'e.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'visa-hours', version: 1, shifts: six.slice(0, 5), breaks: [], none: [], sun: [], part: [], [list]: null })) }); await p.waitForFunction(() => /not a whole file/.test(toastT.textContent)); } ok('an emptied list in a file changes nothing', (await memory()).shifts.length === n); }

  for (const [name, hurt] of [['an unpaid break that rounds up to the whole shift', { unpaid: 479.6 }], ['an unpaid break longer than itself', { unpaid: 999 }], ['an unpaid break that is a word', { unpaid: 'x' }], ['a finish that is no time', { end: 'broken' }], ['a month 13', { start: '2027-13-05T09:00' }]]) {
    await p.evaluate(() => localStorage.removeItem('visa-hours-1-unreadable')); await start(six); await offer('2027-03-07', '08:00', '16:00'); ok('before: No', /^No/.test(await txt('#verdict')));
    await p.evaluate(h => { const m = JSON.parse(localStorage.getItem('visa-hours-1')); Object.assign(m.shifts[5], h); localStorage.setItem('visa-hours-1', JSON.stringify(m)); }, hurt); await p.reload();
    await verdict('a saved shift with ' + name + ' gives no answer, it asks again', /^First/); ok('and the others are still there', (await memory()).shifts.length === 5 && !p.trouble.length, p.trouble); await p.reload(); await agree('the same after another reload');
  }
  await p.evaluate(() => localStorage.removeItem('visa-hours-1-unreadable'));
  ok('a uni break is asked for as a full week, and the page says what a mixed week is', /Full uni break/.test(await p.evaluate(() => document.body.textContent)) && /A week in which term ends or starts is a term week here/.test(await p.evaluate(() => document.body.textContent)));
}

/* ---- 6. message, file, broken data ---- */
await start([...roster('2027-02-22', 30), ...roster('2027-03-01', 12)]); await offer('2027-03-06', '07:00', '17:30', 30);
await p.click('#copy'); await p.waitForFunction(() => /copied/.test(toastT.textContent)); ok('the copied text is the message shown', await p.evaluate(() => navigator.clipboard.readText()) === await p.locator('#msg').textContent());
await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(); toastT.textContent = ''; }); await p.click('#copy'); await p.waitForFunction(() => toastT.textContent); ok('copy also works the old way', /Message copied/.test(await txt('#toastT')), await txt('#toastT'));
{ const cdp = await p.context().newCDPSession(p), went = []; await cdp.send('Page.enable'); cdp.on('Page.frameRequestedNavigation', e => went.push(e.url)); cdp.on('Page.frameScheduledNavigation', e => went.push(e.url)); const words = await p.locator('#msg').textContent();
  await p.click('#send'); for (let i = 0; i < 50 && !went.length; i++) await p.waitForTimeout(100); ok('Send without a share menu opens a text message with the words', went.length > 0 && decodeURIComponent(went[0]) === 'sms:?&body=' + words, went); await cdp.detach(); }
{
  await p.click('[data-week="2027-03-08"] [data-brk]'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]), saved = fs.readFileSync(await d.path()), was = await memory(), pick = m => JSON.stringify([m.shifts, m.breaks, m.none]);
  for (const [name, body] of [['broken file', '{"app":"visa-hours","shifts":[{'], ['foreign file', '{"a":1}'], ['foreign file with an empty list', '{"shifts":[],"breaks":[]}'], ['another program\'s shifts', JSON.stringify({ app: 'other', version: 1, shifts: roster('2027-03-01', 8), breaks: [] })], ['own file with one bad shift', JSON.stringify({ app: 'visa-hours', version: 1, shifts: [was.shifts[0], { start: '2027-02-30T09:00', end: 'x' }], breaks: [] })], ['picture', '\u0089PNG\r\n'], ['empty file', '']]) {
    await p.evaluate(() => { toastT.textContent = ''; }); await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(body) }); await p.waitForFunction(() => toastT.textContent);
    ok(`${name}: refused, nothing changed`, /Nothing was changed/.test(await txt('#toastT')) && pick(await memory()) === pick(was), await txt('#toastT'));
  }
  await p.click('#wipe'); ok('delete everything', !(await memory()).shifts.length); await agree('all deleted'); await p.setInputFiles('#file', { name: d.suggestedFilename(), mimeType: 'application/json', buffer: saved }); await p.waitForFunction(() => /Brought back/.test(toastT.textContent));
  ok('the saved file brings all shifts, uni breaks and "no shifts" back', pick(await memory()) === pick(was), pick(await memory())); await agree('brought back');
  await p.evaluate(m => localStorage.setItem('visa-hours-1', JSON.stringify({ ...m, shifts: [...m.shifts, { start: 'rubbish' }] })), was); await p.reload(); { const now = await p.evaluate(() => ({ kept: JSON.parse(localStorage.getItem('visa-hours-1')).shifts.length, aside: localStorage.getItem('visa-hours-1-unreadable'), button: !rescue.hidden })); ok('one unreadable shift does not cost the others, and is set aside', now.kept === was.shifts.length && /rubbish/.test(now.aside) && now.button, now); }
  await p.evaluate(() => localStorage.setItem('visa-hours-1', '{broken')); await p.reload(); ok('unreadable memory is set aside, not deleted', await p.evaluate(() => localStorage.getItem('visa-hours-1-unreadable')) === '{broken' && /could not be read/.test(await txt('#keepNote')));
}
ok('no error and no network request on this page', !p.trouble.length, p.trouble); await p.context().close();

/* ---- 7. other visitors, and the words ---- */
p = await open(); await p.focus('#days button >> nth=2'); await p.keyboard.press('Enter'); ok('keyboard: a day keeps the focus', await p.evaluate(() => document.activeElement.dataset.k) === 'day2');
await p.focus('[data-week="2027-03-01"] [data-brk]'); await p.keyboard.press('Space'); ok('keyboard: the break switch', await p.evaluate(() => document.activeElement.getAttribute('aria-checked')) === 'true'); await p.keyboard.press('Control+z'); ok('keyboard: Ctrl+Z', !(await memory()).breaks.includes('2027-03-01'));
await p.setViewportSize({ width: 320, height: 640 }); ok('no sideways scrolling at 320', await p.evaluate(() => document.documentElement.scrollWidth) === 320); await p.click('[data-week="2027-03-01"] [data-brk]');
await p.clock.setFixedTime(new Date('2027-03-10T10:00:00+11:00')); await p.reload(); ok('an example somebody has changed is kept, also a week later', (await memory()).breaks.includes('2027-03-01')); await p.context().close();
p = await open(); await p.click('#days button >> nth=3'); await p.clock.setFixedTime(new Date('2027-03-10T10:00:00+11:00')); await p.reload(); ok('an untouched example moves on to the new week', /Mon 8 – Sun 14 Mar 2027/.test(await txt('#weekName')), await txt('#weekName')); await p.context().close();
p = await open({}, pathToFileURL(page).href); await p.click('[data-act=add]'); await p.waitForTimeout(1500); /* Chromium shows a file:// page old storage for about a second after a write */ await p.reload(); await agree('opened as a file, after a reload'); ok('works as a file on the phone', (await memory()).shifts.some(s => s.start === '2027-03-06T07:00') && !p.trouble.length, p.trouble); await p.context().close();
p = await open({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false }); await p.click('#days button >> nth=3'); await agree('on a desk'); ok('desk: the answer and the first weeks stand side by side', await p.evaluate(() => document.querySelector('.right').getBoundingClientRect().left > document.querySelector('.left').getBoundingClientRect().right)); await p.setViewportSize({ width: 1440, height: 1000 }); const lap = await p.evaluate(async () => { let worst = 0; for (let y = 0; y < document.documentElement.scrollHeight; y += 100) { scrollTo(0, y); await new Promise(requestAnimationFrame); worst = Math.max(worst, document.querySelector('.stick').getBoundingClientRect().bottom - document.querySelector('.after').getBoundingClientRect().top); } return worst; }); ok('desk: the answer stays in view and never lies on the cards below', lap <= 0, lap); ok('no error on a desk', !p.trouble.length, p.trouble);
/* the phone's share menu, the words of the page, and the week before Christmas */
p = await open(); await p.addInitScript(() => { navigator.share = async d => { window.shared = d; }; }); await p.reload(); await p.click('#send'); ok('Send hands the message to the phone\'s own share menu', await p.evaluate(() => shared.text === msg.textContent && shared.text.length > 50 && Object.keys(shared).length === 1));
{
  const words = async () => p.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' | '); });
  let all = await words(); const buttons = await p.locator('button').allInnerTexts(); await press('skip'); all += await words(); await p.click('[data-week="2027-03-08"] [data-brk]'); all += await words() + await txt('#toastT'); await p.click('#clearEx'); all += await words(); all = all.replace(/\u00a0/g, ' ');
  const bare = all.replace(/A break in which you take another course/g, '').match(/.{0,30}(?<!unpaid |uni )\bbreaks?\b.{0,20}/gi); ok('"break" always says which: unpaid break or uni break', !bare, bare);
  ok('three different names instead of three times "Clear"', !/\bclear/i.test(all) && ['Start with my own shifts', 'Remove this offer', 'Delete everything'].every(x => buttons.some(b => b.trim() === x)), buttons);
  ok('"any 14 days that start on a Monday", "Each week belongs to two fortnights"', /Each week belongs to two fortnights/.test(all) && !/counts twice|new fortnight starts/.test(all));
  ok('the law as checked: compilation, 40 read as 48, research degrees, placement, no official rule on mixed weeks', ['compilation of 5 December 2026, read on 23 December 2026', '“fortnight means the period of 14 days commencing on a Monday”', "“more than 40 hours a fortnight during any fortnight when the holder's course of study or training is in session”; for a Subclass 500 student visa (and its bridging visa) the same condition says to read 48 hours instead of 40.", 'For a master’s by research or a doctorate the limit does not apply once that course has started. Before your course starts you must not work, unless the visa you held when you applied let you work.', 'we found no official rule on how to count', 'A break in which you take another course that counts towards your main course may still be limited to 48 hours: ask your university.', 'Placement that was a requirement of your course when it was registered (CRICOS) is shown but not counted. Unpaid work counts if it is the kind of activity that is normally paid in Australia.'].every(x => all.includes(x)) && !/20 May|more than 48 hours|law does not say/.test(all));
}
await p.context().close();
p = await open(); await p.clock.setFixedTime(new Date('2026-12-23T10:00:00+11:00')); await p.reload(); ok('in the week before Christmas the example says that many courses have a break', /Example counted as term time\. Full uni break week\? Many courses have one then\./.test(await txt('#term')) && await p.evaluate(() => copy.getBoundingClientRect().bottom <= 740 && document.documentElement.scrollWidth === 360), await txt('#term')); await p.context().close();
} catch (e) { ok('the test ran to its end', false, e.message.split('\n').slice(0, 3).join(' ') + ' ' + (e.stack.match(/test\.mjs:\d+/g) || []).pop()); }
await browser.close(); server.close();
console.log(`${n - bad} of ${n} right`); process.exit(bad ? 1 : 0);
