// node projects/dose-trainer/test.mjs [folder for pictures]
// 1. 5,000 questions of every kind: read like a student from their words, worked out again with whole-number fractions, every slip too.
// 2. The page itself on a small phone: a full round, right and wrong, reloads, broken storage. One line per check, exit code 1 on a fault.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html'), html = fs.readFileSync(file, 'utf8'), shots = process.argv[2], t0 = Date.now();
let bad = 0;
const ok = (name, good, seen = '') => { if (!good) bad++; console.log(`${good ? 'ok   ' : 'WRONG'} ${name}${good ? '' : '  <- ' + (typeof seen === 'string' ? seen : JSON.stringify(seen)).slice(0, 700)}`); };

/* ---- whole-number fractions; shares no code with the page ---- */
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const F = (n, d = 1n) => { const g = gcd(n, d); return { n: n / g, d: d / g }; };
const N = s => { const [i, f = ''] = String(s).replace(/,/g, '').split('.'); return F(BigInt(i + f), 10n ** BigInt(f.length)); };
const mul = (...l) => l.reduce((a, b) => F(a.n * b.n, a.d * b.d)), div = (a, b) => F(a.n * b.d, a.d * b.n), sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d), add1 = (a, p) => F(a.n * 10n ** BigInt(p) + a.d, a.d * 10n ** BigInt(p));
const same = (a, b) => a.n * b.d === b.n * a.d, num = a => Number(a.n) / Number(a.d);
const down = (a, p) => { const k = 10n ** BigInt(p); return F(a.n * k / a.d, k); };                    // cut off
const near = (a, p) => { const k = 10n ** BigInt(p); return F((2n * a.n * k + a.d) / (2n * a.d), k); };  // to the nearest, half goes up
const str = a => { let p = 0; while (p < 16 && !same(down(a, p), a)) p++; if (p === 16) throw Error('does not end'); const k = 10n ** BigInt(p), v = a.n * k / a.d, i = v / k, f = p ? '.' + String(v % k).padStart(p, '0') : ''; return i + f; };
const ends = a => { try { return str(a).split('.')[1]?.length || 0; } catch { return 99; } };
const plain = s => s.replace(/\*\*/g, '').replace(/\u00a0/g, ' ');

