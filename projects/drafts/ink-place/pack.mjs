// Makes one portable file: node pack.mjs /path/outside/this/folder/page.html
// Every picture, font, style and script named in the page is put inside it.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const target = process.argv[2] && resolve(process.argv[2]);
if (!target) throw new Error('Give the path of the file to write.');
if (!relative(here, target).startsWith('..')) throw new Error('Write it outside the page folder.');
const read = name => readFileSync(join(here, name), 'utf8');
const types = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };

let page = read('index.html');
page = page.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, name) => '<style>' + read(name) + '</style>');
// Scripts move to the end of the body, so that "defer" keeps its meaning.
const scripts = [];
page = page.replace(/<script src="([^"]+)"[^>]*><\/script>\s*/g, (_, name) => {
  scripts.push('<script>' + read(name).replace(/<\/script/gi, '<\\/script') + '</script>');
  return '';
});
page = page.replace('</body>', () => scripts.join('\n') + '\n</body>');
const walk = folder => readdirSync(join(here, folder)).flatMap(name => {
  const path = folder ? folder + '/' + name : name;
  return statSync(join(here, path)).isDirectory() ? (name === 'shots' ? [] : walk(path)) : [path];
});
// Longest names first: "old-chair.webp" must not be hit by "chair.webp".
for (const name of walk('').filter(n => types[extname(n)]).sort((a, b) => b.length - a.length)) {
  const data = 'data:' + types[extname(name)] + ';base64,' + readFileSync(join(here, name)).toString('base64');
  for (const [open, close] of [['"', '"'], ["'", "'"], ['(', ')'], ['`', '`']]) page = page.split(open + name + close).join(open + data + close);
}
const left = page.match(/["'(][\w./-]+\.(?:webp|jpg|png|woff2?|css|js)["')]/g);
if (left) throw new Error('Still points at a file: ' + left.join(', '));
if (existsSync(target)) console.log('Replacing', target);
writeFileSync(target, page);
console.log('Wrote', target, Buffer.byteLength(page), 'bytes');
