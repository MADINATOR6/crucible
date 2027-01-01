// node projects/dose-trainer/test.mjs [folder for pictures]
// 1. 5,000 questions of every kind, read like a student from their words and worked out again with whole-number fractions: the answer, every slip,
//    and every step the page shows, worked out again from its own text, numbers and units.
// 2. The page itself: rounds, drills, reloads, broken storage. The two parts run side by side, with one browser. One line per check, exit code 1 on a fault.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const me = fileURLToPath(import.meta.url), html = fs.readFileSync(path.join(path.dirname(me), 'index.html'), 'utf8'), shots = process.argv[2], t0 = Date.now(), PER = 5000;
const box = {}; new Function('window', html.match(/<script>([\s\S]*?)<\/script>/)[1])(box); const dose = box.dose, kinds = Object.keys(dose.KINDS);
const plain = s => s.replace(/\*\*/g, '').replace(/\u00a0/g, ' ');

/* ---- whole-number fractions; shares no code with the page ---- */
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const F = (n, d = 1n) => { const g = gcd(n, d) || 1n; return { n: n / g, d: d / g }; };
const N = s => { const [i, f = ''] = String(s).replace(/,/g, '').split('.'); return F(BigInt(i + f), 10n ** BigInt(f.length)); };
const mul = (...l) => l.reduce((a, b) => F(a.n * b.n, a.d * b.d)), div = (a, b) => F(a.n * b.d, a.d * b.n), sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d), step1 = (a, p) => F(a.n * 10n ** BigInt(p) + a.d, a.d * 10n ** BigInt(p));
const same = (a, b) => a.n * b.d === b.n * a.d, le = (a, b) => a.n * b.d <= b.n * a.d, num = a => Number(a.n) / Number(a.d);
const down = (a, p) => { const k = 10n ** BigInt(p); return F(a.n * k / a.d, k); };                    // cut off
const near = (a, p) => { const k = 10n ** BigInt(p); return F((2n * a.n * k + a.d) / (2n * a.d), k); };  // to the nearest, half goes up
const ends = a => { let p = 0; while (p < 16 && !same(down(a, p), a)) p++; return p < 16 ? p : 99; };
const str = a => { const p = ends(a); if (p === 99) throw Error('does not end'); const k = 10n ** BigInt(p), v = a.n * k / a.d; return v / k + (p ? '.' + String(v % k).padStart(p, '0') : ''); };

/* ---- what the words of a question say, its answer, and what each slip would make of the same words ---- */
const n = '([\\d.,]*\\d)', unit = '(g|mg|microgram)', UG = { g: N(1000000), mg: N(1000), microgram: N(1), L: N(1000), mL: N(1) }, K = N(1000), C = N(100), X = N(60);
const early = (s, id, places, full, to) => { for (const d of places) { const x = near(full, d); if (x.n && !same(x, full)) s[id + d] = to(x); } };
const READ = {
  conv: [`Convert ${n} (g|mg|microgram|L|mL) to (g|mg|microgram|L|mL)\\.`, ([a, from, to]) => { const v = N(a), big = num(UG[from]) > num(UG[to]), go = k => big ? mul(v, N(k)) : div(v, N(k)); return { E: div(mul(v, UG[from]), UG[to]), slips: { back: big ? div(v, K) : mul(v, K), one: go(10), hundred: go(100), four: go(10000) }, fine: num(v) >= .025 && num(v) <= 5000 }; }],
  tabs: [`The order is ${n} ${unit}\\. The tablets are ${n} ${unit} each\\. How many tablets do you give\\?`, ([a, ua, b, ub]) => lots(a, ua, b, ub, N(1), .5, 3, 'tabs')],
  liquid: [`The order is ${n} ${unit}\\. The bottle says ${n} ${unit} in ${n} mL\\. How many mL do you give\\?`, ([a, ua, b, ub, v]) => lots(a, ua, b, ub, N(v), 1, 25)],
  inject: [`The order is ${n} ${unit}\\. The ampoule holds ${n} ${unit} in ${n} mL\\. How many mL do you draw up\\?`, ([a, ua, b, ub, v]) => lots(a, ua, b, ub, N(v), .2, 5, 'inject')],
  kgdose: [`The order is ${n} (mg|microgram) per kg for one dose\\. The (child|patient) weighs ${n} kg\\. How many mg is the dose\\?`, ([a, ua, who, w]) => { const p = N(a), k = N(w), all = mul(p, k), E = div(mul(all, UG[ua]), K), fine = (who === 'child' ? num(k) >= 6 && num(k) <= 40 : num(k) >= 45 && num(k) <= 100) && num(E) >= .1 && num(E) <= 1500, half = { kgdiv: div(k, p) };
    return { E, fine, k, one: div(E, k), slips: ua === 'mg' ? { ...half, nokg: p, divkg: div(p, k) } : { ...half, raw: all, hundred: div(all, C), back: mul(all, K), nokg: div(p, K), bare: p, divkg: div(div(p, k), K) } }; }],
  kgday: [`The order is ${n} mg per kg per day, (?:in ${n} equal doses|one dose every ${n} hours)\\. The (child|patient) weighs ${n} kg\\. How many mg is each dose\\?`, ([a, d, h, who, w]) => { const p = N(a), k = N(w), doses = d ? N(d) : div(N(24), N(h)), day = mul(p, k), E = div(day, doses), slips = { whole: day, times: mul(day, doses), nokg: div(p, doses), bare: p, ...(h ? { hours: div(day, N(h)) } : {}) };
    early(slips, 'early', [0, 1, 2], div(p, doses), x => mul(x, k)); return { E, slips, k, one: div(E, k), fine: num(E) >= 20 && num(E) <= 1000 && num(doses) >= 2 && num(doses) <= 6 && num(k) >= 6 && num(k) <= 100 }; }],
  rate: [`${n} (L|mL) runs in over ${n} (hours?|minutes) on a pump\\. How many mL per hour\\?`, ([a, ua, t, ut]) => { const raw = N(a), V = mul(raw, UG[ua]), T = N(t), short = ut === 'minutes', hrs = short ? div(T, X) : T, E = div(V, hrs), fine = num(E) >= 20 && num(E) <= 400 && num(V) <= 2000, q = { E, fine, V, hrs };
    if (short) { q.slips = { permin: div(V, T), whole: V, mult: mul(V, hrs), multm: mul(V, T), asdec: div(V, div(T, C)), flip: mul(div(T, V), X), clock: num(T) > 60 ? div(V, F(100n + (T.n - 60n), 100n)) : null }; early(q.slips, 'early', [0, 1, 2], div(V, T), x => mul(x, X)); early(q.slips, 'earlyh', [1, 2], hrs, x => div(V, x)); return q; }
    q.slips = { flip: div(T, V), whole: V, mult: mul(V, T), permin: div(V, mul(T, X)), ...(ua === 'L' ? { raw: div(raw, T), hundred: div(mul(raw, C), T) } : {}) }; return q; }],
  drops: [`${n} (L|mL) runs in over ${n} (hours?|minutes)\\. The giving set makes (20|60) drops per mL\\. How many drops per minute\\?`, ([a, ua, t, ut, f]) => { const raw = N(a), V = mul(raw, UG[ua]), min = ut === 'minutes' ? N(t) : mul(N(t), X), D = N(f), E = div(mul(V, D), min), per = div(V, min), hour = mul(per, X);
    const slips = { factor: div(mul(V, sub(N(80), D)), min), nofactor: per, mlhour: hour, divdrop: div(per, D), divhour: f === '20' ? div(hour, D) : null, flip: div(min, mul(V, D)), perhour: mul(E, X), again60: ut === 'minutes' ? div(E, X) : null, ...(ua === 'L' ? { raw: div(mul(raw, D), min), hundred: div(mul(raw, C, D), min) } : {}) };
    early(slips, 'early', [0, 1, 2], per, x => mul(x, D)); early(slips, 'earlyh', [0], hour, x => div(mul(x, D), X));
    return { E, slips, hour, fine: num(E) >= 10 && num(E) <= (f === '20' ? 84 : 60) && num(V) >= 20 && num(V) <= 1500 && (f === '20' || (num(V) <= 300 && num(hour) <= 60)) }; }],
  left: [`A ${n} mL bag runs at ${n} mL per hour\\. (?:${n} mL has gone in|It has run for ${n} hours?)\\. How many (hours|minutes) are left\\?`, ([b, r, g, h, ask]) => { const B = N(b), R = N(r), gone = g ? N(g) : mul(R, N(h)), now = sub(B, gone), min = ask === 'minutes', k = min ? X : N(1), hrs = div(now, R), E = mul(hrs, k), whole = down(hrs, 0);
    const slips = { wholebag: mul(div(B, R), k), gone: mul(div(gone, R), k), mlleft: now, flip: mul(div(R, now), k) };
    if (min) { Object.assign(slips, { inhours: hrs, asdec: mul(hrs, C), flipraw: div(R, now) }); early(slips, 'early', [1, 2], hrs, x => mul(x, X)); } else Object.assign(slips, { inmin: mul(hrs, X), mult: mul(now, R), clock: same(whole, hrs) ? null : div(sub(mul(C, whole), mul(X, sub(whole, hrs))), C) });
    return { E, slips, full: mul(div(B, R), k), fine: now.n > 0n && num(gone) >= 10 && (min ? num(E) >= 6 && num(E) < 60 : num(E) >= .5 && num(E) <= 12 && ends(mul(E, N(4))) === 0) }; }]
};
READ.drops20 = READ.drops60 = READ.drops;
function lots(a, ua, b, ub, V, lo, hi, kind) {
  const raw = N(a), have = N(b), need = div(mul(raw, UG[ua]), UG[ub]), r = div(need, have), E = mul(r, V), one = div(have, V), s = { flip: div(V, r), mult: mul(need, one) };
  if (ua !== ub) { s.raw = mul(div(raw, have), V); s.hundred = num(UG[ua]) > num(UG[ub]) ? div(E, N(10)) : mul(E, N(10)); }
  if (kind !== 'tabs') { s.ordvol = mul(need, V); if (V.n !== 1n) { s.novol = r; s.divvol = div(r, V); early(s, 'earlys', [0, 1], one, x => div(need, x)); early(s, 'earlyv', [1, 2], div(V, have), x => mul(need, x)); } early(s, 'early', [0, 1, 2], r, x => mul(x, V)); }
  return { E, slips: s, r, need, have, V, odd: num(raw) < 1 || (ua === 'microgram' && num(raw) >= 1000), two: ua !== ub, fine: num(E) >= lo && num(E) <= hi && (kind !== 'tabs' || ends(mul(E, N(2))) === 0) && (kind !== 'inject' || num(r) <= 3) };
}
const places = rule => /one decimal/.test(rule) ? 1 : /two decimal/.test(rule) ? 2 : /whole/.test(rule) ? 0 : /^No rounding|can be halved/.test(rule) ? null : NaN;
function solve(kind, text, rule) {
  const m = new RegExp('^' + READ[kind][0] + '$').exec(plain(text)); if (!m) throw Error(`cannot read "${plain(text)}"`);
  const q = READ[kind][1](m.slice(1)), p = q.p = places(rule); q.A = p === null ? q.E : near(q.E, p); q.right = str(q.A);
  const s = q.slips, dA = ends(q.A);
  for (const [k, x] of [['big', mul(q.E, N(10))], ['little', div(q.E, N(10))]]) if (kind !== 'conv' && !(s.hundred && same(s.hundred, x))) s[k] = x;   // ten times too much or too little always has a name
  if (p !== null && !same(q.E, q.A)) { s.cut = down(q.E, p); s.up = step1(s.cut, p); let d = p + 1; while (same(near(q.E, d), q.A)) d++; s.more = near(q.E, d); }
  if (dA) s.less = near(q.E, dA - 1).n ? near(q.E, dA - 1) : kind === 'tabs' ? N(1) : null;
  for (const k in s) if (!s[k] || s[k].n === 0n || same(s[k], q.A)) delete s[k];
  return q;
}