/* ---- what the words of a question say, its answer, and what each slip would make of the same words ---- */
const n = '([\\d.,]*\\d)', unit = '(g|mg|microgram)', UG = { g: N(1000000), mg: N(1000), microgram: N(1), L: N(1000), mL: N(1) }, K = N(1000), C = N(100), X = N(60);
const READ = {
  conv: [`Convert ${n} (g|mg|microgram|L|mL) to (g|mg|microgram|L|mL)\\.`, ([a, from, to]) => { const v = N(a), big = num(UG[from]) > num(UG[to]), go = k => big ? mul(v, N(k)) : div(v, N(k)); return { E: div(mul(v, UG[from]), UG[to]), slips: { back: big ? div(v, K) : mul(v, K), one: go(10), hundred: go(100), four: go(10000) }, fine: num(v) >= .025 && num(v) <= 5000 }; }],
  tabs: [`The order is ${n} ${unit}\\. The tablets are ${n} ${unit} each\\. How many tablets do you give\\?`, ([a, ua, b, ub]) => lots(a, ua, b, ub, N(1), .5, 3, true)],
  liquid: [`The order is ${n} ${unit}\\. The bottle says ${n} ${unit} in ${n} mL\\. How many mL do you give\\?`, ([a, ua, b, ub, v]) => lots(a, ua, b, ub, N(v), 1, 25)],
  inject: [`The order is ${n} ${unit}\\. The ampoule holds ${n} ${unit} in ${n} mL\\. How many mL do you draw up\\?`, ([a, ua, b, ub, v]) => lots(a, ua, b, ub, N(v), .2, 5)],
  kgdose: [`The order is ${n} (mg|microgram) per kg for one dose\\. The (child|patient) weighs ${n} kg\\. How many mg is the dose\\?`, ([a, ua, who, w]) => { const p = N(a), k = N(w), all = mul(p, k), E = div(mul(all, UG[ua]), K), fine = (who === 'child' ? num(k) >= 6 && num(k) <= 40 : num(k) >= 45 && num(k) <= 100) && num(E) >= .1 && num(E) <= 1500;
    return { E, fine, slips: ua === 'mg' ? { nokg: p, kgdiv: div(k, p), divkg: div(p, k) } : { raw: all, hundred: div(all, C), back: mul(all, K), nokg: div(p, K) } }; }],
  kgday: [`The order is ${n} mg per kg per day, (?:in ${n} equal doses|one dose every ${n} hours)\\. The (child|patient) weighs ${n} kg\\. How many mg is each dose\\?`, ([a, d, h, who, w]) => { const p = N(a), k = N(w), doses = d ? N(d) : div(N(24), N(h)), day = mul(p, k), E = div(day, doses);
    return { E, fine: num(E) >= 20 && num(E) <= 1000 && num(doses) >= 2 && num(doses) <= 6 && num(k) >= 6 && num(k) <= 100, slips: { whole: day, times: mul(day, doses), nokg: div(p, doses), ...(h ? { hours: div(day, N(h)) } : {}) } }; }],
  rate: [`${n} (L|mL) runs in over ${n} (hours?|minutes) on a pump\\. How many mL per hour\\?`, ([a, ua, t, ut]) => { const raw = N(a), V = mul(raw, UG[ua]), T = N(t), hrs = ut === 'minutes' ? div(T, X) : T, E = div(V, hrs), fine = num(E) >= 20 && num(E) <= 400 && num(V) <= 2000;
    if (ut === 'minutes') return { E, fine, slips: { permin: div(V, T), timesh: mul(V, hrs), asdec: div(V, div(T, C)), flip: mul(div(T, V), X), early1: div(V, near(hrs, 1)), early2: div(V, near(hrs, 2)) } };
    return { E, fine, slips: { flip: div(T, V), permin: div(V, mul(T, X)), ...(ua === 'L' ? { raw: div(raw, T), hundred: div(mul(raw, C), T) } : {}) } }; }],
  drops: [`${n} (L|mL) runs in over ${n} (hours?|minutes)\\. The giving set makes (20|60) drops per mL\\. How many drops per minute\\?`, ([a, ua, t, ut, f]) => { const raw = N(a), V = mul(raw, UG[ua]), min = ut === 'minutes' ? N(t) : mul(N(t), X), D = N(f), E = div(mul(V, D), min), per = div(V, min);
    return { E, fine: num(E) >= 10 && num(E) <= (f === '20' ? 84 : 125) && num(V) >= 20 && num(V) <= 1500, slips: { factor: div(mul(V, sub(N(80), D)), min), nofactor: per, mlhour: mul(per, X), flip: div(min, mul(V, D)), perhour: mul(E, X), again60: ut === 'minutes' ? div(E, X) : null, early1: mul(near(per, 1), D), early0: mul(near(per, 0), D), ...(ua === 'L' ? { raw: div(mul(raw, D), min), hundred: div(mul(raw, C, D), min) } : {}) } }; }],
  left: [`A ${n} mL bag runs at ${n} mL per hour\\. (?:${n} mL has gone in|It has run for ${n} hours?)\\. How many (hours|minutes) are left\\?`, ([b, r, g, h, ask]) => { const B = N(b), R = N(r), gone = g ? N(g) : mul(R, N(h)), now = sub(B, gone), k = ask === 'minutes' ? X : N(1), hrs = div(now, R), E = mul(hrs, k), whole = down(hrs, 0);
    const slips = { wholebag: mul(div(B, R), k), gone: g ? mul(div(gone, R), k) : null, flip: mul(div(R, now), k) };
    if (ask === 'minutes') Object.assign(slips, { inhours: hrs, asdec: mul(hrs, C) }); else Object.assign(slips, { inmin: mul(hrs, X), clock: same(whole, hrs) ? null : div(sub(mul(C, whole), mul(X, sub(whole, hrs))), C) });
    return { E, slips, fine: now.n > 0n && num(gone) >= 10 && (ask === 'minutes' ? num(E) >= 6 && num(E) < 60 : num(E) >= .5 && num(E) <= 12 && ends(mul(E, N(4))) === 0) }; }]
};
READ.drops20 = READ.drops60 = READ.drops;
function lots(a, ua, b, ub, V, lo, hi, tablets) {
  const need = N(a), have = N(b), r = div(mul(need, UG[ua]), mul(have, UG[ub])), E = mul(r, V), big = num(UG[ua]) > num(UG[ub]), s = { flip: mul(div(V, r), F(1n)) };
  if (ua !== ub) { s.raw = mul(div(need, have), V); s.hundred = mul(div(big ? mul(need, C) : div(need, C), have), V); }
  if (!tablets) { if (V.n !== 1n) { s.novol = r; s.divvol = div(r, V); } for (const d of [1, 2]) s['early' + d] = mul(near(r, d), V); }
  return { E, slips: s, fine: num(E) >= lo && num(E) <= hi && (!tablets || ends(mul(E, N(2))) === 0) && !(ua === 'microgram' && num(need) > 5000) };
}
const places = rule => /one decimal/.test(rule) ? 1 : /two decimal/.test(rule) ? 2 : /whole/.test(rule) ? 0 : /^No rounding/.test(rule) ? null : NaN;
function solve(kind, text, rule) {
  const m = new RegExp('^' + READ[kind][0] + '$').exec(plain(text)); if (!m) throw Error(`cannot read "${plain(text)}"`);
  const q = READ[kind][1](m.slice(1)), p = q.p = places(rule); q.A = p === null ? q.E : near(q.E, p); q.right = str(q.A);
  const s = q.slips, dA = ends(q.A);
  if (!s.hundred) { s.big = mul(q.E, N(10)); s.little = div(q.E, N(10)); }
  if (p !== null && !same(q.E, q.A)) { s.cut = down(q.E, p); s.up = add1(s.cut, p); let d = p + 1; while (same(near(q.E, d), q.A)) d++; s.more = near(q.E, d); }
  if (dA) s.less = near(q.E, dA - 1).n ? near(q.E, dA - 1) : N(1);
  for (const k in s) if (!s[k] || s[k].n === 0n) delete s[k];
  return q;
}
/* the sum that is shown, worked out as it stands there: [a|b] is a over b */
const value = ex => { const t = ex.replace(/[{}*]/g, '').replace(/,(?=\d{3})/g, '').replace(/…/g, '').replace(/\[/g, '((').replace(/\|/g, ')/(').replace(/\]/g, '))').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/microgram|tablets?|drops?|hours?|minutes?|per|mL|mg|kg|a day|\bg\b|\bL\b|\s/g, ''); if (!/^[\d.()*/+-]+$/.test(t)) throw Error(`cannot work out "${ex}" (${t})`); return Function(`return ${t}`)(); };
const close = (a, b, ex) => Math.abs(a - b) <= Math.abs(b) * (/…/.test(ex) ? .011 : 1e-9);
const NUMBER = /\d[\d.,]*\d|\d/g, wellWritten = s => /^(0|[1-9]\d{0,2}(,\d{3})*)(\.\d*[1-9])?$/.test(s);

