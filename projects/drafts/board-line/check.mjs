import assert from 'node:assert/strict';
import {readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const root = fileURLToPath(new URL('.', import.meta.url));
const load = name => readFileSync(join(root, name), 'utf8');
const require = createRequire(import.meta.url);
const data = require('./data.js');
const html = load('index.html');
const style = load('style.css');
const app = load('room.js');
const expected = [
  ['5′ 8″', '172.7 cm', '54.0 cm', 36],
  ['6′ 0″', '182.9 cm', '50.8 cm', 33],
  ['6′ 4″', '193.0 cm', '48.9 cm', 33]
];
assert.equal(data.metric(1), '2.5 cm');
assert.equal(data.feet(12), '1′ 0″');
assert.equal(data.shapes.length, 3);
data.shapes.forEach((s, i) => {
  assert.deepEqual([data.feet(s.length), data.metric(s.length), data.metric(s.width), data.litres(s)], expected[i]);
  assert.ok(data.litres(s) < s.length * s.width * s.thickness * 16.387064 / 1000);
  const msg = data.docket(i, {water:'My beach', height:170});
  assert.ok(msg.includes('Waves I ride: My beach.'));
  assert.ok(msg.includes('My height: 170 cm.'));
  assert.ok(msg.includes('Rough volume: ' + expected[i][3] + ' L.'));
  assert.equal(msg.match(/Not said yet:/g).length, 1);
  assert.ok(!msg.split('Not said yet:')[1].includes('height'));
});
const blank = data.docket(null, {});
assert.equal(blank.split('Not said yet:').length, 2);
assert.ok(!blank.includes('Starting outline:'));
assert.ok(!blank.includes('Squash'));
assert.ok(!blank.includes('Open face'));
const personal = Object.fromEntries(data.fields.map(pair => [pair[0], 'Chosen']));
assert.ok(!data.docket(1, personal).includes('Not said yet:'));
assert.match(html, /id="volume">33 L/);
assert.match(html, /id="lengthcm">182.9 cm/);
assert.match(html, /id="widthcm">50.8 cm/);
const pictures = Array.from(new Set(html.match(/art\/[\w-]+\.webp/g)));
assert.equal(pictures.length, 6);
const sourceNames = ['index.html', 'style.css', 'room.js', 'data.js'].concat(pictures);
const bytes = sourceNames.reduce((sum, path) => sum + statSync(join(root, path)).size, 0);
assert.ok(bytes < 1500000);
assert.doesNotMatch(app + html + style, /\b(?:localStorage|sessionStorage|fetch|WebSocket|XMLHttpRequest|indexedDB|sendBeacon)\b|<form\b|https?:\/\//);
console.log('PASS: independent unit / nominal volume checks; explicit choices, omissions, privacy; six local renders; live page ' + bytes + ' bytes.');
if (process.argv[2] === '--pack') {
  if (!process.argv[3]) throw new Error('Supply a destination path outside the page folder.');
  const path = resolve(process.argv[3]);
  assert.ok(!path.startsWith(root));
  let one = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + style + '</style>');
  one = one.replace(/<script src="(?:data|room)\.js" defer><\/script>/g, '');
  one = one.replace('</body>', '<script>' + load('data.js') + '</script><script>' + app + '</script></body>');
  for (const src of pictures) {
    const url = 'data:image/webp;base64,' + readFileSync(join(root, src)).toString('base64');
    one = one.split(src).join(url);
  }
  writeFileSync(path, one);
  console.log('Wrote standalone page (' + Buffer.byteLength(one) + ' bytes).');
}
