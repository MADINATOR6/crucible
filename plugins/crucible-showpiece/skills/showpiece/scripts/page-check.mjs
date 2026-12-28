// Visits a web page like a guest would and fails on what a guest would notice (SHOWPIECE-1).
//   node scripts/page-check.mjs <folder | page.html | http://localhost:PORT/> [--out <folder>] [--wait <seconds until the page has settled, default 5>]
//   node scripts/page-check.mjs --test
// Up to eight visits in an invisible Chrome, one after the other: a desk, a small phone, the same phone while its script files are still
// on the way, a phone held sideways, a guest who asked for less motion and then halves the window, a small laptop, a big window, and a guest whose network
// blocks every other host. Writes look.jpg (all pictures on one sheet) and look.json into --out (default media-out/look/<name>).
// FAIL must be repaired; LOOK is for a person or an AI to judge on the sheet.
// It cannot see whether a page is beautiful, true or useful. Exit: 0 nothing failed, 1 something failed, 2 usage or a page that cannot be opened, 3 no browser here.
// Playwright and Chrome: CRUCIBLE_PLAYWRIGHT_DIR and CRUCIBLE_CHROME_EXE, with the same defaults as scripts/flow.mjs; where
// those are missing (a cloud session on Linux), the installed `playwright` package and the browser it brings along.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const home = process.env.USERPROFILE || os.homedir();
const pwDir = process.env.CRUCIBLE_PLAYWRIGHT_DIR || path.join(home, 'mcp-stack', 'node_modules', 'playwright');
const chromeExe = process.env.CRUCIBLE_CHROME_EXE || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const usage = (msg, code = 2) => { console.error(`page-check: ${msg}`); process.exit(code); };

const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', csv: 'text/csv', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', wasm: 'application/wasm', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', glb: 'model/gltf-binary' };
const KEPT = /[\\/]\.|\.(pem|key)$/i;   // .env, .git, keys: a page gets its own pictures, never these
function serve(root) {
  root = fs.realpathSync.native(root);   // native: spells out a short Windows name such as ENV~1
  const server = http.createServer((req, res) => {
    const say = (code, data, type) => { res.writeHead(code, type && { 'content-type': type }); res.end(data); };
    if (req.headers.host !== `127.0.0.1:${server.address().port}`) return say(403);   // only our own browser asks by this name
    try {
      let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      file = fs.realpathSync.native(file); if (!file.startsWith(root + path.sep) || KEPT.test(file.slice(root.length))) return say(403);   // nothing outside the folder, not through a link either
      say(200, fs.readFileSync(file), TYPE[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream');
    } catch { say(404); }
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } })));
}