/* ---- 1. the questions ---- */
const box = {}; new Function('window', html.match(/<script>([\s\S]*?)<\/script>/)[1])(box); const dose = box.dose, kinds = Object.keys(dose.KINDS), PER = 5000;
let total = 0, planted = 0, meet = 0;
for (const kind of kinds) {
  const faults = [], ids = new Map(), known = new Map(), say = (c, w) => { if (!c && faults.length < 6) faults.push(w); return c; }; let inexact = 0;
  for (let i = 0; i < PER; i++) {
    const seed = (i * 2654435761 + 17) % 4294967296, q = dose.make(kind, seed); total++;
    if (!say(q, `no question for seed ${seed}`)) continue;
    const { seed: _, ...rest } = q, print = JSON.stringify(rest); if (known.get(q.text) === print) continue;      // word for word checked before
    say(!known.has(q.text), `the same words, another question: ${q.text}`); known.set(q.text, print);
    const T = plain(q.text); let me; try { me = solve(kind, q.text, q.rule); } catch (e) { say(false, e.message); continue; }
    /* right, sensible, well written */
    say(plain(q.answer) === `${dose.fmt(Number(me.right))} ${me.right === '0.5' && kind === 'tabs' ? 'tablet' : me.right === '1' ? q.unit.replace(/s$/, '') : q.unit}`, `${T} says ${q.answer}, fractions say ${me.right}`);
    say(me.p !== null || same(near(me.E, 3), me.E), `${T}: "no rounding", but it does not end`); say(me.fine, `not a number a nurse would meet: ${T} -> ${me.right}`);
    if (!same(me.E, me.A)) { inexact++; const k = num(mul(me.E, F(10n ** BigInt(me.p)))) % 1; say(Math.abs(k - .5) > .02, `${T}: too close to a half`); }
    const words = [q.text, q.rule, q.answer, ...q.way, ...q.slips.flatMap(s => [s.t, s.w, s.a, s.b])].map(plain).join(' ; ');
    for (const x of words.replace(/(\d)…/g, '$1').match(NUMBER)) { const y = x.replace(/[.,]$/, ''); if (!wellWritten(y) && !words.includes(y + '…')) say(false, `number written ${y} in ${words}`); }
    say(!/mcg|µ|μ|\bug\b|undefined|NaN|null|\.\.|@/.test(words), 'wrong word in ' + words); say(!/\d\.\d{4}/.test(T), 'too many decimals: ' + T);
    say(q.way.length >= 1 && q.way.length <= 3, `${q.way.length} lines`); const last = plain(q.way.at(-1)).split(' = ')[0]; say(close(value(last), num(me.E), last), `last line ${q.way.at(-1)} is not ${num(me.E)}`);
    const J = s => dose.judge(q, s); say(J(me.right).right && (me.right[0] !== '0' || !me.right[1] || J(me.right.slice(1)).right) && (!me.right.includes('.') || J(me.right.replace('.', ',')).right) && J(dose.fmt(Number(me.right))).right, `${T}: a right answer is refused`);
    /* every slip: the number belongs to its name, the page finds it, the picture of the wrong step gives it, the picture of the right step does not */
    const mine = me.slips, typedAs = new Map(), slipOf = Object.fromEntries(q.slips.map(s => [s.id, s]));
    for (const s of q.slips) {
      planted++; ids.set(s.id, (ids.get(s.id) || 0) + 1); const x = mine[s.id]; if (!say(x, `${T}: unknown slip ${s.id}`)) continue;
      say(Math.abs(s.x - num(x)) <= num(x) * 1e-9, `${T}: ${s.id} is ${s.x}, fractions say ${num(x)}`); say(dose.FAMS[s.fam] && s.t && s.w, 'slip without words: ' + s.id); say(String(s.shown) !== me.right, `${T}: ${s.id} gives the right answer`);
      const forms = new Set([dose.fmt(s.shown)]); if (!['cut', 'up', 'less', 'more'].includes(s.id)) for (const d of me.p === null ? ends(x) === 99 ? [2, 4, 7, 12] : [] : [me.p, Math.max(me.p, 2), 4, 12]) for (const how of [near, down]) { const y = how(x, d); if (y.n && !same(y, me.A)) forms.add(str(y)); }
      for (const f of forms) { const j = J(f); say(j && !j.right && j.slips.some(z => z.id === s.id), `${T}: ${f} should be named ${s.id}, page says ${j?.slips.map(z => z.id)}`); const v = str(N(f)); typedAs.set(v, (typedAs.get(v) || new Set()).add(s.id)); }
      if (s.a.includes(' to ')) { say(value(s.a.split(' to ')[1]) === s.x && String(value(s.b.split(' to ')[1])) === me.right, `${T}: ${s.a} | ${s.b}`); continue; }
      say(close(value(s.a), s.x, s.a), `${T}: the wrong step of ${s.id} shows ${plain(s.a)}, not ${s.x}`); say(close(value(s.b), num(me.E), s.b), `${T}: the right step beside ${s.id} shows ${plain(s.b)}`);
    }
    for (const id in mine) if (!slipOf[id] && !same(mine[id], me.E)) { const f = str(near(mine[id], me.p ?? 6)); say(f === '0' || f === me.right || same(near(mine[id], 1), me.A) || same(near(mine[id], me.p ?? 2), me.A) || /^early/.test(id) || id === 'less', `${T}: ${id} gives ${f}, but the page does not know it`); }
    for (const [v, set] of typedAs) if (set.size > 1) { meet++; const j = J(v).slips.map(s => s.id); say([...set].every(id => j.includes(id)), `${T}: ${v} fits ${[...set]}, page says ${j}`); }
    /* a number that fits nothing is not given a name */
    const odd = str(N(Number(me.right) * 7 + 3.137 > 1e6 ? '7.313' : (Number(me.right) * 7 + 3.137).toFixed(3))), j = J(odd); say(!j.right && j.slips.every(s => ['cut', 'more', 'less'].includes(s.id) || Math.abs(s.x - Number(odd)) < .002), `${T}: ${odd} was named ${j.slips.map(s => s.id)}`);
  }
  ok(`${kind}: ${PER.toLocaleString('en-AU')} questions, ${known.size} different, ${inexact} to round, ${ids.size} slips`, !faults.length && known.size > 40, faults);
}
ok(`${total.toLocaleString('en-AU')} questions, ${planted.toLocaleString('en-AU')} planted slips all named, ${meet} numbers with two slips and both said`, total === PER * kinds.length && meet > 0);
{
  const want = { '0.5': .5, '.5': .5, '0,5': .5, ',5': .5, '1,500': 1500, '1500': 1500, '1 500': 1500, '12,500.5': 12500.5, '0,125': .125, '2.50': 2.5, '5.': 5, '1½': 1.5, '½': .5, '': null, 'abc': null, '-5': null, '1.2.3': null, '5 mg': null, '.': null, '1e3': null, '1/2': null, '0x10': null };
  const off = Object.entries(want).filter(([s, v]) => (dose.parse(s)?.v ?? null) !== v); ok('typing: 0.5, .5 and 0,5 are one number, words are none', !off.length, off);
  ok('the same kind and number always make the same question', kinds.every(k => JSON.stringify(dose.make(k, 4242)) === JSON.stringify(dose.make(k, 4242))));
}
console.log(`      sums checked in ${Math.round((Date.now() - t0) / 1000)} s`);

