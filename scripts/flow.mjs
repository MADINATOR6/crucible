// Headless Google Flow (Veo / Omni video, Nano Banana images) on the user's Google AI Pro plan.
// The user chose this on 2026-12-01 knowing that scripting Flow may break Google's terms and risk the account.
// No stealth or bot-detection workarounds: if Google shows a CAPTCHA or blocks the browser, the run stops.
//
//   node scripts/flow.mjs login                      opens real Chrome (not automated) on the Flow profile; sign in once, close it
//   node scripts/flow.mjs probe   --project <url>    headless: prints the page's controls and media (for fixing selectors)
//   node scripts/flow.mjs credits                    headless: prints the Flow credit balance
//   node scripts/flow.mjs generate --project <url> (--prompt <text> | --prompt-file <f>) --out <dir under media-out/>
//        [--kind image|video] [--aspect 9:16] [--model <name>] [--start <project image title>] [--end <project image title>] [--agent on|off] [--ingredient <project media title>]... [--ref <img>]... [--agree-upload-rights] [--max-credits <n>] [--expect <n outputs, default 1>] [--timeout <s, default 900>] [--headed]
//
// generate: sets kind/aspect/model/count in the prompt's settings panel and reads Flow's own quote
// ("Generating will use N credits"); above --max-credits it does not submit (exit 5). It attaches ingredients,
// submits, and if the agent still asks for confirmation reads the credits it quotes: above --max-credits (default 0, so nothing
// is spent unless a cap is given) it declines and exits 5; otherwise it confirms. It then downloads every new
// image or video in the project into --out and appends a line to <out>/flow-log.jsonl.
// The project's "Confirm before generating" must stay on Always, or the cap cannot be checked.
// Exit codes: 0 done; 2 usage; 3 not signed in / blocked; 4 timeout; 5 over the credit cap; 6 upload-rights notice not accepted.
//
// Playwright comes from CRUCIBLE_PLAYWRIGHT_DIR (default %USERPROFILE%\mcp-stack\node_modules\playwright);
// the profile lives in CRUCIBLE_FLOW_PROFILE (default %LOCALAPPDATA%\Crucible\flow-profile), outside Git.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const home = process.env.USERPROFILE || process.env.HOME;
const pwDir = process.env.CRUCIBLE_PLAYWRIGHT_DIR || path.join(home, 'mcp-stack', 'node_modules', 'playwright');
const profile = process.env.CRUCIBLE_FLOW_PROFILE || path.join(process.env.LOCALAPPDATA || home, 'Crucible', 'flow-profile');
const chromeExe = process.env.CRUCIBLE_CHROME_EXE || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

function die(code, msg) { console.error(`flow: ${msg}`); process.exit(code); }
function parse(argv) {
  const a = { _: [], ref: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (!k.startsWith('--')) { a._.push(k); continue; }
    const name = k.slice(2);
    if (name === 'headed' || name === 'agree-upload-rights' || name === 'debug') { a[name] = true; continue; }
    const v = argv[++i];
    if (v === undefined) die(2, `${k} needs a value`);
    if (name === 'ref') a.ref.push(v); else if (name === 'ingredient') (a.ingredient ??= []).push(v); else a[name] = v;
  }
  return a;
}
const args = parse(process.argv.slice(2));
const cmd = args._[0];

