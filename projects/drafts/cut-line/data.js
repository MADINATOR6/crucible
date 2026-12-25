/* Illustrative drawing coordinates, not body or salon measurements. */
(function(root){
  const min=24, max=54, sample=45;
  const fields=[
    ['current','current length'],['wanted','wanted length'],['history','colour or treatments in the last few months'],
    ['thickness','hair thickness'],['day','preferred day'],['photo','a photo from behind']
  ];
  function measure(value){
    const v=Number(value);
    const left=Math.min(max,Math.max(min,Number.isFinite(v)?Math.round(v):sample));
    const end=left<=26?'Chin':left<=30?'Above collar':left<=33?'Collar':left<=35?'Above shoulder':left<=39?'Shoulder':'Below shoulder';
    return {left,removed:max-left,end,y:54+10*left};
  }
  function message(answers){
    const v=Object.fromEntries(fields.map(([k])=>[k,String(answers[k]||'').trim()]));
    const lines=["Hi, I'd like to talk about a haircut."];
    if(v.current)lines.push('My current length: '+v.current+'.');
    if(v.wanted)lines.push('The length I’d like: '+v.wanted+'.');
    if(v.history)lines.push('Colour or treatments in the last few months: '+v.history+'.');
    if(v.thickness)lines.push('My hair feels '+v.thickness.toLowerCase()+'.');
    if(v.day)lines.push('My preferred day: '+v.day+'.');
    if(v.photo)lines.push('Photo from behind: '+v.photo+'.');
    lines.push('','Could we check where the ends would sit on my hair before cutting?');
    if(v.day)lines.push('Would my preferred day be available?');
    const missing=fields.filter(([k])=>!v[k]).map(([,label])=>label);
    lines.push('','Not said yet: '+(missing.length?missing.join('; '):'nothing')+'.');
    return lines.join('\n');
  }
  const model={min,max,sample,fields,measure,message};
  root.CutStudy=model;
  if(typeof module!=='undefined'&&module.exports)module.exports=model;
})(typeof globalThis==='undefined'?this:globalThis);
