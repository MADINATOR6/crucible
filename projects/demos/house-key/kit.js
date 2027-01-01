// KIT: the care nobody sees and everybody feels. No look, no layout, no controls: those come from the job.
// Load it with <script src="kit.js"> before your own script, or paste it there when the page must be one file.
// harbour.html shows every part in use. Take what the job needs and delete the rest.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)');                         // calm.matches: this visitor asked for less motion
const keep = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

// DRAWING. loop(draw) calls draw(seconds since the last picture, clock in seconds) while draw answers true, "something still moves".
// At most .25 s at once: a smaller limit shows a slow computer slow motion, a larger one lets a long pause jump.
// It draws slower when nobody has touched the page for 8 seconds and never in a hidden tab. wake() starts it again.
let kitDraw = () => false, kitRequest = 0, kitLast = 0, kitTouched = 0, kitTimes = [], kitSharp = 1; const kitFits = [];
const wake = () => { kitRequest ||= requestAnimationFrame(kitFrame); };
const loop = draw => { kitDraw = draw; wake(); };
function kitFrame(now) {
  kitRequest = 0; if (document.hidden) { kitLast = 0; return; }
  const idle = now - kitTouched > 8000; if (kitLast && idle && now - kitLast < 30) return wake();
  const ms = kitLast ? now - kitLast : 16; kitLast = now;
  if (!idle && kitTimes.push(ms) === 40) {                                           // a slow machine gets a softer picture, not a slower one
    const mean = kitTimes.reduce((a, b) => a + b) / 40, next = mean > 23 ? Math.max(.5, kitSharp * .86) : mean < 17.6 ? Math.min(1, kitSharp * 1.12) : kitSharp;
    kitTimes = []; if (next !== kitSharp) { kitSharp = next; for (const fit of kitFits) fit(); }
  }
  if (kitDraw(Math.min(.25, ms / 1000), now / 1000)) wake(); else kitLast = 0;
}
// surface(canvas, size) keeps a canvas as sharp as the screen and the machine allow, and calls size(width, height, ratio) at every change.
// 2D: size = (w, h, r) => { canvas.width = w * r; canvas.height = h * r; pen.setTransform(r, 0, 0, r, 0, 0); }
// three.js: size = (w, h, r) => { renderer.setPixelRatio(r); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
function surface(canvas, size) {
  const fit = () => size(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight), Math.min(2, devicePixelRatio || 1) * kitSharp);
  kitFits.push(fit); fit(); new ResizeObserver(() => { fit(); kitDraw(0, performance.now() / 1000); wake(); }).observe(canvas);
}
for (const [what, on] of [['visibilitychange', document], ['change', calm]]) on.addEventListener(what, wake);

