import {readFileSync as read,writeFileSync as write} from 'node:fs';
import build from '../model.js';
const data=build(JSON.parse(read(new URL('../plan.json',import.meta.url))));
write(new URL('.mesh.json',import.meta.url),JSON.stringify(data,(k,v)=>typeof v==='number'?Math.round(v*1e5)/1e5:v));
