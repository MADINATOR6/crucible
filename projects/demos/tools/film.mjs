// Turns a page into a smooth film, however slow the computer is: node projects/demos/tools/film.mjs <film.html> [--out x.mp4] [--draft] [--from s] [--to s] [--still 0,1.5,…]
// The page's clock is in our hands. We set it to picture n, wait until everything is drawn, take the picture, go on. Nothing drops, nothing stutters,
// and the same film comes out every time. film.html is a page of its own that loads film.js, shows the real page in an <iframe>, and calls film({ … }).
// --draft: half size, 15 pictures a second, no sound work. --still: only those pictures, as files. A sheet with 4 pictures a second lies beside every film.
// --draft also names text that leaves the picture, is cut off by its own box or lies on other text, in the film's own page (not in the page inside the <iframe>).
// Text drawn on a canvas joins in when the film offers it: window.filmText = t => [{ text, x, y, w, h, opacity }], in CSS pixels of the film page.
// The hand is a real touch, so the page answers as it does under a finger. Until it is finished a film is called x.part.mp4; the older one stays until then.
// Not held by our clock: video, workers, Date() without new, Intl formats without a date, smooth scrolling, and chains of more than 5000 short timers
// within one picture. Do without them in a film. Exit: 0 done, 1 done but the page complained, 2 no film. Self-test: node projects/demos/tools/film.mjs --test
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
const no = why => { throw new Error(why); }, inside = (dir, p) => { const way = path.relative(dir, p); return !!way && !way.startsWith('..') && !path.isAbsolute(way); };
// Playwright and Chrome are looked for where scripts/page-check.mjs looks for them; the browser that Playwright brings along comes first.
const pwDir = process.env.CRUCIBLE_PLAYWRIGHT_DIR || path.join(process.env.USERPROFILE || os.homedir(), 'mcp-stack', 'node_modules', 'playwright'), chromeExe = process.env.CRUCIBLE_CHROME_EXE || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
async function launch(args) {
  let chromium; try { ({ chromium } = createRequire(import.meta.url)(fs.existsSync(pwDir) ? pwDir : 'playwright')); } catch { no(`Playwright not found in ${pwDir} (CRUCIBLE_PLAYWRIGHT_DIR)`); }
  try { return await chromium.launch({ args }); } catch (e) { if (!fs.existsSync(chromeExe)) no(`no browser starts: Playwright's own says "${e.message.split('\n')[0]}", and there is no Chrome at ${chromeExe} (CRUCIBLE_CHROME_EXE)`); return chromium.launch({ args, executablePath: chromeExe }); }
}

// Runs in every frame before the page's own code. One clock for all frames, kept by the topmost one.
function takeClock(startDate) {
  const real = { raf: window.requestAnimationFrame.bind(window), Date: window.Date }, top = window.top === window;
  // A phone has a share menu; here it answers and nothing leaves the picture. Like a phone's it wants something to share, and a touch in the last 5 seconds.
  const share = async d => { if ([d?.title, d?.text, d?.url].every(v => v === undefined) && !d?.files?.length) throw new TypeError('share: nothing to share'); if (T.now - T.touch > 5000) throw new DOMException('share: no touch before it', 'NotAllowedError'); };
  try { Object.defineProperty(navigator, 'share', { configurable: true, value: share }); } catch {}
  addEventListener('pointerup', e => { if (e.isTrusted) T.touch = T.now; }, true);
  if (top) window.__film = { now: 0, start: Date.parse(startDate), frames: [], skip: false, id: 1, touch: -Infinity, ours: new WeakSet(), still: new WeakSet() };   // the date is read in here, where it is Sydney on every computer
  const T = window.top.__film, me = { w: window, raf: [], timers: [], seen: new Map(), drew: false }; T.frames = T.frames.filter(f => f.w !== window && f.w.parent); T.frames.push(me);
  performance.now = () => T.now;
  // Chance is the same in every run, or parts of one film would not fit together: mulberry32 by Tommy Ettinger (public domain), a fresh one with one seed for each frame.
  let seed = 1; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let r = Math.imul(seed ^ seed >>> 15, 1 | seed); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
  window.Date = class extends real.Date { constructor(...a) { if (a.length) super(...a); else super(T.start + T.now); } static now() { return T.start + T.now; } };
  window.requestAnimationFrame = f => { me.raf.push([++T.id, f]); return T.id; };
  window.cancelAnimationFrame = id => { me.raf = me.raf.filter(r => r[0] !== id); };
  const later = every => (f, ms = 0, ...a) => { me.timers.push({ id: ++T.id, at: T.now + Math.max(every ? 1 : 0, +ms || 0), every: every ? Math.max(1, +ms || 0) : 0, f, a }); return T.id; };
  window.setTimeout = later(false); window.setInterval = later(true);
  window.clearTimeout = window.clearInterval = id => { me.timers = me.timers.filter(t => t.id !== id); };
  for (const name of ['WebGLRenderingContext', 'WebGL2RenderingContext']) for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const p = window[name]?.prototype, was = p?.[f]; if (was) p[f] = function (...a) { if (T.skip && !this.getParameter(this.FRAMEBUFFER_BINDING)) { me.drew = true; return; } return was.apply(this, a); }; }
  const { pause, play } = Animation.prototype; Animation.prototype.pause = function () { T.still.add(this); pause.call(this); }; Animation.prototype.play = function () { T.still.delete(this); play.call(this); };
  if (!top) return;
  const settle = () => new Promise(ok => real.raf(() => real.raf(ok)));
  T.settle = settle;
  // CSS movements: hold each one and put it where our clock says. A finished one is let go, so its events come. Two kinds are left alone: what scrolling moves, and what the page itself has paused.
  const paused = (w, a) => { if (T.still.has(a) || (a.playState === 'paused' && !T.ours.has(a))) return true; if (!a.animationName) return false;
    const c = w.getComputedStyle(a.effect.target, a.effect.pseudoElement), how = c.animationPlayState.split(', '); return how[c.animationName.split(', ').indexOf(a.animationName) % how.length] === 'paused'; };
  const css = () => { for (const f of T.frames) { let list = []; try { list = f.w.document.getAnimations(); } catch { continue; }
    for (const a of list) { if (!(a.timeline instanceof f.w.DocumentTimeline)) continue; if (paused(f.w, a)) { f.seen.set(a, T.now - (+a.currentTime || 0)); continue; }
      if (!f.seen.has(a)) f.seen.set(a, T.now - (a.startTime === null || a.playState === 'running' ? 0 : +a.currentTime || 0)); if (!T.ours.has(a) || a.playState === 'running') { T.ours.add(a); pause.call(a); }
      const ms = T.now - f.seen.get(a), end = a.effect?.getComputedTiming().endTime ?? Infinity; if (ms >= end) { f.seen.delete(a); try { a.finish(); } catch {} } else a.currentTime = ms; } } };
  const tick = (ms, skip) => { T.now = ms; T.skip = skip;
    for (const f of T.frames) f.drew = false;
    for (let n = 0; n < 5000; n++) { let next = null, home = null; for (const f of T.frames) for (const t of f.timers) if (t.at <= ms && (!next || t.at < next.at)) { next = t; home = f; }
      if (!next) break; if (next.every) next.at += next.every; else home.timers = home.timers.filter(t => t !== next); try { typeof next.f === 'function' ? next.f.apply(home.w, next.a) : home.w.eval(next.f); } catch (e) { home.w.reportError(e); } }
    for (const f of T.frames) { const now = f.raf; f.raf = []; for (const [, g] of now) try { g.call(f.w, ms); } catch (e) { f.w.reportError(e); } }
    T.skip = false; };
  // Two steps for each picture, so pages that watch their own speed see 60 a second and stay sharp. Where kit.js runs, a step nobody sees leaves out
  // only what would go to the screen itself (shadows and stored pictures are still made), which halves the work. unseen: such a step only.
  const kit = f => { try { return f.w.eval('typeof wake') === 'function'; } catch { return false; } };
  const pass = ms => { const quick = T.frames.every(f => f.w === window || kit(f)); tick(ms, quick); css(); if (quick) for (const f of T.frames) if (f.drew && !f.raf.length) f.w.eval('wake()'); };
  T.to = async (ms, unseen) => { if (ms - T.now > 20) pass((T.now + ms) / 2); if (unseen) return pass(ms); tick(ms, false); css(); await settle(); };
}

