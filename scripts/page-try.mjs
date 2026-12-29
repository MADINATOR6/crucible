// Lets a helper use a page with a hand, the way a customer does, and shows what came of it.
//   node scripts/page-try.mjs <folder | page.html> --out <folder> [--size phone|desk|side] [--steps <file>]
//   node scripts/page-try.mjs --check <folder | page.html> [--out <folder>]     runs page-check.mjs when it is its turn
//   node scripts/page-try.mjs --test
// The steps file has one step a line; without it there is one picture of the first screen:
//   tap <words on the control>     tap 120,430     drag 200,400 to 90,400     type <label> = <text>     key ArrowDown     scroll 500     wait 2
// After every step: a numbered picture and the words on the screen that are new. Places are pixels of the window: phone 390x844, desk 1440x900, side 844x390.
// One browser at a time on this PC: whoever comes second waits. Exit: 0 done, 1 a step or the page failed, 2 usage, 3 no browser here.
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SIZE = { phone: [390, 844, 2, true], desk: [1440, 900, 1, false], side: [844, 390, 2, true] };
const xy = '(-?\\d+)\\s*,\\s*(-?\\d+)';
function parse(line) {
  const t = line.trim(); let m;
  if ((m = new RegExp(`^tap ${xy}$`).exec(t))) return { do: 'tapAt', x: +m[1], y: +m[2] };
  if ((m = new RegExp(`^drag ${xy} to ${xy}$`).exec(t))) return { do: 'drag', from: [+m[1], +m[2]], to: [+m[3], +m[4]] };
  if ((m = /^type (.+?) = (.*)$/.exec(t))) return { do: 'type', label: m[1], text: m[2] };
  if ((m = /^(scroll|wait) (-?\d+(?:\.\d+)?)$/.exec(t))) return { do: m[1], n: +m[2] };
  if ((m = /^(tap|key) (.+)$/.exec(t))) return { do: m[1], what: m[2] };
  throw new Error(`I do not understand this step: ${t}`);
}

// One browser at a time on the whole PC: whoever has it holds this local port. The system gives a port to one program only and
// frees it when that program ends, however it ends. Nobody is answered on it.
// ponytail: no order among those who wait; a real queue when more than about six helpers wait
const take = port => new Promise((ok, no) => { const s = net.createServer(c => c.destroy()); s.once('error', e => (e.code === 'EADDRINUSE' ? ok(null) : no(e))); s.listen({ port, host: '127.0.0.1', exclusive: true }, () => ok(s.unref())); });
async function turn(port = 47831, limit = 9 * 60e3) {
  for (const end = Date.now() + limit; ; await new Promise(r => setTimeout(r, 500 + Math.random() * 500))) { const mine = await take(port); if (mine) return mine; if (Date.now() > end) { console.error('page-try: waited too long for the browser'); process.exit(1); } }
}

// a page gets the files of its own folder and nothing else
// the same limits as page-check.mjs: the real place counts, not a link's, and .env, .git, keys and Windows shortcuts are never served
const real = fs.realpathSync.native, KEPT = /[\\/]\.|\.(pem|key|lnk|url)$/i;   // a shortcut: Chrome would follow it out of the folder
const own = (url, root) => { try { if (!url.startsWith('file:///')) return false; const f = real(fileURLToPath(url)); return f.startsWith(root + path.sep) && !KEPT.test(f.slice(root.length)) && f; } catch { return false; } };   // the checked file: we read it, Chrome opens none itself
// a page may read its folder, so that folder is never a drive, the home folder, OneDrive, what holds them, or a place directly inside them such as Downloads
const home = process.env.USERPROFILE || os.homedir();
const loose = dir => dir === path.parse(dir).root || [home, process.env.OneDrive].some(o => { if (!o || !fs.existsSync(o)) return false; const h = real(o); return dir === h || h.startsWith(dir + path.sep) || path.dirname(dir) === h; });

