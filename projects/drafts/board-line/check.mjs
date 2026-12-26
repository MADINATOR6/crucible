// node check.mjs: the arithmetic of the board, the rules of the message, the files of the page.
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const root = fileURLToPath(new URL('.', import.meta.url));
const load = name => readFileSync(join(root, name), 'utf8');
const require = createRequire(import.meta.url);
const data = require('./data.js');
const foam = require('./foam.js');
const html = load('index.html');
const style = load('style.css');
const app = load('bay.js');
const near = (a, b, by, say) => assert.ok(Math.abs(a - b) <= by, say + ': ' + a + ' is not ' + b);

// Units.
assert.equal(data.metric(1), '2.5 cm');
assert.equal(data.metric(2.5), '6.4 cm');
assert.equal(data.feet(12), '1′ 0″');
assert.equal(data.feet(72.25), '6′ 0 1/4″');
assert.equal(data.feet(71.99), '6′ 0″');
assert.equal(data.width(20.125), '20 1/8″');
assert.equal(data.width(20.5), '20 1/2″');

// The three starting outlines keep their lengths, widths and litres.
const expected = [
  ['5′ 8″', '172.7 cm', '54.0 cm', 36],
  ['6′ 0″', '182.9 cm', '50.8 cm', 33],
  ['6′ 4″', '193.0 cm', '48.9 cm', 33]
];
const firstWords = ['small, soft waves', 'clean waves, waist to head high', 'steep, hollow waves'];
assert.equal(data.shapes.length, 3);
data.shapes.forEach((s, i) => {
  assert.deepEqual([data.feet(s.length), data.metric(s.length), data.metric(s.width), data.litres(s)], expected[i]);
  assert.ok(data.litres(s) < s.length * s.width * s.thickness * 16.387064 / 1000);
  assert.equal(data.waveWords(s), firstWords[i]);
  assert.deepEqual(data.measured(s), {tail: s.tail, thickness: s.thickness, length: s.length, width: s.width, noseWidth: s.noseWidth, tailWidth: s.tailWidth});
  const msg = data.docket(s, {water: 'My beach', height: 170});
  assert.ok(msg.includes('Waves I ride: My beach.'));
  assert.ok(msg.includes('My height: 170 cm.'));
  assert.ok(msg.includes('about ' + expected[i][3] + ' litres'));
  assert.ok(msg.includes(expected[i][0] + ' (' + expected[i][1] + ') long'));
  assert.ok(msg.includes('(' + expected[i][2] + ') wide'));
  assert.equal(msg.match(/Not said yet:/g).length, 1);
  assert.ok(!msg.split('Not said yet:')[1].includes('height'));
});
near(data.steepness(data.shapes[1]), 0.5, 0.03, 'the clean outline stands in the middle of the tape');

// The outline passes through every measure, for every tail and over the whole range.
const range = (l, n) => Array.from({length: n + 1}, (_, i) => l.min + (l.max - l.min) * i / n);
let outlines = 0;
for (const tail of Object.keys(data.tails)) {
  for (const length of range(data.limits.length, 3)) {
    for (const width of range(data.limits.width, 4)) {
      for (const noseWidth of range(data.limits.noseWidth, 4)) {
        for (const tailWidth of range(data.limits.tailWidth, 4)) {
          const b = {tail, length, width, noseWidth, tailWidth, thickness: 2.5};
          const half = data.outline(b);
          near(2 * half(length / 2 + data.widePoint(b)), width, 1e-6, 'widest point');
          near(2 * half(12), tailWidth, 1e-6, 'tail width');
          near(2 * half(length - 12), noseWidth, 1e-6, 'nose width');
          for (let x = 0.5; x < length; x += 3.5) assert.ok(half(x) > 0 && half(x) <= width / 2 + 1e-9);
          outlines += 1;
        }
      }
    }
  }
}

// More length, width, nose, tail or thickness is always more litres, without a jump.
for (const s of data.shapes) {
  for (const key of Object.keys(data.limits)) {
    const l = data.limits[key];
    let old = null;
    let words = -1;
    for (let v = l.min; v <= l.max; v += 0.125) {
      const b = {...s, [key]: v};
      const litres = data.litresExact(b);
      if (old !== null) {
        assert.ok(litres > old, s.key + ' ' + key + ' ' + v + ' must hold more');
        assert.ok(litres - old < 0.35, s.key + ' ' + key + ' ' + v + ' must not jump');
      }
      old = litres;
      if (key === 'width') {
        // Wider only ever moves the words towards softer waves.
        const band = data.waves.findIndex(w => w[1] === data.waveWords(b));
        assert.ok(words === -1 || band <= words);
        words = band;
      }
    }
  }
  assert.ok(data.litresExact({...s, thickness: s.thickness + 0.125}) > data.litresExact(s));
}

