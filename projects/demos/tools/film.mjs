// Turns a page into a smooth film, however slow the computer is: node projects/demos/tools/film.mjs <film.html> [--out x.mp4] [--draft] [--from s] [--to s] [--still 0,1.5,…]
// The page's clock is in our hands. We set it to picture n, wait until everything is drawn, take the picture, go on. Nothing drops, nothing stutters,
// and the same film comes out every time. film.html is a page of its own that loads film.js, shows the real page in an <iframe>, and calls film({ … }).
// --draft: half size, 15 pictures a second, no sound work. --still: only those pictures, as files. A sheet with 4 pictures a second lies beside every film.
// The hand is a real touch, so the page answers as it does under a finger. Self-test: node projects/demos/tools/film.mjs --test
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
const { chromium } = await (async () => { try { return createRequire(path.join(repo, 'x.js'))('playwright'); } catch { return createRequire('/')('playwright'); } })();

// Runs in every frame before the page's own code. One clock for all frames, kept by the topmost one.
function takeClock(startDate) {
  const real = { raf: window.requestAnimationFrame.bind(window), Date: window.Date }, top = window.top === window;
  try { Object.defineProperty(navigator, 'share', { configurable: true, value: async () => {} }); } catch {}   // a phone has a share menu; here it answers and nothing leaves the picture
  if (top) window.__film = { now: 0, start: startDate, frames: [], skip: false, id: 1 };
  const T = window.top.__film, me = { w: window, raf: [], timers: [], seen: new Map(), drew: false }; T.frames = T.frames.filter(f => f.w !== window && f.w.parent); T.frames.push(me);
  performance.now = () => T.now;
  window.Date = class extends real.Date { constructor(...a) { if (a.length) super(...a); else super(T.start + T.now); } static now() { return T.start + T.now; } };
  window.requestAnimationFrame = f => { me.raf.push([++T.id, f]); return T.id; };
  window.cancelAnimationFrame = id => { me.raf = me.raf.filter(r => r[0] !== id); };
  const later = every => (f, ms = 0, ...a) => { me.timers.push({ id: ++T.id, at: T.now + Math.max(every ? 1 : 0, +ms || 0), every: every ? Math.max(1, +ms || 0) : 0, f, a }); return T.id; };
  window.setTimeout = later(false); window.setInterval = later(true);
  window.clearTimeout = window.clearInterval = id => { me.timers = me.timers.filter(t => t.id !== id); };
  for (const name of ['WebGLRenderingContext', 'WebGL2RenderingContext']) for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    const p = window[name]?.prototype, was = p?.[f]; if (was) p[f] = function (...a) { if (T.skip && !this.getParameter(this.FRAMEBUFFER_BINDING)) { me.drew = true; return; } return was.apply(this, a); }; }
  if (!top) return;
  const settle = () => new Promise(ok => real.raf(() => real.raf(ok)));
  T.settle = settle;
  // CSS movements: hold each one and put it where our clock says. A finished one is let go, so its events come.
  const css = () => { for (const f of T.frames) { let list = []; try { list = f.w.document.getAnimations(); } catch { continue; }
    for (const a of list) { if (!f.seen.has(a)) { f.seen.set(a, T.now - (a.startTime === null || a.playState === 'running' ? 0 : +a.currentTime || 0)); a.pause(); }
      const ms = T.now - f.seen.get(a), end = a.effect?.getComputedTiming().endTime ?? Infinity; if (ms >= end) { f.seen.delete(a); try { a.finish(); } catch {} } else a.currentTime = ms; } } };
  const tick = (ms, skip) => { T.now = ms; T.skip = skip;
    for (const f of T.frames) f.drew = false;
    for (let n = 0; n < 5000; n++) { let next = null, home = null; for (const f of T.frames) for (const t of f.timers) if (t.at <= ms && (!next || t.at < next.at)) { next = t; home = f; }
      if (!next) break; if (next.every) next.at += next.every; else home.timers = home.timers.filter(t => t !== next); typeof next.f === 'function' ? next.f.apply(home.w, next.a) : home.w.eval(next.f); }
    for (const f of T.frames) { const now = f.raf; f.raf = []; for (const [, g] of now) try { g.call(f.w, ms); } catch (e) { f.w.reportError(e); } }
    T.skip = false; };
  // Two steps for each picture, so pages that watch their own speed see 60 a second and stay sharp. Where kit.js runs, a step nobody sees leaves out
  // only what would go to the screen itself (shadows and stored pictures are still made), which halves the work. unseen: such a step only.
  const kit = f => { try { return f.w.eval('typeof wake') === 'function'; } catch { return false; } };
  const pass = ms => { const quick = T.frames.every(f => f.w === window || kit(f)); tick(ms, quick); css(); if (quick) for (const f of T.frames) if (f.drew && !f.raf.length) f.w.eval('wake()'); };
  T.to = async (ms, unseen) => { if (ms - T.now > 20) pass((T.now + ms) / 2); if (unseen) return pass(ms); tick(ms, false); css(); await settle(); };
}

