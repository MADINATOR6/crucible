// node finish.mjs FINISHED_FOLDER [--plan PATH] [--out NEW_DIRECTORY]
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';
import {SIZES,reader,fixedFile,wrapper,pack} from './pack.mjs';import {contract,audit,afterCoverage,act,readable,CONTROL} from './checks.mjs';
const req=createRequire(import.meta.url),started=performance.now(),elapsed=()=>Math.round(performance.now()-started),args=process.argv.slice(2);
if(!args.length||args.includes('--help')){console.log('Usage: node finish.mjs FINISHED_FOLDER [--plan page-test.json] [--out NEW_DIRECTORY]\nRequires existing Playwright + supported Chrome/Chromium. No downloads or server.');process.exit(args.length?0:2);}
const folder=path.resolve(args.shift()),opts={};while(args.length){const k=args.shift();if(!['--out','--plan'].includes(k)||!args[0]||opts[k]){console.error('Bad or repeated option: '+k);process.exit(2);}opts[k]=args.shift();}
const out=path.resolve(opts['--out']||'finish-'+Date.now());try{fs.mkdirSync(out);}catch(e){console.error('Use a NEW, writable output directory (not an existing directory): '+e.code);process.exit(2);}
const report={status:'incomplete',elapsedMs:0,plannedViewports:SIZES.length,completedViewports:0,gesturesPassed:0,rows:[],faults:[],pictures:0};
let browser,timer,current='startup',timeout=false;const pictures=[],issues=new Set();
function fault(s){if(!issues.has(s)){issues.add(s);report.faults.push(s);}}
function save(){report.elapsedMs=elapsed();fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');}
function deadline(){timeout=true;report.status='timeout';fault('Runtime budget exceeded at '+current+'; remaining checks NOT VERIFIED.');save();console.error(report.faults.at(-1));process.exit(4);}
timer=setTimeout(deadline,110000);const limit=ms=>{if(elapsed()+ms>=107000)deadline();};
function playwright(){const tried=[];for(const p of [process.env.CRUCIBLE_PLAYWRIGHT_DIR,path.join(os.homedir(),'mcp-stack','node_modules','playwright'),'playwright'].filter(Boolean)){try{return req(p);}catch{tried.push(p);}}throw Error('Installed Playwright not found (CRUCIBLE_PLAYWRIGHT_DIR)');}
async function launch(){
 const {chromium}=playwright(),win=process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'';
 const paths=process.env.CRUCIBLE_CHROME_EXE?[process.env.CRUCIBLE_CHROME_EXE]:[undefined,win,'/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(p=>p===undefined||p&&fs.existsSync(p));
 const messages=[];for(const exe of paths){try{return await chromium.launch({headless:true,chromiumSandbox:true,timeout:3500,...(exe?{executablePath:exe}:{})});}catch(e){messages.push((exe?path.basename(exe):'bundled')+': '+(e.message.split('\n').find(l=>/not found|doesn't exist|No usable sandbox/i.test(l))||e.message.split('\n')[0]).slice(0,300));}}
 throw Error(messages.join('; '));
}
async function isolated(enable){
 const ctx=await browser.newContext({offline:true,acceptDownloads:false,serviceWorkers:'block',hasTouch:true,javaScriptEnabled:enable,deviceScaleFactor:1,permissions:[]});
 ctx.setDefaultTimeout(1000);
 await ctx.route('**/*',r=>{fault(current+': attempted network '+r.request().resourceType());return r.abort();});
 if(typeof ctx.routeWebSocket!=='function')throw Error('Installed Playwright lacks routeWebSocket; cannot verify isolated run');
 await ctx.routeWebSocket('**/*',ws=>{fault(current+': attempted websocket');ws.close();});
 // Preserve ordinary form handlers. Do not hand off designated external links to a real app.
 if(enable)await ctx.addInitScript(()=>{addEventListener('click',e=>{const a=e.composedPath().find(n=>n?.matches?.('a[href]'));if(a&&/^(mailto|sms|tel):/i.test(a.getAttribute('href'))){e.preventDefault();if(e.isTrusted){const href=a.getAttribute('href'),k=href.indexOf(':');window.__finishHandoff={target:a,kind:href.slice(0,k).toLowerCase()+':'+(href.slice(k+1).split('?')[0]?'addressed':'unaddressed')};}}},true);});
 return ctx;
}
function watch(p){p.on('pageerror',e=>fault(current+': page error '+e.message.slice(0,240)));p.on('console',m=>{if(m.type()==='error')fault(current+': console '+m.text().slice(0,240));});p.on('dialog',async d=>{fault(current+': unexpected dialogue');await d.dismiss().catch(()=>{});});}
async function load(p,doc){await p.setContent(doc,{waitUntil:'load',timeout:1800});const h=await p.locator('iframe').elementHandle(),f=await h.contentFrame();await f.locator('body').waitFor({state:'attached'});return f;}
async function openState(p,doc,s){const f=await load(p,doc);for(const q of s.open)await f.locator(q).tap({timeout:850});return f;}
async function capture(p,w,h,kind){const name=w+'x'+h+'-'+kind+'.jpg';const bits=await p.screenshot({type:'jpeg',quality:58,timeout:2000});fs.writeFileSync(path.join(out,name),bits);pictures.push({size:w+' × '+h,kind,b64:bits.toString('base64')});report.pictures++;}
async function sheet(p){
 await p.setViewportSize({width:1000,height:Math.ceil(SIZES.length/2)*370+65});await p.setContent('<html lang="en"><meta charset=utf-8><style>*{box-sizing:border-box}body{background:#191c20;color:#eee;font:15px system-ui;margin:18px}h1{font-size:19px}main{display:grid;grid-template-columns:1fr 1fr;gap:12px}section{background:#252b31;padding:8px;height:355px}aside{display:flex;gap:4px}figure{margin:0;width:33.3%}img{width:100%;height:280px;object-fit:contain;background:#101215}figcaption{font-size:11px}h2{font-size:14px}p{color:#eeb}</style><h1>Page review · first picture / running / message</h1><main></main></html>');
 await p.evaluate(({pictures,sizes})=>{const m=document.querySelector('main');for(const [w,h] of sizes){const group=document.createElement('section'),name=w+' × '+h;group.innerHTML='<h2></h2><aside></aside>';group.querySelector('h2').textContent=name;for(const kind of ['before','running','message']){const shot=pictures.find(t=>t.size===name&&t.kind===kind),f=document.createElement('figure'),c=document.createElement('figcaption');c.textContent=kind;if(shot){const i=new Image();i.src='data:image/jpeg;base64,'+shot.b64;f.append(i);}else{const missing=document.createElement('p');missing.textContent='Not captured';f.append(missing);}f.append(c);group.lastChild.append(f);}m.append(group);}}, {pictures,sizes:SIZES});
 await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await p.screenshot({path:path.join(out,'judge.jpg'),type:'jpeg',quality:83,fullPage:true,timeout:3000});
}
async function first(f,scene,p){
 const l=f.locator(scene);if(await l.count()!==1||!await l.isVisible())throw Error('Static scene missing, ambiguous or invisible');
 const b=await l.boundingBox(),v=p.viewportSize(),x=Math.max(0,b.x),y=Math.max(0,b.y),w=Math.min(v.width,b.x+b.width)-x,h=Math.min(v.height,b.y+b.height)-y;
 if(w<32||h<32)throw Error('No substantial first-picture area inside viewport');
 const jpeg=await p.screenshot({clip:{x,y,width:w,height:h},type:'jpeg',timeout:1600});
 return jpeg.toString('base64');
}
async function colours(parser,jpeg){return parser.evaluate(async s=>{const i=new Image();i.src='data:image/jpeg;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=48;c.height=48;const g=c.getContext('2d');g.drawImage(i,0,0,48,48);const d=g.getImageData(0,0,48,48).data,colors=new Set();for(let k=0;k<d.length;k+=4)colors.add((d[k]>>4)*256+(d[k+1]>>4)*16+(d[k+2]>>4));return colors.size;},jpeg);}
try{
 const input=fixedFile(folder,'index.html',32*1024*1024);
 let plan=null;
 const planFile=opts['--plan']?path.resolve(opts['--plan']):path.join(folder,'page-test.json');
 if(opts['--plan']||fs.existsSync(planFile)){if(path.basename(planFile)!=='page-test.json')throw Error('Use a plan named page-test.json');plan=contract(JSON.parse(fixedFile(path.dirname(planFile),'page-test.json',192*1024)));}
 else fault('No page-test.json: visual inventory only; every control and message require declared states and outcomes.');
 try{browser=await launch();}catch(e){report.status='no-browser';throw Error('No supported browser launch: '+e.message);}
 report.browser=browser.version();
 const ctx=await isolated(true),pre=await isolated(false),parser=await ctx.newPage(),p=await ctx.newPage(),early=await pre.newPage();
 watch(p);ctx.on('page',q=>{if(q!==p&&q!==parser){fault(current+': unexpected popup');q.close().catch(()=>{});}});
 current='pack';const doc=await pack(parser,input,reader(folder)),live=wrapper(doc),before=wrapper(doc,false);
 fs.writeFileSync(path.join(out,'packed.html'),live);
 for(const [w,h] of SIZES){
   limit(2500);const label=w+'x'+h,row={size:[w,h],gestures:0,attempts:0};report.rows.push(row);
   await Promise.all([p.setViewportSize({width:w,height:h}),early.setViewportSize({width:w,height:h})]);
   async function check(what,fn){limit(1500);current=label+' '+what;try{await fn();return true;}catch(e){fault(current+': '+String(e.message).split('\n')[0]);return false;}}
   await check('before scripts',async()=>{const f=await load(early,before);await capture(early,w,h,'before');const sel=plan?.scene||'body';const n=await colours(parser,await first(f,sel,early));if(n<3)throw Error('First scene nearly uniform ('+n+' quantised colours); inspect before image');});
   await check('running',async()=>{const f=await load(p,live);const limits=await f.evaluate(()=>{const denied=k=>{try{void window[k].length;return false;}catch(e){return e.name==='SecurityError';}};return {opaque:self.origin==='null',local:denied('localStorage'),session:denied('sessionStorage')};});
     if(!limits.opaque||!limits.local||!limits.session)throw Error('Opaque origin / blocked storage not established');row.blockedStorage=true;
     await capture(p,w,h,'running');if(!plan){row.observedControls=await f.locator(CONTROL).count();}});
   let gotMessage=false;
   for(const s of plan?.states||[]){
     await check(s.name+' inventory',async()=>{const f=await openState(p,live,s);for(const msg of await audit(f,s,CONTROL))fault(current+': '+msg);
       if(s.message){for(const msg of await readable(f,plan.message))fault(current+': '+msg);if(!gotMessage){await f.locator(plan.message).scrollIntoViewIfNeeded();await capture(p,w,h,'message');gotMessage=true;}}});
     for(const c of s.controls)for(const mode of ['tap','key','drag'].filter(k=>c[k])){row.attempts++;
       if(await check(s.name+' '+c.target+' '+mode,async()=>{const f=await openState(p,live,s);await act(p,f,c,mode);for(const m of await afterCoverage(f,plan))fault(current+': '+m);})){row.gestures++;report.gesturesPassed++;}}
   }
   report.completedViewports++;save();
 }
 current='contact sheet';if(pictures.length)await sheet(parser);
 report.status=report.faults.length?'failed':'passed';
}catch(e){fault(current+': '+String(e.message).split('\n')[0]);if(report.status!=='no-browser')report.status='failed';}
finally{if(!timeout){if(browser)await browser.close().catch(()=>{});clearTimeout(timer);save();}}
console.log(report.status.toUpperCase()+': '+report.completedViewports+'/'+SIZES.length+' sizes, '+report.gesturesPassed+' verified gestures, '+report.elapsedMs+' ms. '+out);
for(const f of report.faults)console.error(' - '+f);
process.exitCode=report.status==='passed'?0:report.status==='no-browser'?3:1;
