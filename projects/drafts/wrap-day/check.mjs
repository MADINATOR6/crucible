import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)), require=createRequire(import.meta.url),d=require('./data.js');
let n=0;
for(const part of d.parts){
  for(const percent of [0,1,20,37,50,61,79,99,100]){assert.equal(d.atX(part,d.xAt(part,percent)),percent);n++}
  assert.equal(d.atX(part,-999),0);assert.equal(d.atX(part,9999),100);
}
assert.deepEqual(d.sweep(d.sample),['Bonnet','Roof','Sides']);assert.deepEqual(d.sweep({Mirrors:1,Sides:0}),['Mirrors']);
for(const [input,out] of [[-1,0],[0,0],['hi',0],[57.8,58],[101,100]])assert.equal(d.figure(input),out);
const a=d.brief({kind:'Coupe',oldFilm:'No old film',size:'Small',parts:'Bonnet, Roof',colour:'Cobalt',finish:'Matt',photos:'No photos'});
assert.equal(a.split('\n').pop(),'Not said yet: paint state, day it can stay.');
assert.equal(a.match(/Not said yet:/g).length,1);assert.equal(d.brief({}).split('\n').length,1);
const all=Object.fromEntries(d.fields.map(([k])=>[k,'X']));assert.ok(d.brief(all).endsWith('Not said yet: nothing.'));
assert.equal(decodeURIComponent(d.draftLinks(a).sms.split('body=')[1]),a);assert.equal(decodeURIComponent(d.draftLinks(a).mail.split('body=')[1]),a);
assert.ok(d.draftLinks(a).mail.startsWith('mailto:?'));assert.ok(d.draftLinks(a).sms.startsWith('sms:?'));
let root=fs.readFileSync(path.join(dir,'index.html'),'utf8');assert.ok(/<svg id="machine"/.test(root));assert.ok(/<small>Example<\/small>/.test(root));
for(const f of root.matchAll(/(?:src|href)="([^"]+)"/g)){const s=f[1];if(!s.startsWith('#')&&!s.startsWith('mailto:')&&!s.startsWith('sms:')&&!s.startsWith('http'))assert.ok(fs.existsSync(path.join(dir,s)),s)}
for(const name of ['app.js','data.js','kit.js'])assert.doesNotMatch(fs.readFileSync(path.join(dir,name),'utf8'),/\blocalStorage\b|\bsessionStorage\b|\bfetch\s*\(|\bXMLHttpRequest\b/);
assert.equal(fs.readFileSync(path.join(dir,'five-lines.md'),'utf8').trim().split('\n').length,5);
console.log('PASS: '+n+' panel-position round trips, clamps, selected parts, omissions, one final missing-fields line, draft body encoding, relative assets and privacy checks.');