const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
if (args[0] === '--test') {
  assert.deepEqual(parse('tap 12, 30'), { do: 'tapAt', x: 12, y: 30 }); assert.deepEqual(parse('tap Ask for a price'), { do: 'tap', what: 'Ask for a price' });
  assert.deepEqual(parse('drag 1,2 to 3,4'), { do: 'drag', from: [1, 2], to: [3, 4] }); assert.deepEqual(parse('type Suburb = Cronulla = NSW'), { do: 'type', label: 'Suburb', text: 'Cronulla = NSW' });
  assert.equal(parse('wait 1.5').n, 1.5); assert.throws(() => parse('jump'));
  const a = await take(0), port = a.address().port; assert.equal(await take(port), null, 'one at a time'); await new Promise(r => a.close(r)); const b = await take(port); assert(b, 'free again'); b.close();
  const held = spawn(process.execPath, ['-e', `require('net').createServer().listen({port:${port},host:'127.0.0.1',exclusive:true},()=>console.log(1))`], { stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => held.stdout.once('data', r)); assert.equal(await take(port), null, 'held by another program');
  held.kill('SIGKILL'); await new Promise(r => held.once('exit', r)); const c = await take(port); assert(c, 'a killed program holds nothing'); c.close();
  const box = real(fs.mkdtempSync(path.join(os.tmpdir(), 'page-try-'))), root = path.join(box, 'a'), url = (...p) => pathToFileURL(path.join(box, ...p)).href;
  for (const d of ['a', 'ab', 'out']) fs.mkdirSync(path.join(box, d)); for (const f of ['a/b.js', 'a/.env', 'a/x.key', 'a/x.lnk', 'ab/b.js', 'out/c.js']) fs.writeFileSync(path.join(box, f), ''); fs.symlinkSync(path.join(box, 'out'), path.join(root, 'link'), 'junction');
  assert(own(url('a', 'b.js'), root)); for (const u of [url('ab', 'b.js'), url('out', 'c.js'), url('a', 'link', 'c.js'), url('a', '.env'), url('a', 'x.key'), url('a', 'x.lnk'), url('a', 'x.LNK'), url('a', 'none.js'), 'file://host/share/a', 'https://a.example/']) assert(!own(u, root), u);
  assert(loose(real(home)) && loose(path.join(real(home), 'Downloads')) && loose(path.parse(home).root) && !loose(root)); fs.rmSync(box, { recursive: true });
  console.log('page-try: steps, lock and limits are right'); process.exit(0);
}
if (args[0] === '--check') {
  if (!args[1]) process.exit(2); await turn();
  const job = spawn(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'page-check.mjs'), ...args.slice(1)], { stdio: 'inherit' });
  const end = () => { if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(job.pid), '/T', '/F']); else job.kill('SIGTERM'); };   // page-check closes its own browser on SIGTERM
  const stop = setTimeout(() => { console.error('page-try: the check took longer than four minutes'); end(); }, 240e3); for (const g of ['SIGINT', 'SIGTERM']) process.on(g, () => { end(); process.exit(1); });
  process.exit(await new Promise(done => job.on('close', c => { clearTimeout(stop); done(c ?? 1); })));
}

