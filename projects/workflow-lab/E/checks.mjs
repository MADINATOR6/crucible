const requireThat=(v,m)=>{if(!v)throw Error(m);};
const string=s=>typeof s==='string'&&s.trim().length>0;
const unitPoint=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isFinite(x)&&x>0&&x<1);
export function contract(v){
  requireThat(v&&string(v.scene)&&string(v.message),'page-test.json must name the first scene and the message element');
  requireThat(Array.isArray(v.states)&&v.states.length&&v.states.some(s=>s.message),'Declare states, including the state that reveals the message');
  requireThat(v.states.some(s=>Array.isArray(s?.open)&&s.open.length===0),'Declare the untouched initial state with open: []');
  requireThat(new Set(v.states.map(s=>s.name)).size===v.states.length,'Use different state names');
  for(const s of v.states){
    requireThat(string(s.name)&&Array.isArray(s.open)&&s.open.every(string)&&Array.isArray(s.controls),'Each state needs name, open (tap selectors), controls');
    for(const c of s.controls){
      requireThat(string(c.target)&&c.tap&&c.key,'Every control needs a target, tap and keyboard outcome');
      for(const [mode,a] of Object.entries(c).filter(([k])=>['tap','key','drag'].includes(k))){
        const e=a.expect;requireThat(e&&string(e.target)&&string(e.field)&&Object.hasOwn(e,'equals'),'Declare an observable expected value for '+c.target+'/'+mode);
        requireThat(['text','value','visible','checked','handoff'].includes(e.field)||/^aria-[a-z-]+$/.test(e.field),'Unsupported outcome field: '+e.field);
        if(mode==='key')requireThat(string(a.press),'Name the keyboard action');
        if(e.field==='visible'||e.field==='checked')requireThat(typeof e.equals==='boolean','Use boolean outcomes for '+e.field);
        if(mode==='drag')requireThat(unitPoint(a.from)&&unitPoint(a.to)&&a.from.some((n,i)=>n!==a.to[i]),'Drag needs different relative points inside the target');
        if(a.type!==undefined)requireThat(typeof a.type==='string'&&a.type.length<=1000,'Use short invented typing samples');
        if(a.at)requireThat(unitPoint(a.at),'Tap point must be inside the target');
      }
    }
  }
  return v;
}
export const CONTROL='button, a[href], input:not([type=hidden]), select, textarea, summary, [contenteditable=true],[role=button],[role=slider],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=combobox],[role=listbox],[role=option],[role=spinbutton],[role=menuitem],[tabindex],[draggable=true],[onclick]';
export async function audit(f,s,sel){
  return f.evaluate(({s,sel})=>{
    const faults=[], matches=t=>[...document.querySelectorAll(t)], seen=n=>!!n.getClientRects().length&&n.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}), named=n=>n.id?'#'+n.id:n.tagName.toLowerCase()+' '+(n.getAttribute('aria-label')||n.textContent||'').trim().slice(0,25);
    const declared=new Set();for(const c of s.controls){
      const els=matches(c.target);if(els.length!==1||!seen(els[0])){faults.push(c.target+': expected exactly one visible target');continue;}
      const el=els[0];declared.add(el);
      if(el.matches('[type=range],[draggable=true],[role=slider]')&&!c.drag)faults.push(c.target+': needs a drag case');
    }
    for(const n of matches(sel).filter(n=>seen(n)&&!n.matches(':disabled,[aria-disabled=true],[inert]')&&!n.closest('[inert]'))){
      if(!declared.has(n))faults.push('Unmapped control: '+named(n));
    }
    if(document.documentElement.scrollWidth>innerWidth+1)faults.push('Horizontal page overflow: '+(document.documentElement.scrollWidth-innerWidth)+'px');
    return faults;
  },{s,sel});
}
export async function afterCoverage(f,plan){
  const selectors=plan.states.flatMap(s=>s.controls.map(c=>c.target));
  return f.evaluate(({selectors,sel})=>[...document.querySelectorAll(sel)].filter(n=>n.getClientRects().length&&n.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&!n.matches(':disabled,[aria-disabled=true]')&&!n.closest('[inert]')&&!selectors.some(q=>n.matches(q))).map(n=>'New unmapped control: '+(n.id?'#'+n.id:n.localName)),{selectors,sel:CONTROL});
}
export async function stateValue(f,e){
  const l=f.locator(e.target);if(e.field==='visible'){const count=await l.count();if(count>1)throw Error('Ambiguous expected target '+e.target);return count===1&&await l.isVisible();}
  if(await l.count()!==1)return null;
  if(e.field==='handoff')return l.evaluate(n=>n===window.__finishHandoff?.target?window.__finishHandoff.kind:null);
  if(e.field==='text')return (await l.innerText()).trim().replace(/\s+/g,' ');
  if(e.field==='value')return l.inputValue();
  if(e.field==='checked')return l.isChecked();
  return l.getAttribute(e.field);
}
export async function act(page,f,c,mode){
  const a=c[mode],l=f.locator(c.target), e=a.expect;await l.waitFor({state:'visible',timeout:900});
  const before=await stateValue(f,e);
  if(before===e.equals)throw Error('Expected outcome already true before '+mode+'; provide a discriminating assertion');
  if(mode==='key'){
    // Focus is earned via Tab from a reset document. Never keyboard-activate an arbitrary focused element.
    let reached=false;for(let i=0;i<100;i++){if(await l.evaluate(n=>n===document.activeElement)){reached=true;break;}await page.keyboard.press('Tab');}
    if(!reached)throw Error('Not reachable by Tab');await page.keyboard.press(a.press);
  }else if(mode==='tap'){
    const b=await l.boundingBox();if(!b)throw Error('No touch target');await l.tap({timeout:900,...(a.at?{position:{x:b.width*a.at[0],y:b.height*a.at[1]}}:{})});
  }else{
    await l.scrollIntoViewIfNeeded();const b=await l.boundingBox();if(!b)throw Error('No drag target');
    const at=p=>[b.x+b.width*p[0],b.y+b.height*p[1]],v=page.viewportSize();
    if(v.width<500||v.height<=450){const session=await page.context().newCDPSession(page),[x,y]=at(a.from),[xx,yy]=at(a.to);
      const send=(type,pts)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
      try{await send('touchStart',[{x,y}]);for(let i=1;i<=8;i++)await send('touchMove',[{x:x+(xx-x)*i/8,y:y+(yy-y)*i/8}]);await send('touchEnd',[]);}finally{await session.detach();}
    }else{await page.mouse.move(...at(a.from));await page.mouse.down();try{await page.mouse.move(...at(a.to),{steps:8});}finally{await page.mouse.up();}}
  }
  if(a.type!==undefined)await page.keyboard.insertText(a.type);
  let found;const until=Date.now()+850;do{found=await stateValue(f,e);if(found===e.equals)return;await new Promise(r=>setTimeout(r,30));}while(Date.now()<until);
  throw Error(e.target+' '+e.field+' expected '+JSON.stringify(e.equals)+'; saw '+JSON.stringify(found));
}
export async function readable(f,selector){
 const l=f.locator(selector);if(await l.count()!==1||!await l.isVisible())return ['Message element missing, ambiguous or hidden'];
 return l.evaluate(n=>{
   const out=new Set(),text=(n.value??n.innerText??'').trim();
   const rgb=s=>{const m=/^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?\s*\)$/.exec(s);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null;};
   const overlay=(fg,bg)=>fg.slice(0,3).map((n,i)=>n*fg[3]+bg[i]*(1-fg[3])).concat(1);
   const luma=c=>c.slice(0,3).reduce((s,x,i)=>s+[.2126,.7152,.0722][i]*(x/255<=.04045?x/255/12.92:((x/255+.055)/1.055)**2.4),0);
   const contrast=e=>{const fg=rgb(getComputedStyle(e).color);if(!fg)return null;const layers=[];for(let p=e;p;p=p.parentElement){
     const s=getComputedStyle(p),bg=rgb(s.backgroundColor);if(s.backgroundImage!=='none'||+s.opacity<1||!bg)return null;
     layers.push(bg);if(bg[3]===1)break;}
     const bg=layers.reverse().reduce((b,a)=>overlay(a,b),[255,255,255,1]),x=luma(overlay(fg,bg)),y=luma(bg);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
   if(text.length<12)out.add('No readable message (under 12 characters)');
   const cs=getComputedStyle,box=e=>e.getBoundingClientRect(),hard=s=>['hidden','clip'].includes(s),clipped=(r,p)=>{
     const b=box(p),s=cs(p),root=p===document.body||p===document.documentElement;
     return hard(s.overflowX)&&(r.left<b.left-1||r.right>b.right+1)||hard(s.overflowY)&&(r.top<b.top-1||r.bottom>(root?Math.min(b.bottom,innerHeight):b.bottom)+1);
   };
   function probe(e,r){
     if(r.left < -1 || r.right > innerWidth+1)out.add('Message crosses horizontal viewport edge');
     for(let p=e;p;p=p.parentElement){if(clipped(r,p))out.add('Message text clipped by '+(p.id?'#'+p.id:p.tagName));if(+cs(p).opacity<.1)out.add('Message transparent');}
     const px=parseFloat(cs(e).fontSize);if(px<13)out.add('Message text under 13px');
     const k=contrast(e);if(k!==null&&k<((px>=24||px>=18.66&&Number(cs(e).fontWeight)>=700)?3:4.5))out.add('Message contrast low on measured solid background');
     if(r.top>=0&&r.bottom<=innerHeight){const y=(r.top+r.bottom)/2,covered=[.15,.5,.85].every(v=>{
       const x=r.left+r.width*v;if(x<0||x>=innerWidth)return false;
       const top=document.elementFromPoint(x,y);return top&&!e.contains(top)&&!top.contains(e);});if(covered)out.add('Visible message line covered by another element');}
     if(cs(e).visibility!=='visible'||cs(e).color==='transparent'||cs(e).color==='rgba(0, 0, 0, 0)')out.add('Message text invisible');
   }
   if(n.matches('input,textarea')){probe(n,box(n));if(n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1&&hard(cs(n).overflowY))out.add('Message field clips its content');}
   else{const walk=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let seen=0;
     for(let t=walk.nextNode();t;t=walk.nextNode()){const e=t.parentElement;if(!t.textContent.trim()||['SCRIPT','STYLE'].includes(e.tagName)||!e.getClientRects().length)continue;const r=document.createRange();r.selectNodeContents(t);for(const b of r.getClientRects()){if(!b.width||!b.height)continue;seen++;probe(e,b);}}
     if(!seen)out.add('Message has no painted text');
   }
   return [...out];
 });
}
