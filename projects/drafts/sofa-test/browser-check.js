/* Test harness for a real file: URL. Uses synthetic keyboard, pointer and button events.
   Exports are checked as strings. Clipboard is mocked; email/SMS are not opened. */
(async function(){
 const $=id=>document.getElementById(id),plan=$('plan'),assert=(yes,name)=>{if(!yes)throw Error(name);passed.push(name)},passed=[];
 try{
 assert(!!window.FitModel,'scripts loaded');
 assert($('fitResult').textContent==='Fits on this plan','sample fit');
 assert($('clearance').textContent.includes('16 cm'),'sample clearance');
 const key=k=>plan.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
 const pt=(x,y)=>{const [u,v]=window.FitArt.pr(x,y),p=plan.createSVGPoint();p.x=u;p.y=v;const z=p.matrixTransform(plan.getScreenCTM());return [z.x,z.y]};
 const pointer=(target,type,x,y)=>{const [clientX,clientY]=pt(x,y);target.dispatchEvent(new PointerEvent(type,{clientX,clientY,pointerId:4,button:0,bubbles:true,cancelable:true}));};
 let old=$('activeArt').innerHTML;key('ArrowLeft');assert($('activeArt').innerHTML!==old,'arrow movement');old=$('activeArt').innerHTML;key('r');assert($('activeArt').innerHTML!==old,'keyboard turn');
 pointer(plan,'pointerdown',315,200);pointer(plan,'pointerup',315,200);assert($('fitResult').textContent==='Overlaps bedroom wall','tap identifies wall');
 const hit=$('activeArt').lastElementChild;pointer(hit,'pointerdown',315,200);pointer(plan,'pointermove',130,200);pointer(plan,'pointerup',130,200);assert($('fitResult').textContent==='Fits on this plan','drag to valid floor');
 $('through').click();assert($('fitResult').textContent==='Fits on this plan','straight doorway check');
 $('keep').click();assert($('count').textContent==='1','keep fitted piece');
 $('pieceBtn').click();assert(!$('editView').hidden,'edit opens');
 $('kind').value='table';$('kind').dispatchEvent(new Event('change'));assert($('length').value==='160'&&$('depth').value==='105','table presets');
 $('pieceForm').dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));assert($('fitResult').textContent==='Too wide for the door','blocked table result');assert($('clearance').textContent==='5 cm too wide for the door','blocked clearance');
 $('keep').click();$('noteBtn').focus();$('noteBtn').click();assert(!$('noteView').hidden&&$('count').textContent==='2','note has two kept results');
 $('who').value='Two adults';$('who').dispatchEvent(new Event('input'));$('ask').value='Can we measure the lift?';$('ask').dispatchEvent(new Event('input'));
 let note=$('draft').textContent;
 assert(note.includes('invented home')&&note.includes('Sofa 184 × 84 cm: Fits on this plan')&&note.includes('Table 160 × 105 cm: Too wide for the door'),'real note results');
 assert(note.endsWith('Not said yet: move timing; visit times.')&&note.split('Not said yet:').length===2,'omission line');
 assert(decodeURIComponent($('mail').getAttribute('href')).startsWith('mailto:?subject=')&&decodeURIComponent($('mail').getAttribute('href')).endsWith(note),'recipient-free mail');
 assert(decodeURIComponent($('sms').getAttribute('href'))==='sms:?body='+note,'recipient-free SMS');
 let copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{copied=t}}});$('copy').click();await Promise.resolve();await Promise.resolve();assert(copied===note&&$('message').textContent.includes('Copied'),'copy uses exact draft');
 const remove=$('results').querySelector('button');remove.click();assert($('count').textContent==='1'&&!$('draft').textContent.includes('Sofa 184'),'remove result');
 $('back').click();assert($('veil').hidden&&document.activeElement===$('noteBtn'),'Back restores focus');
 $('limitsBtn').click();assert(!$('limitsView').hidden&&$('limitsView').textContent.includes('not a delivery guarantee'),'checked model limitations');
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));assert($('veil').hidden,'Escape closes');
 const targets=['noteBtn','pieceBtn','through','rotate','keep','limitsBtn'];assert(targets.every(k=>$(k).getBoundingClientRect().height>=44),'44px touch targets');
 const r=plan.getBoundingClientRect();assert(r.x>=0&&r.right<=innerWidth+1&&r.height>100,'plan present');
 document.title='PASS '+passed.length+' browser checks';
 }catch(error){document.title='FAIL: '+error.message;console.error(error);}
})();