// What the pencil writes, the message says: any pulled shape, rounded once.
const pulled = {...data.shapes[1], length: 70.31, width: 20.93, noseWidth: 13.07, tailWidth: 14.9, tail: 'swallow'};
const m = data.measured(pulled);
assert.deepEqual([m.length, m.width, m.noseWidth, m.tailWidth], [70.25, 20.875, 13.125, 14.875]);
const note = data.docket(pulled, {});
for (const words of [data.feet(m.length), data.width(m.width), data.width(m.noseWidth), data.width(m.tailWidth), 'about ' + data.litres(m) + ' litres', 'Swallow tail', data.waveWords(m)]) assert.ok(note.includes(words), words);
assert.equal(data.measured({...pulled, length: 200}).length, data.limits.length.max);

// Nothing chosen, nothing claimed.
const blank = data.docket(null, {});
assert.equal(blank.split('Not said yet:').length, 2);
assert.ok(!blank.includes('outline'));
assert.ok(!/squash|swallow|round pin/i.test(blank));
assert.ok(!/clean|litres|6′/.test(blank));
for (const word of ['length', 'width', 'nose', 'tail']) assert.ok(blank.split('Not said yet:')[1].includes(word));
const personal = Object.fromEntries(data.fields.map(field => [field[0], 'Chosen']));
assert.ok(!data.docket(data.shapes[1], personal).includes('Not said yet:'));
assert.ok(data.docket(null, {height: '5 foot 7'}).includes('My height: 5 foot 7.'));
assert.ok(data.docket(null, {weight: '71,5'}).includes('My weight: 71,5 kg.'));

// The painter: foam where the outline says foam, nothing outside, same picture twice.
const view = {along: 430, across: 150, ppi: 5, upright: false};
const clean = {...data.shapes[1], tailEnd: data.tails.squash};
const one = foam.paint(clean, data, view, new Uint8ClampedArray(430 * 150 * 4));
const two = foam.paint(clean, data, view, new Uint8ClampedArray(430 * 150 * 4));
assert.deepEqual(one, two);
const at = (x, y) => (Math.round(75 + y * 5) * 430 + Math.round(215 + x * 5)) * 4;
assert.equal(one[at(0, 4) + 3], 255);
assert.equal(one[at(0, -9.5) + 3], 255);
assert.ok(one[at(0, 11) + 3] < 200);
assert.ok(one[at(0, -8)] > one[at(0, 8)], 'the far lamp is the bright one');
const standing = foam.paint(clean, data, {...view, upright: true}, new Uint8ClampedArray(430 * 150 * 4));
assert.equal(standing[((430 - 1 - 300) * 150 + 90) * 4], one[(90 * 430 + 300) * 4]);

// The page before any script says the true example.
const text = html.replace(/<[^>]+>/g, '');
assert.match(html, /id="pLitres">33</);
assert.match(html, /id="cLength">182\.9</);
assert.match(html, /id="cWidth">50\.8</);
assert.match(html, /id="cThick">6\.4</);
assert.match(html, /id="pLength">6' 0"</);
assert.match(html, /id="pWidth">20"</);
assert.match(html, /id="sNose">12"</);
assert.match(html, /id="sTail">14 1\/2"</);
assert.ok(text.includes(data.waveWords(data.shapes[1])));

// Files, weight, and nothing that stores, sends or asks another host.
const assets = Array.from(new Set((html + style).match(/(?:art|fonts)\/[\w-]+\.(?:webp|woff2)/g)));
const pictures = assets.filter(name => name.startsWith('art/'));
assert.equal(pictures.length, 9);
const bytes = ['index.html', 'style.css', 'bay.js', 'foam.js', 'data.js'].concat(assets).reduce((sum, path) => sum + statSync(join(root, path)).size, 0);
assert.ok(bytes < 1500000);
assert.doesNotMatch(app + load('foam.js') + load('data.js') + html + style, /\b(?:localStorage|sessionStorage|fetch|WebSocket|XMLHttpRequest|indexedDB|sendBeacon|getImageData|toDataURL)\b|<form\b|https?:\/\//);
console.log('PASS: units; three outlines at 36, 33, 33 L; ' + outlines + ' outlines through their measures; litres rise without a jump; message equals pencil; omissions; painter; ' + pictures.length + ' pictures; live page ' + bytes + ' bytes.');