// ---- runs inside the page
const HEAR = () => {   // remembers what a guest can hear: a media element that plays, or a signal on its way to the loudspeaker
  const media = new Set(), heard = window.__sound = [() => [...media].some(m => !m.paused && !m.muted && m.volume > 0)], play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { media.add(this); return play.call(this); };   // new Audio() never stands in the page
  addEventListener('play', e => media.add(e.target), true);   // started by autoplay or by the browser's own controls
  if (!window.AudioContext) return;
  const { connect, disconnect } = AudioNode.prototype, ears = new WeakMap(), out = (node, to) => to === node.context.destination && node.context instanceof AudioContext;
  AudioNode.prototype.connect = function (to, ...rest) {   // the page's own call comes first: what it refuses or drops is not heard either
    const back = connect.call(this, to, ...rest);
    if (out(this, to)) {
      const c = this.context; let ear = ears.get(c);
      if (!ear) {   // the ear hangs on the loudspeaker through a mute: so it is always fed and forgets what was unplugged
        ears.set(c, ear = c.createAnalyser()); const mute = c.createGain(), wave = new Float32Array(ear.fftSize); mute.gain.value = 0; connect.call(connect.call(ear, mute), c.destination);
        heard.push(() => { ear.getFloatTimeDomainData(wave); return c.state === 'running' && wave.some(v => Math.abs(v) > 5e-4); });
      }
      connect.call(this, ear, ...rest.slice(0, 1));
    }
    return back;
  };
  AudioNode.prototype.disconnect = function (...a) { disconnect.apply(this, a); if (out(this, a[0])) disconnect.call(this, ears.get(this.context), ...a.slice(1, 2)); };
};
const hears = async page => { for (let i = 0; i < 8; i++) { await page.waitForTimeout(90); if (await page.evaluate(() => window.__sound.some(f => f()))) return true; } return false; };   // a chime or a cricket has pauses
const FACTS = width => {   // width: the screen's; innerWidth grows when Chrome zooms out to fit a page that sticks out
  const seen = e => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); };
  const says = s => (s || '').trim().replace(/\s+/g, ' ').slice(0, 40), name = e => says(e.getAttribute('aria-label') || e.innerText || e.labels?.[0]?.innerText || e.title || e.id || e.className || e.tagName);
  const controls = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=slider],[role=tab],[role=switch]')].filter(seen);
  const box = e => { let { left, top, right, bottom } = e.getBoundingClientRect(); for (const l of e.labels || []) { const b = l.getBoundingClientRect(); if (b.width) [left, top, right, bottom] = [Math.min(left, b.left), Math.min(top, b.top), Math.max(right, b.right), Math.max(bottom, b.bottom)]; } return Math.round(Math.min(right - left, bottom - top)); };
  const inSentence = e => e.matches('a') && getComputedStyle(e).display === 'inline' && says(e.parentElement.innerText).length > says(e.innerText).length;
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }), known = {};
  const rgba = c => known[c] ??= (pen.clearRect(0, 0, 1, 1), pen.fillStyle = c, pen.fillRect(0, 0, 1, 1), [...pen.getImageData(0, 0, 1, 1).data].map((v, i) => i === 3 ? v / 255 : v));
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1), lum = c => [0, 1, 2].reduce((s, i) => { const v = c[i] / 255; return s + [.2126, .7152, .0722][i] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0);
  const contrast = (e, r) => {   // null where a picture, a canvas or a gradient lies behind the words
    const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = r.top + r.height / 2; if (y < 0 || y >= innerHeight) return null;
    const stack = document.elementsFromPoint(x, y), at = stack.findIndex(n => n === e || e.contains(n)); if (at < 0) return null;
    let ink = rgba(getComputedStyle(e).color).slice(), layers = [];
    for (const n of stack.slice(at)) { const s = getComputedStyle(n); if (/^(canvas|img|video|picture|svg|iframe)$/i.test(n.tagName) || s.backgroundImage !== 'none' || s.backdropFilter !== 'none') return null; const c = rgba(s.backgroundColor); if (c[3]) layers.push(c); if (c[3] > .99) break; }
    let ground = [255, 255, 255, 1]; if (matchMedia('(prefers-color-scheme: dark)').matches && !layers.some(c => c[3] > .99)) return null;
    for (const c of layers.reverse()) ground = over(c, ground);
    for (let n = e; n; n = n.parentElement) ink[3] *= +getComputedStyle(n).opacity;
    const [a, b] = [lum(over(ink, ground)), lum(ground)].sort((p, q) => q - p); return (a + .05) / (b + .05);
  };
  const under = (e, r) => { const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2); return stack.slice(0, Math.max(0, stack.indexOf(e))).some(n => !e.contains(n) && seen(n) && rgba(getComputedStyle(n).backgroundColor)[3] > .99); };   // behind a waiting screen
  const inside = e => { const b = e.getBoundingClientRect(); return b.left > -2 && b.right < width + 2; };   // a row that scrolls sideways excuses words at its edge, a panel that itself stands half outside does not
  let shown = 0; const tiny = [], small = [], faint = [], pale = [], cut = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(), i = 0; n && i < 4000; n = walk.nextNode(), i++) {
    const e = n.parentElement, words = says(n.data); if (!words || !e || /^(script|style|noscript|title)$/i.test(e.tagName) || e.closest('[aria-hidden=true],[role=img],[disabled],[aria-disabled=true]') || !seen(e)) continue;
    const s = getComputedStyle(e), px = parseFloat(s.fontSize), range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < width && !under(e, r)) shown += n.data.replace(/\s/g, '').length;   // letters a guest can see on the first screen
    if (px < 11) tiny.push(`${px}px "${words}"`); else if (px < 13) small.push(`${px}px "${words}"`);
    const k = contrast(e, r), big = px >= 24 || px >= 18.66 && +s.fontWeight >= 700; if (k && k < 3) faint.push(`${k.toFixed(1)} "${words}"`); else if (k && k < 4.5 && !big) pale.push(`${k.toFixed(1)} "${words}"`);
    if ((r.right > width + 1 && r.left < width - 1 || r.left < -1 && r.right > 1) && r.bottom > 0) { let p = e; while (p && !(/auto|scroll/.test(getComputedStyle(p).overflowX) && inside(p))) p = p.parentElement; if (!p || p === document.body || p === document.documentElement) cut.push(`"${words}"`); }
  }
  const wide = document.documentElement.scrollWidth - width, full = Math.max(wide, document.body.scrollWidth - width), flow = [document.documentElement, document.body].map(e => getComputedStyle(e).overflowX), still = /hidden|clip/.test(flow[0] === 'visible' ? flow[1] : flow[0]);   // full: wide is 0 when html and body both hide what sticks out. still: a guest cannot scroll there
  return {
    title: document.title, lang: document.documentElement.lang, viewport: !!document.querySelector('meta[name=viewport]'), text: document.body.innerText.replace(/\s+/g, ' ').trim(), controls: controls.length,
    shown, tiny, small, faint, pale, cut, wide, full, still, culprits: full > 1 ? [...document.body.querySelectorAll('*')].filter(e => seen(e) && e.getBoundingClientRect().right > width + 1).map(name) : [],
    under24: controls.filter(e => box(e) < 24 && !inSentence(e)).map(e => `${box(e)}px ${name(e)}`), under44: controls.filter(e => box(e) >= 24 && box(e) < 44 && !inSentence(e)).map(e => `${box(e)}px ${name(e)}`),
    sound: controls.some(e => /sound|mute|music|audio|volume|quiet/i.test(name(e) + ' ' + (e.getAttribute('aria-label') || '') + ' ' + e.title)),
  };
};
const CLASH = () => {   // placed words (fixed or absolute) that lie on other placed words, as a guest sees them. It scrolls and changes the page, so it comes last in a visit
  const css = getComputedStyle, texts = [], found = [], known = new Map(), home = scrollY, walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let spot = home;
  for (let n = walk.nextNode(); n && texts.length < 3000; n = walk.nextNode()) {
    const e = n.parentElement, words = n.data.trim().replace(/\s+/g, ' ').slice(0, 40), range = document.createRange(); if (!words || !e.checkVisibility({ checkOpacity: true })) continue;
    let box = e; while (box && !/fixed|absolute/.test(css(box).position)) box = box.parentElement; if (!box) continue;
    range.selectNodeContents(n); texts.push({ n, e, box, words, rects: [...range.getClientRects()] });   // the words, not the box: a heading's box runs the full width
  }
  // elementsFromPoint knows what a guest sees, with two gaps: words that run out of their own block (so every text gets an element of its own) and whatever lets the finger through (so nothing does any more)
  for (const t of texts) if (!(t.e instanceof SVGElement)) { t.n.replaceWith(t.e = document.createElement('font')); t.e.append(t.n); }   // <font>: pages give their spans a look. After all the measuring: in between, every text would cost a new layout
  const all = new CSSStyleSheet(); all.replaceSync('*{pointer-events:auto!important}'); document.adoptedStyleSheets.push(all);
  const lines = texts.flatMap(({ e, box, words, rects }) => rects.map(r => ({ e, box, words, left: r.left, right: r.right, top: r.top + home + r.height * .2, bottom: r.bottom + home - r.height * .2 }))).sort((p, q) => p.top - q.top);   // without the air above and below the letters; from top to bottom, so that a line meets only its neighbours, however long the page
  const [root, body] = [document.documentElement, document.body].map(e => css(e).overflowY), still = /hidden|clip/.test(root === 'visible' ? body : root);   // a guest cannot scroll there
  const at = (x, y) => document.elementsFromPoint(x, y - scrollY), solid = n => +(/(?<=^rgba.*, |\/ )[\d.]+(?=\)$)/.exec(css(n).backgroundColor) ?? 1);
  const shows = l => [.1, .5, .9].some(k => { let through = 1; for (const n of at(l.left + (l.right - l.left) * k, (l.top + l.bottom) / 2)) { if (n === l.e) return true; if ((through *= 1 - solid(n)) < .1) return false; } });   // hidden once less than a tenth shines through what lies on top
  const visible = box => known.get(box) ?? known.set(box, lines.some(l => l.box === box && shows(l))).get(box);   // some of its words: a box wholly behind a waiting screen or a solid card disturbs nobody
  const flows = (n, box) => n.offsetWidth > document.documentElement.clientWidth * .9 && (n === box && n.offsetHeight > innerHeight + 1 || n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(css(n).overflowY)) || n !== box && flows(n.parentElement, box);   // the page itself, placed or in a frame: its words scroll away under a bar
  for (const [i, a] of lines.entries()) for (let j = i + 1; j < lines.length && found.length < 20; j++) {
    const b = lines[j]; if (b.top >= a.bottom) break;
    const left = Math.max(a.left, b.left), right = Math.min(a.right, b.right), top = Math.max(a.top, b.top), bottom = Math.min(a.bottom, b.bottom), y = (top + bottom) / 2;
    if (right - left < 2 || bottom - top < 2 || a.box === b.box || found.some(f => f.boxes.has(a.box) && f.boxes.has(b.box))) continue;
    if (a.words === b.words || (a.words + b.words).length < 3) continue;   // a word on its own copy is an effect, two single letters are a ring or a headline set letter by letter
    const to = still || y >= home && y < home + innerHeight ? home : y - innerHeight / 2; if (to !== spot) { scrollTo({ top: spot = to, behavior: 'instant' }); known.clear(); }
    const stack = visible(a.box) && visible(b.box) ? at((left + right) / 2, y) : [], [over, under] = [a, b].sort((p, q) => stack.indexOf(p.e) - stack.indexOf(q.e));
    if (stack.includes(a.e) && stack.includes(b.e) && !flows(under.e, under.box)) found.push({ boxes: new Set([a.box, b.box]), says: `"${over.words}" on "${under.words}"` });
  }
  return found.map(f => f.says);
};
const FRAMES = () => new Promise(done => { let n = 0; const t0 = performance.now(), f = t => { n++; t - t0 < 1000 ? requestAnimationFrame(f) : done(Math.round(n / (t - t0) * 1000)); }; requestAnimationFrame(f); });
const DRAWS = () => document.body && new Promise(done => { requestAnimationFrame(() => done(true)); setTimeout(done, 2000, false); });   // not while a script file in the <head> holds back the page
const MAIN = () => {   // the biggest harmless button in view
  const b = [...document.querySelectorAll('button,[role=button]')].filter(e => { const r = e.getBoundingClientRect(); return !e.disabled && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && r.width > 1 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !/delete|remove|clear|reset|sign|log ?(in|out)|download|copy|share|close/i.test(e.innerText + (e.getAttribute('aria-label') || '')); })
    .sort((p, q) => q.offsetWidth * q.offsetHeight - p.offsetWidth * p.offsetHeight)[0]; if (!b) return null; const r = b.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, name: (b.getAttribute('aria-label') || b.innerText || 'button').trim().replace(/\s+/g, ' ').slice(0, 40) };
};