// Runs in the film page after a picture of a draft is set: which words can nobody read as they stand now? What is less than half there (coming, going, crossfading) does not count.
// idea: Bloodshot qa.md, MIT, (c) 2026 Anomaly, github.com/anomalyco/bloodshot
function lookAtText([t, W, H]) {
  const css = e => getComputedStyle(e), says = [], lines = [], gone = [], block = e => css(e).display === 'inline' && e.parentElement ? block(e.parentElement) : e, there = e => { let o = 1; for (; e; e = e.parentElement) o *= css(e).opacity; return o; };
  const add = (e, words, r, clips = []) => {
    const own = { left: r.left, right: r.right, top: r.top + (e ? r.height * .2 : 0), bottom: r.bottom - (e ? r.height * .2 : 0) }, l = { ...own };   // without the air above and below the letters
    for (const c of clips) { l.left = Math.max(l.left, c.left); l.right = Math.min(l.right, c.right); l.top = Math.max(l.top, c.top); l.bottom = Math.min(l.bottom, c.bottom); }
    if (e && (l.right - l.left < 2 || l.bottom - l.top < 2) && own.right > 0 && own.left < W && own.bottom > 0 && own.top < H) gone.push({ e, words });
    if (Math.min(l.right, W) - Math.max(l.left, 0) < 2 || Math.min(l.bottom, H) - Math.max(l.top, 0) < 2) return;   // not in the picture at all, or put away for screen readers
    if (l.left - own.left > 1 || own.right - l.right > 1 || l.top - own.top > 1 || own.bottom - l.bottom > 1) says.push(`"${words}" is cut off by its own box`);
    const side = l.left < -1 ? 'left' : l.right > W + 1 ? 'right' : l.top < -1 ? 'top' : l.bottom > H + 1 ? 'bottom' : ''; if (side) says.push(`"${words}" leaves the picture at the ${side}`);
    lines.push({ e, words, ...l }); };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), short = s => s.trim().replace(/\s+/g, ' ').slice(0, 40);
  for (let n; n = walk.nextNode();) {
    const e = n.parentElement, words = short(n.data); if (!words || !e.checkVisibility({ visibilityProperty: true }) || there(e) <= .5) continue;
    const clips = []; let out = '';   // the boxes that cut: a placed element is not cut by the boxes between it and the one it is placed in
    for (let b = e; b && b !== document.body && out !== 'fixed'; b = b.parentElement) { const c = css(b); if (out && c.position === 'static' && c.transform === 'none') continue; out = '';
      if (c.display !== 'inline' && (c.overflowX !== 'visible' || c.overflowY !== 'visible')) { const r = b.getBoundingClientRect(); clips.push({ left: c.overflowX === 'visible' ? -1e9 : r.left, right: c.overflowX === 'visible' ? 1e9 : r.right, top: c.overflowY === 'visible' ? -1e9 : r.top, bottom: c.overflowY === 'visible' ? 1e9 : r.bottom }); }
      if (/fixed|absolute/.test(c.position)) out = c.position; }
    const range = document.createRange(); range.selectNodeContents(n); for (const r of range.getClientRects()) if (r.width) add(e, words, r, clips);   // a line break in the text is a box without width
  }
  for (const g of gone) if (lines.some(l => block(l.e) === block(g.e))) says.push(`"${g.words}" is cut off by its own box`);   // a whole line is lost while others of the same text show; a text that is hidden as a whole waits for its turn or is for screen readers
  try { for (const b of window.filmText?.(t) || []) { if (![b.x, b.y, b.w, b.h].every(Number.isFinite)) throw new Error('filmText wants numbers for x, y, w and h: ' + JSON.stringify(b)); if ((b.opacity ?? 1) > .5) add(null, short(String(b.text)), new DOMRect(b.x, b.y, b.w, b.h)); } } catch (e) { reportError(e); }
  const all = new CSSStyleSheet(), solid = n => { const c = css(n), a = /^rgba.*[, ]([\d.]+)\)$/.exec(c.backgroundColor); return (/^(IMG|VIDEO|IFRAME)$/.test(n.tagName) || (a ? +a[1] : 1) > .9 || c.backgroundImage !== 'none' && !c.backgroundImage.includes('rgba')) && there(n) > .9; };
  all.replaceSync('*{pointer-events:auto!important}');   // elementsFromPoint leaves out what lets the finger through
  for (const [i, a] of lines.entries()) for (const b of lines.slice(i + 1)) {
    const left = Math.max(a.left, b.left), right = Math.min(a.right, b.right), top = Math.max(a.top, b.top), bottom = Math.min(a.bottom, b.bottom);
    if (right - left < Math.max(2, .15 * (a.bottom - a.top)) || bottom - top < 2 || a.words === b.words || a.e && b.e && block(a.e) === block(b.e) || (a.words + b.words).length < 3) continue;   // a word on its own copy is an effect, lines of one sentence on a slant only seem to touch, two single letters are a headline set letter by letter
    document.adoptedStyleSheets.push(all); const stack = document.elementsFromPoint((left + right) / 2, (top + bottom) / 2); document.adoptedStyleSheets = document.adoptedStyleSheets.filter(x => x !== all);
    if (!stack.slice(0, Math.max(0, stack.indexOf(a.e), stack.indexOf(b.e))).some(solid)) says.push(`"${a.words}" and "${b.words}" lie on each other`);   // the lower one is not hidden behind a card
  }
  return says;
}

