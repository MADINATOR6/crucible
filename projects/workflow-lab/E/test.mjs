import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {SIZES,css,reader,POLICY,wrapper,fixedFile} from './pack.mjs';import {contract} from './checks.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url)),fixture=path.join(dir,'fixture'),plan=JSON.parse(fixedFile(fixture,'page-test.json',99999));
test('eight distinct viewports include short landscape and narrow portrait',()=>{assert.equal(SIZES.length,8);assert.equal(new Set(SIZES.map(x=>x.join('x'))).size,8);assert(SIZES.some(([w,h])=>w===844&&h===390));});
test('invented plan covers seven gestures across two states',()=>{assert.equal(contract(plan),plan);assert.equal(plan.states.flatMap(s=>s.controls).reduce((n,c)=>n+2+!!c.drag,0),7);});
test('a plan cannot omit the untouched original screen',()=>{
  const omitted=structuredClone(plan);omitted.states.shift();
  assert.throws(()=>contract(omitted),/initial state/);
  assert.doesNotThrow(()=>contract(plan));
});
test('no unnamed outcomes or drag of zero length',()=>{for(const mut of [p=>delete p.states[1].message,p=>delete p.states[0].controls[0].key,p=>p.states[0].controls[0].tap.expect.field='notAField',p=>p.states[0].controls[0].drag.to=[.25,.5]]){const p=structuredClone(plan);mut(p);assert.throws(()=>contract(p));}});
test('existing stylesheet and classic script read as text, CSS keeps local fragments',()=>{const r=reader(fixture);assert.match(r('lamp.css','','css').data,/#rail/);assert.match(r('lamp.js','','script').data,/addEventListener/);assert.equal(css("fill:url('#lamp')",'',r),'fill:url("#lamp")');});
test('a normal relative image reference is packed with its stylesheet directory',()=>{const seen=[];assert.equal(css("background: url( 'paint.png' )",'art',(r,b)=>{seen.push([r,b]);return{uri:'data:image/png;base64,AAAA'};}),'background: url("data:image/png;base64,AAAA")');assert.deepEqual(seen,[['paint.png','art']]);});
test('missing assets and unsupported styles stop rather than reporting a bundle',()=>{const r=reader(fixture);assert.throws(()=>r('missing.png'));assert.throws(()=>r('lamp.js','','asset'));assert.throws(()=>css('@import "extra.css";','',r));for(const candidate of ['private/art.png','secret.js','client-records.svg','credential.png','demo-workbook.js'])assert.throws(()=>r(candidate),/Not an ordinary local presentation asset/);});
test('offline wrapper states fail-closed capabilities',()=>{const live=wrapper('<h1>Invented</h1>');assert.match(live,/sandbox="allow-scripts"/);assert(!live.includes('allow-same-origin'));assert.match(live,/srcdoc="&lt;h1&gt;/);assert.match(wrapper('sample',false),/sandbox=""/);for(const directive of ["connect-src 'none'","form-action 'none'","script-src 'unsafe-inline'","img-src data: blob:","frame-src 'none'","worker-src 'none'"])assert(POLICY.includes(directive));assert.match(live,/frame-src about:/);});
test('runner does not overwrite an existing output directory',()=>{const r=spawnSync(process.execPath,[path.join(dir,'finish.mjs'),fixture,'--out',fixture],{encoding:'utf8'});assert.equal(r.status,2);assert.match(r.stderr,/NEW/);});
test('browser acceptance: real CLI, good page and separated negative evidence',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'finish-check-'));try{
   const run=(entry,out)=>spawnSync(process.execPath,[path.join(dir,'finish.mjs'),entry,'--out',path.join(tmp,out)],{encoding:'utf8',timeout:118000});
   const good=run(fixture,'good'),r=JSON.parse(fs.readFileSync(path.join(tmp,'good','result.json')));
   if(good.status===3){assert.equal(r.completedViewports,0);assert.equal(r.status,'no-browser');assert(!fs.existsSync(path.join(tmp,'good','judge.jpg')));t.skip('No working, sandboxed Chromium. No visual/gesture/packing runtime pass claimed.');return;}
   assert.equal(good.status,0,good.stdout+good.stderr);assert.equal(r.completedViewports,8);assert.equal(r.gesturesPassed,56);assert.equal(r.pictures,24);assert(r.elapsedMs<110000);assert(r.rows.every(x=>x.blockedStorage));assert(fs.statSync(path.join(tmp,'good','judge.jpg')).size>1000);
   const bad=path.join(tmp,'bad-fixture');fs.cpSync(fixture,bad,{recursive:true});
   fs.appendFileSync(path.join(bad,'lamp.css'),'\n#scene{background:black}#scene i{display:none}#note{height:3px;overflow:hidden}');
   const js=fs.readFileSync(path.join(bad,'lamp.js'),'utf8').replace("light(e.key==='ArrowRight');","/* invented broken keyboard */");fs.writeFileSync(path.join(bad,'lamp.js'),js);
   fs.appendFileSync(path.join(bad,'lamp.js'),"\nel('home').append(document.createElement('button'));");
   const broken=run(bad,'bad'),br=JSON.parse(fs.readFileSync(path.join(tmp,'bad','result.json')));
   assert.equal(broken.status,1,broken.stdout+broken.stderr);const errors=br.faults.join('\n');
   for(const finding of [/First scene nearly uniform/,/Unmapped control/,/Message text clipped/,/#rail key/])assert.match(errors,finding);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
