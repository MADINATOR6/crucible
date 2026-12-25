/* All example spans are illustration parameters, never cabinet-making guidance. */
(function(g){
var types=[
 {key:'short',name:'Shirts',singular:'shirt',plural:'shirts',structure:'Short rail',base:260,step:55},
 {key:'long',name:'Long pieces',singular:'long piece',plural:'long pieces',structure:'Long rail',base:260,step:75},
 {key:'fold',name:'Knitwear',singular:'folded knit',plural:'folded knits',structure:'Shelves',base:280,step:28},
 {key:'drawer',name:'Drawer items',singular:'drawer bundle',plural:'drawer bundles',structure:'Drawers',base:260,step:22},
 {key:'shoe',name:'Shoes',singular:'pair of shoes',plural:'pairs of shoes',structure:'Shoe shelf',base:240,step:44}
],example=[5,3,3,2,2], fields=[
 ['width','Wall width'],['height','Wall height'],['front','Doors or open'],['ceiling','Sloping ceiling'],['existing','Existing wardrobe'],['photos','Photos']
];
function layout(counts){var spans=types.map(function(t,i){return counts[i]?t.base+counts[i]*t.step:0});
return {spans:spans,width:spans[0]+spans[1]+Math.max(spans[2],spans[3],spans[4]),pieces:counts.reduce(function(a,b){return a+b},0)}}
function phrase(n,i){return n+' '+(n===1?types[i].singular:types[i].plural)}
function message(counts,info){var yes=[],missing=[],items=counts.map(function(n,i){return n?phrase(n,i):''}).filter(Boolean);
if(String(info.other||'').trim())items.push(String(info.other).trim());
function line(k,label){var value=String(info[k]||'').trim();if(value)yes.push(label+': '+value+(['width','height'].indexOf(k)>=0?' mm':'')+'.');else missing.push(label.toLowerCase())}
line('width','Wall width');line('height','Wall height');if(items.length)yes.push('What has to fit: '+items.join(', ')+'.');else missing.push('what has to fit');
fields.slice(2).forEach(function(f){line(f[0],f[1])});
return ['Hello, I’m planning a built-in wardrobe.'].concat(yes).concat(['Not said yet: '+(missing.length?missing.join(', '):'nothing')+'.']).join('\n')}
g.HeddleData={types:types,example:example,fields:fields,layout:layout,phrase:phrase,message:message};if(typeof module!=='undefined')module.exports=g.HeddleData
})(typeof window!=='undefined'?window:globalThis);
