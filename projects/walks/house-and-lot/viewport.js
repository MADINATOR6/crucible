(function(){document.dispatchEvent(new Event('pointerdown',{bubbles:true}));
let cap=e=>{let b=e.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1};
let controls=[...document.querySelectorAll('[data-mode],#jump,#next,#enquire')],bad=[],max=0,n=0;
function test(name){n++;let end=document.getElementById('enquire').getBoundingClientRect().bottom;max=Math.max(max,end);
if(!controls.every(b=>b.getBoundingClientRect().height>=44&&cap(b))||!cap(document.querySelector('.disclose'))||document.documentElement.scrollWidth>innerWidth+1)bad.push(name+' '+Math.round(end))}
let jump=document.getElementById('jump');for(let m of ['couple','family','grandparents']){document.querySelector('[data-mode="'+m+'"]').click();for(let r of window.HOUSE_PLAN.rooms){jump.value=r.id;jump.dispatchEvent(new Event('change'));test(m+':'+r.id)}}document.querySelector('[data-mode="couple"]').click();jump.value='front';jump.dispatchEvent(new Event('change'));
document.title=(bad.length?'FAIL '+bad.join('; '):'PASS')+' '+innerWidth+'×'+innerHeight+'; '+n+' layouts; lowest control '+Math.round(max)
})();
