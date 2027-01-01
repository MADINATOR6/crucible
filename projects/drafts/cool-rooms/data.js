/* Site facts and portable enquiry model; no persistence or external requests. */
(function(root){
  const rooms=[{id:'living',name:'Living room'},{id:'bedroom',name:'Bedroom'},{id:'study',name:'Study'}];
  const fields=[['storeys','Storeys','storeys'],['roof','Roof space','roof space'],['equipment','Existing equipment','existing equipment'],['heat','Too hot','when it feels too hot'],['photos','Photos','photos']];
  const blank=()=>({selected:[],sizes:{},storeys:'',roof:'',equipment:'',heat:'',photos:''});
  const tidy=v=>String(v||'').replace(/[\r\n\t]+/g,' ').trim();
  function draft(s){
    const lines=[], omitted=[],chosen=rooms.filter(r=>s.selected.includes(r.id));
    if(chosen.length) lines.push('Rooms: '+chosen.map(r=>r.name).join(', ')+'.');
    else omitted.push('rooms');
    const sized=chosen.filter(r=>tidy(s.sizes[r.id]));
    if(sized.length)lines.push('Room sizes: '+sized.map(r=>r.name+' '+tidy(s.sizes[r.id])+' m²').join('; ')+'.');
    if(chosen.length && chosen.length!==sized.length)omitted.push('sizes for '+chosen.filter(r=>!tidy(s.sizes[r.id])).map(r=>r.name.toLowerCase()).join(' and '));
    else if(!chosen.length)omitted.push('room sizes');
    fields.forEach(([id,label,missing])=>{const v=tidy(s[id]);if(v)lines.push(label+': '+v+'.');else omitted.push(missing);});
    return {has:lines.length>0,text:lines.concat(omitted.length?['Not said: '+omitted.join(', ')+'.']:[]).join('\n'),count:chosen.length};
  }
  function links(text){return {email:'mailto:?subject='+encodeURIComponent('Air conditioning enquiry')+'&body='+encodeURIComponent(text),sms:'sms:?body='+encodeURIComponent(text)};}
  const api={rooms,fields,blank,draft,links};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CoolRooms=api;
})(typeof window==='undefined'?globalThis:window);
