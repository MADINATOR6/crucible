// node projects/drafts/switched-on/bake/bake.mjs : photographs the furnished plan again into plan.webp (needs Playwright; run after a change to scene.js)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage();
p.on('pageerror', e => console.error(e.message));
await p.goto('file://' + path.join(here, 'bake.html'));
await p.waitForFunction(() => document.title === 'done', null, { timeout: 90000 });
const url = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/webp', .8));
fs.writeFileSync(path.join(here, '..', 'plan.webp'), Buffer.from(url.split(',')[1], 'base64'));
console.log('plan.webp', fs.statSync(path.join(here, '..', 'plan.webp')).size);
await b.close();
