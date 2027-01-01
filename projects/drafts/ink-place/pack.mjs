// Run "node pack.mjs > placement-study.html". The result has no dependencies.
import {readFileSync} from 'node:fs';
const asset = name => new URL(name,import.meta.url);
const text = name => readFileSync(asset(name),'utf8');
let html = text('index.html');
html = html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+text('style.css')+'</style>');
for(const name of ['data.js','app.js']) {
  html = html.replace('<script src="'+name+'"></script>',()=>'<script>'+text(name)+'</script>');
}
const cast = 'data:image/webp;base64,'+readFileSync(asset('cast.webp')).toString('base64');
html = html.replaceAll('="cast.webp"','="'+cast+'"');
process.stdout.write(html);
