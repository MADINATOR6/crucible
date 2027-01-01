import fs from 'node:fs';import M from './model.js';import G from './geometry.js';const p=JSON.parse(fs.readFileSync(new URL('./plan.json',import.meta.url)));fs.writeFileSync(new URL('./plan.js',import.meta.url),'window.CAFE_PLAN='+JSON.stringify(p)+';\n');
for(let i=0;i<2;i++){const model=M.build(p,i),g=G.mesh(model,false);for(const v of Object.values(g))v.v=v.v.map(t=>Math.round(t*100000)/100000);
fs.writeFileSync(new URL('./checks/bake'+i+'.json',import.meta.url),JSON.stringify({geo:g,zones:model.zones,palette:M.palette,p}))}
// Snapshot the initial plan into HTML for script-blocked readers.
const m=p.modes[0],g=M.build(p,0),c=p.counter;
const svg=['<path d="M0 -2580H10000V-35H0Z" fill="#e1d5b9"/><path d="M0 -2450H10000" stroke="#847e6c" stroke-width="45"/>',
 `<rect x="${m.x}" y="${c.front}" width="${c.width}" height="${c.depth}" rx="70" fill="#b73829"/><rect x="7820" y="${p.pass[0]}" width="360" height="${p.pass[1]-p.pass[0]}" fill="#5c6960"/>`,
 `<path d="M${m.route.map(t=>t.join(' ')).join('L')}" fill="none" stroke="#444a3c" stroke-width="115" stroke-dasharray="210 130"/>`,
 ...p.tables.concat(p.footpathTables).map(t=>`<circle cx="${t[0]}" cy="${t[1]}" r="${p.tableDiameter/2}" fill="#d4ad76" stroke="#514b39" stroke-width="60"/>`),
 ...g.seats.map(s=>`<rect x="${s.x-185}" y="${s.z-165}" width="370" height="330" rx="70" fill="#666851"/>`),
 ...g.queue.map(t=>`<circle cx="${t[0]}" cy="${t[1]}" r="150" fill="#a9521d"/>`)].join('');
const html=new URL('./index.html',import.meta.url);fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace(/<g id="marks">[\s\S]*?<\/g>/,'<g id="marks">'+svg+'</g>'));
