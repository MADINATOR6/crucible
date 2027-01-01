// All dimensions in centimetres. Invented geometries, not a listing.
(function(root){
const data={
  agency:'Jamb & Jute',home:'Larkcut Flat',region:'NSW',
  w:650,h:450,door:[90,190],wall:8,
  blocks:[
    {x:400,y:0,w:8,h:125,n:'bedroom wall'}, {x:400,y:226,w:8,h:56,n:'bedroom wall'},
    {x:400,y:274,w:130,h:8,n:'bathroom wall'}, {x:610,y:274,w:40,h:8,n:'bathroom wall'},
    {x:400,y:282,w:8,h:168,n:'bathroom wall'},
    {x:17,y:0,w:238,h:56,n:'kitchen bench'}, {x:592,y:0,w:58,h:165,n:'built-in robe'},
    {x:535,y:388,w:115,h:62,n:'fixed bath'},{x:590,y:280,w:60,h:40,n:'basin'}
  ],
  pieces:{
    sofa:{name:'Sofa',l:184,d:84},chair:{name:'Armchair',l:90,d:78},table:{name:'Table',l:160,d:105}
  },
  sample:{kind:'sofa',l:184,d:84,rot:true,x:140,y:286},
};
root.FitData=data;if(typeof module!=='undefined')module.exports=data;
})(typeof window==='undefined'?globalThis:window);