const out = opt('--out'), size = SIZE[opt('--size') || 'phone'], stepsFile = opt('--steps'); let page = args[0] && path.resolve(args[0]);
if (!page || !out || !size) { console.error('page-try: give a page, --out <folder> and a known --size'); process.exit(2); }
let steps; try { if (fs.statSync(page).isDirectory()) page = path.join(page, 'index.html'); page = real(page); if (loose(path.dirname(page))) throw new Error('the page lies loose among your own files; put it in a folder of its own'); steps = stepsFile ? fs.readFileSync(stepsFile, 'utf8').split(/\r?\n/).filter(l => l.trim()).map(l => [l.trim(), parse(l)]) : []; } catch (e) { console.error(`page-try: ${e.message}`); process.exit(2); }
fs.mkdirSync(out, { recursive: true }); await turn();
let browser; try { const { chromium } = createRequire(import.meta.url)(process.env.CRUCIBLE_PLAYWRIGHT_DIR || path.join(os.homedir(), 'mcp-stack', 'node_modules', 'playwright')); browser = await chromium.launch({ executablePath: process.env.CRUCIBLE_CHROME_EXE || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, chromiumSandbox: process.getuid?.() !== 0,
  args: ['--use-angle=d3d11', '--enable-gpu', '--host-resolver-rules=MAP * ~NOTFOUND', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp'], proxy: { server: 'http://127.0.0.1:9', bypass: '<-loopback>' } }); }
catch (e) { console.error(`page-try: no browser here: ${e.message.split('\n')[0]}`); process.exit(3); }
let bad = 0, n = 0, before = new Set();
const late = setTimeout(async () => { console.error('page-try: longer than five minutes, stopped'); bad = 1; await browser.close(); }, 300e3);   // SIGINT and SIGTERM: Playwright closes its browser itself
try {
const [width, height, deviceScaleFactor, hasTouch] = size, c = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch, isMobile: hasTouch });
const root = path.dirname(page), no = url => console.log(`   the page asked for ${url.slice(0, 80)}: blocked`);
await c.route('**/*', r => { const u = r.request().url(), f = own(u, root); if (f) return r.fulfill({ path: f }); if (/^(data|blob):/.test(u)) return r.continue(); no(u); return r.abort(); });
await c.routeWebSocket(/.*/, ws => { no(ws.url()); ws.close(); });
await c.addInitScript(() => { for (const k of ['RTCPeerConnection', 'webkitRTCPeerConnection', 'WebTransport']) delete window[k]; });
const p = await c.newPage(); c.on('page', q => { no(`a new window ${q.url()}`); q.close().catch(() => {}); });
p.setDefaultTimeout(5000); p.on('pageerror', e => { bad = 1; console.log(`   PAGE ERROR ${e.message}`); });
const see = async said => {
  const words = await p.evaluate(() => { const got = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) { const s = t.data.trim(), e = t.parentElement; if (!s || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const r = document.createRange(); r.selectNode(t); const b = r.getBoundingClientRect(); if (b.width && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth) got.push(s); } return got; });
  const file = path.join(out, `${String(++n).padStart(2, '0')}.png`); await p.screenshot({ path: file }); console.log(`${n}. ${said}\n   ${file}\n   new words: ${words.filter(w => !before.has(w)).join(' | ').slice(0, 900) || 'none'}`); before = new Set(words);
};
await p.goto(pathToFileURL(page).href); await p.waitForTimeout(4500); await see('the page opens');
for (const [line, s] of steps) {
  try {
    if (s.do === 'tap') { const at = p.getByText(s.what, { exact: true }).or(p.getByRole('button', { name: s.what })).or(p.getByRole('link', { name: s.what })).filter({ visible: true }).first(); await at.click(); }
    else if (s.do === 'tapAt') await p.mouse.click(s.x, s.y);
    else if (s.do === 'drag') { await p.mouse.move(...s.from); await p.mouse.down(); await p.mouse.move(...s.to, { steps: 18 }); await p.mouse.up(); }
    else if (s.do === 'type') await p.getByLabel(s.label).filter({ visible: true }).first().fill(s.text);
    else if (s.do === 'key') await p.keyboard.press(s.what);
    else if (s.do === 'scroll') await p.evaluate(y => { const d = document.querySelector('dialog[open]'); (d && d.scrollHeight > d.clientHeight ? d : document.scrollingElement).scrollBy(0, y); }, s.n);
    else await p.waitForTimeout(Math.min(s.n, 15) * 1000);
    await p.waitForTimeout(900); await see(line);
  } catch (e) { bad = 1; await see(`${line}  FAILED: ${e.message.split('\n')[0]}`); }
}
} catch (e) { bad = 1; console.log(`   STOPPED: ${e.message.split('\n')[0]}`); }
finally { clearTimeout(late); await browser.close().catch(() => {}); }
process.exit(bad);