/* ---- a reader for the steps the page shows: + − × ÷, [top|bottom], numbers with units. 2.777… is any number from 2.777 to 2.778. ---- */
const BASE = 'microgram|mg|kg|g|mL|L|hours?|minutes?|seconds?|drops?|tablets?|lots?|doses?|day|dose', UNIT = new RegExp(`^ ?((?:${BASE})(?: (?:per|a) (?:${BASE}))*)(?![A-Za-z])`);
const dim = u => { const out = {}; (u || '').split(/ (?:per|a) /).forEach((x, i) => { if (x) { x = x.replace(/^(hour|minute|second|drop|tablet|lot|dose)s$/, '$1'); out[x] = (out[x] || 0) + (i ? -1 : 1); } }); return out; };
const join = (a, b, sign) => { const o = { ...a }; for (const k in b) if (!(o[k] = (o[k] || 0) + sign * b[k])) delete o[k]; return o; };
const HALF = { 'half a': '0.5', 'one and a half': '1.5', 'two and a half': '2.5' };
function read(text) {
  let s = plain(text).replace(/[{}]/g, '').replace(/^(half a|(?:one|two) and a half) tablets?$/, (_, w) => HALF[w] + ' tablets'), bare = F(1n); const all = s;
  const eat = re => { const m = re.exec(s); if (m) s = s.slice(m[0].length); return m; }, times = (a, b, sign) => ({ lo: sign > 0 ? mul(a.lo, b.lo) : div(a.lo, b.hi), hi: sign > 0 ? mul(a.hi, b.hi) : div(a.hi, b.lo), dim: join(a.dim, b.dim, sign) });
  const atom = () => {
    if (eat(/^ ?\[/)) { const a = sum(); if (!eat(/^\|/)) throw Error('no fraction in ' + all); const b = sum(); if (!eat(/^\]/)) throw Error('fraction left open in ' + all); return times(a, b, -1); }
    const m = eat(/^ ?(\d[\d,]*(?:\.\d+)?)(…?)/); if (!m) throw Error(`cannot read "${s}" in "${all}"`); const lo = N(m[1]), d = (m[1].split('.')[1] || '').length, w = eat(UNIT);
    return { lo, hi: m[2] ? step1(lo, d) : lo, dim: dim(w && w[1]), alone: !w };
  };
  const product = top => { let a = atom(); for (let m; (m = eat(/^ ?([×÷]) ?/));) { const b = atom(); if (top && b.alone) bare = m[1] === '×' ? mul(bare, b.lo) : div(bare, b.lo); a = times(a, b, m[1] === '×' ? 1 : -1); } return a; };
  const sum = top => { let a = product(top); for (let m; (m = eat(/^ ?− ?/));) { const b = product(); if (JSON.stringify(a.dim) !== JSON.stringify(b.dim)) throw Error('different units taken off in ' + all); a = { ...a, lo: sub(a.lo, b.hi), hi: sub(a.hi, b.lo) }; } return a; };
  const v = sum(true); if (s.trim()) throw Error(`left over "${s}" in "${all}"`); return { ...v, bare };
}
const meets = (a, b) => le(a.lo, b.hi) && le(b.lo, a.hi);
/* "gives 2.083…, so **2.1 mL**": the number, how it was shortened, the unit */
function made(text) { const m = /^gives (?:(\S+), (so|cut to) )?(.+)$/.exec(plain(text)); if (!m) throw Error('cannot read ' + text); const last = read(m[3]); return { first: m[1] ? read(m[1]) : last, how: m[2], last, unit: m[3].replace(/^(half a|(one|two) and a half) /, '').replace(/^[\d.,]+ ?/, '') }; }
/* the unit each slip really gives, written down here on its own; none = the unit of the answer, '' = only a number may stand there */
const GIVES = { conv: { back: '', one: '', hundred: '', four: '' }, tabs: { flip: '', raw: '', mult: '' }, liquid: { raw: '', mult: '', divvol: '', ordvol: '', novol: 'lots' },
  kgdose: { kgdiv: '', divkg: '', hundred: '', back: '', raw: 'microgram', nokg: 'mg per kg', bare: 'microgram per kg' }, kgday: { whole: 'mg per day', times: '', hours: '', nokg: 'mg per kg', bare: 'mg per kg' },
  rate: { mult: '', multm: '', whole: 'mL', permin: 'mL per minute', raw: 'L per hour' }, drops: { nofactor: 'mL per minute', mlhour: 'mL per hour', divdrop: '', divhour: '', flip: 'minutes per drop', again60: 'drops per second', perhour: 'drops per hour', raw: '' },
  left: { mlleft: 'mL', inmin: 'minutes', inhours: 'hours', mult: '', flip: '', flipraw: '', asdec: '' } };