/* ---- 2. the page ---- */
const { chromium } = createRequire('/')('playwright');
const server = http.createServer((q, r) => { r.writeHead(q.url === '/' ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); r.end(q.url === '/' ? html : ''); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`, KEY = 'dose-trainer-1';
const browser = await chromium.launch(), trouble = [];
async function open(w = 360, h = 740, init) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 900, hasTouch: w < 900, reducedMotion: 'reduce', locale: 'en-AU' }); if (init) await c.addInitScript(init);
  const p = await c.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', e => trouble.push(e.message)); p.on('console', m => { if (m.type() === 'error') trouble.push(m.text()); }); p.on('request', r => { if (r.url() !== url && !/^data:/.test(r.url())) trouble.push('asked for ' + r.url()); });
  await p.goto(url); return p;
}
const see = p => p.evaluate(() => { const t = s => document.querySelector(s)?.innerText.replace(/\u00a0/g, ' ').replace(/\s*\n\s*/g, ' ').trim() ?? null, box = s => document.querySelector(s)?.getBoundingClientRect().bottom ?? null;
  return { q: t('#qtext'), rule: t('#rule'), unit: t('.field span'), count: t('#count'), score: t('#score'), verdict: t('#verdict'), told: t('.told'), lines: document.querySelectorAll('#card > div .lines li').length, end: t('.end'), note: t('#note'), noteOn: !document.querySelector('#note').hidden, focus: document.activeElement.id, draft: document.querySelector('#answer')?.value ?? null,
    marks: [...document.querySelectorAll('#pack li')].map(l => l.classList.contains('right') ? '+' : l.classList.contains('wrong') ? '-' : '.').join(''), wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight, check: box('#check'), next: box('#next'), top: document.querySelector('#card').getBoundingClientRect().top }; });
const memory = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY), put = async (p, s) => { await p.evaluate(([k, s]) => localStorage.setItem(k, s), [KEY, typeof s === 'string' ? s : JSON.stringify(s)]); await p.reload(); };
const small = p => p.evaluate(() => [...document.querySelectorAll('button,input,summary,a[href]')].filter(e => e.checkVisibility() && !(e.matches('a') && e.closest('p'))).map(e => [e.innerText || e.id, e.getBoundingClientRect()]).filter(([, b]) => b.height < 44 || b.width < 44).map(([t]) => t));
const kindNow = async p => { const m = await memory(p); return m.qs[m.i]; };
const answer = async (p, s) => { await p.fill('#answer', s); await p.press('#answer', 'Enter'); };
const pic = async (p, name) => { if (shots) await p.screenshot({ path: path.join(shots, name + '.png') }); };
try {
  let p = await open(), s = await see(p);
  ok('first screen: one question, its field with the unit, Check, nothing to choose', s.count === 'Question 1 of 10' && s.q && s.rule && s.unit && s.check < 740 && s.marks === '..........' && !s.noteOn && s.wide <= 0, s);
  ok('keyboard for decimals, every control 44 px or more', await p.evaluate(() => document.querySelector('#answer').inputMode === 'decimal') && !(await small(p)).length, await small(p));
  { const wrong = []; for (const x of ['', 'abc', '-5', '1.2.3', '5 mg']) { await answer(p, x); const e = await p.evaluate(() => [document.querySelector('.err').innerText, document.querySelector('.err').getAttribute('role'), document.querySelector('#answer').getAttribute('aria-invalid')]); if (!e[0] || e[1] !== 'alert' || e[2] !== 'true' || (await see(p)).marks !== '..........') wrong.push([x, e]); } ok('words, minus and nothing get a hint and cost nothing', !wrong.length, wrong); }
  await p.fill('#answer', '12.3'); await p.reload(); ok('a reload keeps a number typed but not checked', (await see(p)).draft === '12.3', await see(p));

  /* a whole round: right in four ways of writing, a planted slip, a number that fits nothing, "show me", a reload after every step */
  const seen = {}, wrong = [], say = (c, w) => { if (!c) wrong.push(w); }; let marks = '', writing = 0;
  const kindsSeen = new Set();
  for (let i = 0; i < 10; i++) {
    const [kind, seed] = await kindNow(p); s = await see(p); kindsSeen.add(kind); const me = solve(kind, s.q, s.rule), q = dose.make(kind, seed); say(s.count === `Question ${i + 1} of 10` && s.verdict === null, `${i}: ${s.count}`);
    const plan = i === 4 ? 'odd' : i === 7 ? 'ask' : i % 3 === 0 ? 'right' : 'slip'; let id, typed;
    if (plan === 'right') { typed = me.right; const way = writing++ % 4; if (way === 1) typed = typed.replace('.', ','); if (way === 2) typed = typed.replace(/^0\./, '.'); if (way === 3 && typed.includes('.')) typed += '0'; await answer(p, typed); marks += '+'; }
    else if (plan === 'ask') { await p.click('.quiet'); marks += '-'; }
    else if (plan === 'odd') { typed = '77777.7'; await answer(p, typed); marks += '-'; }
    else { id = ['flip', 'whole', 'nokg', 'back', 'permin'].find(k => me.slips[k] && q.slips.some(z => z.id === k)) || q.slips[0].id; typed = String(q.slips.find(z => z.id === id).shown); await p.fill('#answer', typed); await p.click('#check'); marks += '-'; const f = q.slips.find(z => z.id === id).fam; seen[f] = (seen[f] || 0) + 1; }
    s = await see(p); const right = dose.fmt(Number(me.right));
    say(s.focus === 'verdict' && s.marks === marks.padEnd(10, '.') && s.verdict.includes(right), `${i} ${plan}: ${JSON.stringify(s)}`); say(s.lines <= 3 && s.next && s.wide <= 0, `${i}: ${s.lines} lines, next at ${s.next}`);
    if (plan === 'right') say(/^Right/.test(s.verdict), s.verdict);
    if (plan === 'ask') say(/way/.test(s.verdict) && s.lines >= 1, s.verdict);
    if (plan === 'odd') say(/No usual slip gives 77,777.7/.test(s.verdict) && s.lines >= 1, s.verdict);
    if (plan === 'slip') { const z = q.slips.find(z => z.id === id); say(s.verdict.includes(plain(z.t)) && s.told.includes(plain(z.w)) && s.told.includes('Your step') && s.told.includes('Right step') && s.told.includes(dose.fmt(z.shown)), `${i} ${id} ${typed}: ${s.verdict} | ${s.told}`); }
    await pic(p, `round-${i + 1}-${plan}`);
    await p.reload(); const again = await see(p); say(again.verdict === s.verdict && again.told === s.told && again.marks === s.marks && again.q === s.q, `${i}: a reload changed the answer`);
    if (i % 2) await p.click('#next'); else { await p.focus('#verdict'); await p.press('#verdict', 'Enter'); }
    if (i < 9) { await p.waitForSelector('#answer'); say((await see(p)).focus === 'answer', `${i}: the field is not ready to type`); const q1 = (await see(p)).q; await p.reload(); say((await see(p)).q === q1, `${i}: a reload changed the question`); }
  }
  ok('a round of ten through the page: verdict, slip, both steps, three lines, focus on the result, reload after each', !wrong.length, wrong);
  ok('a round holds every kind once', kindsSeen.size === kinds.length, [...kindsSeen]);
  s = await see(p); const most = Math.max(...Object.values(seen)), good = [...marks].filter(c => c === '+').length, top = Object.keys(seen).filter(f => seen[f] === most).map(f => dose.FAMS[f][0]);
  ok(`the end: ${good} of 10, the most common slip by name`, s.end.includes(`${good} of 10 right`) && top.some(t => (s.end.split('Five more')[0]).includes(t)) && s.marks === marks && s.focus === 'ending' && s.wide <= 0, { seen, end: s.end });
  ok(`the page is ${(s.tall / 740).toFixed(1)} phone screens at its longest`, s.tall <= 3 * 740, String(s.tall)); await pic(p, 'end'); ok('controls at the end are 44 px or more', !(await small(p)).length, await small(p));
  await p.reload(); ok('a reload keeps the end', (await see(p)).end === s.end);

  /* five more of just that kind */
  { const w = []; await p.click('.end .btn'); const m = await memory(p), fam = m.fam; if (m.qs.length !== 5 || !fam) w.push(m);
    for (let i = 0; i < 5; i++) { const [k, seed] = m.qs[i], q = dose.make(k, seed), z = q.slips.find(x => x.fam === fam && !x.weak); if (!z) w.push(`${k} cannot train ${fam}`); const now = await see(p); if (now.count !== `Question ${i + 1} of 5`) w.push(now.count); await answer(p, i === 2 ? String(z.shown) : solve(k, now.q, now.rule).right); await p.click('#next'); }
    const e = await see(p); if (!/4 of 5 right/.test(e.end) || !/The slip came back once/.test(e.end) || !e.end.includes(dose.FAMS[fam][0])) w.push(e.end); ok('five more: only questions where that slip can happen, and it says whether it came back', !w.length, w); }
  { const w = []; for (const fam of Object.keys(dose.FAMS)) { const from = kinds.filter(k => [1, 2, 3, 4, 5, 6, 7, 8].some(n => dose.trains(dose.make(k, n * 977), fam))); if (!from.length) w.push(fam); } ok('every one of the nine kinds of slip can be trained', !w.length && Object.keys(dose.FAMS).length === 9, w); }

  /* all right, then a new round and back */
  { const qs = kinds.map((k, i) => [k, 50 + i]), a = qs.map(([k, n]) => String(dose.make(k, n).A)); await put(p, { v: 1, mode: 'ten', fam: '', qs, a, i: 10, draft: '' }); s = await see(p); ok('ten of ten says so and offers a new round', /10 of 10 right/.test(s.end) && /No slip/.test(s.end) && /New round of ten/.test(s.end), s.end);
    await put(p, { v: 1, mode: 'ten', fam: '', qs, a: a.map((x, i) => i < 3 ? x : null), i: 3, draft: '' }); const q = (await see(p)).q; await p.click('#fresh'); const n = await see(p); await p.click('#fresh'); const b = await see(p); ok('a new round can be taken back', n.marks === '..........' && b.q === q && b.marks === '+++.......', [n.marks, b.marks]); }

  /* one number, two slips */
  { const n = [...Array(50).keys()].find(i => dose.make('drops20', i).slips.some(z => z.id === 'factor')), q = dose.make('drops20', n), z = q.slips.find(z => z.id === 'factor'), y = q.slips.find(z => z.id === 'mlhour'), qs = kinds.map((k, i) => i ? [k, 9] : ['drops20', n]); await put(p, { v: 1, mode: 'ten', fam: '', qs, a: qs.map(() => null), i: 0, draft: '' });
    await answer(p, String(z.shown)); s = await see(p); ok('one number, two slips: the page says that both fit and shows both', /Two slips give this number/.test(s.verdict) && /Both fit/.test(s.told) && s.told.includes(plain(z.t)) && s.told.includes(plain(y.t)), s.verdict + s.told); await pic(p, 'two'); }

  /* storage that is broken, tampered with or shut */
  { const m = { v: 1, mode: 'ten', fam: '', qs: kinds.map(k => [k, 5]), a: kinds.map(() => null), i: 0, draft: '' }, w = []; const cases = ['{', 'null', '[]', '7', '"x"', '{}', { ...m, v: 9 }, { ...m, qs: [] }, { ...m, qs: m.qs.map(() => ['constructor', 1]) }, { ...m, qs: m.qs.map(q => [q[0], -1]) }, { ...m, qs: m.qs.map(q => [q[0], 1.5]) }, { ...m, a: null }, { ...m, a: ['1'] }, { ...m, i: 99 }, { ...m, i: 4 }, { ...m, i: '0' }, { ...m, a: ['<b>', ...m.a.slice(1)] }, { ...m, a: [{}, ...m.a.slice(1)] }, { ...m, fam: 'toString' }, { ...m, mode: 'five' }];
    for (const c of cases) { await put(p, c); s = await see(p); if (!s.q || s.check === null || s.marks !== '..........' || !/could not be read/.test(s.note || '')) w.push([c, s.note]); await p.reload(); if (!(await see(p)).q || (await see(p)).noteOn) w.push(['after', c]); } ok(`${cases.length} broken saved rounds: a new question each time, and a line that says so`, !w.length, w);
    await put(p, { ...m, draft: { a: 1 } }); s = await see(p); ok('a broken draft costs only the draft', s.q && s.draft === '' && !s.noteOn, s); }
  { const q = await open(360, 740, () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); }); s = await see(q); await answer(q, '77777.7'); const b = await see(q); ok('a browser that stores nothing: it works and says so', s.q && /does not keep/.test(s.note) && /No usual slip/.test(b.verdict), s); await q.context().close(); }

  /* other screens: no question or answer sticks out */
  await p.context().close(); const wide = [];
  for (const [w, h] of [[320, 568], [360, 740], [740, 360], [1280, 800]]) { p = await open(w, h);
    for (const [i, k] of kinds.entries()) { const q = dose.make(k, 300 + i), z = q.slips[(w + i) % q.slips.length], qs = kinds.map(x => [x, 300 + i]); qs[0] = [k, 300 + i]; await put(p, { v: 1, mode: 'ten', fam: '', qs, a: qs.map(() => null), i: 0, draft: '' }); s = await see(p); if (s.wide > 0 || (h !== 568 && s.check > h)) wide.push([w, k, 'question', s.wide, s.check]); await answer(p, String(z.shown)); s = await see(p);
      const out = await p.evaluate(() => [...document.querySelectorAll('#card *')].filter(e => { const b = e.getBoundingClientRect(), c = e.closest('.steps > div')?.getBoundingClientRect(); return b.width && !e.closest('.sr') && (b.right > innerWidth + .5 || b.left < 0 || (c && b.right > c.right + 1)); }).map(e => e.className + ':' + e.textContent.slice(0, 40))); if (s.wide > 0 || out.length || !s.verdict || s.next > h) wide.push([w, k, z.id, s.next, out]); }
    await p.context().close(); }
  ok('320 px, 360 px, sideways and desk: ten kinds, questions and answers, nothing sticks out, Next is in reach', !wide.length, wide);
  ok('no script error, nothing asked from the network', !trouble.length, trouble);
} catch (e) { ok('the test ran to its end', false, e.stack); } finally { await browser.close(); server.close(); }
console.log(`${bad ? bad + ' WRONG' : 'all right'}, ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(bad ? 1 : 0);