if (cmd === 'login') {
  // Plain Chrome, no automation flags, so Google's normal sign-in works. Playwright reuses the profile later.
  fs.mkdirSync(profile, { recursive: true });
  spawn(chromeExe, [`--user-data-dir=${profile}`, '--no-first-run', 'https://flow.google.com/'], { detached: true, stdio: 'ignore' }).unref();
  console.log(`Opened Chrome on ${profile}. Sign in to Google Flow there, then close that Chrome window.`);
  process.exit(0);
}
if (!['probe', 'generate', 'credits'].includes(cmd)) die(2, 'command is login, credits, probe or generate');
if (cmd === 'credits') args.project = 'https://flow.google.com/project/';
else if (!args.project || !/^https:\/\/flow\.google\.com\/project\//.test(args.project)) die(2, '--project must be a https://flow.google.com/project/... URL');

let outDir;
if (cmd === 'generate') {
  if (args['prompt-file']) args.prompt = fs.readFileSync(args['prompt-file'], 'utf8');
  if (!args.prompt || !args.prompt.trim()) die(2, 'give --prompt or --prompt-file');
  if (!args.out) die(2, '--out is required');
  const media = path.join(repo, 'media-out') + path.sep;
  outDir = path.resolve(args.out);
  if (!outDir.toLowerCase().startsWith(media.toLowerCase())) die(2, `--out must be under ${media}`);
  for (const r of args.ref) if (!fs.existsSync(r)) die(2, `reference not found: ${r}`);
}
// Fail closed: NaN compares false with everything, so an unchecked "--max-credits abc" would skip the cap.
const num = (name, dflt, ok) => {
  const raw = args[name] ?? String(dflt);
  const n = /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isFinite(n) || !ok(n)) die(2, `--${name} is not a valid value: "${raw}"`);
  return n;
};
const maxCredits = num('max-credits', 0, n => n >= 0);
const expect = num('expect', 1, n => Number.isInteger(n) && n >= 1 && n <= 4);
const timeoutMs = num('timeout', 900, n => n > 0) * 1000;
// One credit figure from an exact phrase, or null when it is missing or ambiguous (null always stops the run).
const quoteFrom = (text, re) => {
  const vals = [...new Set([...text.matchAll(re)].map(m => Number(m[1].replace(/,/g, ''))))];
  return vals.length === 1 && Number.isFinite(vals[0]) ? vals[0] : null;
};

const { chromium } = require(pwDir);
const ctx = await chromium.launchPersistentContext(profile, {
  channel: fs.existsSync(chromeExe) ? undefined : 'chrome',
  executablePath: fs.existsSync(chromeExe) ? chromeExe : undefined,
  headless: !args.headed,
  chromiumSandbox: true,   // Playwright leaves Chrome's own walls down, and this profile is signed in
  viewport: { width: 1600, height: 1000 },
  acceptDownloads: true,
});
const page = ctx.pages()[0] || await ctx.newPage();
const shot = async (n) => { if (args.debug) await page.screenshot({ path: path.join(process.env.TEMP || '.', `flow-debug-${n}.png`) }).catch(() => {}); };
const finish = async (code) => { await ctx.close().catch(() => {}); process.exit(code); };
// A click on a control that never appears otherwise waits forever (an E6 keyframe hung 8.7 h): cap every action,
// and cap the whole run at --timeout plus 5 minutes for setup and download.
page.setDefaultTimeout(30000);
setTimeout(() => { console.error('flow: watchdog: run exceeded --timeout + 300 s; stopping.'); finish(4); }, timeoutMs + 300000).unref();