GIVES.inject = GIVES.liquid; GIVES.drops20 = GIVES.drops60 = GIVES.drops;
const SCALE = { hour: 60, minute: 1, second: 1 / 60, L: 1000, mL: 1, g: 1000, mg: 1, microgram: .001 }, SORT = { hour: 'time', minute: 'time', second: 'time', L: 'volume', mL: 'volume', g: 'mass', mg: 'mass', microgram: 'mass' };
/* do the units in the step make the unit that is named? mL to L, hours to minutes only when the step itself holds that factor */
function unitFits(kind, step, name) {
  let t = plain(step).replace(/[{}]/g, ''); if (/^drops/.test(kind)) t = t.replace(/(mL × )(20|60)(?=\||\]|$)/g, '$1$2 drops per mL').replace(/(\] × )(20|60)$/, (m, a, f) => name === 'drops per minute' ? `${a}${f} drops per mL` : m);
  const v = read(t), want = dim(name), sorts = d => { const o = {}; let k = 1; for (const x in d) { const w = SORT[x] || x; o[w] = (o[w] || 0) + d[x]; if (!o[w]) delete o[w]; k *= (SCALE[x] || 1) ** d[x]; } return [JSON.stringify(Object.entries(o).sort()), k]; };
  if (!Object.keys(v.dim).length) return true;                                                   // bare numbers: the list above decides
  const [a, ka] = sorts(v.dim), [b, kb] = sorts(want); return a === b && Math.abs(num(v.bare) * kb / ka - 1) < 1e-9;
}
const NUMBER = /\d[\d.,]*\d|\d/g, wellWritten = s => /^(0|[1-9]\d{0,2}(,\d{3})*)(\.\d*[1-9])?$/.test(s);

/* ---- is the line "Does this make sense?" true, and does it point to the right answer? ---- */
const SHARE = { 'a tenth of': .1, 'an eighth of': .125, 'a sixth of': 1 / 6, 'a fifth of': .2, 'a quarter of': .25, 'a third of': 1 / 3, 'half of': .5, 'two thirds of': 2 / 3, 'three quarters of': .75, 'one and a half times': 1.5, 'twice': 2, 'two and a half times': 2.5, 'three times': 3, 'four times': 4, 'five times': 5 };
const shareOk = (w, x) => { const m = /^(about |less than |more than )?(.+)$/.exec(w), v = SHARE[m[2]]; if (w === 'a little less than') return x > .75 && x < 1; if (w === 'a little more than') return x > 1 && x < 1.45; return !v ? false : m[1] === 'about ' ? Math.abs(x / v - 1) <= .13 : m[1] === 'less than ' ? x < v && x > v * .6 || (m[2] === 'a tenth of' && x < v) : m[1] === 'more than ' ? x > v && x < v * 1.5 : Math.abs(x / v - 1) < 1e-9; };
const V = s => num(read(s).lo);
function sensible(kind, q, line) {
  const t = plain(line), e = num(q.E); let m;
  if (kind === 'conv') return !!(m = /^(\S+) is the (smaller|bigger) unit, so the number must be (bigger|smaller) than ([\d.,]+)\.$/.exec(t)) && (m[2] === 'smaller') === (m[3] === 'bigger') && (m[3] === 'bigger' ? e > V(m[4]) : e < V(m[4]));
  if (kind === 'tabs') { if ((m = /^One tablet holds (.+)\. The order is half of that\.$/.exec(t))) return e === .5 && V(m[1]) === num(q.have); const W = { one: 1, two: 2, three: 3 };
    if ((m = /^(One|Two) tablets? holds? (.+), (two|three) hold (.+)\. The order lies halfway\.$/.exec(t))) return V(m[2]) === W[m[1].toLowerCase()] * num(q.have) && V(m[4]) === W[m[3]] * num(q.have) && Math.abs((V(m[2]) + V(m[4])) / 2 - num(q.need)) < 1e-9;
    return !!(m = /^(Two|Three) tablets hold (.+), and that is the order\.$/.exec(t)) && V(m[2]) === num(q.need) && e === W[m[1].toLowerCase()]; }
  if (kind === 'liquid' || kind === 'inject') return !!(m = /^([\d.,]+ \w+) is (.+?) ([\d.,]+ \w+), so expect (.+?) ([\d.,]+ mL)\.$/.exec(t)) && m[2] === m[4] && V(m[1]) === num(q.need) && V(m[3]) === num(q.have) && V(m[5]) === num(q.V) && shareOk(m[2], num(q.r));
  if (/^kg/.test(kind)) { m = /^(\d+) kg would need (about )?([\d.,]+) mg(?: a dose)?\. (\d+) kg is (a little )?(more|less), so expect (a little )?(more|less)\.$/.exec(t); if (!m) return false; const a = +m[1], k = num(q.k), x = a * num(q.one), said = V(m[3]); return +m[4] === k && (m[2] ? Math.abs(said - x) <= .5 : Math.abs(said - x) < 1e-9) && m[5] === m[7] && m[6] === m[8] && (m[6] === 'more') === (k > a) && k !== a && !!m[5] === Math.abs(k / a - 1) <= .15; }
  if (kind === 'rate') { if ((m = /^In (\d+) hours? it would be ([\d.,]+) mL per hour\. (\d+) hours? is (longer|shorter), so expect (less|more)\.$/.exec(t))) return Math.abs(+m[1] * V(m[2]) - num(q.V)) < 1e-9 && +m[3] === num(q.hrs) && (m[4] === 'longer') === (+m[3] > +m[1]) && (m[5] === 'less') === (e < V(m[2])) && (m[4] === 'longer') === (m[5] === 'less');
    m = /^(\d+) minutes is (less|more) than an hour\. In (?:a full|one) hour (more|less) than (\d+) mL (?:would run|runs) in, so expect (more|less) than (\d+)\.$/.exec(t); return !!m && Math.abs(+m[1] / 60 - num(q.hrs)) < 1e-9 && (m[2] === 'less') === (+m[1] < 60) && m[3] === m[5] && +m[4] === num(q.V) && m[4] === m[6] && (m[3] === 'more') === (e > num(q.V)); }
  if (/^drops/.test(kind)) { m = /^[\d,]+ mL in .+ is (about )?(\d+) mL per hour\. With (20|60) drops per mL, drops per minute is (the same number|a third of that number)\.$/.exec(t); const h = num(q.hour); return !!m && (m[1] ? Math.abs(+m[2] - h) <= .5 && h % 1 !== 0 : Math.abs(+m[2] - h) < 1e-9) && Math.abs(h * +m[3] / 60 - e) < 1e-9 && (m[3] === '60') === /same/.test(m[4]); }
  m = /^The whole bag would take (about )?([\d.,]+) (hours|minutes)\. Some has gone in, so expect less\.$/.exec(t); const f = num(q.full); return !!m && (m[1] ? Math.abs(V(m[2]) - f) <= .5 : Math.abs(V(m[2]) - f) < 1e-9) && e < f;
}

