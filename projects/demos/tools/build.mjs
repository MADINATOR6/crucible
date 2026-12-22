// Makes one HTML file from a demo folder, to open on a phone or send to a client: node projects/demos/tools/build.mjs <name ...> (none: all)
// Local scripts, styles, fonts and pictures go into the page. Writes media-out/demos/<name>.html and fails when a page still asks for another file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.resolve(root, '../../media-out/demos');
const TYPE = { woff2: 'font/woff2', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml' };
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
  const left = [...page.replace(/<script>[\s\S]*?<\/script>/g, '').matchAll(/\s(?:src|href)="(?!data:|#)([^"]+)"/g)].map(m => m[1]);
  if (left.length) { bad = 1; console.error(`${name}: still asks for ${left.join(', ')}`); }
  fs.writeFileSync(path.join(out, name + '.html'), page); console.log(`${name}.html ${(page.length / 1e6).toFixed(2)} MB`);
}
process.exit(bad);
