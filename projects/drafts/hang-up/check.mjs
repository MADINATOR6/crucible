import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url), D=require('./data.js'), A=require('./art.js');
const html=require('fs').readFileSync(new URL('./index.html',import.meta.url),'utf8'), ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),x=>x[1]);assert.equal(ids.length,new Set(ids).size,'duplicate IDs can break rail targeting');
const zero=[0,0,0,0,0], one=[1,0,0,0,0], sample=D.example;
assert.equal(D.layout(zero).width,0);
assert.deepEqual(D.layout(one),{spans:[315,0,0,0,0],width:315,pieces:1});
const totals=D.layout(sample);assert.equal(totals.width,(260+5*55)+(260+3*75)+Math.max(280+3*28,260+2*22,240+2*44));assert.equal(totals.pieces,15);
for(let i=0;i<5;i++){let q=zero.slice();q[i]=1;assert.ok(D.layout(q).width>0);q[i]++;assert.ok(D.layout(q).pieces===2)}
const blank=D.message(zero,{}),partial=D.message([1,0,2,0,0],{width:'2400',ceiling:'No',other:'suitcase'});
assert.equal(blank.split('\n').length,2);assert.ok(!blank.includes('mm'));assert.ok(partial.includes('What has to fit: 1 shirt, 2 folded knits, suitcase.'));assert.ok(!partial.includes('long piece'));assert.equal(partial.split('\n').at(-1),'Not said yet: wall height, doors or open, existing wardrobe, photos.');
let full=D.message(sample,{width:2400,height:2200,front:'Open wardrobe',ceiling:'No',existing:'No existing wardrobe',photos:'No photos available'});assert.equal(full.split('\n').at(-1),'Not said yet: nothing.');
for(let m of [false,true])for(let counts of [sample,zero,one,[8,7,9,3,3]])assert.ok(!A.drawing(m,counts).match(/NaN|Infinity|undefined/));
console.log('PASS: empty, sample and incremental section arithmetic; stacked sections share width; omission, units, complete brief, both scene sizes and cap layouts.');
