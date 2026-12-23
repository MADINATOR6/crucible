// Makes one HTML file from a demo folder, to open on a phone or send to a client: node projects/demos/tools/build.mjs <name ...> (none: all)
// Local scripts, styles, fonts and pictures go into the page. Writes media-out/demos/<name>.html, or fails and writes nothing when the page still asks for another file.
// A file name that a script puts together piece by piece is not seen here; page-check on the built file sees it. Self-test: node projects/demos/tools/build.mjs --test
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.resolve(root, '../../media-out/demos');
const TYPE = { woff2: 'font/woff2', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' };
// What a page still asks for: addresses in the markup, in styles and in its scripts. Data inside the page, # and mail, phone or text-message links are fine.
const own = f => !f || /^(data:|blob:|#|mailto:|tel:|sms:)/i.test(f);
export function asksFor(page) {
  const code = [], html = page.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi, (all, tag, js) => { code.push(js); return tag; });
  const found = [...html.matchAll(/\s(?:src|href|poster|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi), ...html.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*))\s*\)/gi), ...html.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi)];
  for (const js of code) found.push(...js.matchAll(/(?:\b(?:fetch|import|importScripts|Worker|Audio)\s*\(|\.(?:src|href)\s*=|(?:^|[;\n])\s*(?:import|export)\b[^'"();]*)\s*(?:"([^"\n]*)"|'([^'\n]*)'|`([^`$]*)`)/g));
  return [...new Set(found.map(m => (m[1] ?? m[2] ?? m[3] ?? '').trim()).filter(f => !own(f)))];
}
if (process.argv[2] === '--test') {
  for (const p of ['<script src=x.js></script>', "<img src='p.png'>", '<style>@import "a.css";</style>', '<style>b{background:url(foo.gif)}</style>', '<video poster="p.jpg">', '<img srcset="a.png 2x">', '<script>fetch("data.json")</script>', '<script type="module">import a from "./a.js"</script>', "<script>i.src = 'p.png'</script>", '<link rel="icon" href="i.ico">'])
    assert.equal(asksFor(p).length, 1, `must see the file in ${p}`);
  for (const p of ['<img src="data:image/png;base64,AA">', '<a href="#top">', '<a href="tel:123">', '<a href="sms:?body=a">', '<svg fill="url(#g)">', '<script>i.src = URL.createObjectURL(b); fetch(u)</script>', '<!-- <img src="old.png"> -->'])
    assert.deepEqual(asksFor(p), [], `asks for nothing: ${p}`);
  console.log('build.mjs: 16 of 16 right'); process.exit(0);
}
const wrong = process.argv.slice(2).filter(n => !/^[\w-]+$/.test(n));
if (wrong.length) { console.error(`not the name of a demo folder: ${wrong.join(', ')}`); process.exit(1); }
const names = process.argv.length > 2 ? process.argv.slice(2) : fs.readdirSync(root).filter(n => fs.existsSync(path.join(root, n, 'index.html')));
fs.mkdirSync(out, { recursive: true }); let bad = 0;
for (const name of names) {
  const dir = path.join(root, name), read = f => fs.readFileSync(path.resolve(dir, f)), local = f => !/^(data:|https?:|#|blob:)/.test(f);
  const data = f => `data:${TYPE[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream'};base64,${read(f).toString('base64')}`;
  let page = read('index.html').toString();
  page = page.replace(/<link[^>]+rel="?stylesheet"?[^>]*>/g, tag => { const f = tag.match(/href="([^"]+)"/)?.[1]; return f && local(f) ? `<style>${read(f)}</style>` : tag; });
  page = page.replace(/url\((['"]?)([^'")]+\.(?:woff2|jpe?g|png|webp|svg))\1\)/g, (all, q, f) => local(f) ? `url(${data(f)})` : all);
  page = page.replace(/(<img[^>]+src=")([^"]+)(")/g, (all, a, f, b) => local(f) ? a + data(f) + b : all);
  page = page.replace(/<script src="([^"]+)"><\/script>/g, (all, f) => local(f) ? `<script>${read(f).toString().replace(/<\/script/gi, '<\\/script')}</script>` : all);
  const left = asksFor(page), file = path.join(out, name + '.html');
  if (left.length) { bad = 1; fs.rmSync(file, { force: true }); console.error(`${name}: still asks for ${left.join(', ').slice(0, 300)}`); continue; }
  fs.writeFileSync(file, page); console.log(`${name}.html ${(page.length / 1e6).toFixed(2)} MB`);
}
process.exit(bad);