const PHONE = { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const start = chromium => chromium.launch({ executablePath: process.env.CRUCIBLE_CHROME_EXE || fs.existsSync(chromeExe) ? chromeExe : undefined, headless: true,
  chromiumSandbox: process.getuid?.() !== 0,   // Playwright leaves Chrome's own walls down; only root in a cloud container cannot have them
  args: ['--mute-audio', ...process.platform === 'win32' ? ['--use-angle=d3d11', '--force_high_performance_gpu'] : []] }).catch(e => usage(`no browser to look with (CRUCIBLE_CHROME_EXE): ${String(e.message).split('\n')[0]}`, 3));
function known(target) {   // an address, or a page or folder that is there
  const web = /^https?:/i.test(target), stat = web ? null : fs.statSync(target, { throwIfNoEntry: false });
  if (web ? !URL.canParse(target) : !stat) usage(web ? `${target} is not an address` : `${target} does not exist`);
  if (web) return { web };
  const real = fs.realpathSync.native, dir = real(stat.isDirectory() ? target : path.dirname(target));
  // the page can read its folder: so never your home, your OneDrive or what holds them, and no single page in Downloads or on the desktop
  const loose = own => { const up = path.relative(dir, real(own)); return up === '..' ? !stat.isDirectory() : !up.startsWith('..') && !path.isAbsolute(up); };   // up: the way from the page's folder to your own
  if (dir === path.parse(dir).root || [home, process.env.OneDrive].some(own => own && fs.existsSync(own) && loose(own))) usage(`${target} lies loose among your own files; put the page in a folder of its own`);
  if (stat.isDirectory() && !fs.existsSync(path.join(dir, 'index.html'))) usage(`${target} has no index.html; give the page itself`);
  return { web, stat, dir };
}
async function check(chromium, target, { out, wait = 5, limit = 125, shared } = {}) {
  const t0 = Date.now(), { web, stat, dir } = known(target);
  const own = web ? null : await serve(dir), url = web ? target : new URL(stat.isDirectory() ? '' : encodeURIComponent(path.basename(target)), own.url).href, inside = new URL(url).host;
  const fail = [], look = [], ok = [], pictures = []; let d = {}, fps, hosts = [], bytes = 0, open, late = false; const few = a => a.slice(0, 3).join(', ') + (a.length > 3 ? ` and ${a.length - 3} more` : '');
  const verdict = (what, bad, note) => { (bad === 'look' ? look : bad ? fail : ok).push(bad ? `${what}: ${note}` : what); };
  const sticksOut = (where, f) => { const n = f.still ? f.full : f.wide; verdict(`${where}: nothing sticks out`, n > 1 && (f.still ? 'look' : true), `${n}px wider than the screen${f.still ? ' and out of reach, fine only for a picture' : ''}: ${few(f.culprits)}`); };
  const told = [], throws = (where, v) => { const fresh = [...new Set(v.errors)].filter(e => !told.includes(e)); told.push(...fresh); verdict(`${where}: no script error`, fresh.length > 0, few(fresh)); };   // what the desk or the phone has already said is not said again
  const browser = shared || await start(chromium);
  try {
    const desk = await browser.newContext(); const lab = await desk.newPage();   // an empty page that measures pictures
    const share = (a, b) => lab.evaluate(async ([a, b]) => { const px = async s => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + s; await i.decode(); const c = new OffscreenCanvas(160, 100).getContext('2d'); c.drawImage(i, 0, 0, 160, 100); return c.getImageData(0, 0, 160, 100).data; }, p = await px(a);
      if (!b) { const n = {}; for (let i = 0; i < p.length; i += 4) { const k = p[i] + ',' + p[i + 1] + ',' + p[i + 2]; n[k] = (n[k] || 0) + 1; } const c = Object.entries(n).sort((x, y) => y[1] - x[1])[0][0].split(','); let same = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - c[0]), Math.abs(p[i + 1] - c[1]), Math.abs(p[i + 2] - c[2])) < 14) same++; return same / (p.length / 4); }
      const q = await px(b); let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 24) n++; return n / (p.length / 4); }, [a, b]);
    const blank = async s => await share(s) > .997;
    const visit = async (options, block, hold) => {
      const context = open = await browser.newContext(options), page = await context.newPage(), errors = [], missing = [], hosts = new Set(), scripts = new Set(); let bytes = 0;
      await page.addInitScript(HEAR);
      page.on('pageerror', e => errors.push(String(e).slice(0, 160)));
      page.on('request', q => { if (q.resourceType() === 'script' && /^http/.test(q.url())) scripts.add(q.url()); });
      page.on('response', r => { const u = new URL(r.url()); if (!/^http/.test(u.protocol)) return; if (u.host === inside) { if (r.status() >= 400 && !/favicon/.test(u.pathname)) missing.push(u.pathname); } else hosts.add(u.host); r.body().then(b => { bytes += b.length; }, () => {}); });
      if (block) await context.route(u => /^http/.test(u.protocol) && u.host !== inside, r => r.abort());
      if (hold) await context.route(u => /^http/.test(u.protocol), r => r.request().resourceType() === 'script' || r.fallback());   // no answer as long as the visit lasts: after a fixed time a slow PC would let them in before the picture
      const shot = async label => { const s = (await page.screenshot({ type: 'jpeg', quality: 80, timeout: 20000 })).toString('base64'); if (label) pictures.push([label, s]); return s; };
      await page.goto(url, { waitUntil: 'commit', timeout: 30000 }).catch(e => { if (late) throw e; usage(`cannot open ${url}: ${String(e.message).split('\n')[0]}`); });
      return { page, errors, missing, hosts, scripts, shot, bytes: () => bytes, close: () => context.close() };
    };

    // A page can be so heavy that every picture takes ten seconds. Then the visit is closed and the sheet shows what there is.
    const clock = setTimeout(() => { late = true; open?.close().catch(() => {}); }, limit * 1000);
    try {
    // 1. a desk
    let v = await visit({ viewport: { width: 1440, height: 900 } });
    await v.page.waitForTimeout(1500); const first = await v.shot('desk, 1.5 s'); await v.page.waitForTimeout(wait * 1000 - 1500 > 0 ? wait * 1000 - 1500 : 0); const settled = await v.shot('desk, settled');
    d = await v.page.evaluate(FACTS, 1440); fps = await v.page.evaluate(FRAMES);
    verdict('something to see at once', await blank(settled) ? true : await blank(first) ? 'look' : false, await blank(settled) ? `empty, or nothing but a waiting line, after ${wait} s` : 'empty after 1.5 s');
    verdict('smooth', fps < 45 && 'look', `${fps} pictures a second on this PC`);
    verdict('title, language, phone width', !(d.title && d.lang && d.viewport), [!d.title && '<title>', !d.lang && '<html lang>', !d.viewport && '<meta name=viewport>'].filter(Boolean).join(', ') + ' missing');
    const cdp = await v.page.context().newCDPSession(v.page), { nodes } = await cdp.send('Accessibility.getFullAXTree'), nameless = [];
    for (const n of nodes) if (!n.ignored && /^(button|link|textbox|searchbox|slider|checkbox|radio|combobox|switch|tab|spinbutton)$/.test(n.role?.value) && !n.name?.value?.trim()) { const { node } = await cdp.send('DOM.describeNode', { backendNodeId: n.backendDOMNodeId }).catch(() => ({})); nameless.push(`<${node?.localName || n.role.value} ${(node?.attributes || []).slice(0, 4).join(' ')}>`.slice(0, 70)); }
    verdict('every control has a name', nameless.length > 0, few(nameless));
    let reached = d.controls ? 0 : 1; for (let i = 0; i < 3 && !reached; i++) { await v.page.keyboard.press('Tab'); reached = await v.page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 0; const s = getComputedStyle(e), ring = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0, before = s.boxShadow + s.borderColor + s.backgroundColor + s.color; e.blur(); const after = getComputedStyle(e), same = before === after.boxShadow + after.borderColor + after.backgroundColor + after.color; return ring || !same ? 2 : 1; }); }
    verdict('keyboard', !reached ? true : d.controls && reached === 1 ? 'look' : false, reached ? 'the focused control looks like all the others' : 'Tab reaches no control');
    const before = await v.shot(); for (let k = 0; k <= 16; k++) await v.page.mouse.move(360 + 45 * k, 450 + 150 * Math.sin(k / 2.5)); const hover = await v.shot('pointer moved over it');
    const main = await v.page.evaluate(MAIN); await v.page.mouse.click(main?.x ?? 720, main?.y ?? 450); await v.page.waitForTimeout(1500); const pressed = await v.shot(main ? `pressed "${main.name}"` : 'pressed the middle');
    verdict('answers the guest', Math.max(await share(before, hover), await share(hover, pressed)) < .002 && 'look', `nothing changed after moving the pointer and pressing ${main ? `"${main.name}"` : 'the middle'}`);
    if (await hears(v.page)) {
      verdict('sound switch', !(await v.page.evaluate(FACTS, 1440)).sound, 'sound is on and no control is named sound, mute, music or volume');
      await v.page.evaluate(() => { for (const [k, x] of [['hidden', true], ['visibilityState', 'hidden']]) Object.defineProperty(document, k, { get: () => x, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await v.page.waitForTimeout(1500);
      verdict('quiet in a hidden tab', await hears(v.page) && 'look', 'sound still runs when the tab is hidden'); await v.page.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    }
    await v.page.mouse.move(720, 450); await v.page.mouse.wheel(0, 900); await v.page.waitForTimeout(900); await v.shot('scrolled');
    verdict('no script error', v.errors.length > 0, few([...new Set(v.errors)])); told.push(...v.errors); verdict('no missing file', v.missing.length > 0, few([...new Set(v.missing)]));
    verdict('weight', v.bytes() > 6e6 && 'look', `${(v.bytes() / 1e6).toFixed(1)} MB to load`); hosts = [...v.hosts]; bytes = v.bytes(); await v.close();

    // 2. a small phone
    v = await visit(PHONE); await v.page.waitForTimeout(wait * 1000); await v.shot('phone'); const p = await v.page.evaluate(FACTS, 360);
    await v.page.evaluate(() => scrollBy(0, innerHeight * .9)); await v.page.waitForTimeout(700); await v.shot('phone, scrolled');
    sticksOut('phone', p); verdict('phone: no cut words', p.cut.length > 0 && 'look', few(p.cut));
    verdict('phone: controls fit a finger', p.under24.length ? true : p.under44.length ? 'look' : false, p.under24.length ? `under 24px: ${few(p.under24)}` : `under 44px: ${few(p.under44)}`);
    const all = k => [...new Set([...d[k], ...p[k]])]; verdict('words are big enough', all('tiny').length ? true : all('small').length ? 'look' : false, all('tiny').length ? `under 11px: ${few(all('tiny'))}` : `under 13px: ${few(all('small'))}`);
    verdict('words stand out', all('faint').length ? true : all('pale').length ? 'look' : false, all('faint').length ? `contrast under 3: ${few(all('faint'))}` : `contrast under 4.5: ${few(all('pale'))}`);
    // a finger that starts on the scene: does the page still move?
    let stuck = await v.page.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); return document.scrollingElement.scrollHeight - innerHeight > 200; });
    if (stuck) {
      const cdp = await v.page.context().newCDPSession(v.page), touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(y => ({ x: 180, y })) });
      for (const from of [550, 300]) { await touch('touchStart', from); for (let i = 1; i < 9; i++) await touch('touchMove', from - i * 28); await touch('touchEnd'); await v.page.waitForTimeout(300); }
      stuck = await v.page.evaluate(() => scrollY < 20);
    }
    verdict('phone: a finger scrolls the page', stuck && 'look', 'a swipe over the scene moves nothing, and there is more below: touch-action: pan-y on the scene lets it through');
    verdict('no script error on the phone', v.errors.length > 0, few([...new Set(v.errors)])); told.push(...v.errors); await v.close();

    // 3. the same phone while its script files, from whatever host, are still on the way; a page in one file has none and needs no visit
    if (v.scripts.size) {
      v = await visit(PHONE, false, true); await v.page.waitForTimeout(1500);
      if (!await v.page.evaluate(DRAWS)) await v.page.goto('data:text/html,<meta name="viewport" content="width=device-width">');   // this guest looks at an empty tab, and Chrome takes no picture of a page it has not begun to draw
      const early = await v.shot('phone, scripts late'), empty = await blank(early), bare = await v.page.evaluate(FACTS, 360), later = [...p.culprits], cut = [...bare.cut.filter(w => !p.cut.includes(w)), ...bare.culprits.filter(c => { const i = later.indexOf(c); return i < 0 || !later.splice(i, 1); })];   // one for one, twins too: a strip that always sticks out excuses no column that does so only now
      const wide = bare.still && bare.full <= p.full ? 0 : bare.full;   // out of reach is no excuse here: a desk layout under overflow: hidden is cut off all the same. Only what sticks out as far with its scripts too, a picture for example, is left to the visit above
      verdict('phone, scripts late: right layout', wide > 1 || cut.length > 0 && 'look', wide > 1 ? `${wide}px wider than the screen before they arrive; set the phone layout in the HTML or the stylesheet, not in a script: ${few(bare.culprits)}` : `cut off at the side before they arrive: ${few(cut)}`);
      verdict('phone, scripts late: something to read', (empty || bare.shown < Math.max(40, p.shown * .4)) && 'look', empty ? 'empty, or nothing but a waiting line, before they arrive' : `${bare.shown} letters on the screen before they arrive, ${p.shown} afterwards`); await v.close();   // a waiting line has fewer than 40
    }

    // 4. a phone held sideways: wide enough for a desk layout, and so low that what hangs from the top meets what stands at the bottom
    v = await visit({ ...PHONE, viewport: { width: 844, height: 390 } }); await v.page.waitForTimeout(wait * 1000); await v.shot('phone sideways'); sticksOut('phone sideways', await v.page.evaluate(FACTS, 844));
    const clash = await v.page.evaluate(CLASH); verdict('phone sideways: no words on each other', clash.length > 0 && 'look', few(clash)); throws('phone sideways', v); await v.close();

    // 5. a guest who asked for less motion
    v = await visit({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }); await v.page.waitForTimeout(wait * 1000); const calm = await v.shot('less motion'); let moved = 0; for (const ms of [450, 800]) { await v.page.waitForTimeout(ms); moved = Math.max(moved, await share(calm, await v.shot())); }   // two uneven steps: a loop can stand at the same spot after one of them
    verdict('less motion is respected', moved > .01, `${(moved * 100).toFixed(0)}% of the picture still changes within a second`); verdict('less motion: not empty', await blank(calm), 'the page is empty for this guest');
    // the same guest makes the window half as wide, like a page beside a chat or on a small tablet: nothing was pressed here, and nothing is still sliding in
    await v.page.setViewportSize({ width: 720, height: 900 }); await v.page.waitForTimeout(700); await v.shot('half a window'); const half = await v.page.evaluate(FACTS, 720);
    sticksOut('half a window', half); verdict('half a window: no cut words', half.cut.length > 0 && 'look', few(half.cut)); throws('less motion and half a window', v); await v.close();
    // a small laptop, and a big window: a bar at the bottom covered the day names of a page that was already public. A visit each, because CLASH changes the page
    for (const [name, width, height] of [['small laptop', 1366, 700], ['big window', 1920, 940]]) { v = await visit({ viewport: { width, height }, reducedMotion: 'reduce' }); await v.page.waitForTimeout(wait * 1000); await v.shot(name); sticksOut(name, await v.page.evaluate(FACTS, width)); const hit = await v.page.evaluate(CLASH); verdict(`${name}: no words on each other`, hit.length > 0 && 'look', few(hit)); throws(name, v); await v.close(); }

    // 6. a guest whose network blocks other hosts
    if (hosts.length) {
      v = await visit({ viewport: { width: 1440, height: 900 } }, true); await v.page.waitForTimeout(wait * 1000); const alone = await v.shot('other hosts blocked'), a = await v.page.evaluate(FACTS, 1440), waits = /\b(loading|compiling|preparing|warming|opening|starting)\b.{0,40}(…|\.\.\.)/i;
      const dead = await blank(alone) || waits.test(a.text) && !waits.test(d.text) || a.text.length < d.text.length * .4;
      verdict('says something when other hosts fail', dead, `without ${few(hosts)} the page stays ${await blank(alone) ? 'empty' : `at "${a.text.slice(0, 60)}"`}`); await v.close();
    }

    } catch (e) { if (!late) throw e; fail.push(`fast enough to check: not finished after ${limit} s, the last picture was "${pictures.at(-1)?.[0] || 'none'}"`); } finally { clearTimeout(clock); }

    // all pictures on one sheet
    const sheet = await lab.evaluate(async list => { const W = 480, H = 330, cols = 4, c = new OffscreenCanvas(cols * W, Math.max(1, Math.ceil(list.length / cols)) * H), g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height); g.font = '15px sans-serif';
      for (const [i, [label, s]] of list.entries()) { const m = new Image(); m.src = 'data:image/jpeg;base64,' + s; await m.decode(); const k = Math.min((W - 8) / m.width, (H - 30) / m.height), x = i % cols * W + 4, y = Math.floor(i / cols) * H; g.fillStyle = '#ffd76a'; g.fillText(label, x + 2, y + 18); g.drawImage(m, x, y + 26, m.width * k, m.height * k); }
      const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: .86 })).arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); }, pictures);
    if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'look.jpg'), Buffer.from(sheet, 'base64')); fs.writeFileSync(path.join(out, 'look.json'), JSON.stringify({ page: target, fail, look, ok, fps, bytes, hosts, title: d.title, text: d.text?.slice(0, 1200) }, null, 1)); }
    return { fail, look, ok, labels: pictures.map(([label]) => label), bytes, seconds: Math.round((Date.now() - t0) / 1000) };
  } finally { if (!shared) await browser.close().catch(() => {}); own?.close(); }
}