export async function shoot(file, { out, draft = false, from = 0, to = Infinity, stills = null, quiet = false } = {}) {
  const log = quiet ? () => {} : console.log, abs = path.resolve(file), root = abs.startsWith(repo + path.sep) ? repo : path.dirname(abs);
  const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' };
  const server = http.createServer((q, r) => { const name = decodeURIComponent(new URL(q.url, 'http://x').pathname), at = path.join(root, name);
    if (name.split('/').some(p => p.startsWith('.')) || !(at + path.sep).startsWith(root + path.sep) || !fs.existsSync(at) || !fs.statSync(at).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPE[path.extname(at).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(at).pipe(r); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const home = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb'] });
  const faults = [], opened = Date.now(); let film;
  try {
    // The size and the date stand in the page itself, so read them first without opening it.
    const text = fs.readFileSync(abs, 'utf8'), [W, H] = (text.match(/\bsize:\s*\[\s*(\d+)\s*,\s*(\d+)/) || [0, 1080, 1920]).slice(1).map(Number), width = +(text.match(/\bwide:\s*(\d+)/)?.[1] || Math.round(W / 8 * 3));
    const date = Date.parse(text.match(/\bdate:\s*['"]([^'"]+)/)?.[1] || '2027-02-12T09:30:00'), scale = W / width * (draft ? .5 : 1), size = [Math.round(W * (draft ? .5 : 1)), Math.round(H * (draft ? .5 : 1))];
    const view = { width, height: Math.round(H / W * width) }, context = await browser.newContext({ viewport: view, deviceScaleFactor: scale, hasTouch: true, isMobile: true, locale: 'en-AU', timezoneId: 'Australia/Sydney' });
    await context.addInitScript(takeClock, date); await context.route('**/*', r => r.request().url().startsWith(home) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort());
    const page = await context.newPage(); page.on('pageerror', e => faults.push(String(e.message || e))); page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) faults.push(`${r.status()} ${r.url().slice(home.length)}`); });
    await page.goto(home + '/' + path.relative(root, abs).split(path.sep).map(encodeURIComponent).join('/'), { waitUntil: 'load', timeout: 60000 });
    for (const f of page.frames()) await f.evaluate(() => document.fonts.ready.then(() => 1));
    film = await page.evaluate(() => window.FILM && { seconds: FILM.seconds, warm: FILM.warm ?? 2, show: !!FILM.show, sound: FILM.sound || [] }); if (!film) throw new Error('this page never called film({ … }); see film.js');
    const cdp = await context.newCDPSession(page), fps = draft ? 15 : 30; let down = false;
    const go = async (t, unseen = false) => { const h = await page.evaluate(t => FILM.hand(t), t);
      if (h && h.down) { await cdp.send('Input.dispatchTouchEvent', { type: down ? 'touchMove' : 'touchStart', touchPoints: [{ x: h.x, y: h.y, radiusX: 8, radiusY: 8, force: .5, id: 1 }] }); down = true; }
      else if (down) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); down = false; }
      await page.evaluate(([ms, unseen]) => __film.to(ms, unseen), [(film.warm + t) * 1000, unseen]); };
    const shot = async (type = 'jpeg') => Buffer.from((await cdp.send('Page.captureScreenshot', { format: type, ...(type === 'jpeg' ? { quality: 95 } : {}), optimizeForSpeed: true })).data, 'base64');
    log(`page there after ${((Date.now() - opened) / 1000).toFixed(0)} s`);
    // A page with kit.js stops its own opening show at the first real key; Shift is one that does nothing else.
    for (let i = 1; i <= film.warm * 30; i++) { if (i === 3 && !film.show) { await page.evaluate(() => document.querySelector('iframe')?.contentWindow.focus()); await page.keyboard.press('Shift'); } await page.evaluate(([ms, unseen]) => __film.to(ms, unseen), [i * 1000 / 30, i % 30 && i < film.warm * 30 - 2]); }
    log(`open and ready after ${((Date.now() - opened) / 1000).toFixed(0)} s`);
    const end = Math.min(to, film.seconds), count = Math.round(end * fps), began = Date.now();
    out = path.resolve(out || path.join(repo, 'media-out/demos/film', path.basename(path.dirname(abs)) + (draft ? '-draft' : '') + '.mp4')); fs.mkdirSync(path.dirname(out), { recursive: true });
    if (stills) {
      const files = []; let i = 0;
      for (const s of [...stills].sort((a, b) => a - b)) { for (const n = Math.round(Math.min(s, film.seconds) * fps); i <= n; i++) await go(i / fps, i < n - 1); const f = out.replace(/\.mp4$/, `-${s.toFixed(2)}.png`); fs.writeFileSync(f, await shot('png')); files.push(f); log(f); }
      return { files, faults };
    }
    const sound = tune(film.sound.map(s => ({ ...s, file: path.resolve(path.dirname(abs), s.file) })), from, end - from);   // before the pictures, so a missing sound stops the work at once
    const enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', ...sound.inputs, '-filter_complex', `[0:v]scale=${size[0]}:${size[1]}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p[v];${sound.filter}`, '-map', '[v]', '-map', '[a]', '-t', String(end - from), '-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'medium', '-crf', draft ? '24' : '17', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, no) => { enc.on('close', c => c ? no(new Error('ffmpeg stopped with ' + c)) : ok()); enc.on('error', no); });
    enc.stdin.on('error', () => {});
    for (let i = 0; i < count; i++) { const unseen = i / fps < from; await go(i / fps, unseen && (i + 2) / fps < from); if (unseen) continue; if (!enc.stdin.write(await shot())) await Promise.race([new Promise(ok => enc.stdin.once('drain', ok)), done]);
      if (i % (fps * 3) === 0 && i) log(`${(i / fps).toFixed(0)} of ${end.toFixed(1)} s, ${((Date.now() - began) / i).toFixed(0)} ms a picture`); }
    enc.stdin.end(); await done;
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', 'fps=4,scale=180:-2,tile=10x' + Math.max(1, Math.ceil((end - from) * 4 / 10)), '-frames:v', '1', '-q:v', '3', out.replace(/\.mp4$/, '-sheet.jpg')], { stdio: 'inherit' });
    log(`${out}\n${((Date.now() - began) / 1000).toFixed(0)} s of work, ${count} pictures`); return { out, faults, seconds: end - from };
  } finally { await browser.close(); server.close(); }
}
// Sounds: [{ file, at, gain, from }]. Brought to -14 LUFS with peaks under -1.5 dB. Without sounds the film gets a silent track, because some apps refuse a film without one.
function tune(sounds, from, length) {
  if (!sounds.length) return { inputs: ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'], filter: '[1:a]anull[a]' };
  for (const s of sounds) if (!fs.existsSync(s.file)) throw new Error('no such sound: ' + s.file);
  const inputs = sounds.flatMap(s => ['-i', s.file]);
  const all = first => sounds.map((s, i) => { const cut = (s.from || 0) + Math.max(0, from - (s.at || 0)), wait = Math.max(0, (s.at || 0) - from) * 1000; return `[${i + first}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=start=${cut},asetpts=PTS-STARTPTS,volume=${s.gain ?? 1},adelay=${wait.toFixed(1)}:all=1[s${i}];`; }).join('') + sounds.map((s, i) => `[s${i}]`).join('') + `amix=inputs=${sounds.length}:normalize=0:duration=longest,apad,atrim=0:${length},afade=t=out:st=${Math.max(0, length - .4).toFixed(2)}:d=0.4`;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...inputs, '-filter_complex', all(0) + ',loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[a]', '-map', '[a]', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 });
  if (r.status) throw new Error(r.stderr.slice(-800)); const loud = +JSON.parse(r.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/)[0]).input_i;
  if (!Number.isFinite(loud)) throw new Error('the sounds are silent');
  return { inputs, filter: all(1) + `,volume=${(-14 - loud).toFixed(2)}dB,alimiter=limit=.82:level=0:latency=1,aresample=48000[a]` };
}