// A VALUE WITH WEIGHT. SHOW: the page moves something itself. PRESS: after a button, a little bounce. HAND: while a finger leads.
// const hour = spring(12); hour.set(17, PRESS); in draw: const moves = hour.step(dt), and read hour.x
const SHOW = [3.3, .86], PRESS = [6.2, .66], HAND = [13, 1];
const spring = x => ({ x, to: x, v: 0, how: SHOW, set(to, how = SHOW) { this.to = to; this.how = how; if (calm.matches) { this.x = to; this.v = 0; } wake(); },
  step(dt) { const [w, z] = this.how; for (let left = dt; left > 0; left -= 1 / 120) { const h = Math.min(left, 1 / 120); this.v += (w * w * (this.to - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h; } return Math.abs(this.to - this.x) + Math.abs(this.v) > 1e-3; } });

// THE HAND. drag(element, move, tap): move(event, dx, dy) while a finger or the mouse leads, tap(event) when it moved less than 6 pixels.
// On a page that goes on below a wide scene, write touch-action: pan-y for the scene in your CSS, or a phone cannot scroll past it.
// The first finger leads until it is lifted; a second one is not listened to. A finger that got lost does not block the next one.
document.head.prepend(Object.assign(document.createElement('style'), { textContent: '@layer kit { [data-drag] { touch-action: none } }' }));   // the first layer is the weakest: every rule of yours wins
function drag(element, move, tap) {
  let from = null; element.dataset.drag = ''; const on = (type, f) => element.addEventListener(type, e => { if (from?.id === e.pointerId) f(e); });
  element.addEventListener('pointerdown', e => { if (e.button || from && element.hasPointerCapture(from.id)) return; from = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; element.setPointerCapture(e.pointerId); });
  on('pointermove', e => { const dx = e.clientX - from.x, dy = e.clientY - from.y; if (from.far ||= Math.hypot(dx, dy) > 6) { move?.(e, dx, dy); wake(); } });
  on('pointerup', e => { if (!from.far) tap?.(e); from = null; wake(); });
  on('lostpointercapture', () => { from = null; });   // also after a cancelled touch
  element.addEventListener('dragstart', e => e.preventDefault());   // else a mouse carries the picture away and the browser ends the drag
}

// THE SHOW. show([700, () => …], [3200, () => …]): the page shows itself once and stops for good at the first real touch, key, click
// or wheel. With less motion only the last step happens, at once.
const FIRST = ['pointerdown', 'keydown', 'wheel', 'click'];   // click: a screen reader sends nothing else
for (const t of FIRST) addEventListener(t, () => { kitTouched = performance.now(); wake(); }, { capture: true, passive: true });
function show(...steps) {
  if (calm.matches) return steps.at(-1)[1]();
  const timers = steps.map(([ms, act]) => setTimeout(act, ms)), stop = e => { if (!e.isTrusted) return; timers.forEach(clearTimeout); for (const t of FIRST) removeEventListener(t, stop, true); };
  for (const t of FIRST) addEventListener(t, stop, { capture: true, passive: true });
}

// SOUND without files, only where the job wants it. const air = sound(button, a => { sea = a.noise('lowpass', 420, .1); });
// The button switches it, it starts silent, and it is quiet in a hidden tab. air.chime(587) plays a note while it is on.
function sound(button, tune) {
  let audio, out; const a = { on: false,
    noise(type, hz, level) { const n = audio.sampleRate * 2, b = audio.createBuffer(1, n, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = new AudioBufferSourceNode(audio, { buffer: b, loop: true }), f = new BiquadFilterNode(audio, { type, frequency: hz }), g = new GainNode(audio, { gain: level }); s.connect(f).connect(g).connect(out); s.start(); return to => g.gain.setTargetAtTime(to, audio.currentTime, .2); },
    chime(hz) { if (!a.on) return; for (const [part, level] of [[1, .12], [2.01, .05], [3.02, .025]]) { const t = audio.currentTime, o = new OscillatorNode(audio, { frequency: hz * part }), g = new GainNode(audio, { gain: 0 }); g.gain.linearRampToValueAtTime(level, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6 / part); o.connect(g).connect(out); o.start(); o.stop(t + 1.7); } },
    set(want) { a.on = want; if (want && !audio) { audio = new AudioContext(); out = new GainNode(audio, { gain: 0 }); out.connect(audio.destination); tune?.(a); } if (audio) { audio.resume(); out.gain.setTargetAtTime(want ? .7 : 0, audio.currentTime, .15); } button.textContent = want ? 'Sound on' : 'Sound off'; button.setAttribute('aria-pressed', want); } };
  document.addEventListener('visibilitychange', () => audio && (document.hidden ? audio.suspend() : audio.resume()));
  button.addEventListener('click', () => a.set(!a.on)); a.set(false); return a;
}

// A LIBRARY FROM ELSEWHERE. await library('https://cdnjs.cloudflare.com/…/three.min.js', () => { words.textContent = 'The 3D part …'; })
// Pin the exact version. When it does not come, the second argument says so on the page instead of loading for ever.
const library = (url, missing, ms = 12000) => new Promise((ok, no) => { const s = Object.assign(document.createElement('script'), { src: url, onload: ok, onerror: no }); setTimeout(no, ms); document.head.append(s); }).catch(() => { missing(); throw new Error(url + ' did not load'); });
