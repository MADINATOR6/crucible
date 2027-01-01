/* The same renderer supplies the baked HTML first frame and subsequent positions. */
"use strict";
const SVG_DEFS = `
  <defs>
    <linearGradient id="glaze" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#79b4a3"/><stop offset=".45" stop-color="#499484"/><stop offset="1" stop-color="#2c756d"/></linearGradient>
    <linearGradient id="glaze2" x2=".75" y2="1"><stop stop-color="#558b7d"/><stop offset="1" stop-color="#31675e"/></linearGradient>
    <linearGradient id="tile" x2="1" y2="1"><stop stop-color="#afd0bb"/><stop offset="1" stop-color="#759581"/></linearGradient>
    <linearGradient id="white" x2=".8" y2="1"><stop stop-color="#ffffee"/><stop offset=".64" stop-color="#dbe5d4"/><stop offset="1" stop-color="#b5c5b6"/></linearGradient>
    <linearGradient id="bowl" x2="1" y2=".8"><stop stop-color="#728f85"/><stop offset=".55" stop-color="#afc6b5"/><stop offset="1" stop-color="#e3eddd"/></linearGradient>
    <linearGradient id="glass" x2="1" y2=".2"><stop stop-color="#f2fff3" stop-opacity=".24"/><stop offset=".4" stop-color="#cdece2" stop-opacity=".06"/><stop offset=".8" stop-color="#bcefd7" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/></linearGradient>
    <linearGradient id="mirror" x2="1" y2="1"><stop stop-color="#bfdac8"/><stop offset=".30" stop-color="#86aea1"/><stop offset=".33" stop-color="#aacabe"/><stop offset=".65" stop-color="#537f74"/><stop offset="1" stop-color="#83ac96"/></linearGradient>
    <linearGradient id="timber" x2="1" y2=".6"><stop stop-color="#ad7861"/><stop offset="1" stop-color="#7a4e40"/></linearGradient>
    <linearGradient id="ceramicEdge"><stop stop-color="#a9b9aa"/><stop offset=".72" stop-color="#e6ead9"/><stop offset="1" stop-color="#9aab9e"/></linearGradient>
    <pattern id="patch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V10" stroke="#214e42" stroke-width="1.8"/></pattern>
    <pattern id="aggregate" patternUnits="userSpaceOnUse" width="17" height="13"><path d="m2 3 3 1m7 4 2 1m-8 2 1-1" stroke="#b8c4a9" fill="none" opacity=".55" stroke-width="1.3"/></pattern>
    <radialGradient id="groundShadow"><stop stop-color="#0b1d1b" stop-opacity=".62"/><stop offset="1" stop-color="#26413b" stop-opacity="0"/></radialGradient>
  </defs>`;