// Gives our own browser the files of one folder, as scripts/page-check.mjs does. The real path counts: %5C is a separator on Windows, and ENV~1 is another name for .env.
// The policy holds in workers too, where the gates of shoot() do not reach; what a worker tries is stopped, but Chrome does not tell us.
function serve(root) {
  const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' };
  const real = fs.realpathSync.native(root), find = url => { try { const at = fs.realpathSync.native(path.join(real, decodeURIComponent(new URL(url, 'http://x').pathname))); return inside(real, at) && !/[\\/]\.|\.(pem|key)$/i.test(at.slice(real.length)) && fs.statSync(at).isFile() && at; } catch { return false; } };
  const server = http.createServer((q, r) => { const at = q.headers.host === `127.0.0.1:${server.address().port}` && find(q.url); if (!at) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPE[path.extname(at).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store', 'x-dns-prefetch-control': 'off', 'content-security-policy': "default-src 'self' data: blob: 'unsafe-inline' 'unsafe-eval'" }); fs.createReadStream(at).pipe(r); });
  return server;
}

export async function shoot(file, { out, draft = false, from = 0, to = Infinity, stills = null, quiet = false, limit = 120 } = {}) {
  const log = quiet ? () => {} : console.log, abs = path.resolve(file), root = abs.startsWith(repo + path.sep) ? repo : path.dirname(abs), media = path.join(repo, 'media-out');
  if (!fs.existsSync(abs)) no('no such page: ' + abs); if (fs.statSync(abs).isDirectory()) no(`${abs} is a folder; name the film.html in it`);
  if (!(from >= 0 && from < to)) no(`a film cannot run from second ${from} to second ${to}`);
  if (out !== undefined && !/[^\\/]\.mp4$/.test(out)) no(`--out wants a name that ends in .mp4, not ${out}`); if (out) out = path.resolve(out);
  if (out && inside(repo, out) && !inside(media, out) && spawnSync('git', ['-C', repo, 'check-ignore', '-q', out]).status !== 0) no(`${out} lies among the files that Git keeps; choose a place in media-out or outside the repository`);
  if (!stills && spawnSync('ffmpeg', ['-version']).status !== 0) no('ffmpeg does not run here; it has to be installed and in the PATH');
  // A page can read its folder: so never a drive, your home, your OneDrive or what holds them, and no single page in Downloads or on the desktop (as scripts/page-check.mjs).
  const own = p => { if (!p || !fs.existsSync(p)) return false; const here = fs.realpathSync.native(root), up = path.relative(here, fs.realpathSync.native(p)); return up === '..' ? /^(downloads|desktop|documents|pictures|videos|music|onedrive.*|appdata)$/i.test(path.basename(here)) : !/^\.\.[\\/]/.test(up) && !path.isAbsolute(up); };
  if (path.parse(root).root === root || [process.env.USERPROFILE || os.homedir(), process.env.OneDrive].some(own)) no(`${abs} lies loose among your own files; put the page in a folder of its own`);
  const server = serve(root);
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const home = `http://127.0.0.1:${server.address().port}`;
  const faults = [], fault = what => { if (faults.includes(what)) return; faults.push(what); log('the page complains: ' + what); }, opened = Date.now(); let film, browser, enc;
  // No picture may take for ever: a page with an endless loop never answers again.
  const soon = work => { let clock; return Promise.race([work, new Promise((_, bad) => { clock = setTimeout(() => bad(new Error(`the page did not answer for ${limit} s; an endless loop?`)), limit * 1000); })]).finally(() => clearTimeout(clock)); };
  try {
    browser = await launch(['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']);
    // The size and the date stand in the page itself, so read them first without opening it.
    const text = fs.readFileSync(abs, 'utf8'), [W, H] = (text.match(/\bsize:\s*\[\s*(\d+)\s*,\s*(\d+)/) || [0, 1080, 1920]).slice(1).map(Number), width = +(text.match(/\bwide:\s*(\d+)/)?.[1] || Math.round(W / 8 * 3));
    const date = text.match(/\bdate:\s*['"]([^'"]+)/)?.[1] || '2027-02-12T09:30:00', scale = W / width * (draft ? .5 : 1), size = [Math.round(W * (draft ? .5 : 1)), Math.round(H * (draft ? .5 : 1))];
    const view = { width, height: Math.round(H / W * width) }, context = await browser.newContext({ viewport: view, deviceScaleFactor: scale, hasTouch: true, isMobile: true, locale: 'en-AU', timezoneId: 'Australia/Sydney', serviceWorkers: 'block' });
    await context.addInitScript(() => { for (const way of ['RTCPeerConnection', 'webkitRTCPeerConnection', 'WebTransport']) delete window[way]; });   // these pass by the two gates below
    await context.routeWebSocket(/.*/, ws => { fault('blocked, a film gets nothing from the internet: ' + ws.url().slice(0, 300)); ws.close(); });
    await context.addInitScript(takeClock, date); await context.route('**/*', r => { const url = r.request().url(); if (url.startsWith(home + '/') || /^(data|blob):/.test(url)) return r.continue(); fault('blocked, a film gets nothing from the internet: ' + url.slice(0, 300)); return r.abort(); });
    const page = await context.newPage(); page.on('console', m => { if (m.type() === 'error' && /Content Security Policy directive/.test(m.text())) fault('blocked, a film gets nothing from the internet: ' + m.text().slice(0, 300)); }); page.on('pageerror', e => fault(String(e.message || e))); page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) fault(`${r.status()} ${r.url().slice(home.length)}`); });
    await page.goto(home + '/' + path.relative(root, abs).split(path.sep).map(encodeURIComponent).join('/'), { waitUntil: 'load', timeout: 60000 });
    for (const f of page.frames()) await f.evaluate(() => document.fonts.ready.then(() => 1));
    film = await page.evaluate(() => window.FILM && { seconds: FILM.seconds, warm: FILM.warm ?? 2, show: !!FILM.show, sound: FILM.sound || [] }); if (!film) throw new Error('this page never called film({ … }); see film.js');
    // What a page says goes into ffmpeg's orders: numbers must be numbers, a sound must lie in the page's own folders.
    for (const n of [film.seconds, film.warm, ...film.sound.flatMap(s => [s.at ?? 0, s.gain ?? 1, s.from ?? 0])]) if (!Number.isFinite(n)) throw new Error('seconds, warm, at, gain and from must be numbers, not ' + n);
    for (const s of film.sound) {
      const at = typeof s.file === 'string' && inside(root, path.resolve(path.dirname(abs), s.file)) && path.resolve(path.dirname(abs), s.file); if (!at) throw new Error('a sound must lie beside the page or in the same repository: ' + s.file);
      if (!fs.existsSync(at)) throw new Error('no such sound: ' + s.file); const base = fs.realpathSync.native(root), real = fs.realpathSync.native(at);   // a link may lead elsewhere
      if (!inside(base, real) || /[\\/]\./.test(real.slice(base.length)) || !/\.(wav|mp3|m4a|ogg|flac)$/i.test(real)) throw new Error('a sound must lie beside the page or in the same repository, as wav, mp3, m4a, ogg or flac: ' + s.file);
    }
    const cdp = await context.newCDPSession(page), fps = draft ? 15 : 30; let down = false;
    const step = (ms, unseen) => page.evaluate(([ms, unseen]) => __film.to(ms, unseen), [ms, unseen]);
    const go = (t, unseen = false) => soon((async () => { const h = await page.evaluate(t => FILM.hand(t), t);
      if (h && h.down) { await cdp.send('Input.dispatchTouchEvent', { type: down ? 'touchMove' : 'touchStart', touchPoints: [{ x: h.x, y: h.y, radiusX: 8, radiusY: 8, force: .5, id: 1 }] }); down = true; }
      else if (down) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); down = false; }
      await step((film.warm + t) * 1000, unseen); })());
    // clip.scale: without it Chrome (154) hands over the page's own small size, 405 wide, and the film is only blown up
    const shot = async (type = 'jpeg') => Buffer.from((await soon(cdp.send('Page.captureScreenshot', { format: type, ...(type === 'jpeg' ? { quality: 95 } : {}), optimizeForSpeed: true, clip: { x: 0, y: 0, ...view, scale } }))).data, 'base64');
    log(`page there after ${((Date.now() - opened) / 1000).toFixed(0)} s`);
    // A page with kit.js stops its own opening show at the first real key; Shift is one that does nothing else.
    for (let i = 1; i <= film.warm * 30; i++) { if (i === 3 && !film.show) { await page.evaluate(() => document.querySelector('iframe')?.contentWindow.focus()); await soon(page.keyboard.press('Shift')); } await soon(step(i * 1000 / 30, i % 30 && i < film.warm * 30 - 2)); }
    log(`open and ready after ${((Date.now() - opened) / 1000).toFixed(0)} s`);
    const end = Math.min(to, film.seconds), count = Math.round(end * fps), began = Date.now(); if (from >= end) no(`the film ends at second ${end}, before --from ${from}`);
    out ||= path.join(media, 'demos/film', path.basename(path.dirname(abs)) + (draft ? '-draft' : '') + (from > 0 || end < film.seconds ? '-part' : '') + '.mp4'); fs.mkdirSync(path.dirname(out), { recursive: true });
    if (stills) {
      const files = []; let i = 0;
      for (const s of [...stills].sort((a, b) => a - b)) { for (const n = Math.round(Math.min(s, film.seconds) * fps); i <= n; i++) await go(i / fps, i < n - 1); const f = out.replace(/\.mp4$/, `-${s.toFixed(2)}.png`); fs.writeFileSync(f, await shot('png')); files.push(f); log(f); }
      return { files, faults };
    }
    const sound = tune(film.sound.map(s => ({ ...s, file: path.resolve(path.dirname(abs), s.file) })), from, end - from);   // before the pictures, so a missing sound stops the work at once
    // The film grows under another name and takes its own only when everything is done, so one that was stopped never looks finished.
    const part = out.replace(/\.mp4$/, '.part.mp4'), sheet = f => f.replace(/\.mp4$/, '-sheet.jpg');
    enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', ...sound.inputs, '-filter_complex', `[0:v]scale=${size[0]}:${size[1]}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709[v];${sound.filter}`, '-map', '[v]', '-map', '[a]', '-t', String(end - from), '-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'medium', '-crf', draft ? '24' : '17', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', part], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, bad) => { enc.on('close', (c, by) => c === 0 ? ok() : bad(new Error('ffmpeg stopped with ' + (c ?? by)))); enc.on('error', bad); }); done.catch(() => {});
    enc.stdin.on('error', () => {}); const texts = new Map();   // each case once: what, first and last second. A number that counts is one case
    for (let i = 0; i < count; i++) { const unseen = i / fps < from; await go(i / fps, unseen && (i + 2) / fps < from); if (unseen) continue;
      if (draft) for (const what of await soon(page.evaluate(lookAtText, [i / fps, view.width, view.height]))) { const key = what.replace(/\d+/g, '#'), was = texts.get(key); if (was) was.last = i / fps; else texts.set(key, { what, first: i / fps, last: i / fps }); }
      if (!enc.stdin.write(await shot())) await Promise.race([new Promise(ok => enc.stdin.once('drain', ok)), done]);
      if (i % (fps * 3) === 0 && i) log(`${(i / fps).toFixed(0)} of ${end.toFixed(1)} s, ${((Date.now() - began) / i).toFixed(0)} ms a picture`); }
    enc.stdin.end(); await done;
    const made = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', part, '-vf', 'fps=4,scale=180:-2,tile=10x' + Math.max(1, Math.ceil((end - from) * 4 / 10)), '-frames:v', '1', '-q:v', '3', sheet(part)], { stdio: 'inherit' }); if (made.status !== 0) no('no sheet came out of ' + part);
    try { fs.renameSync(part, out); fs.renameSync(sheet(part), sheet(out)); } catch (e) { no(`${e.message}. Is the older film or its sheet open somewhere? The new one is done and lies in ${part}`); }
    log(`${out}\n${((Date.now() - began) / 1000).toFixed(0)} s of work, ${count} pictures`);
    for (const x of texts.values()) log(`text, ${x.first.toFixed(2)}${x.last > x.first ? ' to ' + x.last.toFixed(2) : ''} s: ${x.what}`); return { out, faults, texts: [...texts.values()], seconds: end - from };
  } finally { enc?.kill('SIGKILL'); await browser?.close(); server.close(); }
}
// Sounds: [{ file, at, gain, from }]. Brought to -14 LUFS with peaks under -1.5 dB. Without sounds the film gets a silent track, because some apps refuse a film without one.
function tune(sounds, from, length) {
  if (!sounds.length) return { inputs: ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'], filter: '[1:a]anull[a]' };
  for (const s of sounds) if (!fs.existsSync(s.file)) throw new Error('no such sound: ' + s.file);
  const inputs = sounds.flatMap(s => ['-protocol_whitelist', 'file,pipe', '-format_whitelist', 'wav,mp3,mov,ogg,flac', '-i', s.file]);
  const all = first => sounds.map((s, i) => { const cut = (s.from || 0) + Math.max(0, from - (s.at || 0)), wait = Math.max(0, (s.at || 0) - from) * 1000; return `[${i + first}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=start=${cut},asetpts=PTS-STARTPTS,volume=${s.gain ?? 1},adelay=${wait.toFixed(1)}:all=1[s${i}];`; }).join('') + sounds.map((s, i) => `[s${i}]`).join('') + `amix=inputs=${sounds.length}:normalize=0:duration=longest,apad,atrim=0:${length},afade=t=out:st=${Math.max(0, length - .4).toFixed(2)}:d=0.4`;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...inputs, '-filter_complex', all(0) + ',loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[a]', '-map', '[a]', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 });
  if (r.status) throw new Error(r.stderr.slice(-800)); const loud = +JSON.parse(r.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/)[0]).input_i;
  if (!Number.isFinite(loud)) throw new Error('the sounds are silent');
  return { inputs, filter: all(1) + `,volume=${(-14 - loud).toFixed(2)}dB,alimiter=limit=.82:level=0:latency=1,aresample=48000[a]` };
}

