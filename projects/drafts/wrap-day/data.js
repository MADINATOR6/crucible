(function(global){
'use strict';
var parts=['Bonnet','Roof','Sides','Mirrors'];
var bounds={Bonnet:[86,566,185],Roof:[383,922,117],Sides:[350,1012,201],Mirrors:[566,617,141]};
var sample={Bonnet:100,Roof:100,Sides:61,Mirrors:0};
var colours={
Oxide:{colour:['#ffb094','#e77656','#fa7956','#cb4c31','#833826','#442119','#bf5132','#913c28'],hoodcolour:['#ffa583','#de6744','#ff9673','#dc603e','#b7452b','#fa825e'],matt:['#ee9b7f','#ca6a4c','#80442e']},
Mineral:{colour:['#d0e1d4','#a7c1af','#bfd1c3','#839e90','#4f695d','#2d3c34','#8da292','#667e6e'],hoodcolour:['#d1dfcf','#a0b5a6','#d0ddd0','#92aa9c','#819586','#c4d5c2'],matt:['#b9c9bc','#91a99a','#506858']},
Cobalt:{colour:['#c1d2f3','#8caade','#acc9f2','#6288c4','#354d7a','#222e46','#668ac0','#45628d'],hoodcolour:['#cedaf6','#859fc9','#bfd8f3','#7293c5','#5472a6','#a0bbdf'],matt:['#a2b8db','#6c89b5','#425978']}};
var fields=[['kind','Kind of car'],['size','Size'],['parts','Parts'],['colour','Colour'],['finish','Finish'],['paintState','Paint state'],['oldFilm','Old film'],['day','Day it can stay'],['photos','Photos']];
function clamp(n,min,max){return Math.min(max,Math.max(min,n))}
function figure(n){return clamp(Math.round(Number(n)||0),0,100)}
function xAt(part,n){var b=bounds[part];return b[0]+(b[1]-b[0])*figure(n)/100}
function atX(part,x){var b=bounds[part];return figure(100*(x-b[0])/(b[1]-b[0]))}
function sweep(values){return parts.filter(function(p){return figure(values[p])>0})}
function brief(a){var lines=[],absent=[];fields.forEach(function(f){var v=String(a[f[0]]||'').trim();if(v) lines.push(f[1]+': '+v);else absent.push(f[1].toLowerCase())});lines.push('Not said yet: '+(absent.length?absent.join(', '):'nothing')+'.');return lines.join('\n')}
function draftLinks(t){return {mail:'mailto:?subject='+encodeURIComponent('Wrap enquiry')+'&body='+encodeURIComponent(t),sms:'sms:?body='+encodeURIComponent(t)}}
var data={parts:parts,bounds:bounds,sample:sample,colours:colours,fields:fields,figure:figure,xAt:xAt,atX:atX,sweep:sweep,brief:brief,draftLinks:draftLinks};if(typeof module!=='undefined'&&module.exports){module.exports=data}else{global.WrapData=data}
})(this);