async function test() {
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'film-')), put = (f, t) => fs.writeFileSync(path.join(dir, f), t);
  fs.copyFileSync(path.join(here, 'film.js'), path.join(dir, 'film.js'));
  // The page: a square that a frame loop moves 100 px a second, one that CSS moves 200 px in a second, a timer, the date, and a button for the hand.
  put('page.html', `<!doctype html><meta name=viewport content="width=device-width"><style>*{margin:0}body{background:#fff}#a,#b{position:absolute;width:20px;height:20px;left:0}#a{top:0;background:#f00}#b{top:40px;background:#00f;transition:transform 1s linear}#c{position:absolute;top:100px;left:50px;width:100px;height:60px}</style><i id=a></i><i id=b></i><button id=c>go</button>
<script>const a=document.getElementById('a'),b=document.getElementById('b');let n=0;window.got=[];const step=t=>{a.style.transform='translateX('+t/10+'px)';requestAnimationFrame(step)};requestAnimationFrame(step);setInterval(()=>n++,100);setTimeout(()=>{b.style.transform='translateX(200px)'},500);
c.addEventListener('click',e=>{window.got.push(['click',Math.round(performance.now()),e.isTrusted])});c.addEventListener('pointerdown',e=>window.got.push([e.pointerType,Math.round(performance.now())]));window.count=()=>n</script>`);
  put('film.html', `<!doctype html><meta name=viewport content="width=device-width"><style>*{margin:0}iframe{border:0;width:360px;height:640px;transform-origin:0 0}</style><iframe src="page.html"></iframe><p id=w data-from=.5 data-to=1>word</p><script src="film.js"></script>
<script>const app=page(document.querySelector('iframe'));film({seconds:2,warm:0,size:[360,640],wide:360,date:'2027-01-02T03:04:05',hands:[{from:1.2,to:1.3,at:()=>app.point('#c')}],draw(t){window.seen=(window.seen||0)+1}});</script>`);
  const out = path.join(dir, 'x.mp4'), at = (t, x, y) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(t), '-i', out, '-frames:v', '1', '-vf', `crop=2:2:${x}:${y},scale=1:1,format=rgb24`, '-f', 'rawvideo', '-']); return [...r.stdout].slice(0, 3); };
  const red = c => c[0] > 170 && c[1] < 90 && c[2] < 90, blue = c => c[2] > 170 && c[0] < 90;
  const r = await shoot(path.join(dir, 'film.html'), { out, quiet: true }); assert.deepEqual(r.faults, []); let n = 1; const ok = (v, what) => { assert.ok(v, what); n++; };
  const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', out], { encoding: 'utf8' }).stdout).streams, v = probe.find(s => s.codec_type === 'video');
  ok(v.nb_frames === '60' && v.width === 360 && v.height === 640, `60 pictures of 360 x 640, not ${v.nb_frames} of ${v.width} x ${v.height}`); ok(probe.some(s => s.codec_type === 'audio'), 'a sound track, even when silent');
  ok(red(at(1, 110, 10)) && !red(at(1, 80, 10)), 'the frame loop is at 100 px after one second'); ok(blue(at(1, 110, 50)) && !blue(at(1, 60, 50)), 'the CSS movement is half way half a second after its start'); ok(blue(at(1.9, 210, 50)), 'and at its end');
  // The same again, asking the page itself.
  put('ask.html', fs.readFileSync(path.join(dir, 'film.html'), 'utf8').replace('draw(t){', `draw(t){const w=app.win;if(t>1.9&&(w.count()<18||w.count()>20))throw new Error('timer '+w.count());if(t>1.9&&(new w.Date).getFullYear()!==2027)throw new Error('date');if(t>1.9&&!(w.got.length===2&&w.got[0][0]==='touch'&&w.got[1][2]&&w.got[1][1]>=1190&&w.got[1][1]<=1400))throw new Error('hand '+JSON.stringify(w.got));if(t>.7&&t<.8&&getComputedStyle(document.getElementById('w')).opacity<.9)throw new Error('word');if(t>1.4&&getComputedStyle(document.getElementById('w')).opacity>.1)throw new Error('word stays');`));
  const q = await shoot(path.join(dir, 'ask.html'), { out: path.join(dir, 'y.mp4'), quiet: true }); assert.deepEqual(q.faults, []); n += 4;
  put('bad.html', '<!doctype html><p>no film here</p>'); await assert.rejects(shoot(path.join(dir, 'bad.html'), { out, quiet: true }), /never called film/); n++;
  // The same with a sound: a tone from second 1.
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=440:d=1', path.join(dir, 'tone.wav')]); put('loud.html', fs.readFileSync(path.join(dir, 'film.html'), 'utf8').replace('film({', "film({sound:[{file:'tone.wav',at:1}],"));
  await shoot(path.join(dir, 'loud.html'), { out: path.join(dir, 'z.mp4'), quiet: true }); const level = (from, to) => +(spawnSync('ffmpeg', ['-hide_banner', '-i', path.join(dir, 'z.mp4'), '-af', `atrim=${from}:${to},volumedetect`, '-vn', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/max_volume: (\S+)/)?.[1] ?? 0);
  ok(level(.1, .9) < -60 && level(1.1, 1.5) > -20 && level(1.1, 1.5) < -1, `silent, then the tone: ${level(.1, .9)} and ${level(1.1, 1.5)} dB`);
  console.log(`film.mjs: ${n} of ${n} right (its files stay in ${dir})`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf('--' + k); return i < 0 ? undefined : a.splice(i, 2)[1]; }, flag = k => { const i = a.indexOf('--' + k); if (i >= 0) a.splice(i, 1); return i >= 0; };
  if (flag('test')) await test();
  else { const o = { out: opt('out'), from: +(opt('from') || 0), to: +(opt('to') || Infinity), stills: opt('still')?.split(',').map(Number), draft: flag('draft') };
    if (a.length !== 1 || !fs.existsSync(a[0])) { console.error('one film.html, please; the first lines of this file say how'); process.exit(2); }
    const r = await shoot(a[0], o); if (r.faults.length) { console.error('The page complained:\n' + [...new Set(r.faults)].join('\n')); process.exit(1); } }
}