// The credit balance sits in the PRO menu on Flow's home page.
async function readCredits() {
  await page.goto('https://flow.google.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(6000);
  const pro = page.getByText('PRO', { exact: true }).first();
  if (await pro.count()) { await pro.click(); await page.waitForTimeout(2500); }
  const m = (await page.locator('body').innerText()).match(/([\d,]+)\s+Google Flow credits/i);
  await page.keyboard.press('Escape').catch(() => {});
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

try {
  if (cmd === 'credits') { console.log(JSON.stringify({ credits: await readCredits() })); await finish(0); }
  const before = cmd === 'generate' ? await readCredits() : null;
  await page.goto(args.project, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(4000);
  const url = page.url();
  if (/accounts\.google\.com|\/signin|ServiceLogin/.test(url)) { console.error('flow: not signed in; run `node scripts/flow.mjs login` first.'); await finish(3); }
  // Only a visible challenge counts; Google pages also carry hidden "protected by reCAPTCHA" text.
  const challenge = page.getByText(/unusual traffic|not a robot|verify (that )?you('| a)re (human|not a robot)/i).filter({ visible: true });
  if (await challenge.count()) {
    await page.screenshot({ path: path.join(process.env.TEMP || '.', 'flow-challenge.png') }).catch(() => {});
    console.error(`flow: Google showed a robot check ("${(await challenge.first().innerText()).slice(0, 80)}"); stopping (no workaround is attempted).`);
    await finish(3);
  }
  // The prompt box's label changes with the agent mode and panel layout.
  const box = page.getByRole('textbox', { name: /what do you want to (create|change)|describe your goal|what.s next/i }).first();
  await box.waitFor({ timeout: 30000 });

  const mediaList = () => page.evaluate(() => {
    const out = [];
    for (const v of document.querySelectorAll('video')) {
      const src = v.currentSrc || v.src || v.querySelector('source')?.src;
      if (src) out.push({ kind: 'video', src });
    }
    for (const i of document.querySelectorAll('img')) {
      if (i.naturalWidth >= 256 && i.naturalHeight >= 256 && i.src) out.push({ kind: 'image', src: i.src });
    }
    return out;
  });

  if (cmd === 'probe') {
    const controls = await page.evaluate(() => [...document.querySelectorAll('button,[role=button],[role=menuitem],input,textarea,[contenteditable=true]')]
      .map(e => `${e.tagName.toLowerCase()} ${e.getAttribute('role') || ''} "${(e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || '').trim().slice(0, 60)}"${e.type === 'file' ? ' [file]' : ''}`));
    console.log(JSON.stringify({ url: page.url(), controls, media: await mediaList() }, null, 1));
    await finish(0);
  }

  // generate
  const seen = new Set((await mediaList()).map(m => m.src));
  // Start/end frames exist only with the Flow Agent off (Video → Frames mode); the toggle persists per project.
  const frames = Boolean(args.start || args.end);
  const agentBtn = page.getByRole('button', { name: 'Flow Agent' });
  // Default agent OFF: direct generation, no agent chat; --agent on only when asked.
  const wantAgent = frames ? false : args.agent !== 'on' ? false : true;
  if (wantAgent !== null && (await agentBtn.count()) && ((await agentBtn.getAttribute('aria-pressed')) === 'true') !== wantAgent) {
    await agentBtn.click();
    await page.waitForTimeout(2000);
  }
  // 1. Settings panel first (kind and mode decide which attach buttons exist; Flow remembers the last mode).
  const ingredients = [].concat(args.ingredient ?? []);
  const titleRe = (t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  // The picker lists only the ~15 newest items; anything older is found through its "Search assets" box.
  const findOption = async (title) => {
    let opt = page.getByRole('option', { name: titleRe(title) }).first();
    if (await opt.count()) return opt;
    const search = page.locator('.cdk-overlay-pane').last().getByPlaceholder(/search assets/i);
    if (await search.count()) {
      await search.fill(title.slice(0, 40));
      await page.waitForTimeout(2500);
      opt = page.getByRole('option', { name: titleRe(title) }).first();
      if (await opt.count()) return opt;
    }
    return null;
  };
  const openSettings = async () => { await page.getByRole('button', { name: 'Settings trigger' }).click(); await page.waitForTimeout(1500); };
  const closeSettings = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(800); };
  const pick = async (re) => { const r = page.getByRole('radio', { name: re }).first(); if (await r.count()) await r.click(); else console.error(`flow: setting ${re} not found`); await page.waitForTimeout(600); };
  await openSettings();
  await pick(args.kind === 'video' ? /Video$/ : /Image$/);
  if (args.kind === 'video') await pick(frames ? /Frames$/ : /Ingredients$/);
  await pick(new RegExp(`${(args.aspect || '9:16').replace(':', '\:')}$`));
  if (args.model) {
    await page.getByRole('button', { name: 'Select model family' }).click();
    await page.waitForTimeout(1000);
    const opt = page.getByText(args.model, { exact: false }).last();
    if (await opt.count()) await opt.click(); else console.error(`flow: model "${args.model}" not offered`);
    await page.waitForTimeout(800);
  }
  await pick(new RegExp(`^x${expect}$`));
  await closeSettings();

  // 2. Ingredients: --ingredient <title text> picks media already in the project (no upload); --ref <file> uploads.
  // Each upload shows Flow's "Rights to use this image" notice; it is accepted only with --agree-upload-rights.
  if (args.ref.length || ingredients.length) {
    await page.getByRole('button', { name: 'Add ingredients to the prompt box' }).click();
    await page.waitForTimeout(2000);
    for (const file of args.ref) {
      const chooser = page.waitForEvent('filechooser', { timeout: 15000 });
      await page.getByRole('button', { name: /upload media/i }).click();
      await (await chooser).setFiles(file);
      const agree = page.getByRole('button', { name: /^I agree$/i });
      await agree.waitFor({ timeout: 15000 }).catch(() => {});
      if (await agree.count()) {
        if (!args['agree-upload-rights']) {
          await page.getByRole('button', { name: /^Cancel$/i }).first().click().catch(() => {});
          console.error('flow: Flow asks to confirm upload rights; pass --agree-upload-rights only with the user\'s OK.');
          await finish(6);
        }
        await agree.click();
      }
      await page.waitForTimeout(8000); // upload lands as a new, selected option in the list
    }
    for (const title of ingredients) {
      const opt = await findOption(title);
      if (!opt) { console.error(`flow: no project media matches "${title}".`); await finish(2); }
      if ((await opt.getAttribute('aria-selected')) !== 'true') await opt.click();
    }
    const add = page.getByRole('button', { name: /^Add to prompt$/i });
    if (await add.count()) await add.click();
    await page.waitForTimeout(2000);
  }

  // 3. Start / End frame slots from project images ("Select a frame image" picker, then "Add to prompt").
  for (const [slot, title] of [['Start', args.start], ['End', args.end]]) {
    if (!title) continue;
    await page.getByRole('button', { name: slot, exact: true }).click();
    await page.waitForTimeout(2000);
    const opt = await findOption(title);
    if (!opt) { console.error(`flow: no project image matches "${title}" for the ${slot} frame.`); await finish(2); }
    await opt.click();
    const add = page.getByRole('button', { name: /^Add to prompt$/i });
    if (await add.count()) await add.click();
    await page.waitForTimeout(2000);
  }

  // 4. Flow's own quote, read last because attachments can change it; nothing is submitted above the cap.
  await openSettings();
  const preQuote = quoteFrom(await page.locator('body').innerText(), /Generating will use ([\d,]+(?:\.\d+)?) credits?/gi);
  await shot('1-settings');
  await closeSettings();
  if (preQuote === null || preQuote > maxCredits) {
    console.error(`flow: Flow quotes ${preQuote ?? 'an unknown number of'} credits; cap is ${maxCredits}. Not submitted.`);
    await finish(5);
  }
  await box.fill(args.prompt.trim());
  await shot('2-filled');
  // Uploads (--ref) land in the project before submission; count them as seen so they are not saved as the output.
  for (const m of await mediaList()) seen.add(m.src);
  await page.getByRole('button', { name: 'Start generation' }).click();
  await page.waitForTimeout(4000);
  await shot('3-submitted');

  const deadline = Date.now() + timeoutMs;
  let confirmed = false, credits = null;
  const fresh = [];
  while (Date.now() < deadline) {
    await page.waitForTimeout(5000);
    // Google refuses a generation it flags as automated ("We noticed some unusual activity"; not charged).
    // Stop at once (exit 3) instead of waiting out the timeout, and never try to get around the check.
    if (/noticed some unusual activity/i.test(await page.locator('body').innerText())) {
      await shot('blocked');
      console.error('flow: Google flagged unusual activity and failed the generation (not charged). Stop automated Flow use for now; do not retry in a loop.');
      await finish(3);
    }
    if (!confirmed) {
      const ok = page.getByRole('button', { name: /^(generate|confirm|approve|continue|yes)\b/i });
      if (await ok.count()) {
        // Only the agent's own phrasing ("..., costing 15 credits?" / "will use 15 credits"), never banners
        // such as "50 additional Flow credits daily".
        credits = quoteFrom(await page.locator('body').innerText(), /\b(?:costing|will use|uses)\s+([\d,]+(?:\.\d+)?)\s+credits?\b/gi);
        if (credits === null || credits > maxCredits) {
          const no = page.getByRole('button', { name: /^(cancel|no|decline)\b/i });
          if (await no.count()) await no.first().click();
          console.error(`flow: agent asks for ${credits ?? 'an unknown number of'} credits; cap is ${maxCredits}. Declined.`);
          await finish(5);
        }
        await ok.first().click();
        confirmed = true;
        continue;
      }
    }
    for (const m of await mediaList()) if (!seen.has(m.src) && !fresh.some(f => f.src === m.src)) fresh.push(m);
    if (fresh.length >= expect) { await page.waitForTimeout(5000); break; }
  }
  if (fresh.length < expect) {
    await shot('4-timeout'); console.error(`flow: timed out with ${fresh.length}/${expect} new outputs.`); await finish(4); }

  fs.mkdirSync(outDir, { recursive: true });
  const saved = [];
  // Grid tiles are previews (portrait images come down at 286x512), so take each original through Flow's
  // own "Download media" (largest size offered), and fall back to the tile's source only if that fails.
  const viaUi = async (m) => {
    const tag = m.kind === 'video' ? 'video' : 'img';
    const idx = await page.evaluate(([t, s]) => [...document.querySelectorAll(t)].findIndex(e => (e.currentSrc || e.src || e.querySelector('source')?.src) === s), [tag, m.src]);
    if (idx < 0) throw new Error('tile not found');
    await page.locator(tag).nth(idx).click({ force: true });
    await page.waitForURL(/\/edit\//, { timeout: 20000 });
    await page.getByRole('button', { name: 'Download media' }).click();
    await page.waitForTimeout(1500);
    const sizes = page.getByRole('menuitem');
    const dl = page.waitForEvent('download', { timeout: 120000 });
    dl.catch(() => {}); // never leave an unhandled rejection if the browser closes first
    // Menu: "1K Original size", "2K Upscaled", "4K Upscaled" (locked behind an upgrade). Take the original, never an upscale.
    const original = page.getByRole('menuitem', { name: /original/i });
    if (await original.count()) await original.first().click();
    else if (await sizes.count()) await sizes.first().click();
    const d = await dl;
    const file = path.join(outDir, `${new Date().toISOString().replace(/[:.]/g, '-')}_${d.suggestedFilename().replace(/[^\w.-]+/g, '_')}`);
    await d.saveAs(file);
    await page.goto(args.project, { waitUntil: 'domcontentloaded' });
    await box.waitFor({ timeout: 30000 });
    return file;
  };
  for (const [n, m] of fresh.entries()) {
    try { saved.push(await viaUi(m)); continue; } catch (e) {
      await shot('dl-fail'); console.error('flow: at ' + page.url());
      console.error(`flow: Download media failed (${e.message.split('\n')[0]}); saving the preview instead.`);
      await page.goto(args.project, { waitUntil: 'domcontentloaded' }).catch(() => {});
    }
    let buf;
    if (m.src.startsWith('blob:') || m.src.startsWith('data:')) {
      const b64 = await page.evaluate(async (s) => {
        const r = await fetch(s); const a = new Uint8Array(await r.arrayBuffer());
        let t = ''; for (let i = 0; i < a.length; i += 0x8000) t += String.fromCharCode(...a.subarray(i, i + 0x8000));
        return btoa(t);
      }, m.src);
      buf = Buffer.from(b64, 'base64');
    } else {
      buf = Buffer.from(await (await ctx.request.get(m.src)).body());
    }
    const ext = m.kind === 'video' ? '.mp4' : (buf[0] === 0x89 ? '.png' : buf[0] === 0xff ? '.jpg' : '.webp');
    const file = path.join(outDir, `${new Date().toISOString().replace(/[:.]/g, '-')}_${n}${ext}`);
    fs.writeFileSync(file, buf);
    saved.push(file);
  }
  const after = await readCredits();
  const spent = before !== null && after !== null ? before - after : null;
  fs.appendFileSync(path.join(outDir, 'flow-log.jsonl'), JSON.stringify({ at: new Date().toISOString(), project: args.project, kind: args.kind || 'image', aspect: args.aspect || '9:16', model: args.model || null, prompt: args.prompt.trim(), refs: args.ref, ingredients: args.ingredient || [], preQuote, quoted: credits, before, after, spent, files: saved }) + '\n');
  console.log(JSON.stringify({ preQuote, quoted: credits, spent, balance: after, files: saved }));
  await finish(0);
} catch (e) {
  await shot('error');
  console.error(`flow: ${e.message}`);
  await finish(1);
}