// ---- one page with every fault, one without
const GOOD = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Good page</title><style>body{margin:0;font:17px/1.5 sans-serif;background:#fff;color:#111}main{padding:24px 24px 900px}button{font:inherit;min-height:48px;padding:0 20px;background:#123;color:#fff;border:0}@keyframes go{to{transform:translateX(100px)}}#b{width:200px;height:200px;background:#c33;animation:go 1s infinite alternate}@media(prefers-reduced-motion:reduce){#b{animation:none}}</style></head><body><main><h1>Good page</h1><p id="t">Words that can be read, on every screen.</p><button id="go">Start</button> <button id="s" aria-pressed="true">Sound on</button><div id="b"></div></main><script src="OTHER/lib.js"></script><script>let c;const hush=()=>c&&(document.hidden?c.suspend():c.resume());document.addEventListener('visibilitychange',hush);go.onclick=()=>{c??=new AudioContext();const o=c.createOscillator();o.connect(c.destination);o.start();t.textContent='Started, and the page changed its words for you.';document.body.style.background='#fed'};s.onclick=()=>{s.textContent=s.textContent==='Sound on'?'Sound off':'Sound on';document.body.style.background='#def';go.onclick()}</script></body></html>`;
const BAD = `<!doctype html><html><head><meta charset="utf-8"><script src="OTHER/lib.js"></script><style>body{margin:0;background:#fff;touch-action:none}@keyframes go{to{transform:translateX(600px)}}#b{width:400px;height:300px;background:#c33;animation:go .7s infinite alternate}</style></head><body><p id="t" style="width:1300px">Loading…</p><button id="go" style="width:300px;height:80px">Begin</button><button style="width:14px;height:14px;padding:0"></button><p style="font-size:9px">tiny words here</p><p style="color:#bbb;font-size:18px">faint words here</p><div id="b"></div><img src="gone.png" alt="a picture"><div style="height:4000px"></div><script>go.onclick=()=>{const c=new AudioContext(),o=c.createOscillator();o.connect(c.destination);o.start()};if(window.lib)t.textContent='The page has all its words now, because the library arrived in time for this guest.';addEventListener('load',()=>{throw new Error('planted')})</script></body></html>`;
const WAITS = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Waits</title><style>body{margin:0;background:linear-gradient(#030308,#05060b);color:#ccc;font:13px sans-serif}p{position:fixed;top:50%;left:330px;margin:0}.phone p{left:50%}@media(max-width:600px){body{border-top:90px solid #fc6}}</style></head><body><p>Compiling</p><script src="last.js"></script></body></html>`;
// Only its last script gives the phone its layout and fills its card; the twin has the same class in the HTML. The bar sticks out on purpose, with and without scripts.
const LATE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Late</title><style>body{margin:0;font:17px/1.5 sans-serif;background:#fff;color:#111;overflow:hidden}main{width:1100px;padding:24px}.phone main{width:auto}i{display:block;width:500px;height:90px;background:#fc6;text-indent:340px}@media(max-width:600px){.card{opacity:0}.phone .card{opacity:1}}</style></head><body><main><h1>Late</h1><p>These words can be read at once, with or without a script.</p><p class="card">This card stays empty on a phone until the last script has come, though its words are in the HTML from the start and a fast machine never shows the gap.</p></main><i>Ferry</i><script src="last.js"></script></body></html>`;
// Fits a desk and a phone, upright and sideways (844), but not half a window (720).
const HALF = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Half</title><style>body{margin:0;font:17px/1.5 sans-serif;background:#fff;color:#111}main{padding:24px}@media(min-width:601px){main{width:780px}}</style></head><body><main><h1>Half</h1><p>These words fit a desk and a phone, but not a window that is half as wide as the desk.</p></main></body></html>`;
// Sixty-two strips that always stick out, one with the column's own word, a column that stands outside and a panel that is cut off at the left only until the last script, and two faults in the script that only a phone held sideways and half a window bring out.
const STRIP = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Strip</title><style>body{margin:0;font:17px/1.5 sans-serif;background:#fff;color:#111;overflow:hidden}i{display:block;width:1200px;height:90px;background:#fc6}b{display:block;width:1200px;height:2px}aside{position:absolute;left:700px;top:200px;width:300px}.phone aside{position:static;width:auto}section{position:absolute;right:40px;top:380px;width:420px;height:60px;overflow:auto}.phone section{position:static;width:auto}</style></head><body><i>Prices</i>${'<b></b>'.repeat(61)}<p>These words can be read at once, on every screen and before any script.</p><aside>Prices</aside><section>Opening hours</section><script>for(const [w,h] of [[844,390],[720,900]]){const m=matchMedia('(width:'+w+'px) and (height:'+h+'px)'),f=()=>{if(m.matches)throw new Error('only at '+w)};m.addEventListener('change',f);setTimeout(f)}</script><script src="last.js"></script></body></html>`;
const LAST = "if (matchMedia('(max-width: 600px)').matches) document.body.className = 'phone'";
// Upright and on a desk the card stands far below the heading; a phone held sideways is so low that they meet. In the twin the card steps aside there: it still lies on the heading's box, which runs the full width, but not on its words.
const SIDE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Side</title><style>body{margin:0;font:17px/1.5 sans-serif;background:#fff;color:#111}h1{position:absolute;top:24px;left:24px;right:24px;margin:0}div{position:fixed;left:24px;bottom:24px;width:300px;height:315px;padding:16px;background:#ffd8}@media not all and (height:390px){div{height:100px}}</style></head><body><h1>Harbour Baths</h1><div>Open every day from six</div></body></html>`;
// The kit goes into every page we build, so its promises are tested here too, on a page without a canvas.
const kitFile = path.join(repo, '.claude', 'skills', 'showpiece', 'template', 'kit.js');
const KIT = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Kit</title><style>body{margin:0;height:100vh;overflow:hidden}#it{position:absolute;top:200px;width:100px;height:80px;background:#b5642b}.scene{touch-action:pan-y}@layer page{:where(.late){touch-action:pan-y}}</style></head><body><div id="it"></div><div id="wide" class="scene"></div><script src="kit.js"></script><script>
const at = spring(.1), it = document.getElementById('it'); let start = 0; window.log = { draws: 0, taps: 0 };
loop(dt => { log.draws++; const moves = at.step(dt); it.style.transform = 'translateX(' + at.x * 700 + 'px)'; return moves; });
it.addEventListener('pointerdown', () => { start = at.x; }, true); drag(it, (e, dx) => at.set(clamp(start + dx / 700), HAND), () => { log.taps++; at.set(.9, PRESS); }); drag(wide); const late = document.createElement('div'); late.className = 'late'; drag(late); document.body.append(late);
show([300, () => at.set(.8)], [900, () => at.set(.4)]);
</script></body></html>`;
async function kitTest(browser, url, say) {   // on a clock that only moves when told to: a busy PC must not decide the result
  const open = async options => { const p = await (await browser.newContext({ viewport: { width: 800, height: 600 }, ...options })).newPage(); await p.clock.install({ time: 0 }); await p.clock.pauseAt(60000); await p.goto(url); return p; };
  const [a, b, c] = await Promise.all([open(), open(), open({ reducedMotion: 'reduce' })]), x = p => p.evaluate(() => at.x), log = () => a.evaluate(() => ({ ...log })), near = (n, to) => Math.abs(n - to) < .02;
  const lets = await a.evaluate(() => [it, wide, late].map(e => getComputedStyle(e).touchAction).join(' ')); say('kit: a finger scrolls past a scene that allows it', lets === 'none pan-y pan-y', lets);
  await c.clock.runFor(50); say('kit: with less motion only the last step happens', near(await x(c), .4), await x(c)); await b.clock.runFor(450); await b.mouse.click(700, 500);
  await Promise.all([a, b].map(p => p.clock.runFor(3500))); say('kit: shows itself and rests', near(await x(a), .4), await x(a)); say('kit: the first touch ends the show', near(await x(b), .8), await x(b));
  const { draws } = await log(); await a.clock.runFor(500); say('kit: draws nothing at rest', (await log()).draws === draws, 'it kept drawing');
  const hold = async (...moves) => { const r = await a.evaluate(() => { const q = it.getBoundingClientRect(); return [q.left + 50, q.top + 40]; }); await a.mouse.move(...r); await a.mouse.down(); for (const m of moves) await a.mouse.move(r[0] + m, r[1]); await a.mouse.up(); await a.clock.runFor(1500); };
  await a.evaluate(() => it.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77 })));   // a finger that never comes back must not block the next one
  await hold(3); say('kit: under 6 pixels is a tap', (await log()).taps === 1 && near(await x(a), .9), await x(a)); await hold(-100, -200, -350); say('kit: a drag leads the thing', (await log()).taps === 1 && near(await x(a), .4), await x(a));
  const d = await open({ hasTouch: true }), cdp = await d.context().newCDPSession(d), touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([id, x]) => ({ id, x, y: 240 })) });
  await d.clock.runFor(4500); await touch('touchStart', [1, 300]); await touch('touchStart', [1, 300], [2, 370]); await touch('touchMove', [1, 370], [2, 370]); await touch('touchMove', [1, 440]); await touch('touchEnd'); await d.clock.runFor(1500);
  say('kit: the first finger leads, a second one changes nothing', near(await x(d), .6), await x(d));
}
// what the checker hears, whom its server answers, and what it says to a broken address
async function partsTest(browser, root, server, say) {
  const wav = Buffer.alloc(8044, 128); wav.write('RIFF'); wav.writeUInt32LE(8036, 4); wav.write('WAVEfmt ', 8); [16, 1 + (1 << 16), 8000, 8000, 1 + (8 << 16)].forEach((n, i) => wav.writeUInt32LE(n, 16 + 4 * i)); wav.write('data', 36); wav.writeUInt32LE(8000, 40); for (let i = 44; i < 8044; i++) wav[i] = 128 + 60 * Math.sin(i / 3);
  const p = await (await browser.newContext()).newPage(); await p.addInitScript(HEAR); await p.goto(server.url + 'ears.html'); await p.evaluate(src => { m.src = src; }, 'data:audio/wav;base64,' + wav.toString('base64')); await p.waitForFunction(() => !m.paused);
  const silent = !await hears(p); await p.click('#a'); await p.evaluate(() => { m.muted = false; }); say('hears a sound that no script started, once it is not muted', silent && await hears(p), `silent before: ${silent}`);
  await p.evaluate(() => { m.pause(); window.c = new AudioContext(); window.g = c.createGain(); g.gain.value = 0; const o = c.createOscillator(); try { o.connect(c.destination, 0, 1); } catch {} o.connect(g).connect(c.destination); o.start(); });
  const heard = [await hears(p)], then = async f => { await p.evaluate(f); await p.waitForTimeout(200); heard.push(await hears(p)); };   // the switching itself does not count
  await then(() => { g.gain.value = .2; });
  await then(() => { g.disconnect(c.destination); window.two = c.createChannelSplitter(2); g.connect(two); for (const n of [0, 1]) two.connect(c.destination, n); two.disconnect(c.destination, 1); }); await then(() => two.disconnect(c.destination, 0));
  await then(() => { const b = c.createBuffer(1, 128, c.sampleRate), l = c.createBufferSource(); b.getChannelData(0).forEach((_, i, a) => { a[i] = Math.sin(i * Math.PI / 64) * .2; }); l.buffer = b; l.loop = true; l.connect(c.destination); l.start(); });
  say('hears what reaches the loudspeaker: nothing at first, a tone, one of two wires, nothing, a tone that repeats itself exactly', String(heard) === 'false,true,true,false,true', heard);
  fs.symlinkSync(root, path.join(root, 'other', 'out'), 'junction'); const ask = (file, host) => new Promise(r => { const u = new URL(file, server.url); http.get({ host: u.hostname, port: u.port, path: u.pathname, headers: { host: host || u.host } }, a => { a.resume(); r(a.statusCode); }); });
  const answers = [await ask('lib.js'), await ask('out/good/index.html'), await ask('lib.js', 'elsewhere.example')].join(' '); say('its server shows its own folder, to its own browser only', answers === '200 403 403', answers);
  const q = await (await browser.newContext(PHONE)).newPage(), facts = async (html, look = FACTS) => { await q.goto('about:blank'); await q.setContent('<!doctype html><meta name="viewport" content="width=device-width">' + html); return q.evaluate(look, 360); };
  const over = []; for (const css of ['', 'html,body{overflow:hidden}', 'main{position:absolute}']) over.push((await facts(`<style>body{margin:0}main{width:1100px}${css}</style><main>Desk</main>`)).full); say('measures how far a desk layout sticks out on a phone, also where html and body hide it', String(over) === '740,740,740', over);
  const { shown } = await facts('<h1>Behind a waiting screen</h1><p style="margin-top:3000px">Further down</p><div style="position:fixed;inset:0;background:#123">Wait</div>'); say('counts only the letters in sight, none behind a waiting screen or further down', shown === 4, shown);
  // words on words: every case turns on one rule of CLASH
  await q.setViewportSize({ width: 844, height: 390 }); const put = (css, words) => `<p style="position:absolute;margin:0;${css}">${words}</p>`, hours = 'Open every day from six', sign = put('left:40px;top:60px;font-size:30px', 'Harbour Baths'), card = css => put(`width:300px;padding:20px;${css}`, hours);
  const page = '<br>Ordinary words'.repeat(60), bar = '<nav style="position:fixed;left:0;right:0;bottom:0;background:#fffc">Visit Prices Contact</nav>', low = put('left:40px;top:900px', 'Pool hall') + put('left:50px;top:904px', 'Changing rooms');
  const meet = {
    'a glass card over the whole sign': sign + card('left:20px;top:45px;background:#fffa'),
    'a solid card over its end': sign + card('left:120px;top:45px;background:#fff'),
    'a solid card over its second line': put('left:40px;top:60px;width:120px;font:30px/1 sans-serif', 'Harbour Baths') + put('left:20px;top:92px;width:300px;padding:2px 20px;background:#fff', hours),
    'labels that let the finger through': put('left:40px;top:60px;pointer-events:none', 'Pool hall') + put('left:50px;top:64px;pointer-events:none', 'Changing rooms'),
    'words that run out of their own box': put('left:40px;top:60px;width:60px;font-size:30px;white-space:nowrap', 'Harbour Baths') + card('left:120px;top:45px'),
    'words in a drawing': '<svg style="position:absolute;left:0;top:0" width="400" height="200"><text x="40" y="90" font-size="30">Harbour Baths</text></svg>' + card('left:20px;top:45px'),
    'a hint over a card that scrolls inside': `<div style="position:absolute;left:200px;top:20px;width:360px;height:330px;overflow:auto">${page}</div>` + put('left:200px;top:100px;font-size:60px', hours),
    'a number on a word': put('left:40px;top:60px', 'Basket') + put('left:60px;top:60px', '3'),
    'further down the page': `<div style="height:2000px"></div>${low}`,
    'on a column that is covered further up': `<div style="position:absolute;left:40px;top:0;width:300px">${page}</div>` + put('left:0;top:0;width:400px;height:350px;padding:20px 40px;background:#fff', 'Welcome') + put('left:60px;top:900px', hours),
  }, apart = {
    'two words in one box': put('left:40px;top:60px', 'Harbour <span style="position:relative;left:-50px">Baths</span>'),
    'a closed card': sign + card('left:20px;top:45px;opacity:0'),
    'words for a screen reader': sign + put('left:40px;top:60px;width:1px;height:1px;overflow:hidden;white-space:nowrap', hours),
    'labels behind a waiting screen': sign + card('left:20px;top:45px') + '<div style="position:fixed;inset:0;background:#123">Wait</div>',
    'a label wholly under a solid card': put('left:60px;top:66px', 'Pool') + card('left:20px;top:45px;background:#fff'),
    'a bar over the page': page + bar,
    'a bar over a page that is itself placed': `<main style="position:absolute;width:100%">${page}</main>${bar}`,
    'a bar over a page that scrolls in a frame': `<main style="position:fixed;inset:0"><div style="height:100%;overflow:auto">${page}</div></main>${bar}`,
    'tight lines': put('left:40px;top:40px;font:700 60px/.9 sans-serif', 'Harbour') + put('left:40px;top:94px;font:700 60px/.9 sans-serif', 'Baths'),
    'a word on its own copy': sign + put('left:42px;top:62px;font-size:30px;color:red', 'Harbour Baths'),
    'a headline set letter by letter': put('left:40px;top:60px;font-size:60px', 'W') + put('left:80px;top:60px;font-size:60px', 'A'),
    'past the edge of a page that cannot scroll': `<style>html{overflow:hidden}</style>${low}`,
  };
  for (const [name, cases, want] of [['reports words on words, once for every two boxes', meet, 1], ['says nothing where a guest sees no words on words', apart, 0]]) { const wrong = []; for (const [what, html] of Object.entries(cases)) { const got = await facts(html, CLASH); if (got.length !== want) wrong.push(`${what}: ${got.join(', ') || 'nothing'}`); } say(name, !wrong.length, wrong.join(' | ')); }
  for (const f of ['.env', 'server.key']) fs.writeFileSync(path.join(root, 'other', f), 'x');
  const kept = [await ask('.env'), await ask('server.key'), await ask('SERVER.key'), await ask('ENV~1'), await ask('./server.key::$DATA')]; say('its server keeps hidden files and keys from the page, by their other Windows names too', kept[0] === 403 && kept[1] === 403 && !kept.includes(200), kept.join(' '));
  const { chromiumSandbox } = await start({ launch: async options => options }); say("Chrome's own sandbox is on, except for root in a cloud container", chromiumSandbox === (process.getuid?.() !== 0), chromiumSandbox);
  const good = path.join(root, 'good'), link = path.join(root, 'link'); fs.symlinkSync(good, link, 'junction');   // a temporary folder plays the home folder; no link ever leads to the real one
  const loose = [[good, good], [link, good], [path.join(good, 'index.html'), root], [path.join(good, 'index.html'), path.join(root, 'bad'), root]].map(([target, own, drive = '']) => { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), target], { encoding: 'utf8', env: { ...process.env, USERPROFILE: own, OneDrive: drive, CRUCIBLE_PLAYWRIGHT_DIR: path.join(root, 'none') } }); return r.status === 2 && /folder of its own/.test(r.stderr); });
  say('refuses the home folder, a link to it, and a page that lies loose among your files or in OneDrive', loose.every(Boolean), loose);
  const { status } = spawnSync(process.execPath, [fileURLToPath(import.meta.url), 'http://['], { env: { ...process.env, CRUCIBLE_PLAYWRIGHT_DIR: path.join(root, 'none') } }); say('a broken address is a usage error', status === 2, `exit ${status}`);
}
async function selfTest(chromium) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-check-')), other = path.join(dir, 'other'); fs.mkdirSync(other); fs.writeFileSync(path.join(other, 'lib.js'), 'window.lib=1'); fs.writeFileSync(path.join(other, 'ears.html'), '<!doctype html><title>Ears</title><audio id="m" autoplay muted loop></audio><button id="a">a</button>');
  const second = await serve(other), shared = await start(chromium); let wrong = 0; const say = (name, good, note = '') => { if (!good) wrong++; console.log(`${good ? 'PASS' : 'FAIL'}: ${name}${good ? '' : ' - ' + note}`); };
  try {
    const pages = { good: GOOD, bad: BAD, waits: WAITS, late: LATE, early: LATE.replace('<body>', '<body class="phone">'), one: LATE.replace(' src="last.js">', `>${LAST}`).replace('<style>', '<style>html{overflow:hidden}'), strip: STRIP, side: SIDE, aside: SIDE.replace('</style>', '@media(max-height:500px){div{left:auto;right:24px}}</style>'), half: HALF, low: SIDE.replace('</style>', '@media(width:1366px) and (height:700px),(width:1920px) and (height:940px){div{height:calc(100vh - 80px)}}@media(height:390px){div{left:auto;right:24px}}</style>') };
    for (const [name, html] of Object.entries(pages)) { fs.mkdirSync(path.join(dir, name)); fs.writeFileSync(path.join(dir, name, 'index.html'), html.replaceAll('OTHER/', second.url)); fs.writeFileSync(path.join(dir, name, 'last.js'), LAST); }
    const kit = fs.existsSync(kitFile); if (kit) { fs.writeFileSync(path.join(other, 'index.html'), KIT); fs.copyFileSync(kitFile, path.join(other, 'kit.js')); }
    const [good, bad, waits, late, early, one, strip, side, aside, half, low] = await Promise.all([...Object.keys(pages).map(n => check(chromium, path.join(dir, n), { out: path.join(dir, n + '-look'), wait: 2, shared })), partsTest(shared, dir, second, say), kit && kitTest(shared, second.url, say)]);
    const faults = [...good.fail, ...good.look.filter(f => !f.startsWith('smooth:'))]; say('a page without faults passes', !faults.length, faults.join(' | '));   // how smooth it runs is up to this PC at this moment
    for (const what of ['title, language, phone width', 'every control has a name', 'no script error', 'no missing file', 'sound switch', 'phone: nothing sticks out', 'phone sideways: nothing sticks out', 'phone: controls fit a finger', 'words are big enough', 'words stand out', 'less motion is respected', 'says something when other hosts fail']) say(`finds: ${what}`, bad.fail.some(f => f.startsWith(what + ':')), 'not found in ' + bad.fail.join(' | '));
    say('finds: a screen with nothing but a waiting line', waits.fail.some(f => f.startsWith('something to see at once:')), waits.fail.join(' | '));
    const slow = 'phone, scripts late: ', seen = r => r.look.filter(f => f.startsWith(slow)).join(' | ');
    say('finds: a phone layout that only the last script sets, and no other fault on that page', late.fail.length === 1 && late.fail[0].startsWith(slow + 'right layout: 788px wider'), late.fail.join(' | '));
    say('the same page with the phone layout in the HTML passes', !early.fail.length && ['right layout', 'something to read'].every(f => early.ok.includes(slow + f)), [...early.fail, ...early.look].join(' | '));
    say('a page in one file has nothing on its way: no fault and no visit more', !one.fail.length && ![...one.look, ...one.ok].some(f => f.startsWith(slow)), [...one.fail, ...one.look].join(' | '));
    say('notices a card that stays empty until the scripts arrive', /something to read: 56 letters .* 178 afterwards/.test(seen(late)), seen(late));
    say('notices a waiting line, cut off at the side until the scripts arrive', /right layout: cut off.*something to read: 9 letters/.test(seen(waits)), seen(waits));
    say('notices a phone that stays empty while a script in the head is on its way', /something to read: empty/.test(seen(bad)), seen(bad));
    const meet = 'phone sideways: no words on each other';
    say('notices a card on a heading that meet only on a phone held sideways, and shows the picture', side.labels.includes('phone sideways') && !side.fail.length && side.look.includes(`${meet}: "Open every day from six" on "Harbour Baths"`), [...side.labels, ...side.fail, ...side.look].join(' | '));
    say('the same page passes once the card steps aside, onto the box of the heading but not onto its words', !aside.fail.length && ['phone sideways: nothing sticks out', meet].every(f => aside.ok.includes(f)), [...aside.fail, ...aside.look].join(' | '));
    say('notices a card on a heading that meet only on a small laptop and in a big window, and shows both pictures', !low.fail.length && ['small laptop', 'big window'].every(w => low.labels.includes(w) && low.look.includes(w + ': no words on each other: "Open every day from six" on "Harbour Baths"')) && low.look.filter(f => f.includes('no words on each other')).length === 2, [...low.labels, ...low.fail, ...low.look].join(' | '));
    say('finds: a page that fits a desk and a phone but not half a window, and shows the picture', half.labels.includes('half a window') && half.fail.length === 1 && half.fail[0].startsWith('half a window: nothing sticks out: 108px wider'), [...half.labels, ...half.fail].join(' | '));
    say('notices a scene cut off sideways and in half a window, where html and body both hide it', ['phone sideways: nothing sticks out: 304px', 'half a window: nothing sticks out: 428px'].every(w => one.look.some(f => f.startsWith(w) && f.includes('out of reach'))), one.look.join(' | '));
    say('holds the phone at 844 px', bad.fail.some(f => f.startsWith('phone sideways: nothing sticks out: 456px')), bad.fail.join(' | '));
    say('notices a column outside the screen and a panel cut off at the left until the scripts arrive, beside many strips that always stick out', strip.look.some(f => f.startsWith(slow + 'right layout: cut off') && f.includes('Prices') && f.includes('"Opening hours"')) && !strip.fail.some(f => f.startsWith(slow)), [...strip.fail, ...strip.look].join(' | '));
    say('finds: script errors that only a phone held sideways and half a window bring out', ['phone sideways: no script error: Error: only at 844', 'less motion and half a window: no script error: Error: only at 720'].every(f => strip.fail.includes(f)) && strip.fail.length === 2, strip.fail.join(' | '));
    say('notices a scene that holds the finger', bad.look.some(f => f.startsWith('phone: a finger scrolls the page')), bad.look.join(' | '));
    say('notices sound in a hidden tab', bad.look.some(f => f.startsWith('quiet in a hidden tab')), bad.look.join(' | '));
    say('writes the sheet', fs.statSync(path.join(dir, 'bad-look', 'look.jpg')).size > 5000);
    const sync = path.join(repo, 'plugins', 'sync.mjs'); if (fs.existsSync(sync)) { const r = spawnSync(process.execPath, [sync, '--check'], { encoding: 'utf8' }); say('the plugin copy for claude.ai is up to date', r.status === 0, r.stderr.trim()); }
  } finally { await shared.close().catch(() => {}); second.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  return wrong;
}

const args = process.argv.slice(2), at = k => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1] ?? usage(`${k} needs a value`); };
const out = at('--out'), wait = at('--wait'), test = args.includes('--test');
if (!test && args.length !== 1) usage('give one folder, page or address, or --test');
if (wait !== undefined && !(+wait >= 1 && +wait <= 60)) usage('--wait is 1 to 60 seconds');
if (!test) known(args[0]);
let chromium; try { ({ chromium } = createRequire(import.meta.url)(fs.existsSync(pwDir) ? pwDir : 'playwright')); } catch { usage(`Playwright not found in ${pwDir} (CRUCIBLE_PLAYWRIGHT_DIR)`, 3); }
if (test) process.exit(await selfTest(chromium) ? 1 : 0);
const folder = path.resolve(out || path.join(repo, 'media-out', 'look', path.basename(args[0].replace(/[\\/]+$/, '')).replace(/[^\w.-]+/g, '-') || 'page'));
const r = await check(chromium, args[0], { out: folder, wait: wait ? +wait : 5 });
for (const f of r.fail) console.log('FAIL ' + f);
for (const f of r.look) console.log('LOOK ' + f);
console.log(`ok   ${r.ok.join('; ')}\n${r.fail.length} failed, ${r.look.length} to look at, ${r.ok.length} fine, ${Math.round(r.bytes / 1000)} KB to load, checked in ${r.seconds} s. Now look at ${path.join(folder, 'look.jpg')}`);
process.exit(r.fail.length ? 1 : 0);
