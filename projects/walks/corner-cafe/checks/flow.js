(function(){
const q=s=>document.querySelector(s),a=(v,s)=>{if(!v)throw Error(s)},click=s=>q(s).click(),checkName=()=>q('#noteTitle').textContent;
try{
 a(window.cafeStudy.state==='still','not fallback');
 a(!Array.from(document.scripts).some(s=>s.src.endsWith('three.min.js')),'Loaded the renderer without WebGL2');
 click('[data-mode="1"]');a(q('#seatVal').textContent==='8 + 4'&&q('#routeVal').textContent==='2.0 m','incorrect selected layout');
 click('[data-zone="2"]');a(window.cafeStudy.zone===2,'jump failed');
 click('#openBrief');a(!q('#brief').hidden&&q('#work').hidden,'note did not open');q('#fields button').click();
 const blank=q('#draft').value;a((blank.match(/Not said yet:/g)||[]).length===1&&!/70 m|8 \+ 4|Street end|Kitchen end/i.test(blank),'example leaked');
 a(/shop size, seats wanted, service, target date, existing fit-out, site photos/.test(blank),'missing group incomplete');
 click('#back');q('#area').value='74 m²';q('#seats').value='14 inside';q('#service').value='Coffee only';q('#date').value='Spring';q('#existing').value='Keep the floor';q('#photos').value='Available on request';q('#reference').checked=true;q('#fields button').click();
 const draft=q('#draft').value;a(!draft.includes('Not said yet')&&draft.includes('74 m²')&&draft.includes('Kitchen'.toLowerCase()+' end counter')&&draft.includes('Available on request'),'wrong final text');
 a(q('#email').getAttribute('href').startsWith('mailto:?')&&q('#sms').getAttribute('href').startsWith('sms:?'),'recipient present');
 a(decodeURIComponent(q('#sms').getAttribute('href').split('body=')[1])===draft,'SMS mismatch');click('#copy');
 setTimeout(()=>{try{a(/copied|selected/i.test(q('#copyState').textContent),'no copy outcome');click('#back');a(q('#area').value==='74 m²','input lost');click('#back');a(!q('#work').hidden&&q('#brief').hidden,'return failed');
 document.title=JSON.stringify({result:'PASS: fallback, two arrangement totals, zone jump, blank/privacy, six provided fields, optional picked reference, recipient-free drafts, copy/selection, two Back stages. No mail or SMS opened.'})
 }catch(e){document.title='FAIL '+e.message}},200)
}catch(e){document.title='FAIL '+e.message}
})();
