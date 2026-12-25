import assert from 'node:assert/strict';
import app from './data.js';
import {readFileSync} from 'node:fs';
const blank=app.blank();
assert.equal(app.draft(blank).count,0);
assert.equal(app.draft(blank).has,false);
assert.ok(!app.draft(blank).text.includes('Living room'));
for(let mask=0;mask<8;mask++){
 const s=app.blank();s.selected=app.rooms.filter((_,i)=>(mask>>i)&1).map(r=>r.id);
 const d=app.draft(s);assert.equal(d.count,mask.toString(2).replace(/0/g,'').length);assert.equal(d.has,mask!==0);
 if(d.has)assert.ok(d.text.split('\n')[0].startsWith('Rooms: '));
 assert.equal(d.text.split('\n').filter(l=>l.startsWith('Not said:')).length,1);
 for(const room of app.rooms){assert.equal(d.text.includes(room.name),s.selected.includes(room.id));}
 const links=app.links(d.text);assert.ok(links.email.startsWith('mailto:?'));assert.ok(links.sms.startsWith('sms:?'));
 assert.equal(new URL(links.email).searchParams.get('body'),d.text);assert.equal(new URL(links.sms).searchParams.get('body'),d.text);
}
const s=app.blank();s.selected=['bedroom','study'];s.sizes={bedroom:'12.5',living:'100'};s.roof='No';s.heat='Late afternoon';s.equipment='Fan & split';s.photos='No photos available';s.storeys='Two';
const d=app.draft(s);assert.equal(d.count,2);assert.ok(d.text.endsWith('Not said: sizes for study.'));assert.ok(!d.text.includes('100'));assert.ok(d.text.includes('12.5 m²'));s.sizes.study='7';assert.ok(!app.draft(s).text.includes('Not said:'));
const files=['index.html','style.css','data.js','kit.js','house.js'];
for(const f of files){const text=readFileSync(new URL(f,import.meta.url),'utf8');assert.ok(!/(localStorage|sessionStorage|fetch\s*\(|XMLHttpRequest|https?:\/\/(?!www.w3.org\/2000\/svg))/.test(text),f);}
console.log('PASS: all eight door combinations, room counts, blank omission, selected-only areas, partial and complete detail sets, final not-said line, both recipientless link roundtrips and local-only runtime.');
const {readdirSync,statSync}=await import('node:fs');
const sizes=[[360,740],[390,844],[720,900],[1440,900],[1200,560],[1920,940],[844,390]];
for(const [w,h] of sizes){const bytes=readFileSync(new URL('shots/'+w+'x'+h+'.webp',import.meta.url));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',12,16),'VP8L');const bits=bytes.readUInt32LE(21);assert.deepEqual([(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1],[w,h]);}
const total=url=>readdirSync(url,{withFileTypes:true}).reduce((n,f)=>{const u=new URL(f.name+(f.isDirectory()?'/':''),url);return n+(f.isDirectory()?total(u):statSync(u).size);},0);
const bytes=total(new URL('./',import.meta.url));assert.ok(bytes<=1500000,'project exceeds 1.5 MB');console.log('PASS: seven original-size lossless shots; project '+bytes+' bytes.');
