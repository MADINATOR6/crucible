// The maker's imaginary plate. The scale belongs to this cast, not a visitor's arm.
(function (root) {
  'use strict';
  const unitsPerCm = 9;
  const limits = { cm: [3, 12], turn: [-50, 50], side: [-0.52, 0.52] };
  const stations = {
    forearm: { label: 'Forearm', wrist: [179, 352], elbow: [304, 307], radius: [23, 39] },
    upper: { label: 'Upper arm', wrist: [367, 258], elbow: [450, 124], radius: [36, 54] },
    shoulder: { label: 'Shoulder', wrist: [446, 135], elbow: [484, 84], radius: [53, 51] }
  };
  const drawings = { fern: 'Fern', wave: 'Wave', swallow: 'Swallow', stars: 'Stars' };
  const sample = { motif: 'fern', place: 'upper', along: .56, side: -.08, cm: 10, turn: 0, style: 'Line' };
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const lerp = (a, b, f) => a + (b - a) * f;
  const cmToUnits = cm => cm * unitsPerCm;
  const pointLerp = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
  function bezier(a, b, c, d, n) {
    const points = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = pointLerp(pointLerp(a, b, t), pointLerp(b, c, t), t);
      const q = pointLerp(pointLerp(b, c, t), pointLerp(c, d, t), t);
      points.push(pointLerp(p, q, t));
    }
    return points;
  }
  const curve = (a, b, c, d) => bezier(a, b, c, d, 12);
  const stroke = (p, width = .019, shade = false, fill = false) => ({ p, width, shade, fill });
  function fern() {
    const paths = [];
    const spine = t => [.29 * t * t - .12 * t - .075, .49 - .99 * t];
    const stem = Array.from({ length: 30 }, (_, i) => spine(i / 29));
    paths.push(stroke(stem, .023));
    for (let i = 1; i <= 10; i++) {
      for (const sign of [-1, 1]) {
        const t = .09 + i * .073 + (sign === 1 ? .028 : 0);
        const [x, y] = spine(t);
        const w = .23 * Math.pow(Math.sin(Math.PI * t), .78) * (1 - .16 * t);
        const tip = [x + sign * w, y - .115 - .055 * (1 - t)];
        const leaf = curve([x, y], [x + sign * .055, y - .005], [tip[0] - sign * .013, tip[1] + .04], tip);
        leaf.push(...curve(tip, [tip[0] - sign * .035, tip[1] + .11], [x + sign * .055, y + .012], [x, y]).slice(1));
        paths.push(stroke(leaf, .013));
        paths.push(stroke(leaf, .007, true, true));
      }
    }
    paths.push(stroke(curve(spine(.83), [.091, -.41], [.072, -.47], spine(1)), .016));
    return paths;
  }
  function wave() {
    const p = [];
    const add = (a, b, c, d, w = .023) => p.push(stroke(curve(a, b, c, d), w));
    add([-.49,.23],[-.30,.16],[-.31,-.34],[.07,-.35]);
    add([.07,-.35],[.31,-.36],[.38,-.17],[.32,-.08]);
    add([.32,-.08],[.23,-.21],[.15,-.18],[.13,-.14]);
    add([.13,-.14],[.26,-.1],[.23,.06],[.16,.08]);
    add([.16,.08],[.16,-.015],[.079,-.039],[.049,-.019]);
    add([.049,-.019],[-.044,.11],[.18,.25],[.49,.19]);
    for (let i = 0; i < 4; i++) {
      const y = .2 + i*.031;
      add([-.47+i*.04,y],[-.24,y-.015],[-.21,-.24+i*.055],[.013,-.26+i*.042],.010);
      p.push(stroke(curve([-.13+i*.035,.13],[0,.30+i*.025],[.22,.32+i*.019],[.47-i*.034,.25+i*.027]),.010,i>1));
    }
    return p;
  }
  function swallow() {
    const p = [];
    const shell=[[-.48,.27],[-.18,.02],[-.44,-.10],[-.33,-.11],[-.06,-.04],[.18,-.45],[.20,-.36],[.14,-.14],[.26,-.16],[.32,-.14],[.37,-.10],[.50,-.066],[.37,-.047],[.28,.046],[.12,.094],[.19,.27],[.23,.45],[.12,.39],[-.076,.14],[-.48,.27]];
    p.push(stroke(shell,.021));
    p.push(stroke(curve([-.23,.13],[-.03,.01],[.18,-.08],[.34,-.10]),.014));
    p.push(stroke(curve([-.07,.01],[.047,-.1],[.11,-.17],[.18,-.39]),.014));
    p.push(stroke(curve([.055,.102],[.19,.27],[.19,.34],[.215,.40]),.014));
    p.push(stroke([[.05,-.14],[.18,-.45],[.12,-.14],[.05,-.14]],.005,true,true));
    p.push(stroke([[-.02,.11],[.12,.19],[.23,.45],[.09,.27],[-.02,.11]],.005,true,true));
    p.push(stroke([[.30,-.106],[.307,-.109]],.031));
    return p;
  }
  function stars() {
    const paths=[];
    [[-.44,.13,.066],[-.25,.065,.102],[-.021,.025,.141],[.222,-.061,.094],[.427,-.17,.069]].forEach(([x,y,r])=>{
      const pts=[];
      for(let i=0;i<=8;i++){
        const a = -Math.PI/2+i*Math.PI/4;
        const v = i%2 ? r*.27 : r;
        pts.push([x+v*.68*Math.cos(a),y+v*Math.sin(a)]);
      }
      paths.push(stroke(pts,.013));
      paths.push(stroke(pts,.005,true,true));
    });
    return paths;
  }
  const art = { fern: fern(), wave: wave(), swallow: swallow(), stars: stars() };
  function frame(s) {
    const zone = stations[s.place];
    const center = pointLerp(zone.wrist, zone.elbow, s.along);
    const dx = zone.wrist[0] - zone.elbow[0];
    const dy = zone.wrist[1] - zone.elbow[1];
    const len = Math.hypot(dx,dy);
    return { center, vx: dx/len, vy: dy/len, radius: lerp(zone.radius[0], zone.radius[1], s.along) };
  }
  function project(point, s) {
    const f = frame(s);
    const size = cmToUnits(s.cm);
    const theta = s.turn*Math.PI/180;
    const lateral = size*(point[0]*Math.cos(theta)-point[1]*Math.sin(theta));
    const length = size*(point[0]*Math.sin(theta)+point[1]*Math.cos(theta));
    // Front projection of a design laid around a cylindrical surface.
    const arc = clamp(s.side+lateral/f.radius, -1.49, 1.49);
    const across = f.radius*Math.sin(arc);
    return [f.center[0]+f.vy*across+f.vx*length, f.center[1]-f.vx*across+f.vy*length];
  }
  function placeNear(x,y) {
    let best = null;
    for(const name of Object.keys(stations)) {
      const z = stations[name];
      const dx = z.elbow[0]-z.wrist[0];
      const dy = z.elbow[1]-z.wrist[1];
      const along = clamp(((x-z.wrist[0])*dx+(y-z.wrist[1])*dy)/(dx*dx+dy*dy),0,1);
      const f = frame({place:name,along});
      const u = x-f.center[0];
      const v = y-f.center[1];
      const d = Math.hypot(u,v);
      const side = clamp(Math.asin(clamp((u*f.vy-v*f.vx)/f.radius,-.98,.98)),...limits.side);
      if(!best || best.d>d) best={place:name,along,side,d,radius:f.radius};
    }
    return best;
  }
  function pathData(p) {
    return p.map(([x,y],i) => (i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ');
  }
  function renderArt(s, flat=false) {
    return art[s.motif].filter(line=>!line.shade || s.style==='Shaded').map(line=>{
      const pts = line.p.map(p=>flat ? [50+90*p[0],50+90*p[1]] : project(p,s));
      const width = Math.max(flat ? .9 : .7, line.width*(flat ? 90 : cmToUnits(s.cm)));
      return '<path d="'+pathData(pts)+'" stroke-width="'+width.toFixed(2)+'" fill="'+(line.fill?'currentColor':'none')+'"/>';
    }).join('');
  }
  const fields = {motif:'drawing idea',place:'placement',cm:'size',style:'line or shaded',first:'first tattoo or not',cover:'cover-up or not',day:'day for a talk',photos:'reference photos'};
  function message(s, chosen, extra) {
    const lines = ['Hi, could we arrange a tattoo consultation?'];
    if(chosen.motif || extra.idea) lines.push('Idea: '+[chosen.motif?drawings[s.motif]:'',extra.idea].filter(Boolean).join('; ')+'.');
    if(chosen.place) {
      const ends={forearm:['towards the wrist','towards the elbow'],upper:['towards the elbow','towards the shoulder'],shoulder:['near the upper arm','near the top']};
      const where=s.along<.3?ends[s.place][0]:s.along>.7?ends[s.place][1]:'around the middle';
      lines.push('Placement: '+stations[s.place].label.toLowerCase()+', '+where+'.');
    }
    if(chosen.cm) lines.push('Approximate size: '+s.cm+' cm along the longest side.');
    if(chosen.style) lines.push('Finish: '+s.style.toLowerCase()+'.');
    if(chosen.turn) lines.push('Turn from the plate drawing: '+s.turn+'°.');
    if(extra.first) lines.push(extra.first==='Yes'?'This would be my first tattoo.':"I've had a tattoo before.");
    if(extra.cover) lines.push(extra.cover==='Yes'?"I'd like to cover an old tattoo.":"This isn't a cover-up.");
    if(extra.day) lines.push('Day for a talk: '+extra.day+'.');
    if(extra.photos) lines.push(extra.photos==='Yes'?'I have reference photos to share separately.':"I don't have reference photos yet.");
    const missing = Object.keys(fields).filter(k=>!(chosen[k]||extra[k]||(k==='motif'&&extra.idea)));
    if(missing.length) lines.push('Not said yet: '+missing.map(k=>fields[k]).join(', ')+'.');
    return lines.join('\n');
  }
  const api = { unitsPerCm, limits, stations, drawings, sample, art, cmToUnits, clamp, project, frame, placeNear, renderArt, message };
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.InkData=api;
})(typeof window==='undefined' ? globalThis : window);