/* ---- 1. the questions ---- */
function sums(kind) {
  const faults = [], ids = new Set(), known = new Map(), c = { kind, inexact: 0, slips: 0, steps: 0, meet: 0, odd: 0, two: 0, stop: 0, asked: 0 }, say = (ok, w) => { if (!ok && faults.length < 6) faults.push(w); return ok; };
  for (let i = 0; i < PER; i++) {
    const seed = (i * 2654435761 + 17) % 4294967296, q = dose.make(kind, seed);
    if (!say(q, `no question for seed ${seed}`)) continue;
    const { seed: _, ...rest } = q, print = JSON.stringify(rest), T = plain(q.text); let me; try { me = solve(kind, q.text, q.rule); } catch (e) { say(false, e.message); continue; }
    c.odd += !!me.odd; c.two += !!me.two; c.stop += !!q.stop; if (known.get(q.text) === print) continue;      // word for word checked before
    say(!known.has(q.text), `the same words, another question: ${q.text}`); known.set(q.text, print);
    /* right, sensible, well written */
    const words = me.right === '0.5' ? 'half a tablet' : me.right === '1.5' ? 'one and a half tablets' : me.right === '2.5' ? 'two and a half tablets' : `${dose.fmt(Number(me.right))} tablets`, one = me.right === '1' ? q.unit.replace(/s$/, '') : q.unit;
    say(plain(q.answer) === (kind === 'tabs' ? words : `${dose.fmt(Number(me.right))} ${one}`), `${T} says ${q.answer}, fractions say ${me.right}`);
    say(me.p !== null || same(near(me.E, 3), me.E), `${T}: "no rounding", but it does not end`); say(me.fine, `not a number a nurse would meet: ${T} -> ${me.right}`);
    if (!same(me.E, me.A)) { c.inexact++; const k = num(mul(me.E, F(10n ** BigInt(me.p)))) % 1; say(Math.abs(k - .5) > .02, `${T}: too close to a half`); }
    const text = [q.text, q.rule, q.answer, q.sense, q.stop || '', ...q.way, ...q.slips.flatMap(s => [s.t, s.w, s.a, s.b])].map(plain).join(' ; ');
    for (const x of text.replace(/(\d)…/g, '$1').match(NUMBER)) { const y = x.replace(/[.,]$/, ''); if (!wellWritten(y) && !text.includes(y + '…')) say(false, `number written ${y} in ${text}`); }
    say(!/mcg|µ|μ|\bug\b|undefined|NaN|null|\.\.|½/.test(text), 'wrong word in ' + text); say(!/\d\.\d{4}/.test(T), 'too many decimals: ' + T);
    if (kind === 'tabs') say(!/\d\.\d+ tablet/.test([q.answer, q.sense, ...q.way].map(plain).join(' ; ')), `${T}: part of a tablet as a number in ${text}`);
    /* the way: at most three lines, every "=" holds, the last gives the answer */
    say(q.way.length >= 1 && q.way.length <= 3, `${q.way.length} lines`);
    for (const l of q.way.map(plain)) { const m = /^(.+?) = ([^=]+?)(?:, so (.+))?$/.exec(l); if (!m) { say(/^[\d,]+ mL in [\d,]+ minutes$/.test(l), `${T}: line "${l}"`); continue; }
      try { const a = read(m[1]), b = read(m[2].replace(/ (left|gone)$/, '')), base = v => Object.entries(v.dim).reduce((x, [u, p]) => x * (SCALE[u] || 1) ** p, num(v.lo)); say(meets(a, b) || (!/[×÷[]/.test(m[1]) && Math.abs(base(a) / base(b) - 1) < 1e-9), `${T}: "${l}" is not true`); if (m[3]) say(same(near(me.E, me.p ?? 9), read(m[3]).lo), `${T}: "${l}"`); } catch (e) { say(false, `${T}: ${e.message}`); } }
    /* the units on both sides of every line are the same: 2 mg per kg × 8 kg = 16 mg, never 2 mg × 8 kg. Bare numbers say nothing and are left out */
    for (const l of q.way.map(plain)) { const m = /^(.+?) = ([^=]+?)(?: (?:left|gone))?(?:, so .+)?$/.exec(l); if (!m || !/[×÷[]/.test(m[1]) || /^tabs$/.test(kind) || / [×÷] \d+$/.test(m[1])) continue;
      const sort = v => { const o = {}; for (const x in v.dim) if (!/^(dose|lot)$/.test(x)) { const k = SORT[x] || x; o[k] = (o[k] || 0) + v.dim[x]; if (!o[k]) delete o[k]; } return JSON.stringify(Object.entries(o).filter(([k]) => k !== 'day').sort()); }, a = read(m[1].replace(/ a day(?= ×)/, '')), b = read(m[2].replace(/ a day$/, ''));
      if (sort(a) !== '[]' && sort(b) !== '[]') say(sort(a) === sort(b) || /^drops/.test(kind), `${T}: units of "${l}" do not fit: ${sort(a)} and ${sort(b)}`); if (/kg/.test(l)) say(/per kg/.test(l), `${T}: "${l}" hides "per kg"`); if (/= [\d,]+ drops$/.test(l)) say(/drops per mL/.test(l), `${T}: "${l}" hides "drops per mL"`); }
    { const l = plain(q.way.at(-1)).split(' = '); say(meets(read(l[0]), { lo: me.E, hi: me.E }), `${T}: last line ${l}`); }
    say(sensible(kind, me, q.sense), `${T} = ${me.right}: not a true estimate: ${plain(q.sense)}`);
    { const more = kind === 'inject' && num(me.r) > 1; say(!!q.stop === more && (!more || q.stop.startsWith(`This takes ${['', '', 'two', 'three'][Math.ceil(num(me.r))]} ampoules.`)), `${T}: ${q.stop}`); }
    const J = s => dose.judge(q, s); say(J(me.right).right && (me.right[0] !== '0' || !me.right[1] || J(me.right.slice(1)).right) && (!me.right.includes('.') || J(me.right.replace('.', ',')).right) && J(dose.fmt(Number(me.right))).right, `${T}: a right answer is refused`);
    /* what a student may type after each slip: rounded as asked, longer, or cut off */
    const mine = me.slips, typed = new Map(), add = (v, id) => { if (v.n && !same(v, me.A)) { const s = str(v); typed.set(s, (typed.get(s) || new Set()).add(id)); } };
    for (const id in mine) { ids.add(id); c.slips++; const x = mine[id]; if (['cut', 'up', 'less', 'more'].includes(id)) { add(x, id); continue; } const p = me.p ?? (ends(x) === 99 ? 2 : ends(x)); add(near(x, p), id); add(ends(x) === 99 ? near(x, p + 2) : x, id); if (ends(x) > p + 1) add(down(x, p + 1), id); }
    if (me.slips.less) { add(down(me.E, ends(me.A) - 1), 'less'); add(step1(down(me.E, ends(me.A) - 1), ends(me.A) - 1), 'less'); }
    for (const s of q.slips) say(mine[s.id] || s.id === 'less' && ends(me.A), `${T}: slip ${s.id} is not known here`);
    /* every typed number: all slips that give it are named, and every step on the card gives what the card says, in the unit it says */
    for (const [v, want] of typed) {
      const j = J(v); c.asked++; if (!say(j && !j.right, `${T}: ${v} counts as right`)) continue; if (j.slips.length > 1) c.meet++;
      for (const id of want) say(j.slips.some(s => s.id === id || (mine[s.id] && same(mine[s.id], mine[id]))), `${T}: ${v} comes from ${id}, the page says ${j.slips.map(s => s.id)}`);
      for (const s of j.slips) {
        c.steps++; const where = `${T}, typed ${v}, ${s.id}: "${plain(s.a)}" ${plain(s.made)}`;
        try {
          const g = made(s.made), t = N(v), name = GIVES[kind][s.id] ?? (kind === 'rate' && s.id === 'flip' ? /minutes\*\* on/.test(q.text) ? 'seconds per mL' : 'hours per mL' : q.unit), x = mine[s.id] && !/^(cut|up|less|more)$/.test(s.id) ? mine[s.id] : g.first.lo;
          say(same(g.last.lo, t), `${where}: not the number typed`); say(g.how ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].some(d => ends(t) <= d && same((g.how === 'so' ? near : down)(x, d), t)) : same(g.first.lo, x), `${where}: shortened wrongly`);
          const round = / to /.test(s.a); if (round) { const [a, b] = s.a.split(' to '); say(meets(read(a), { lo: me.E, hi: me.E }) && same(read(b).lo, t), `${where}: not the rounding typed`); } else say(meets(read(s.a), g.first), `${where}: the step gives ${num(read(s.a).lo)}`);
          const bareUnit = u => u.replace(/^(hour|minute|second|drop|tablet|lot)s?\b/, '$1'); say(bareUnit(g.unit) === bareUnit(name), `${where}: the unit should be "${name}"`); if (!round && name && !/^kg|conv/.test(kind) && name !== 'lots' && !(kind === 'tabs')) say(unitFits(kind, s.a, name), `${where}: the units in the step do not make ${name}`);
          if (name === '' && !/^kg|conv/.test(kind)) { const d = read(s.a).dim; say(!(Object.keys(d).length && unitFits(kind, s.a, q.unit)), `${where}: a unit is held back`); }
          if (mine[s.id] && !['cut', 'up', 'less', 'more'].includes(s.id)) say(meets(g.first, { lo: mine[s.id], hi: mine[s.id] }), `${where}: ${s.id} gives ${num(mine[s.id])}`);
          const h = made(j.good), b = / to /.test(s.b) ? s.b.split(' to ')[0] : s.b; say(meets(read(b), { lo: me.E, hi: me.E }) || (/ to |^\{[\d.,]+\}$/.test(s.b) && same(read(b).lo, me.A)), `${where}: the right step beside it, ${plain(s.b)}, does not give ${me.right}`); say(meets(h.first, { lo: me.E, hi: me.E }) && same(h.last.lo, me.A), `${where}: right side ${plain(j.good)}`);
          say(dose.FAMS[s.fam] && s.t && s.w && plain(s.a) !== plain(s.b), 'slip without words: ' + s.id);
        } catch (e) { say(false, `${where}: ${e.message}`); }
      }
    }
    /* a number that fits nothing is not given a name */
    { const x = (Number(me.right) * 7 + 3.137).toFixed(3).replace(/\.?0+$/, ''), j = J(x); say(!j.right && j.slips.every(s => ['cut', 'more', 'less'].includes(s.id) || Math.abs(s.x / Number(x) - 1) < .002), `${T}: ${x} was named ${j.slips.map(s => s.id)}`); }
  }
  return { ...c, known: known.size, ids: ids.size, faults };
}
if (!isMainThread) { for (const k of workerData) parentPort.postMessage(sums(k)); } else await main();

async function main() {
let bad = 0;
const ok = (name, good, seen = '') => { if (!good) bad++; console.log(`${good ? 'ok   ' : 'WRONG'} ${name}${good ? '' : '  <- ' + (typeof seen === 'string' ? seen : JSON.stringify(seen)).slice(0, 900)}`); };
const big = x => x.toLocaleString('en-AU'), J = (k, seed, x) => { const q = dose.make(k, seed), j = dose.judge(q, x); return { q, j, T: plain(q.text), ids: j.slips.map(s => s.id), cards: j.slips.map(s => `${plain(s.t)} | ${plain(s.a).replace(/[{}]/g, '')} | ${plain(s.made)}`) }; };

/* ---- a guess is not given a name: 1 for 16 mg is not "ten times too small" (1.6 is), and "÷ 4 mg per mL" keeps its unit ---- */
{
  const a = J('kgdose', 0, '1'), b = J('kgdose', 0, '1.6'), c = J('inject', 10, '3.2');
  ok('1 instead of 16 mg gets no name, 1.6 does', /2 mg per kg .* 8 kg/.test(a.T) && !a.j.right && !a.ids.length && b.ids.join() === 'little', [a.T, a.ids, b.ids]);
  const d = J('kgdose', 16, '0.02'), e = J('kgdose', 0, '2');
  ok('20 microgram per kg × 8 kg: 0.02 is the missing weight alone', d.j.slips.length === 1 && /20 microgram per kg .* 8 kg/.test(d.T), [d.T, d.ids]);
  ok('the corrected step keeps "per kg"', plain(e.j.slips[0].b) === '2 mg per kg {× 8 kg}', e.j.slips.map(s => s.b));
  ok('the right step divides by mg per mL', /÷} 4 mg per mL$/.test(plain(c.j.slips[0].b)), c.j.slips[0].b);
  ok('the way multiplies mg per kg by kg', plain(a.q.way[0]) === '2 mg per kg × 8 kg = 16 mg', a.q.way);
}

/* ---- the cases a stranger found, one by one: question, number typed, what the cards must say ---- */
{
  const CASES = [
    ['rate', 89, '50 mL runs in over 90 minutes', '34', ['Rounded too early | 0.56 × 60 | gives 33.6, so 34 mL per hour', 'Rounded up instead of to the nearest | 33.333… to 34 | gives 34 mL per hour']],
    ['rate', 89, '50 mL runs in over 90 minutes', '36', ['Rounded too early | 0.6 × 60 | gives 36 mL per hour']],
    ['rate', 2, '250 mL runs in over 45 minutes', '334', ['Rounded too early | 5.56 × 60 | gives 333.6, so 334 mL per hour', 'Rounded up instead of to the nearest | 333.333… to 334 | gives 334 mL per hour']],
    ['drops60', 0, '150 mL runs in over 7 hours', '22', ['Rounded too early | 0.36 × 60 | gives 21.6, so 22 drops per minute', 'Rounded up instead of to the nearest | 21.428… to 22 | gives 22 drops per minute']],
    ['inject', 1055, '30 mg. The ampoule holds 500 mg in 4 mL', '0.3', ['Rounded too early | 30 mg × 0.01 mL per mg | gives 0.3 mL', 'Rounded up, and too far | 0.24 to 0.3 | gives 0.3 mL']],
    ['inject', 1055, '30 mg. The ampoule holds 500 mg in 4 mL', '0.2', ['Rounded too far | 0.24 to 0.2 | gives 0.2 mL']],
    ['inject', 978, '70 mg. The ampoule holds 500 mg in 4 mL', '1', ['Rounded too far | 0.56 to 1 | gives 1 mL']],
    ['tabs', 5726, '0.25 mg. The tablets are 0.5 mg each', '0.125', ['Multiplied instead of divided | 0.25 mg × 0.5 mg | gives 0.125']],
    ['rate', 89, '50 mL runs in over 90 minutes', '38', ['90 minutes are not 1.3 hours | [50 mL|1.3 hours] | gives 38.461…, so 38 mL per hour']],
    ['liquid', 1, '1 g. The bottle says 250 mg in 5 mL', '5,000', ['The strength is missing | 1,000 mg × 5 mL | gives 5,000']],
    ['liquid', 1, '1 g. The bottle says 250 mg in 5 mL', '200', ['The point is one place off | 20 × 10 | gives 200 mL']],
    ['liquid', 1, '1 g. The bottle says 250 mg in 5 mL', '2', ['From g to mg is 1,000, not 100 | [100 mg|250 mg] × 5 mL | gives 2 mL']],
    ['liquid', 1, '1 g. The bottle says 250 mg in 5 mL', '50,000', ['Multiplied instead of divided | 1,000 mg × 50 mg per mL | gives 50,000']]];
  const off = []; for (const [k, seed, words, x, want] of CASES) { const r = J(k, seed, x); if (!(r.T.startsWith(words) || r.T.startsWith('The order is ' + words))) off.push(`${k} ${seed} is now "${r.T}"`); else if (r.j.right || JSON.stringify(r.cards) !== JSON.stringify(want)) off.push(`${r.T} typed ${x}: ${r.cards.join(' + ') || 'no slip'}`); }
  ok(`${CASES.length} cases from the stranger's list: rounded too early, both slips named, multiplied instead of divided`, !off.length, off);
}
{ const off = []; for (let i = 0; i < 300; i++) for (const k of ['drops20', 'drops60']) { const q = dose.make(k, i); for (const [id, u] of [['perhour', 'drops per hour'], ['mlhour', 'mL per hour']]) { const s = q.slips.find(s => s.id === id); if (!s) continue; const c = dose.judge(q, String(s.shown)).slips.find(x => x.id === id); if (!plain(c.made).endsWith(u)) off.push(plain(q.text) + ' ' + c.made); } } ok('drops per hour and mL per hour are never called drops per minute', !off.length, off); }
{ const w = [], note = (k, x, wrong, re) => { for (let i = 0; i < 40; i++) { const j = J(k, i, x).j; if (j.right !== wrong) { if (!re.test(j.note)) w.push([k, x, j.note]); return; } } w.push([k, x, 'never']); };
  note('kgdose', '.04', true, /^Write a zero before the point: 0\.04, not \.04\.$/); note('liquid', '7.70', true, /^Write no zero at the end: 7\.7\.$/); note('rate', '0,7', true, /^Write it with a point: 0\.7\.$/); note('tabs', '0.5', false, /in words: half a tablet/); note('tabs', '1.5', false, /in words: one and a half tablets/); note('tabs', '.125', true, /0\.125/); note('tabs', '2', false, /^$/); ok('.04 gets its note also when the answer is wrong, half a tablet is written in words', !w.length, w); }
{ const want = { '0.5': .5, '.5': .5, '0,5': .5, ',5': .5, '1,500': 1500, '1500': 1500, '1 500': 1500, '12,500.5': 12500.5, '0,125': .125, '2.50': 2.5, '5.': 5, '1½': 1.5, '½': .5, '': null, 'abc': null, '-5': null, '1.2.3': null, '5 mg': null, '.': null, '1e3': null, '1/2': null, '0x10': null };
  const off = Object.entries(want).filter(([s, v]) => (dose.parse(s)?.v ?? null) !== v); ok('typing: 0.5, .5 and 0,5 are one number, words are none', !off.length, off); }
{ const w = []; for (const fam of Object.keys(dose.FAMS)) if (!kinds.some(k => [1, 2, 3, 4, 5, 6, 7, 8].some(n => dose.trains(dose.make(k, n * 977), fam)))) w.push(fam); ok('every one of the ten kinds of slip can be trained', !w.length && Object.keys(dose.FAMS).length === 10, w); }

/* the sums in two threads, the page beside them */
const results = []; const work = Promise.all([['liquid', 'tabs', 'conv', 'kgdose'], ['inject', 'kgday', 'left'], ['rate', 'drops20', 'drops60']].slice(0, 3).map(list => new Promise((yes, no) => { const w = new Worker(me, { workerData: list }); w.on('message', r => results.push(r)); w.on('error', no); w.on('exit', yes); }))).then(() => console.log(`      sums done after ${Math.round((Date.now() - t0) / 1000)} s`));
await page(ok).catch(e => ok('the page test ran to its end', false, e.stack));
await work.catch(e => ok('the sums ran to their end', false, e.stack));
const T = { slips: 0, steps: 0, meet: 0, known: 0, asked: 0 };
for (const k of kinds) { const r = results.find(r => r.kind === k); if (!r) { ok(`${k}: checked`, false, 'no result'); continue; } for (const x in T) T[x] += r[x]; ok(`${k}: ${big(PER)} questions, ${big(r.known)} different, ${r.inexact} to round, ${r.ids} slips, ${big(r.steps)} shown steps worked out again`, !r.faults.length && r.known > 40, r.faults); }
ok(`${big(PER * kinds.length)} questions, ${big(T.known)} different; ${big(T.asked)} wrong numbers typed, ${big(T.meet)} of them fit more than one slip and all are named`, T.known >= 5000 && T.meet > 500, T);
{ const of = k => results.find(r => r.kind === k) || {}, w = ['tabs', 'liquid', 'inject'].map(k => [k, of(k).odd / PER, of(k).two / PER]), s = of('inject').stop / PER; ok(`orders like 0.025 mg or 2,500 microgram: ${w.map(([k, o]) => `${k} ${(o * 100).toFixed(1)}%`).join(', ')}; two units in one question about every second time; more than one ampoule in ${(s * 100).toFixed(0)}%`, w.every(([, o, t]) => o > 0 && o < .08 && t > .3) && s > 0 && s < .1, w); }
console.log(`${bad ? bad + ' WRONG' : 'all right'}, ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(bad ? 1 : 0);
}

/* ---- 2. the page ---- */
async function page(ok) {
  const { chromium } = createRequire('/')('playwright');
  const server = http.createServer((q, r) => { r.writeHead(q.url === '/' ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); r.end(q.url === '/' ? html : ''); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/`, KEY = 'dose-trainer-2', SCORES = KEY + '-scores';
  const browser = await chromium.launch(), trouble = [];
  const open = async (w = 360, h = 740, init) => {
    const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 900, hasTouch: w < 900, reducedMotion: 'reduce', locale: 'en-AU' }); if (init) await c.addInitScript(init);
    const p = await c.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', e => trouble.push(e.message)); p.on('console', m => { if (m.type() === 'error') trouble.push(m.text()); }); p.on('request', r => { if (r.url() !== url && !/^data:/.test(r.url())) trouble.push('asked for ' + r.url()); });
    await p.goto(url); return p;
  };
  const see = p => p.evaluate(() => { const t = s => document.querySelector(s)?.innerText.replace(/\u00a0/g, ' ').replace(/\s*\n\s*/g, ' ').trim() ?? null, box = s => document.querySelector(s)?.getBoundingClientRect().bottom ?? null;
    return { q: t('#qtext'), rule: t('#rule'), unit: t('.field span'), count: t('#count'), lead: t('#lead'), verdict: t('#verdict'), told: t('.told'), lines: document.querySelectorAll('#card > div .lines li').length, end: t('.end'), note: t('#note'), noteOn: !document.querySelector('#note').hidden, focus: document.activeElement.id, draft: document.querySelector('#answer')?.value ?? null, scores: document.querySelector('#rounds').hidden ? null : t('#scores'), example: document.querySelector('#example') ? document.querySelector('#example').open : null,
      marks: [...document.querySelectorAll('#pack li')].map(l => l.classList.contains('right') ? '+' : l.classList.contains('wrong') ? '-' : '.').join(''), wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight, check: box('#check'), next: box('#next'), scroll: scrollY, big: document.querySelectorAll('.end .btn').length }; });
  const memory = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY), put = async (p, s, key = KEY) => { await p.evaluate(([k, s]) => localStorage.setItem(k, s), [key, typeof s === 'string' ? s : JSON.stringify(s)]); await p.reload(); };
  const small = p => p.evaluate(() => [...document.querySelectorAll('button,input,summary,a[href]')].filter(e => e.checkVisibility() && !(e.matches('a') && e.closest('p'))).map(e => [e.innerText || e.id, e.getBoundingClientRect()]).filter(([, b]) => b.height < 44 || b.width < 44).map(([t]) => t));
  const answer = async (p, s) => { await p.fill('#answer', s); await p.press('#answer', 'Enter'); }, pic = async (p, name) => { if (shots) await p.screenshot({ path: path.join(shots, name + '.png') }); };
  const state = (qs, more = {}) => ({ v: 2, mode: qs.length === 5 ? 'five' : 'ten', fam: qs.length === 5 ? 'flip' : '', qs, a: qs.map(() => null), i: 0, draft: '', todo: [], ...more }), slipText = (q, id) => String(q.slips.find(z => z.id === id).shown);

  /* a student with a phone: a round, its end, the drills one after another, the next round */
  async function student() {
    const p = await open(); let s = await see(p);
    ok('first screen: one question, its field with the unit, Check, nothing to choose; the word slip is explained', s.count === 'Question 1 of 10' && s.q && s.rule && s.unit && s.check < 740 && s.marks === '..........' && !s.noteOn && s.wide <= 0 && /the slip, the step that went wrong/.test(s.lead) && s.scores === null, s);
    ok('keyboard for decimals, every control 44 px or more', await p.evaluate(() => document.querySelector('#answer').inputMode === 'decimal') && !(await small(p)).length, await small(p));
    { const shut = s.example; await p.click('#example summary'); const e = await p.evaluate(() => document.querySelector('#example').innerText.replace(/\u00a0/g, ' ')); ok('question 1 offers one worked example: closed until tapped, with other numbers, its estimate and what a slip looks like', shut === false && /=/.test(e) && /Does this make sense\?/.test(e) && /And a slip\? Type [\d.,]+, and the page would say/.test(e) && !e.includes(s.q), e); await pic(p, 'example'); await p.click('#example summary'); }
    { const wrong = []; for (const x of ['', 'abc', '-5', '1.2.3', '5 mg']) { await answer(p, x); const e = await p.evaluate(() => [document.querySelector('.err').innerText, document.querySelector('.err').getAttribute('role'), document.querySelector('#answer').getAttribute('aria-invalid')]); if (!e[0] || e[1] !== 'alert' || e[2] !== 'true' || (await see(p)).marks !== '..........') wrong.push([x, e]); } ok('words, minus and nothing get a hint and cost nothing', !wrong.length, wrong); }
    await p.fill('#answer', '12.3'); await p.reload(); ok('a reload keeps a number typed but not checked', (await see(p)).draft === '12.3');

    const count = {}, wrong = [], say = (c, w) => { if (!c) wrong.push(w); }, seenKinds = new Set(); let marks = '', writing = 0;
    for (let i = 0; i < 10; i++) {
      const mem = await memory(p), [kind, seed] = mem.qs[mem.i]; s = await see(p); seenKinds.add(kind); const m = solve(kind, s.q, s.rule), q = dose.make(kind, seed), add = f => { count[f] = (count[f] || 0) + 1; };
      say(s.count === `Question ${i + 1} of 10` && s.verdict === null && (s.example === null) === (i > 0), `${i}: ${s.count}`);
      const plan = i === 4 ? 'odd' : i === 7 ? 'ask' : i % 3 === 0 ? 'right' : 'slip'; let j, typed;
      if (plan === 'right') { typed = m.right; const way = writing++ % 4; if (way === 1) typed = typed.replace('.', ','); if (way === 2) typed = typed.replace(/^0\./, '.'); if (way === 3 && typed.includes('.')) typed += '0'; await answer(p, typed); marks += '+'; }
      else if (plan === 'ask') { await p.click('form .quiet'); marks += '-'; add('k:' + kind.replace('drops60', 'drops20')); }
      else if (plan === 'odd') { await answer(p, typed = '77777.7'); marks += '-'; add('k:' + kind.replace('drops60', 'drops20')); }
      else { typed = slipText(q, ['flip', 'whole', 'nokg', 'back'].find(k => m.slips[k] && q.slips.some(z => z.id === k)) || q.slips[0].id); await p.fill('#answer', typed); await p.click('#check'); marks += '-'; j = dose.judge(q, typed); new Set(j.slips.map(z => z.fam)).forEach(add); }
      s = await see(p); say(s.focus === 'verdict' && s.marks === marks.padEnd(10, '.') && s.verdict.includes(plain(q.answer)), `${i} ${plan}: ${JSON.stringify(s)}`); say(s.lines <= 3 && s.next <= 740 && s.wide <= 0, `${i}: ${s.lines} lines, next at ${s.next}`);
      say(s.told.includes('Does this make sense? ' + plain(q.sense)), `${i}: no estimate in ${s.told}`);
      if (plan === 'right') say(/^Right/.test(s.verdict), s.verdict); if (plan === 'ask') say(/way/.test(s.verdict) && s.lines >= 1, s.verdict); if (plan === 'odd') say(/No usual slip gives 77,777.7/.test(s.verdict) && s.lines >= 1, s.verdict);
      if (plan === 'slip') for (const z of j.slips) say((s.verdict + s.told).includes(plain(z.t)) && s.told.includes(plain(z.made)) && (j.slips.length > 1 || (s.told.includes('Your step') && s.told.includes('Right step') && s.told.includes(plain(j.good)))), `${i} ${z.id} ${typed}: ${s.verdict} | ${s.told}`);
      await p.reload(); const again = await see(p); say(again.verdict === s.verdict && again.told === s.told && again.marks === s.marks && again.q === s.q, `${i}: a reload changed the answer`);
      if (i % 2) await p.click('#next'); else { await p.focus('#verdict'); await p.press('#verdict', 'Enter'); }
      if (i < 9) { await p.waitForSelector('#answer'); say((await see(p)).focus === 'answer', `${i}: the field is not ready to type`); }
    }
    ok('a round of ten through the page: verdict, slips, steps, three lines, estimate, Next in reach, a reload after each', !wrong.length, wrong); ok('a round holds every kind once', seenKinds.size === kinds.length, [...seenKinds]);

    const name = f => f.startsWith('k:') ? dose.KINDS[f.slice(2)] : dose.FAMS[f][0], list = p => p.evaluate(() => [document.querySelector('.most strong')?.innerText, ...[...document.querySelectorAll('.then button')].map(b => b.innerText)].filter(Boolean));
    s = await see(p); const all = Object.keys(count), first = await list(p), most = Math.max(...Object.values(count)), good = [...marks].filter(c => c === '+').length;
    ok(`the end: ${good} of 10, all ${all.length} weak kinds, the most frequent first, one clear button`, s.end.includes(`${good} of 10 right`) && JSON.stringify([...first].sort()) === JSON.stringify(all.map(name).sort()) && all.some(f => name(f) === first[0] && count[f] === most) && s.big === 1 && s.focus === 'ending' && s.wide <= 0 && !/left over|no slip found/i.test(s.end), { count, first, end: s.end });
    ok(`the page is ${(s.tall / 740).toFixed(1)} phone screens at its longest`, s.tall <= 3 * 740, String(s.tall)); await pic(p, 'end'); ok('controls at the end are 44 px or more', !(await small(p)).length, await small(p));
    ok('the score of the round is kept, once', s.scores === `${good} of 10`, s.scores); await p.reload(); { const r = await see(p); ok('a reload keeps the end and counts nothing twice', r.end === s.end && r.scores === s.scores); }

    /* the drills: first one done, second one not, the others wait */
    { const w = []; let left = first;
      for (const pass of [true, false]) {
        await p.click('.end .btn'); const d = await see(p), m = await memory(p); if (d.scroll !== 0 || !d.lead.startsWith(`Training: ${left[0]}`) || d.count !== 'Question 1 of 5' || m.qs.length !== 5 || d.focus !== 'lead') w.push(d); await pic(p, 'drill');
        for (let i = 0; i < 5; i++) { const [k, seed] = m.qs[i], q = dose.make(k, seed), now = await see(p), z = q.slips.find(x => x.fam === m.fam && !x.weak); if (!m.fam.startsWith('k:') && !z) w.push(`${k} cannot train ${m.fam}`); if (i === 2) { await p.reload(); if ((await see(p)).lead !== now.lead) w.push('a reload forgets what is trained'); } if (!pass && i > 2) { if (z) await answer(p, String(z.shown)); else await p.click('form .quiet'); } else await answer(p, solve(k, now.q, now.rule).right); await p.click('#next'); }
        const e = await see(p), l = await list(p), rest = left.slice(1); if (pass ? JSON.stringify(l) !== JSON.stringify(rest) || !/5 of 5 right/.test(e.end) : !rest.every((x, i) => l[i] === x) || l.at(-1) !== left[0] && !l.includes(left[0]) || !/3 of 5 right/.test(e.end) || !/stays on your list/.test(e.end)) w.push({ pass, left, l, end: e.end }); if (e.scores !== s.scores) w.push('a drill counts as a round'); await pic(p, pass ? 'drill-done' : 'drill-again'); left = l;
      }
      ok('drills: opens at the top and says what it trains; a done kind leaves the list, the others wait, a slip that came back goes to the back', !w.length, w); }

    /* six more rounds: the last five scores stay, and can be cleared */
    { const w = []; for (let r = 0; r < 6; r++) { const qs = kinds.map((k, i) => [k, 100 * r + i]); await put(p, state(qs, { a: qs.map(([k, n], i) => i === 9 ? null : i < r ? '?' : String(dose.make(k, n).A)), i: 9 })); await answer(p, String(dose.make(...qs[9]).A)); await p.click('#next'); }
      const five = await see(p); if (five.scores !== '9, 8, 7, 6, 5 of 10, newest last') w.push(five.scores); await p.reload(); await p.click('#rounds summary'); if (await p.locator('#past li').count() !== 5) w.push('not five lines'); await pic(p, 'scores'); await p.click('#wipe'); if (await p.evaluate(k => localStorage.getItem(k), SCORES) !== '[]') w.push('not cleared'); await p.click('#wipe'); if ((await see(p)).scores !== five.scores) w.push('not brought back'); await p.click('#wipe'); await p.reload(); if ((await see(p)).scores !== null) w.push('back after a reload'); ok('the last five rounds with their score, to clear and to bring back', !w.length, w);
      const b = []; for (const x of ['{', 'null', '7', '[null,{"g":99}]', '[{"g":3,"t":"x","id":1}]', '[{"g":3,"t":1e99,"id":1}]']) { await put(p, x, SCORES); const r = await see(p); if ((!r.q && !r.end) || r.scores !== null || r.noteOn) b.push([x, r.scores, r.note]); } ok('broken scores are left out and disturb nothing', !b.length, b); }
    { const qs = kinds.map((k, i) => [k, 50 + i]), a = qs.map(([k, n]) => String(dose.make(k, n).A)); await put(p, state(qs, { a, i: 10 })); s = await see(p); ok('ten of ten says so and offers a new round', /10 of 10 right/.test(s.end) && /No slip/.test(s.end) && /New round of ten/.test(s.end) && s.big === 1, s.end);
      await put(p, state(qs, { a: a.map((x, i) => i < 3 ? x : null), i: 3 })); const q = (await see(p)).q; await p.click('#fresh'); const n = await see(p); await p.click('#fresh'); const b = await see(p); ok('a new round can be taken back', n.marks === '..........' && n.scroll === 0 && b.q === q && b.marks === '+++.......', [n.marks, b.marks]); }
    await p.context().close();
  }

  /* what the stranger saw, in the page itself; storage that is broken, tampered with or shut; other screens */
  async function stranger() {
    let p = await open(), s; const one = async (kind, seed, typed) => { const qs = kinds.map((k, i) => i ? [k, 9] : [kind, seed]); await put(p, state(qs)); if (typed === '?') await p.click('form .quiet'); else await answer(p, typed); return see(p); }, has = (s, ...l) => l.filter(x => !(s.verdict + ' ' + s.told).includes(x));
    { const w = []; w.push(...has(await one('rate', 89, '34'), 'Two slips give this number', 'Both fit', 'gives 33.6, so 34 mL per hour', 'gives 34 mL per hour', 'Rounded too early', 'Rounded up instead of to the nearest')); await pic(p, 'two');
      w.push(...has(await one('inject', 1055, '0.3'), '0.24 to 0.3', 'gives 0.3 mL', '30 mg × 0.01 mL per mg')); w.push(...has(await one('tabs', 5726, '.125'), 'Not 0.125, but half a tablet', 'Multiplied instead of divided', 'gives half a tablet', 'Write a zero before the point: 0.125, not .125.')); await pic(p, 'mult');
      w.push(...has(await one('tabs', 5726, '0.5'), 'Right half a tablet', 'On a chart write it in words: half a tablet.', '= 0.5, so half a tablet')); await pic(p, 'half'); w.push(...has(await one('drops60', 0, '1286'), 'That is drops per hour', 'drops per hour', 'With 60 drops per mL, drops per minute is the same number'));
      const n = [...Array(400).keys()].find(i => dose.make('inject', i).stop); w.push(...has(await one('inject', n, String(dose.make('inject', n).A)), 'Right', 'ampoules. More than one is a reason to stop and check the order', 'own advice')); await pic(p, 'ampoules'); w.push(...has(await one('inject', n, '?'), 'ampoules. More than one'));
      const d = [...Array(50).keys()].find(i => { const z = dose.make('drops20', i).slips.find(z => z.id === 'factor'); return z && Number.isInteger(z.x); }); w.push(...has(await one('drops20', d, slipText(dose.make('drops20', d), 'factor')), 'Two slips give this number', 'Worked with 60 drops per mL', 'Stopped at mL per hour', 'mL per hour'));
      ok("the stranger's cases on the page: both slips, true steps, right units, half a tablet in words, more than one ampoule", !w.length, w);
      const f = await p.evaluate(() => { document.querySelectorAll('.foot details').forEach(d => { d.open = true; }); return document.querySelector('.foot').innerText.replace(/\u00a0/g, ' '); }); const no = [/0\.025 mg or 2,500 microgram/, /preferably as whole numbers/, /Principle 11/, /“half” in words, not 0\.5 or ½ \(Principle 13\)/, /Not covered here, though a test may ask it: mg per hour into mL per hour, doses in units, powder/, /more than 3 tablets or vials required then QUESTION the dose/, /its own advice, not a rule/, /last five scores stay in this browser/, /A slip is one step that went wrong/].filter(x => !x.test(f)); ok('the closed parts say how a real order is written, where the rules come from and what is not covered', !no.length, no.map(String)); }
    { const m = state(kinds.map(k => [k, 5])), w = []; const cases = ['{', 'null', '[]', '7', '"x"', '{}', { ...m, v: 1 }, { ...m, qs: [] }, { ...m, qs: m.qs.map(() => ['constructor', 1]) }, { ...m, qs: m.qs.map(q => [q[0], -1]) }, { ...m, qs: m.qs.map(q => [q[0], 1.5]) }, { ...m, a: null }, { ...m, a: ['1'] }, { ...m, i: 99 }, { ...m, i: 4 }, { ...m, i: '0' }, { ...m, a: ['<b>', ...m.a.slice(1)] }, { ...m, a: [{}, ...m.a.slice(1)] }, { ...m, fam: 'toString' }, { ...m, mode: 'five' }, { ...state(m.qs.slice(0, 5)), fam: 'k:toString' }, { ...state(m.qs.slice(0, 5)), fam: '' }];
      for (const c of cases) { await put(p, c); s = await see(p); if (!s.q || s.check === null || s.marks !== '..........' || !/could not be read/.test(s.note || '')) w.push([c, s.note]); } await p.reload(); s = await see(p); if (!s.q || s.noteOn) w.push('the note stays'); ok(`${cases.length} broken saved rounds: a new question each time, and a line that says so`, !w.length, w);
      await put(p, { ...m, draft: { a: 1 }, todo: ['toString', 5, 'flip', 'k:constructor'] }); s = await see(p); ok('a broken draft or list costs only itself', s.q && s.draft === '' && !s.noteOn, s); }
    { const q = await open(360, 740, () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); }); s = await see(q); await answer(q, '77777.7'); const b = await see(q); ok('a browser that stores nothing: it works and says so', s.q && /does not keep/.test(s.note) && /No usual slip/.test(b.verdict), s); await q.context().close(); }
    await p.context().close(); const wide = [];
    for (const [w, h] of [[320, 568], [360, 740], [740, 360], [1280, 800]]) { p = await open(w, h);
      for (const [i, k] of kinds.entries()) { const q = dose.make(k, 300 + i + w), z = [...q.slips].sort((a, b) => dose.judge(q, String(b.shown)).slips.length - dose.judge(q, String(a.shown)).slips.length)[i % 2 ? 0 : (w + i) % q.slips.length], qs = kinds.map(x => [x, 300 + i]); qs[0] = [k, 300 + i + w]; await put(p, state(qs)); s = await see(p); if (s.wide > 0 || (h !== 568 && s.check > h)) wide.push([w, k, 'question', s.wide, s.check]); await answer(p, String(z.shown)); s = await see(p);
        const out = await p.evaluate(() => [...document.querySelectorAll('#card *')].filter(e => { const b = e.getBoundingClientRect(), c = e.closest('.steps > div')?.getBoundingClientRect(); return b.width && !e.closest('.sr') && (b.right > innerWidth + .5 || b.left < 0 || (c && b.right > c.right + 1)); }).map(e => e.className + ':' + e.textContent.slice(0, 40))); if (s.wide > 0 || out.length || !s.verdict || s.next > h || s.tall > 3 * h && h > 500) wide.push([w, k, z.id, s.next, s.tall, out]); }
      await p.context().close(); }
    ok('320 px, 360 px, sideways and desk: ten kinds, questions and answers, nothing sticks out, Next is in reach', !wide.length, wide);
  }
  try { await Promise.all([student(), stranger()].map(x => x.catch(e => ok('the page test ran to its end', false, e.stack)))); ok('no script error, nothing asked from the network', !trouble.length, trouble); console.log(`      page done after ${Math.round((Date.now() - t0) / 1000)} s`); } finally { await browser.close(); server.close(); }
}