function makeProjector(state) {
  const W = state.width;
  const D = state.depth;
  const scale = Math.min(664 / (W * 141 + D * 132), 474 / (W * 56 + D * 68 + 187), 1.24);
  const ox = 360 + (D * 132 - W * 141) * scale / 2;
  const oy = 259 + (150 - W * 56 - D * 68) * scale / 2;
  const p = (x, y, z = 0) => [ox + (x * 141 - y * 132) * scale, oy + (x * 56 + y * 68 - z * 111) * scale];
  return { p, scale };
}
function drawRoom(state) {
  const { p, scale } = makeProjector(state);
  const width = state.width;
  const depth = state.depth;
  const num = value => Number(value.toFixed(2));
  const point = v => v.map(num).join(",");
  const poly = (vertices, style) => '<polygon points="' + vertices.map(v => point(p(...v))).join(" ") + '" ' + style + '/>';
  const line = (vertices, style) => '<polyline points="' + vertices.map(v => point(p(...v))).join(" ") + '" fill="none" stroke-linejoin="round" stroke-linecap="round" ' + style + '/>';
  const slab = (x, y, w, d, z) => [[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]];
  const mat = (o, a, b) => 'matrix(' + [a[0]-o[0],a[1]-o[1],b[0]-o[0],b[1]-o[1],...o].map(num).join(" ") + ')';
  const plane = (x,y,z,which="floor") => mat(p(x,y,z),p(x+1,y,z),which==="floor" ? p(x,y+1,z) : p(x,y,z-1));
  let svg = '<ellipse cx="365" cy="420" rx="346" ry="86" fill="url(#groundShadow)"/>';
  /* The three exposed edges and aggregate give the model a readable thickness. */
  for (const [a,b,colour] of [[[0,depth],[width,depth],"#425952"],[[width,depth],[width,0],"#526b5c"]]) {
    const face = [[...a,0],[...b,0],[...b,-.24],[...a,-.24]];
    svg += poly(face, 'fill="' + colour + '"');
    svg += poly(face, 'fill="url(#aggregate)"');
    svg += line([[...a,-.04],[...b,-.04]], 'stroke="#c1d1b8" stroke-width="2.8"');
    svg += line([[...a,-.075],[...b,-.075]], 'stroke="#192f2b" stroke-width="2.2"');
  }
  svg += poly(slab(0,0,width,depth,0), 'fill="url(#tile)"');
  for (let x = .29; x < width; x += .29) svg += line([[x,0],[x,depth]], 'stroke="#d2e0cf" stroke-width="1.1"');
  for (let y = .29; y < depth; y += .29) svg += line([[0,y],[width,y]], 'stroke="#d2e0cf" stroke-width="1.1"');
  const clear = clearPatch(state);
  svg += poly(slab(clear.x+.015,clear.y+.015,clear.w-.03,clear.d-.03,.006), 'fill="url(#patch)" fill-opacity=".38" stroke="#446e59" stroke-width="1.8" stroke-dasharray="6 4"');
  function tube(vertices, active) {
    return line(vertices,'stroke="#29483b" stroke-width="11" opacity=".68"') +
      line(vertices,'stroke="' + (active ? "#ff934f" : "#c18058") + '" stroke-width="7"') +
      line(vertices.map(([x,y,z])=>[x,y,z+.011]),'stroke="' + (active ? "#ffe4ba" : "#f0bf91") + '" stroke-width="1.9"');
  }
  function outlet(key, f) {
    if (key==="shower") return [f.x+.28,f.y+.34];
    if (key==="basin") return [f.x+f.w*.53,f.y+.18];
    return [f.x+f.w*.68,f.y+f.d*.5];
  }
  for (const [i, key] of FITS.entries()) {
    const old = outlet(key,footprint(state,key,BATH.fittings[key].start));
    const spot = outlet(key,footprint(state,key));
    const row = depth - .35 + i * .085;
    const end = .32 + i * .37;
    const points = [[...old,.012],[old[0],row,.012],[end,row,.012],[end,depth,.012],[end,depth,-.125]];
    svg += tube(points,false);
    svg += '<g transform="' + plane(end,depth,-.14,"wall") + '"><circle r=".061" fill="#aa7853" stroke="#d6a379" stroke-width=".017"/><circle r=".039" fill="#29342d"/></g>';
    if (moved(state,key)) {
      svg += tube([[...old,.025],[...spot,.025]],true);
      svg += '<g transform="' + plane(...old,.037) + '"><circle r=".075" fill="#364e44" stroke="#fff2d1" stroke-width=".018"/></g>';
    }
  }
  /* Two low, sliced tile walls leave the floor and the plumbing legible. */
  const h = 1.22;
  for (const [isBack,length] of [[false,depth],[true,width]]) {
    const v = (a,z) => isBack ? [a,0,z] : [0,a,z];
    const top = isBack ? "#a2c6a8" : "#a6c5af";
    svg += poly([v(0,0),v(length,0),v(length,h),v(0,h)], 'fill="url(#' + (isBack?"glaze":"glaze2") + ')"');
    for (let a=.112; a<length; a+=.112) {
      svg += line([v(a,0),v(a,h)],'stroke="#254d46" opacity=".55" stroke-width="1.8"');
      svg += line([v(a+.011,.02),v(a+.011,h-.016)],'stroke="#c9f1d4" opacity=".25" stroke-width="1.3"');
    }
    for (let z=.34; z<h; z+=.34) svg += line([v(0,z),v(length,z)],'stroke="#234e44" opacity=".6" stroke-width="1.4"');
    const outer = isBack ? [0,-.045] : [-.045,0];
    const lip = a => {
      const [x,y,z] = v(a,h);
      return [x+outer[0],y+outer[1],z+.007];
    };
    svg += poly([v(0,h),v(length,h),lip(length),lip(0)],'fill="' + top + '"');
    svg += line([v(0,h),v(length,h)],'stroke="#d7e7d0" stroke-width="1.6"');
    svg += line([v(0,0),v(length,0)],'stroke="#2c6053" stroke-width="4"');
  }
  function drawFit(key) {
    const f = footprint(state,key);
    const q = (u,v,z=0) => key === "toilet" ? [width-v,f.y+u,z] : [f.x+u,f.y+v,z];
    const qline = (vs,style) => line(vs.map(a=>q(...a)),style);
    const qpoly = (vs,style) => poly(vs.map(a=>q(...a)),style);
    const surface = (z,markup) => '<g transform="' + mat(p(...q(0,0,z)),p(...q(1,0,z)),p(...q(0,1,z))) + '">' + markup + '</g>';
    const box = (u,v,w,d,z,b,fill,sideA,sideB) => {
      const upper=[[u,v,z],[u+w,v,z],[u+w,v+d,z],[u,v+d,z]];
      const face=(a,c)=>[a,c,[c[0],c[1],b],[a[0],a[1],b]];
      return qpoly(face(upper[1],upper[2]),'fill="'+sideA+'"') +
        qpoly(face(upper[2],upper[3]),'fill="'+sideB+'"') +
        qpoly(face(upper[3],upper[0]),'fill="'+sideA+'"') +
        qpoly(upper,'fill="'+fill+'" stroke="#f1f3db" stroke-width="1"');
    };
    const shadow = surface(.01,'<rect x=".025" y=".05" width="' + (key==="toilet"?f.d:f.w) + '" height="' + (key==="toilet"?f.w:f.d) + '" rx=".04" fill="#224d40" opacity=".23"/>');
    let g = shadow;
    if (key==="shower") {
      g += box(0,0,.9,.9,.044,.01,"url(#white)","#a1b3a0","#96afa1");
      g += surface(.047,'<rect x=".036" y=".036" width=".828" height=".828" rx=".044" fill="#bcccbc" stroke="#eff3e4" stroke-width=".021"/><path d="m.07 .07 .22 .26 .53 .49m-.75 0 .22-.49 .53-.26" fill="none" stroke="#9faf9f" stroke-width=".009"/><circle cx=".28" cy=".34" r=".047" fill="#688276" stroke="#e2e9dc" stroke-width=".012"/>');
      g += qline([[.025,.32,.46],[.025,.32,1.48],[.29,.32,1.48],[.29,.32,1.42]],'stroke="#234e45" stroke-width="5"');
      g += qline([[.025,.32,.46],[.025,.32,1.48],[.29,.32,1.48],[.29,.32,1.42]],'stroke="#d2b790" stroke-width="2.8"');
      g += surface(1.40,'<ellipse cx=".29" cy=".32" rx=".12" ry=".12" fill="#456158" stroke="#c1b69a" stroke-width=".018"/>');
      g += qline([[.025,.29,.52],[.025,.36,.52]],'stroke="#f6d0a0" stroke-width="6"');
      g += qpoly([[0,.87,.062],[.50,.87,.062],[.50,.87,1.04],[0,.87,1.04]],'fill="url(#glass)" stroke="#eaf6e3" stroke-width="1.65"');
      g += qline([[.50,.87,.065],[.50,.87,1.04]],'stroke="#d9fbeb" stroke-width="2.2"');
      g += qline([[.06,.87,.20],[.36,.87,.92]],'stroke="#e4fff4" opacity=".45" stroke-width="2.4"');
    } else if (key==="basin") {
      const o=p(...q(.25,.018,1.01));
      const a=p(...q(1.25,.018,1.01));
      const b=p(...q(.25,.018,.01));
      g += '<g transform="'+mat(o,a,b)+'"><circle r=".245" fill="url(#mirror)" stroke="#263d33" stroke-width=".031"/><circle r=".249" fill="none" stroke="#c6a372" stroke-width=".014"/></g>';
      g += box(0,.012,.50,.37,.67,.29,"#c29671","#845d47","url(#timber)");
      for (let u=.035;u<.49;u+=.035) g += qline([[u,.384,.32],[u,.384,.65]],'stroke="#664e3e" stroke-width="1.1"');
      g += box(0,0,.50,.40,.72,.66,"url(#white)","#adc5b1","#d9dfca");
      g += surface(.725,'<rect x=".045" y=".065" width=".41" height=".295" rx=".083" fill="url(#bowl)" stroke="#e6eee0" stroke-width=".014"/><circle cx=".25" cy=".22" r=".019" fill="#7d9081"/>');
      g += qline([[.25,.055,.73],[.25,.055,.87],[.25,.15,.87]],'stroke="#405c50" stroke-width="4.8"');
      g += qline([[.25,.055,.74],[.25,.055,.87],[.25,.15,.87]],'stroke="#dfc29b" stroke-width="2.3"');
    } else {
      /* One continuous bowl tapers into a foot; the cistern rises above the rim. */
      const section = (u,v,z) => q(u,v,z);
      const ring = (z, ru, rv, cy) => Array.from({length:40},(_,i)=>{
        const a = 2*Math.PI*i/40;
        return section(.18+Math.cos(a)*ru,cy+Math.sin(a)*rv,z);
      });
      function shell(lo,hi,shade) {
        const panels = lo.map((v,i)=>{
          const j=(i+1)%lo.length;
          const distance=lo[i][0]+lo[i][1]+lo[j][0]+lo[j][1];
          const k = .80 + .18*Math.cos(i*Math.PI/20-1);
          const col = shade.map(c=>Math.min(255,Math.round(c*k))).join(",");
          return [distance,poly([v,lo[j],hi[j],hi[i]],'fill="rgb('+col+')" stroke="rgb('+col+')" stroke-width=".57"')];
        });
        return panels.sort((a,b)=>a[0]-b[0]).map(panel=>panel[1]).join("");
      }
      const foot = ring(.018,.107,.141,.315);
      const waist = ring(.18,.102,.125,.329);
      const belly = ring(.335,.175,.237,.38);
      const lip = ring(.402,.178,.242,.38);
      g += shell(foot,waist,[228,235,220]);
      g += shell(waist,belly,[222,230,214]);
      g += shell(belly,lip,[239,242,225]);
      g += surface(.408,'<ellipse cx=".18" cy=".38" rx=".178" ry=".244" fill="#fbfbec" stroke="#acbbaf" stroke-width=".012"/><ellipse cx=".18" cy=".397" rx=".124" ry=".167" fill="url(#bowl)" stroke="#a4b5a7" stroke-width=".009"/><ellipse cx=".18" cy=".39" rx=".06" ry=".09" fill="#8da79c" opacity=".55"/>');
      g += box(.016,.009,.328,.134,.73,.035,"url(#white)","#b0c0ad","#d0dac8");
      g += surface(.735,'<ellipse cx=".18" cy=".078" rx=".041" ry=".022" fill="#8c9c8b" stroke="#eff3e3" stroke-width=".012"/>');
    }
    return '<g data-fitting="'+key+'" class="fitting">'+g+'</g>';
  }
  const order=FITS.slice().sort((a,b)=>{
    const f = footprint(state,a);
    const g = footprint(state,b);
    return (f.x+f.y)-(g.x+g.y);
  });
  svg += order.map(drawFit).join("");
  return SVG_DEFS + svg;
}