async function test() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'film-')), put = (f, t) => fs.writeFileSync(path.join(dir, f), t), read = f => fs.readFileSync(path.join(dir, f), 'utf8');
  process.env.TZ = 'Pacific/Honolulu';   // a computer far away from Sydney has to make the same film
  fs.copyFileSync(path.join(here, 'film.js'), path.join(dir, 'film.js'));
  // The page: a square that a frame loop moves 100 px a second, one that CSS moves 200 px in a second, a timer, the date, and a button for the hand.
  put('page.html', `<!doctype html><meta name=viewport content="width=device-width"><style>*{margin:0}body{background:#fff}#a,#b{position:absolute;width:20px;height:20px;left:0}#a{top:0;background:#f00}#b{top:40px;background:#00f;transition:transform 1s linear}#c{position:absolute;top:100px;left:50px;width:100px;height:60px}@keyframes go{to{opacity:.5}}#d{animation:go 9s paused}#e{animation:go linear;animation-timeline:scroll()}#f{animation:go 9s linear}</style><i id=a></i><i id=b></i><i id=d></i><i id=e></i><i id=f></i><button id=c>go</button>
<script>const a=document.getElementById('a'),b=document.getElementById('b');let n=0;window.got=[];const step=t=>{a.style.transform='translateX('+t/10+'px)';requestAnimationFrame(step)};requestAnimationFrame(step);setInterval(()=>n++,100);setTimeout(()=>{b.style.transform='translateX(200px)';f.style.animationPlayState='paused'},500);setTimeout(()=>{f.style.animationPlayState='running'},1000);
window.shared=[];const share=x=>navigator.share(x).then(()=>shared.push('sent'),e=>shared.push(e.name));share({text:'x'});window.age=i=>i.getAnimations()[0].currentTime;
c.addEventListener('click',e=>{share({text:'x'});share();window.got.push(['click',Math.round(performance.now()),e.isTrusted])});c.addEventListener('pointerdown',e=>window.got.push([e.pointerType,Math.round(performance.now())]));window.count=()=>n</script>`);
  put('film.html', `<!doctype html><meta name=viewport content="width=device-width"><style>*{margin:0}iframe{border:0;width:360px;height:640px;transform-origin:0 0}</style><iframe src="page.html"></iframe><p id=w data-from=.5 data-to=1>word</p><script src="film.js"></script>
<script>const app=page(document.querySelector('iframe'));film({seconds:2,warm:0,size:[360,640],wide:360,date:'2027-01-02T03:04:05',hands:[{from:1.2,to:1.3,at:()=>app.point('#c')}],draw(t){window.seen=(window.seen||0)+1}});</script>`);
  let out = path.join(dir, 'x.mp4'); const at = (t, x, y) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', out, '-frames:v', '1', '-vf', `crop=2:2:${x}:${y},scale=1:1,format=rgb24`, '-f', 'rawvideo', '-']); return [...r.stdout].slice(0, 3); };
  const red = c => c[0] > 170 && c[1] < 90 && c[2] < 90, blue = c => c[2] > 170 && c[0] < 90;
  const r = await shoot(path.join(dir, 'film.html'), { out, quiet: true }); assert.deepEqual(r.faults, []); let n = 1; const ok = (v, what) => { assert.ok(v, what); n++; };
  const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', out], { encoding: 'utf8' }).stdout).streams, v = probe.find(s => s.codec_type === 'video');
  ok(v.nb_frames === '60' && v.width === 360 && v.height === 640, `60 pictures of 360 x 640, not ${v.nb_frames} of ${v.width} x ${v.height}`); ok([v.color_space, v.color_transfer, v.color_primaries].every(x => x === 'bt709'), 'all colour labels are written: ' + [v.color_space, v.color_transfer, v.color_primaries]); ok(probe.some(s => s.codec_type === 'audio'), 'a sound track, even when silent');
  ok(red(at(1, 110, 10)) && !red(at(1, 80, 10)), 'the frame loop is at 100 px after one second'); ok(blue(at(1, 110, 50)) && !blue(at(1, 60, 50)), 'the CSS movement is half way half a second after its start'); ok(blue(at(1.9, 210, 50)), 'and at its end');
  await shoot(path.join(dir, 'film.html'), { out: path.join(dir, 'p.mp4'), stills: [.1], quiet: true }); const png = fs.readFileSync(path.join(dir, 'p-0.10.png')); ok(png.readUInt32BE(16) === 360 && png.readUInt32BE(20) === 640, `pictures are taken at the size of the film, not at ${png.readUInt32BE(16)} x ${png.readUInt32BE(20)} and blown up`);
  // Chance: random dots, in the film's page and in a frame, are the same dots in a second run.
  const dots = "<canvas width=360 height=300></canvas><script>{const x=document.querySelector('canvas').getContext('2d');(function dot(){x.fillRect(Math.random()*350,Math.random()*290,10,10);requestAnimationFrame(dot)})()}</script>";
  put('dots.html', '<!doctype html><style>*{margin:0}</style>' + dots); put('chance.html', `<!doctype html><meta name=viewport content="width=device-width"><style>*{margin:0;border:0}</style>${dots}<iframe src="dots.html" width=360 height=300></iframe><script src="film.js"></script><script>film({seconds:1,warm:0,size:[360,640],wide:360})</script>`);
  const runs = []; for (const k of ['c1', 'c2']) runs.push(fs.readFileSync((await shoot(path.join(dir, 'chance.html'), { out: path.join(dir, k + '.mp4'), stills: [.5], quiet: true })).files[0])); ok(runs[0].equals(runs[1]), 'random dots are the same in two runs');
  // The same again, asking the page itself.
  put('ask.html', read('film.html').replace('draw(t){', `draw(t){const w=app.win;if(t>1.9&&(w.count()<18||w.count()>20))throw new Error('timer '+w.count());if(t>1.9&&(new w.Date).toString().slice(0,18)!=='Sat Jan 02 2027 03')throw new Error('date '+new w.Date);if(t>1.9&&w.shared.join()!=='NotAllowedError,sent,TypeError')throw new Error('share '+w.shared);if(t>1.9&&(w.age(w.d)!==0||Math.abs(w.age(w.f)-1000*t+500)>40))throw new Error('paused '+w.age(w.d)+' '+w.age(w.f));if(t>1.9&&!(w.got.length===2&&w.got[0][0]==='touch'&&w.got[1][2]&&w.got[1][1]>=1190&&w.got[1][1]<=1400))throw new Error('hand '+JSON.stringify(w.got));if(t>.7&&t<.8&&getComputedStyle(document.getElementById('w')).opacity<.9)throw new Error('word');if(t>1.4&&getComputedStyle(document.getElementById('w')).opacity>.1)throw new Error('word stays');`));
  const q = await shoot(path.join(dir, 'ask.html'), { out: path.join(dir, 'y.mp4'), quiet: true }); assert.deepEqual(q.faults, []); n += 6;
  put('bad.html', '<!doctype html><p>no film here</p>'); await assert.rejects(shoot(path.join(dir, 'bad.html'), { out, quiet: true }), /never called film/); n++;
  // What goes wrong in a page is named, each thing once, and the film is made all the same.
  put('faulty.html', read('film.html').replace('seconds:2', 'seconds:.4').replace('<iframe', '<img src="gone.png"><img src="https://example.com/far.png"><iframe').replace('draw(t){', "draw(t){if(t>.2)throw new Error('in a frame');").replace('film({', "setInterval(()=>{throw new Error('in a timer')},100);film({"));
  const f = await shoot(path.join(dir, 'faulty.html'), { out: path.join(dir, 'f.mp4'), draft: true, quiet: true }); for (const what of [/^404 .*gone\.png/, /^blocked.*example\.com\/far\.png/, /in a timer/, /in a frame/]) ok(f.faults.filter(x => what.test(x)).length === 1, `${what} once among ${JSON.stringify(f.faults)}`);
  // Text in a draft: four faults, each named once; and what only looks like one: a crossfade, a card over a text, words for screen readers or off the picture, tight lines, a sentence on a slant, a shadow copy, a placed word outside a box that cuts others.
  const text = (name, body, script = '') => { put(name, `<!doctype html><meta name=viewport content="width=device-width"><style>*{margin:0}p{position:absolute;font:20px/1.2 Arial;white-space:nowrap}</style>${body}<script src="film.js"></script><script>${script}</script>`); return shoot(path.join(dir, name), { out: path.join(dir, 't.mp4'), draft: true, quiet: true }); };
  const t1 = await text('text-bad.html', '<p style="left:300px;top:10px" data-from=.2 data-to=.5 data-way=cut>runs out of it</p><p style="left:10px;top:60px;width:60px;overflow:hidden">cut short here</p><p style="left:10px;top:120px">one line</p><p style="left:40px;top:125px;pointer-events:none" id=k>9 left</p>', "film({seconds:.8,warm:0,size:[360,640],wide:360,draw(t){k.textContent=Math.round(9-t*5)+' left'}});filmText=t=>[{text:'drawn',x:-9,y:300,w:60,h:20,opacity:t}]");
  assert.deepEqual(t1.faults, []); const said = t1.texts.map(x => `${x.first.toFixed(2)}-${x.last.toFixed(2)} ${x.what}`).sort(); assert.deepEqual(said, ['0.00-0.73 "cut short here" is cut off by its own box', '0.00-0.73 "one line" and "9 left" lie on each other', '0.20-0.47 "runs out of it" leaves the picture at the right', '0.53-0.73 "drawn" leaves the picture at the left']); n++;
  const t4 = await text('text-gone.html', '<p style="left:10px;top:10px;height:24px;overflow:hidden">seen<br>not seen at all</p><p style="width:1px;height:1px;overflow:hidden">for screen<br>readers</p><div style="margin-top:200px;height:20px;overflow:hidden"><p style="position:static">now</p><p style="position:static">waits below</p></div>', 'film({seconds:.2,warm:0,size:[360,640],wide:360})');
  assert.deepEqual(t4.texts.map(x => x.what), ['"not seen at all" is cut off by its own box']); n++;   // the second line of one text, not what waits below for its turn
  const t3 = await text('text-odd.html', '<p>word</p>', "film({seconds:.2,warm:0,size:[360,640],wide:360});filmText=()=>[{text:'x',x:1}]"); ok(t3.faults.length === 1 && /filmText wants numbers/.test(t3.faults[0]), 'boxes without numbers are a complaint, the film is made: ' + JSON.stringify(t3.faults));
  const t2 = await text('text-good.html', '<p id=a style="left:10px;top:10px">goes away</p><p id=b style="left:10px;top:10px">comes in</p><p style="left:10px;top:60px">under the card</p><p style="left:0;top:50px;padding:10px 90px 10px 10px;background:#fff">on the card</p><p style="width:1px;height:1px;overflow:hidden">for screen readers</p><p style="left:400px;top:90px">waits outside</p><p style="left:10px;top:130px;overflow:hidden;line-height:.9">tight<br>lines</p><p style="left:10px;top:320px;line-height:1;rotate:-12deg">Blurry. <em>Who pays<br>for all of this?</em></p><p style="left:10px;top:400px;white-space:pre-line">First line\nSecond line</p><p style="left:10px;top:200px">copy</p><p style="left:12px;top:202px" aria-hidden=true>copy</p><div style="width:40px;height:20px;overflow:hidden"><p style="left:10px;top:260px">placed elsewhere</p></div>', "film({seconds:.8,warm:0,size:[360,640],wide:360,draw(t){a.style.opacity=1-t/.7;b.style.opacity=t/.7}})");
  assert.deepEqual([t2.faults, t2.texts], [[], []]); n++;
  // What a page or another program must not get: hidden files and keys by any spelling, an answer under a strange name, a way out, a word in ffmpeg's orders.
  put('.secret', 'x'); put('a.key', 'x'); const s = serve(dir); await new Promise(r => s.listen(0, '127.0.0.1', r)); const ask = (url, host) => new Promise(r => http.get({ host: '127.0.0.1', port: s.address().port, path: url, ...(host ? { headers: { host } } : {}) }, a => { a.resume(); r(a.statusCode); }));
  ok(await ask('/film.html') === 200, 'the page itself is served'); for (const u of ['/.secret', '/%5C.secret', '/x%5C..%5C.secret', '/a.key', '/..%5C..%5Cwin.ini', '/%', '/%00']) ok(await ask(u) === 404, u + ' is not served'); ok(await ask('/film.html', 'evil.example') === 404, 'a strange name gets no answer'); s.close();
  put('out.html', read('film.html').replace('seconds:2', 'seconds:.2').replace('film({', "new WebSocket('wss://example.com/x');if(window.RTCPeerConnection||window.WebTransport)setTimeout(()=>{throw new Error('a way out')});film({"));
  const w = await shoot(path.join(dir, 'out.html'), { out: path.join(dir, 'w.mp4'), stills: [.1], quiet: true }); ok(w.faults.length === 1 && /^blocked.*wss:\/\/example\.com/.test(w.faults[0]), 'a web socket is blocked and named: ' + JSON.stringify(w.faults));
  let calls = 0; const door = http.createServer().on('connection', c => { calls++; c.destroy(); }); await new Promise(r => door.listen(0, '127.0.0.1', r)); const far = '127.0.0.1:' + door.address().port;
  put('worker.html', read('film.html').replace('seconds:2', 'seconds:.2').replace('film({', `new Worker(URL.createObjectURL(new Blob(["new WebSocket('ws://${far}/x');fetch('http://${far}/y').catch(()=>0);try{importScripts('http://${far}/s')}catch{}"])));new Worker(URL.createObjectURL(new Blob(["import('http://${far}/m').catch(()=>0)"],{type:'text/javascript'})),{type:'module'});fetch('http://${far}/z').catch(()=>0);film({`));
  const k = await shoot(path.join(dir, 'worker.html'), { out: path.join(dir, 'k.mp4'), stills: [.1], quiet: true }); door.close(); ok(calls === 0, `a worker reaches nothing either, not ${calls} calls`); ok(k.faults.length === 1 && /^blocked/.test(k.faults[0]) && k.faults[0].includes(far + '/z'), 'what the page itself tries is named: ' + JSON.stringify(k.faults));
  put('.hidden.wav', 'x'); put('list.txt', 'x'); const away = fs.mkdtempSync(path.join(os.tmpdir(), 'film-away-')); fs.writeFileSync(path.join(away, 'x.wav'), 'x'); fs.symlinkSync(away, path.join(dir, 'way'), 'junction');
  for (const [bad, what] of [["{file:'//host/x.wav'}", /a sound must lie/], ["{file:'../x.wav'}", /a sound must lie/], ["{file:'x.wav',gain:'1,amovie=y'}", /must be numbers/], ["{file:'.hidden.wav'}", /a sound must lie/], ["{file:'way/x.wav'}", /a sound must lie/], ["{file:'list.txt'}", /a sound must lie/]]) { put('bad2.html', read('film.html').replace('film({', `film({sound:[${bad}],`)); await assert.rejects(shoot(path.join(dir, 'bad2.html'), { out: path.join(dir, 'b.mp4'), quiet: true }), what); n++; }
  put('loop.html', read('film.html').replace('draw(t){', 'draw(t){while(t>.2);')); await assert.rejects(shoot(path.join(dir, 'loop.html'), { out: path.join(dir, 'l.mp4'), draft: true, quiet: true, limit: 5 }), /endless loop/); n++;
  const was = process.env.OneDrive; for (const p of [dir, path.join(dir, 'below')]) { fs.mkdirSync(p, { recursive: true }); process.env.OneDrive = p; await assert.rejects(shoot(path.join(dir, 'film.html'), { out: path.join(dir, 'b.mp4'), quiet: true }), /lies loose/); n++; } const near = path.join(dir, 'Downloads'), good = path.join(dir, 'my-film'); for (const p of [near, good]) { fs.mkdirSync(p); fs.copyFileSync(path.join(dir, 'film.html'), path.join(p, 'film.html')); } process.env.OneDrive = dir;
  await assert.rejects(shoot(path.join(near, 'film.html'), { out: path.join(dir, 'b.mp4'), quiet: true }), /lies loose/); n++; await assert.rejects(shoot(path.join(good, 'film.html'), { out: path.join(dir, 'b.mp4'), quiet: true, stills: [.1] }), e => !/lies loose/.test(e.message)); n++;
  if (was === undefined) delete process.env.OneDrive; else process.env.OneDrive = was;
  // From the command line. A cut: .4 s, beginning at second 1, under a name of its own.
  const self = fileURLToPath(import.meta.url), cli = (...a) => spawnSync(process.execPath, [self, ...a], { encoding: 'utf8', cwd: dir }), cut = cli('film.html', '--draft', '--from', '1', '--to', '1.4'), at1 = cut.stdout.match(/^.*-draft-part\.mp4$/m)?.[0];
  ok(cut.status === 0 && at1, 'a cut has -part in its name: ' + cut.stdout + cut.stderr); out = path.join(dir, 'cut.mp4'); fs.copyFileSync(at1, out); for (const x of [at1, at1.replace('.mp4', '-sheet.jpg')]) fs.rmSync(x);
  const long = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', out], { encoding: 'utf8' }).stdout.trim().replace(/,$/, ''); ok(long === '6' && red(at(0, 56, 4)) && !red(at(0, 40, 4)), `6 pictures, the first at second 1, where the red square is at 100 px; there are ${long}`);
  // Stopped half way: the older film and its sheet are still the old ones.
  put('long.html', read('film.html').replace('seconds:2', 'seconds:60')); put('k.mp4', 'old'); put('k-sheet.jpg', 'old'); const run = spawn(process.execPath, [self, 'long.html', '--draft', '--out', 'k.mp4'], { cwd: dir, stdio: 'ignore' }), gone = new Promise(ok => run.on('close', ok));
  while (run.exitCode === null && !fs.existsSync(path.join(dir, 'k.part.mp4')) && read('k.mp4') === 'old') await new Promise(ok => setTimeout(ok, 50));
  run.kill('SIGKILL'); await gone; ok(read('k.mp4') === 'old' && read('k-sheet.jpg') === 'old' && fs.existsSync(path.join(dir, 'k.part.mp4')), 'a stopped film does not replace the old one'); ok(!fs.existsSync(path.join(dir, 'x.part.mp4')) && fs.existsSync(path.join(dir, 'x-sheet.jpg')), 'a finished one has its own name and a sheet');
  // Wrong words are refused before any work. The last page holds no film, so nothing is written into the repository even if that check is gone.
  for (const a of [['--out'], ['--out', '--draft'], ['--out', 'x.mov', '--still', '.2,.8'], ['--still', 'abc'], ['--to', 'abc'], ['--from', '1', '--to', '.5'], ['--from'], ['--slow'], ['film.html'], ['bad.html', '--out', path.join(repo, 'film-test.mp4')]]) { const c = cli(...(a[0] === 'bad.html' ? a : ['film.html', ...a])); ok(c.status === 2 && c.stdout === '' && /^film\.mjs: .+\n$/.test(c.stderr) && !/never called/.test(c.stderr), `film.mjs ${a.join(' ')} is refused in one sentence: ${c.stdout}${c.stderr}`); }
  const c = cli('.'); ok(c.status === 2 && /is a folder/.test(c.stderr), 'a folder is refused: ' + c.stderr);
  // The same with a sound: a tone from second 1.
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=440:d=1', path.join(dir, 'tone.wav')]); put('loud.html', read('film.html').replace('film({', "film({sound:[{file:'tone.wav',at:1}],"));
  await shoot(path.join(dir, 'loud.html'), { out: path.join(dir, 'z.mp4'), quiet: true }); const level = (from, to) => +(spawnSync('ffmpeg', ['-hide_banner', '-i', path.join(dir, 'z.mp4'), '-af', `atrim=${from}:${to},volumedetect`, '-vn', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/max_volume: (\S+)/)?.[1] ?? 0);
  ok(level(.1, .9) < -60 && level(1.1, 1.5) > -20 && level(1.1, 1.5) < -1, `silent, then the tone: ${level(.1, .9)} and ${level(1.1, 1.5)} dB`);
  console.log(`film.mjs: ${n} of ${n} right (its files stay in ${dir})`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) try {
  const a = process.argv.slice(2), o = {}, pages = [], second = (k, v) => v.trim() && +v >= 0 && +v < Infinity ? +v : no(`--${k} wants seconds, not "${v}"`);
  while (a.length) { const w = a.shift(), k = w.slice(2); if (!w.startsWith('--')) { pages.push(w); continue; } if (k === 'draft' || k === 'test') { o[k] = true; continue; }
    if (!['out', 'from', 'to', 'still'].includes(k)) no(`there is no ${w}; the first lines of film.mjs say what there is`); const v = a.shift(); if (!v || v.startsWith('--')) no(`${w} wants a value after it`);
    if (k === 'still') o.stills = v.split(',').map(s => second(k, s)); else o[k] = k === 'out' ? v : second(k, v); }
  if (o.test) await test(); else { if (pages.length !== 1) no('one film.html, please; the first lines of film.mjs say how');
    const r = await shoot(pages[0], o); if (r.faults.length) { console.error('The page complained:\n' + r.faults.join('\n')); process.exitCode = 1; } }
} catch (e) { console.error('film.mjs: ' + (e instanceof assert.AssertionError ? e.stack : e.message)); process.exitCode = 2; }
