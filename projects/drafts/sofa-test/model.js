(function(root){
const D=typeof module!=='undefined'?require('./data.js'):root.FitData;
const rect=p=>({x:p.x-(p.rot?p.d:p.l)/2,y:p.y-(p.rot?p.l:p.d)/2,w:p.rot?p.d:p.l,h:p.rot?p.l:p.d});
const overlap=(a,b)=>a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;
const between=(v,a,b)=>v>=a&&v<=b;
const allowance=p=>D.door[1]-D.door[0]-Math.min(p.l,p.d);
function inspect(p,kept=[]){
const r=rect(p),gap=allowance(p);
if(gap<0)return {ok:false,code:'door',label:'Too wide for the door',gap};
if(r.x<0||r.x+r.w>D.w||r.y<0)return {ok:false,code:'wall',label:'Crosses an outside wall',gap};
if(r.y+r.h>D.h && !(between(r.x,D.door[0],D.door[1])&&between(r.x+r.w,D.door[0],D.door[1])))return {ok:false,code:'jamb',label:'Meets the front wall',gap};
const block=D.blocks.find(b=>overlap(r,b));if(block)return {ok:false,code:'fixed',label:'Overlaps '+block.n,gap};
if(kept.some(k=>k.placed&&overlap(r,rect(k))))return {ok:false,code:'other',label:'Overlaps a kept piece',gap};
if(r.y+r.h>D.h)return {ok:false,code:'entry',label:'Still in the doorway',gap};
return {ok:true,code:'fit',label:'Fits on this plan',gap};
}
function entry(p,kept=[]){
// Samples a straight line at <=1 cm. The footprint stays lengthwise; no swept-rotation or height model.
const k={...p,rot:p.d<=p.l,x:(D.door[0]+D.door[1])/2};let from=D.h+Math.max(p.l,p.d)/2;const end=D.h-Math.max(p.l,p.d)/2-8;
for(let y=from;y>=end;y-=1){k.y=y;const t=inspect(k,kept);if(t.code!=='entry'&&!t.ok)return {piece:k,result:t};}
k.y=end;return {piece:k,result:inspect(k,kept)};
}
const num=(v)=>Number.isFinite(v)&&Number.isInteger(v)&&v>=25&&v<=400;
function note(list,fields){
const lines=['Viewing note: '+D.home+' (invented home, NSW).'],missing=[];
if(list.length){list.forEach(p=>lines.push(D.pieces[p.kind].name+' '+p.l+' × '+p.d+' cm: '+p.label+'; '+(p.gap<0?(-p.gap)+' cm too wide':p.gap+' cm total door allowance')+'.'));}
else missing.push('pieces, sizes and fit');
for(const [k,label,miss] of [['who','Moving in','who is moving in'],['when','Move timing','move timing'],['ask','Questions','questions'],['visit','Visit preference','visit times']]){
const value=(fields[k]||'').trim();if(value)lines.push(label+': '+value);else missing.push(miss);
}
if(missing.length)lines.push('Not said yet: '+missing.join('; ')+'.');
return lines.join('\n');
}
root.FitModel={rect,overlap,allowance,inspect,entry,num,note};
if(typeof module!=='undefined')module.exports=root.FitModel;
})(typeof window==='undefined'?globalThis:window);
