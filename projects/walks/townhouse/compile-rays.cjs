// Intermediate packed triangle soup for the optional deterministic offline CPU renderer.
const fs=require('fs');require('./geometry.js');
const D=__dirname+'/',P=JSON.parse(fs.readFileSync(D+'plan.json')),names=Object.keys(P.pal);let arr=[];const tmp=process.env.WALK_BUILD?D+process.env.WALK_BUILD+'/':D;
for(let p of P.pieces){let {verts,faces}=makeWalkPoly(p),mi=names.indexOf(p[1]);for(let face of faces)for(let i=1;i<face.length-1;i++){
 let a=verts[face[0]],b=verts[face[i]],c=verts[face[i+1]];arr.push(...a,...b,...c,mi)
}}
fs.writeFileSync(tmp+'.rays.bin',Buffer.from(new Float32Array(arr).buffer));
let txt=names.map(n=>[n,...P.pal[n].match(/../g).map(k=>parseInt(k,16))].join(' ')).join('\n')+'\nEND\n';
for(let r of P.rooms){let [x,y,z]=r.at,[xx,yy,zz]=r.look;txt+=[r.id,x/1000,z/1000,y/1000,xx/1000,zz/1000,yy/1000].join(' ')+'\n'}
fs.writeFileSync(tmp+'.rays.txt',txt)
