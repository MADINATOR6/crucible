// Optional: node pack.mjs /absolute/path/to/water-round.html
// The ordinary index.html opens directly; no build step or dependencies.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const target = process.argv[2];
if (!target) throw new Error('Supply an output .html path.');
if (resolve(target) === join(here,'index.html')) throw new Error('Choose a new output file.');
let html = await readFile(join(here,'index.html'),'utf8');
const css = await readFile(join(here,'style.css'),'utf8');
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>'+css+'</style>');
for (const js of ['data.js','app.js']) {
  const script = await readFile(join(here,js),'utf8');
  html = html.replace('<script src="'+js+'"></script>', () => '<script>'+script+'</script>');
}
const images = new Set(Array.from(html.matchAll(/src="([^"]+\.webp)"/g), match => match[1]));
for (const name of images) {
  const content = await readFile(join(here,name));
  html = html.split('src="'+name+'"').join('src="data:image/webp;base64,'+content.toString('base64')+'"');
}
await writeFile(target,html);
console.log('Wrote standalone page:',Buffer.byteLength(html),'bytes.');
