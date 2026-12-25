/* Pure functions work in Node and on a file URL. */
function togglePlace(order,id){
 if(!Number.isInteger(id)||id<0||id>4)return order.slice();
 return order.includes(id)?order.filter(n=>n!==id):order.concat(id);
}
function ahead(from,to,total){return ((to-from)%total+total)%total;}
function validHours(raw){const v=String(raw).trim();return v!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=99999?String(Number(v)):'';}
function firstDriveNote(s,names,days){
 const lines=['Hi, I’d like to discuss a first driving lesson.'],missing=[];
 const field=(name,value)=>value?lines.push(name+': '+value):missing.push(name.toLowerCase());
 field('Licence stage',s.stage);field('Hours driven',validHours(s.hours));field('Transmission',s.gear);
 field('Worrying places',s.order.map((n,i)=>(i+1)+'. '+names[n]).join('; '));
 field('Pick-up suburb',s.suburb.trim());field('Free days',days.filter(d=>s.days.includes(d)).join(', '));
 if(missing.length)lines.push('Not said yet: '+missing.join(', ')+'.');
 lines.push(s.order.length?'Could we plan a first lesson around these places?':'Could we talk about what to practise first?');
 return lines[0]+'\n\n'+lines.slice(1,-1).join('\n')+'\n\n'+lines[lines.length-1];
}
function draftLinks(note){const body=encodeURIComponent(note);return {email:'mailto:?subject=First%20driving%20lesson&body='+body,sms:'sms:?body='+body};}
if(typeof module!=='undefined')module.exports={togglePlace,ahead,validHours,firstDriveNote,draftLinks};
