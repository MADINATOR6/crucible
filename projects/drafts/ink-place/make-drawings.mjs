// Writes the pictures that stand on the page before any script runs: node make-drawings.mjs
// They come out of flash.js and data.js, so they can never differ from what the script draws.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const D = createRequire(import.meta.url)('./data.js');
const here = dirname(fileURLToPath(import.meta.url));
const start = (box, ink) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '" fill="none" stroke="' + ink + '" stroke-linecap="round" stroke-linejoin="round">';

export function drawings() {
  const files = { 'first.svg': start('-50 -50 100 100', '#4419b4') + D.render(D.sample) + '</svg>\n' };
  for (const motif of Object.keys(D.drawings)) {
    files['flash-' + motif + '.svg'] = start('-54 -54 108 108', '#1b161f') + D.render({ ...D.sample, motif }, true).replace(/-?\d+\.\d\d/g, n => String(Math.round(n * 10) / 10)) + '</svg>\n';
  }
  return files;
}

if (process.argv[1] && process.argv[1].endsWith('make-drawings.mjs')) {
  for (const [name, text] of Object.entries(drawings())) writeFileSync(join(here, name), text);
  console.log('Drawings written.');
}
