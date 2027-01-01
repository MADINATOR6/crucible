(function(){const miss=[],bb=e=>e.getBoundingClientRect(),w=innerWidth,h=innerHeight;
for(const s of ['.brand','.truth','#zoneBar','#rail','.action','#openBrief','.readings','.diagram','.intro']){const e=document.querySelector(s),r=bb(e);if(r.left<-.5||r.right>w+.5||r.bottom>h+.5||r.top<-.5)miss.push(s)}
const tiny=Array.from(document.querySelectorAll('button:not([hidden]),input[type=range]')).filter(n=>n.offsetWidth&&bb(n).height<43.99).map(x=>x.id||x.textContent);
document.title=JSON.stringify({w,h,state:window.cafeStudy.state,mode:window.cafeStudy.mode,picture:document.querySelector('#plate').naturalWidth,edge:miss,small:tiny,xOverflow:document.documentElement.scrollWidth>w,heroH:Math.round(bb(document.querySelector('#viewport')).height)})})();
