/* A hand-built architect’s scale model. World coordinates: east, north, up. */
const Stage = (() => {
  const cam = 144 * Sun.rad;
  const se = Math.sin(cam);
  const sn = Math.cos(cam);
  const scale = 26;
  const depthScale = 0.49;
  const zScale = Math.sqrt(1 - depthScale ** 2);
  const cx = 340;
  const cy = 252;
  const radius = 10.3;
  const fmt = n => Number(n.toFixed(2));

  function project([e, n, h]) {
    return [cx + (-sn * e + se * n) * scale, cy + ((se * e + sn * n) * depthScale - h * zScale) * scale];
  }

  function points(vertices) {
    return vertices.map(v => v.map(fmt).join(',')).join(' ');
  }

  function paint(hex, factor, warmth = 0) {
    const values = [1, 3, 5].map(n => parseInt(hex.slice(n, n + 2), 16));
    const c = values.map((v, i) => Math.max(0, Math.min(255, Math.round(v * factor + [17, 6, -6][i] * warmth))));
    return 'rgb(' + c.join(',') + ')';
  }

  function render(bearing, sun) {
    const angle = bearing * Sun.rad;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const local = ([x, y, z]) => [x * ca + y * sa, -x * sa + y * ca, z];
    const depth = ([e, n, h]) => se * e + sn * n + h * 0.075;
    const view = p => project(local(p));
    const poly = (v, fill, attr = '') => '<polygon points="' + points(v) + '" fill="' + fill + '" ' + attr + '/>';
    const face = (v, fill, attr) => poly(v.map(view), fill, attr);
    const line = (a, b, colour, width = 1) => '<polyline points="' + points([view(a), view(b)]) + '" fill="none" stroke="' + colour + '" stroke-width="' + width + '"/>';
    const d = Sun.mod(Math.atan2(sun.east, sun.north) / Sun.rad, 360);
    const night = sun.up <= 0;
    const illumination = normal => {
      const [e, n, u] = local(normal);
      const norm = Math.hypot(e, n, u);
      const incident = night ? 0 : Math.max(0, (sun.east * e + sun.north * n + sun.up * u) / norm);
      return (night ? 0.64 : 0.76) + 0.33 * incident;
    };
    const tint = (colour, normal) => paint(colour, illumination(normal), night ? 0 : 0.43);
    const radial = (deg, r, h = 0) => [r * Math.sin(deg * Sun.rad), r * Math.cos(deg * Sun.rad), h];
    const rim = (r, h, colour) => '<ellipse cx="' + cx + '" cy="' + (cy - h * scale * zScale) + '" rx="' + fmt(r * scale) + '" ry="' + fmt(r * scale * depthScale) + '" fill="' + colour + '"/>';
    const edge = (a, b, stroke, w) => '<polyline fill="none" points="' + points([project(a), project(b)]) + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
    const defs = '<defs><linearGradient id="rim" x2="0.12" y2="1"><stop stop-color="#b68f63"/><stop offset=".5" stop-color="#8f6e4b"/><stop offset="1" stop-color="#735b46"/></linearGradient><linearGradient id="mat" x2=".65" y2="1"><stop stop-color="' + (night ? '#a89985' : '#f4dbad') + '"/><stop offset=".58" stop-color="' + (night ? '#978f81' : '#e9c798') + '"/><stop offset="1" stop-color="' + (night ? '#7f8077' : '#d0ad80') + '"/></linearGradient><radialGradient id="contact"><stop offset=".60" stop-color="#6b4331" stop-opacity=".38"/><stop offset="1" stop-color="#6b4331" stop-opacity="0"/></radialGradient><clipPath id="plinth-cut"><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + radius * scale + '" ry="' + radius * scale * depthScale + '"/></clipPath></defs>';
    const contact = project([-0.34 * sun.east, -0.34 * sun.north, -0.54]);
    const ambient = '<ellipse cx="' + fmt(contact[0]) + '" cy="' + fmt(contact[1]) + '" rx="' + fmt((radius + 0.85) * scale) + '" ry="' + fmt((radius + 1.2) * scale * depthScale) + '" fill="url(#contact)"/>';
    const ground = [ambient, rim(radius, -0.43, 'url(#rim)'), rim(radius, 0, 'url(#mat)')];
    ground.push('<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + fmt((radius - 0.78) * scale) + '" ry="' + fmt((radius - 0.78) * scale * depthScale) + '" fill="none" stroke="#a3896b" stroke-width=".85"/>');
    for (let deg = 0; deg < 360; deg += 5) {
      const major = deg % 45 === 0;
      ground.push(edge(radial(deg, radius - (major ? 0.85 : 0.42)), radial(deg, radius - 0.1), '#846c53', major ? 2 : 0.9));
    }

    const {halfWidth: w, halfDepth: b, wall, ridge, overhang: lip} = STUDY.house;
    let content = '';
    // A low timber platform and pale pavers ground the front door.
    const patch = (x1, x2, y1, y2, z, colour) => face([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]],colour);
    content += patch(-w - 0.45, w + 0.45, -b - 0.5, b + 1.55, 0.02, '#b59d80');
    content += patch(-w - 0.27, w + 0.27, -b - 0.3, b + 1.35, 0.04, '#c5aa88');
    for (let i = 0; i < 6; i++) {
      const y = b + 1.62 + i * 0.61;
      content += patch(2.45, 3.9, y, y + 0.42, 0.05, '#f0dbb9');
    }
    const outline = [[-w,-b,0],[w,-b,0],[w,b,0],[-w,b,0],[-w,-b,wall],[w,-b,wall],[w,b,wall],[-w,b,wall],[-w,0,ridge],[w,0,ridge]];
    const treeList = [
      { x: -6.8, y: -2.7, z: 4.3, radius: 1.48 },
      { x: -6.85, y: 1.1, z: 3.35, radius: 1.03 },
      { x: 6.55, y: -3.8, z: 2.7, radius: 0.85 }
    ];
    function shadowPoint(p) {
      const [e, n, h] = local(p);
      const inv = 1 / Math.max(0.065, sun.up);
      return project([e - h * sun.east * inv, n - h * sun.north * inv, 0]);
    }
    // The convex hull of the projected gable and walls gives the cast silhouette.
    function hull(v) {
      const p = [...v].sort((a, b2) => a[0] - b2[0] || a[1] - b2[1]);
      const side = list => {
        const kept = [];
        for (const c of list) {
          while (kept.length > 1) {
            const a = kept[kept.length - 2];
            const b2 = kept[kept.length - 1];
            if ((b2[0]-a[0])*(c[1]-a[1]) - (b2[1]-a[1])*(c[0]-a[0]) > 0) break;
            kept.pop();
          }
          kept.push(c);
        }
        return kept.slice(0, -1);
      };
      return [...side(p), ...side(p.reverse())];
    }
    if (!night) {
      content += poly(hull(outline.map(shadowPoint)), '#47394a', 'opacity=".34"');
      for (const t of treeList) {
        const crown = [[t.x,t.y,0],[t.x,t.y,t.z + t.radius]];
        for (let i = 0; i < 8; i++) {
          crown.push([t.x + Math.cos(i*Math.PI/4)*t.radius, t.y + Math.sin(i*Math.PI/4)*t.radius, t.z]);
        }
        content += poly(hull(crown.map(shadowPoint)), '#594f49', 'opacity=".22"');
      }
    }
    function drawTree(t) {
      let svg = line([t.x,t.y,0], [t.x,t.y,t.z], '#675849', Math.max(2, 0.14*scale));
      // Faceted foliage on a little model tree, not a representation of local vegetation.
      const verts = [];
      for (let k = 0; k < 7; k++) {
        const angle2 = k * Math.PI * 2 / 7;
        verts.push([t.x + Math.cos(angle2)*t.radius, t.y + Math.sin(angle2)*t.radius, t.z + 0.15*Math.cos(2*angle2)]);
      }
      const leaf = [];
      for (let i = 0; i < 7; i++) {
        const a = verts[i];
        const b2 = verts[(i+1)%7];
        const normal = [(a[0]+b2[0])/2-t.x,(a[1]+b2[1])/2-t.y,0.6];
        const base = [a,b2,[t.x+0.18,t.y,t.z+t.radius*1.25]];
        const bottom = [a,b2,[t.x-0.12,t.y,t.z-t.radius*1.1]];
        const avg = v => v.reduce((sum,p) => sum + depth(local(p)), 0) / v.length;
        leaf.push({ z: avg(bottom), s: face(bottom,tint('#697b64',[normal[0],normal[1],-0.5])) });
        leaf.push({ z: avg(base), s: face(base,tint(i % 2 ? '#84927a' : '#909b7f',normal)) });
      }
      return svg + leaf.sort((a,b2)=>a.z-b2.z).map(f=>f.s).join('');
    }
    const buildings = [];
    // Render each visible wall as one surface, including its own reveals and joinery.
    for (const wallSpec of [[0,1,w,b],[1,0,b,w],[0,-1,w,b],[-1,0,b,w]]) {
      const [nx, ny, hWidth, distance] = wallSpec;
      const [e, n] = local([nx,ny,0]);
      if (se*e + sn*n <= 0.001) continue;
      const uv = (u,z,offset = 0) => [nx*(distance+offset) + ny*u, ny*(distance+offset)-nx*u, z];
      const panel = (l,r,z1,z2,fill,offset = 0.015) => face([uv(l,z1,offset),uv(r,z1,offset),uv(r,z2,offset),uv(l,z2,offset)],fill);
      const normal = [nx,ny,0];
      const gable = nx !== 0;
      const shade = colour => tint(colour,normal);
      const silhouette = [uv(-hWidth,0),uv(hWidth,0),uv(hWidth,wall)];
      if (gable) silhouette.push(uv(0,ridge));
      silhouette.push(uv(-hWidth,wall));
      let svg = face(silhouette,shade(ny === 1 ? '#d9b48c' : '#f4e7d0'));
      const isFront = ny === 1;
      if (isFront) {
        for (let u = -hWidth + 0.09; u < hWidth; u += 0.23) {
          svg += line(uv(u,0.12),uv(u,wall-0.07),shade('#b39575'),0.83);
        }
      }
      const slices = isFront ? [[-4.68,1.16,0.22,2.68,4],[2.45,3.9,0.14,2.69,1]] :
        (gable ? [[-2.22,2.22,0.86,2.45,3]] : [[-4.25,-1.45,0.92,2.55,2],[0.7,3.42,0.88,2.55,2]]);
      for (const [left,right,bottom,top,panes] of slices) {
        svg += panel(left-0.08,right+0.08,bottom-0.06,top+0.08,shade('#f2e3cb'));
        svg += panel(left,right,bottom,top,shade('#323e42'));
        const delta = (right-left)/panes;
        for (let i = 0; i < panes; i++) {
          const x1 = left + i*delta+0.065;
          const x2 = left + (i+1)*delta-0.065;
          svg += panel(x1,x2,bottom+0.09,top-0.09,shade(isFront ? '#798e90' : '#778f97'));
          svg += face([uv(x1,bottom+0.09),uv(x2,bottom+0.09),uv(x2,Math.min(top-0.12,bottom+0.51+i*0.13)),uv(x1,Math.min(top-0.15,bottom+0.28+i*0.15))],shade('#586f72'));
          if (i % 2 === 0 && panes > 1) {
            svg += panel(x1+0.08,x1+(x2-x1)*0.31,bottom+0.11,top-0.1,shade('#a6afa7'));
          }
        }
        if (isFront && panes === 1) svg += line(uv(right-0.21,1.1),uv(right-0.21,1.51),'#f5deae',2.8);
      }
      if (gable) {
        svg += face([uv(-1.93,wall+0.04),uv(1.93,wall+0.04),uv(0,ridge-0.38)],shade('#354b55'));
        for (const u of [-0.84,0,0.84]) {
          svg += line(uv(u,wall+0.06),uv(u,ridge-0.39-Math.abs(u)*0.77),shade('#cfccc0'),2.5);
        }
      }
      buildings.push(svg);
    }
    // The ridge and standing seams belong to their respective pitched panels.
    for (const sign of [-1,1].sort((a,b2) => depth(local([0,a,0])) - depth(local([0,b2,0])))) {
      const outer = (b+lip)*sign;
      const sideRoof = [[-w-lip,outer,wall-0.04],[w+lip,outer,wall-0.04],[w+lip,0,ridge+0.1],[-w-lip,0,ridge+0.1]];
      const roofShade = colour => tint(colour,[0,sign*0.56,1]);
      buildings.push(face(sideRoof,roofShade('#687d88'),'stroke="#414e57" stroke-width="1.45" stroke-linejoin="round"'));
      for (let x = -w-lip+0.24; x < w+lip; x += 0.44) {
        buildings.push(line([x,outer,wall],[x,0,ridge+0.11],roofShade('#99a6aa'),1.04));
      }
      buildings.push(line([-w-lip,outer,wall-0.08],[w+lip,outer,wall-0.08],roofShade('#46545e'),3.1));
    }
    const objects = [{ z: 0, s: buildings.join('') }];
    treeList.forEach(t => objects.push({ z: depth(local([t.x,t.y,0])), s: drawTree(t) }));
    const pos = project(radial(d,radius-0.57,0.03));
    const sunPin = night ? '' : '<circle cx="' + fmt(pos[0]) + '" cy="' + fmt(pos[1]) + '" r="8.5" fill="#ffcd58" stroke="#684c32" stroke-width="2"/>';
    // A short arrow at the threshold identifies the model’s front, even when the door is out of view.
    const front = face([[-0.34,6.8,0.02],[0.34,6.8,0.02],[0,7.58,0.02]],'#413c36');
    return defs + ground.join('') + '<g clip-path="url(#plinth-cut)">' + content + front + '</g>' +
      objects.sort((a,b2)=>a.z-b2.z).map(o=>o.s).join('') + sunPin;
  }

  function capPositions() {
    const [x,y] = [680,410];
    return [0,90,180,270].map(d => {
      const p = project([11.21*Math.sin(d*Sun.rad),11.21*Math.cos(d*Sun.rad),0]);
      return { left: 100*p[0]/x, top: 100*p[1]/y };
    });
  }

  return { render, capPositions };
})();
