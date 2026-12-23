// FILM: the plumbing for a film of a page, without a look. film.mjs turns the page that loads this into an mp4; its first lines say how.
//   <iframe src="index.html"></iframe> <h1 data-from="0" data-to="2.4">Pull a peg.</h1> <script src="../tools/film.js"></script>
//   const app = page(document.querySelector('iframe'));
//   film({ seconds: 15, size: [1080, 1920], hands: [{ from: 1, to: 2.2, at: () => app.point('#peg'), by: () => [60, -90] }], draw(t) { app.zoom(1 + ramp(t, 3, 4)); } });
// seconds: the length. size: pixels of the film; the page itself is 3/8 of that wide (405 for 1080), or `wide`. date: what the page takes for today, in Sydney time on every computer.
// warm: seconds the page runs before the film begins, 2 without a word from you; its own opening show is stopped first, unless you write show: true. draw(t): called for every picture, with the second of the film.
// hands: real touches. at() and by() answer in film pixels of the page (CSS px) when the touch begins. A tap: { from: 2, to: 2.12, at }.
// sound: [{ file: 'x.wav', at: 0, gain: .6 }], beside film.html. Opened in a browser, the page plays by itself without the hand.
const lerp = (a, b, t) => a + (b - a) * t, ease = x => x * x * (3 - 2 * x), ramp = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
// The page inside. point('#id' or element or [x, y] of the page) says where that is in the film right now; run('code') reaches the page's own names.
const page = frame => { const app = { frame, get win() { return frame.contentWindow; }, get doc() { return frame.contentDocument; }, run: code => frame.contentWindow.eval(code),
  el: s => typeof s === 'string' ? frame.contentDocument.querySelector(s) : s,
  point(s, dx = .5, dy = .5) { const f = frame.getBoundingClientRect(), k = f.width / frame.offsetWidth; let p = s; if (!Array.isArray(s)) { const e = app.el(s); if (!e) throw new Error('nothing there: ' + s); const r = e.getBoundingClientRect(); p = [r.left + r.width * dx, r.top + r.height * dy]; } return [f.left + p[0] * k, f.top + p[1] * k]; },
  // zoom(1.6, [200, 300]): 1.6 times as large, with that point of the page staying in place. The page is drawn anew at that size, only a canvas gets softer.
  zoom(k, [x, y] = [frame.offsetWidth / 2, frame.offsetHeight / 2], dx = 0, dy = 0) { frame.style.transformOrigin = `${x}px ${y}px`; frame.style.transform = `translate(${dx}px, ${dy}px) scale(${k})`; } }; return app; };
function film(how) {
  document.querySelector('meta[name=viewport]').content = 'width=device-width,minimum-scale=1,maximum-scale=1';   // else a phone zooms out when the page inside is enlarged
  const finger = document.createElement('i'), hands = (how.hands || []).map(h => ({ ...h })); let last = null;
  finger.style.cssText = 'position:fixed;left:-23px;top:-23px;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 0 2px rgba(255,255,255,.95),0 3px 14px rgba(0,0,0,.45);opacity:0;pointer-events:none;z-index:99'; document.body.append(finger);
  const words = [...document.querySelectorAll('[data-from]')].map(e => ({ e, a: +e.dataset.from, b: e.dataset.to === undefined ? Infinity : +e.dataset.to, way: e.dataset.way || 'rise' }));
  // Words come in .18 s and go in .12 s. data-way="rise" (default), "cut" (at once) or "own" (only shown and hidden; your draw() moves them).
  const say = t => { for (const w of words) { const on = t >= w.a - 1e-6 && t < w.b, i = w.way === 'rise' ? Math.min(1, (t - w.a) / .18 + .15) : 1, o = w.way === 'rise' ? Math.min(1, (w.b - t) / .12) : 1; w.e.style.visibility = on ? 'visible' : 'hidden'; if (w.way !== 'own') { w.e.style.opacity = on ? Math.max(0, Math.min(i, o)) : 0; w.e.style.translate = on ? `0 ${(1 - ease(i)) * 14}px` : ''; } } };
  const spot = (h, t) => { h.start ||= h.at(); h.go ||= h.by ? h.by() : [0, 0]; const k = (h.ease || ease)(Math.min(1, Math.max(0, (t - h.from) / (h.to - h.from)))); return [h.start[0] + h.go[0] * k, h.start[1] + h.go[1] * k]; };
  window.FILM = { ...how, hand(t) {
    const h = hands.find(h => t >= h.from - 1e-6 && t < h.to), next = hands.find(h => t < h.from && t > h.from - .5), before = hands.findLast(h => t >= h.to && t < h.to + .35); let p = null, o = 0, s = 1;
    if (h) { p = spot(h, t); o = 1; s = .8; } else if (next) { p = next.at(); const k = ramp(t, next.from - .5, next.from - .05); if (before) p = p.map((v, i) => lerp(spot(before, 1e9)[i], v, k)); else p = [p[0] + (1 - k) * 26, p[1] + (1 - k) * 60]; o = before ? 1 : k; s = lerp(1.15, 1, k); } else if (before) { p = spot(before, 1e9); o = 1 - ramp(t, before.to + .05, before.to + .35); }
    if (p) finger.style.transform = `translate(${p[0]}px,${p[1]}px) scale(${s})`; finger.style.opacity = how.finger === false ? 0 : o; last = h || last; return { down: !!h, x: p?.[0] || 0, y: p?.[1] || 0 }; } };
  const start = window.__film ? (how.warm ?? 2) * 1000 : performance.now() + 300, turn = now => { const t = (now - start) / 1000; if (t >= -1e-6) { say(t); how.draw?.(Math.max(0, t)); } if (t < how.seconds + .1 || window.__film) requestAnimationFrame(turn); };
  say(0); requestAnimationFrame(turn);
}
