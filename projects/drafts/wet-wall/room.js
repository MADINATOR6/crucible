// ROOM: an invented bathroom, cut open. The floor is made of blocks, and a block leaves where a pipe runs under it.
// data.js counts x from the shower wall; in the picture that wall stands on the right, so X = W / 2 - x. z is y.
function buildRoom(canvas) {
  const s = stage(canvas, { fov: 26, sun: [-3.4, 6.2, 5.4], sunColor: '#fff0dd', sunPower: 2.7, sky: '#fff4ec', ground: '#c98f7f', fill: 1.35, env: .42, area: 4.4, shadow: 2048, exposure: .98 });
  if (!s) return null;
  const { scene } = s, [W, D] = BATH.startRoom, H = 2.35, r = dice(5), X = x => W / 2 - x;
  s.light.shadow.normalBias = .012; s.light.shadow.radius = 5;
  scene.background = new THREE.Color('#f0d5c8');
  const M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

  // ---- walls: finger tiles inside the bathroom, plaster and boards in the rest of the house
  const plaster = new THREE.MeshStandardMaterial({ color: '#f2d9cc', roughness: .95 }), tileMat = paint({ roughness: .16 }), tiles = [];
  const wall = (w, h, d, x, y, z, m = plaster) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; b.castShadow = m !== plaster; scene.add(b); return b; };
  wall(14, 6, .12, 0, 2.7, -.075); wall(.12, 6, 14, W / 2 + .075, 2.7, 6.9);
  const grout = new THREE.MeshStandardMaterial({ color: '#f6e6dc', roughness: 1 });
  wall(W, H, .02, 0, H / 2, -.01, grout); wall(.02, H, D, W / 2 + .01, H / 2, D / 2, grout);
  const tw = .065, th = .235, gap = .006, pinks = ['#e3968f', '#dd8a85', '#eaa69e', '#e79f95', '#d9837f', '#efb2a8'];
  const one = new THREE.RoundedBoxGeometry(tw - gap, th - gap, .014, 2, .004), count = Math.floor(W / tw) * 10 + Math.floor(D / tw) * 10 + 40, field = new THREE.InstancedMesh(one, new THREE.MeshPhysicalMaterial({ roughness: .22, clearcoat: .7, clearcoatRoughness: .12 }), count);
  { let n = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one1 = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), c = new THREE.Color();
    const put = (x, y, z, turn) => { if (n >= count) return; field.setMatrixAt(n, m.compose(p.set(x, y, z), q.setFromEuler(e.set((r() - .5) * .02, turn + (r() - .5) * .025, 0)), one1)); field.setColorAt(n++, c.set(pinks[r() * 6 | 0])); };
    for (let j = 0; j < 10; j++) { for (let x = -W / 2 + tw / 2; x < W / 2 - .01; x += tw) put(x, (j + .5) * th, .004, 0); for (let z = tw / 2; z < D - .01; z += tw) put(W / 2 - .004, (j + .5) * th, z, -Math.PI / 2); }
    field.count = n; field.receiveShadow = true; scene.add(field); }
  const trim = new Pile(paint({ roughness: .3 }));
  trim.box(W + .02, .035, .035, 0, H + .017, .006, '#8e2f3c').box(.035, .035, D, W / 2 - .006, H + .017, D / 2, '#8e2f3c').box(.03, H + .03, .03, W / 2 - .004, H / 2, D + .012, '#8e2f3c').box(.03, H + .03, .03, -W / 2 - .012, H / 2, .004, '#8e2f3c');
  scene.add(trim.mesh());
  // the house around it: dark boards, and the toilet wall cut low
  const hall = drawn(1024, 512, [2.2, .5], grain(12, 3)), boards = new Pile(paint({ map: hall, roughness: .55 })), low = -.2;
  for (let i = 0; i < 60; i++) { const z = .07 + i * .14; if (z < D + .1) boards.box(6, .03, .135, -W / 2 - 3.15, -.015, z, ['#7a4a35', '#70422f', '#83523b', '#6b3e2c'][r() * 4 | 0], null, i); else boards.box(12, .03, .135, W / 2 - 6 + .02, -.015 - .0, z + .1, ['#7a4a35', '#70422f', '#83523b', '#6b3e2c'][r() * 4 | 0], null, i); }
  scene.add(boards.mesh(false, true));
  const cut = new Pile(paint({ roughness: .9 }));
  cut.box(.12, .34, D + .02, -W / 2 - .08, -.05, D / 2, '#f7e9e0').box(.12, .006, D + .02, -W / 2 - .08, .123, D / 2, '#8e2f3c');
  scene.add(cut.mesh());

  // ---- the floor: 13 by 16 blocks, terrazzo on top, and what lies under it
  const nx = 20, nz = 16, bx = W / nx, bz = D / nz, thick = .17;
  const terrazzo = drawn(1024, 1024, [1, 1], (g, w, h) => {
    const q = dice(3); g.fillStyle = '#f7efe6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const x = q() * w, y = q() * h, R = 3 + q() * q() * 21, k = 5 + (q() * 3 | 0), a0 = q() * 6; g.fillStyle = ['#8e2f3c', '#d98a80', '#35584e', '#c9a27e', '#e8c3b4', '#6d7f78', '#ffffff', '#b4634a'][q() * 8 | 0]; for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { if (x + ox < -30 || x + ox > w + 30 || y + oy < -30 || y + oy > h + 30) continue; g.beginPath(); for (let j = 0; j < k; j++) { const a = a0 + j / k * 6.28, l = R * (.65 + ((i * 7 + j * 13) % 10) / 22); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l * .8); } g.fill(); } }
  });
  const topMat = new THREE.MeshPhysicalMaterial({ map: terrazzo, roughness: .3, clearcoat: .35, clearcoatRoughness: .25 });
  topMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = (instanceMatrix * vec4(position, 1.)).xz * .62;'); };
  const top = new THREE.InstancedMesh(new THREE.RoundedBoxGeometry(bx - .004, .024, bz - .004, 1, .003), topMat, nx * nz), core = new THREE.InstancedMesh(new THREE.BoxGeometry(bx, thick - .02, bz), new THREE.MeshStandardMaterial({ color: '#c7b4a4', roughness: 1 }), nx * nz);
  top.receiveShadow = core.receiveShadow = core.castShadow = true; scene.add(top, core);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(W, .05, D), new THREE.MeshStandardMaterial({ color: '#8c6a58', roughness: 1 })); bed.position.set(0, -thick - .025, D / 2); bed.receiveShadow = true; scene.add(bed);
  const blocks = Array.from({ length: nx * nz }, (_, i) => ({ x: (i % nx + .5) * bx, y: ((i / nx | 0) + .5) * bz, k: 1 }));
  const bit = new THREE.Matrix4(), distance = (x, y, [ax, ay], [cx, cy]) => { const dx = cx - ax, dy = cy - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };
  // every line under the floor: the main line, then one branch each
  function lines(state) { return [{ key: 'main', p: [[MAIN, D + .02], [MAIN, .32]] }, ...FITS.map(key => ({ key, p: branch(state, key) }))]; }
  function floor(state, dt) {
    let moves = false; const all = lines(state);
    blocks.forEach((b, i) => {
      const open = all.some(l => l.p.slice(1).some((q, j) => distance(b.x, b.y, l.p[j], q) < .074)), to = open ? 0 : 1;
      if (b.k !== to) { b.k = calm.matches || !dt ? to : to > b.k ? Math.min(1, b.k + dt * 4.5) : Math.max(0, b.k - dt * 4.5); moves ||= b.k !== to; }
      const k = Math.max(.001, b.k), lift = (1 - b.k) * .12;
      top.setMatrixAt(i, bit.makeScale(b.k < .02 ? .0001 : 1, b.k < .02 ? .0001 : 1, b.k < .02 ? .0001 : 1).setPosition(X(b.x), -.012 + (b.k < 1 ? lift : 0), b.y));
      core.setMatrixAt(i, bit.makeScale(1, k, 1).setPosition(X(b.x), -thick + (thick - .02) * k / 2, b.y));
    });
    top.instanceMatrix.needsUpdate = core.instanceMatrix.needsUpdate = true;
    return moves;
  }
  const oldPipe = new THREE.MeshStandardMaterial({ color: '#b98663', roughness: .5, metalness: .65 }), newPipe = new THREE.MeshStandardMaterial({ color: '#ff8a3f', roughness: .16, metalness: .75, emissive: '#c4400a', emissiveIntensity: .5 });
  let pipes = null, laid = '';
  function pipework(state) {
    const all = lines(state), key = JSON.stringify(all);
    if (key === laid) return;
    laid = key;
    if (pipes) { scene.remove(pipes); pipes.traverse(o => o.geometry?.dispose()); }
    pipes = new THREE.Group(); scene.add(pipes);
    for (const l of all) {
      const pile = new Pile(l.key !== 'main' && moved(state, l.key) ? newPipe : oldPipe), R = l.key === 'main' ? .034 : .026, y = -thick + .055;
      l.p.slice(1).forEach((q, i) => pile.rod([X(l.p[i][0]), y, l.p[i][1]], [X(q[0]), y, q[1]], R, '#ffffff', 16));
      l.p.forEach(q => { pile.add(new THREE.SphereGeometry(R * 1.32, 16, 12), '#ffffff', M4(X(q[0]), y, q[1])); });
      const e = l.p.at(-1); if (l.key !== 'main') pile.rod([X(e[0]), y, e[1]], [X(e[0]), l.key === 'basin' ? .5 : .02, e[1]], R * .9, '#ffffff', 16);
      pipes.add(pile.mesh());
    }
  }

  // ---- fittings, each built around the middle of its footprint, back to its wall
  const chinaMat = () => paint({ roughness: .12 }), brass = new THREE.MeshStandardMaterial({ color: '#d59a4a', roughness: .22, metalness: .85, vertexColors: true }), china = '#fffaf4';
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#dff0ea', transparent: true, opacity: .2, roughness: .04, clearcoat: 1, side: THREE.DoubleSide });
  const fits = {};
  { const g = new THREE.Group(), c = new Pile(chinaMat()), b = new Pile(brass);   // shower: wall on the right (+x)
    c.add(new THREE.RoundedBoxGeometry(.9, .055, .9, 3, .02), china, M4(0, .03, 0)); c.add(new THREE.RoundedBoxGeometry(.8, .01, .8, 2, .004), '#ece4da', M4(0, .058, 0));
    b.add(new THREE.CylinderGeometry(.055, .055, .008, 24), '#ffffff', M4(0, .066, 0));
    b.rod([.41, 1.0, 0], [.41, 2.02, 0], .013, '#ffffff', 12).rod([.41, 2.02, 0], [.08, 2.02, 0], .013, '#ffffff', 12).rod([.08, 2.02, 0], [.08, 1.97, 0], .013, '#ffffff', 12); b.add(new THREE.CylinderGeometry(.125, .135, .018, 32), '#ffffff', M4(.08, 1.96, 0)); b.rod([.445, 1.0, -.09], [.4, 1.0, -.09], .03, '#ffffff', 18).rod([.445, 1.0, .09], [.4, 1.0, .09], .03, '#ffffff', 18).rod([.41, 1.0, -.11], [.41, 1.0, .11], .017, '#ffffff', 12);
    for (const z of [-.44, .44]) b.rod([-.42, .055, z], [-.42, 1.95, z], .008, '#ffffff', 8); b.rod([-.42, 1.95, .44], [.44, 1.95, .44], .008, '#ffffff', 8); b.rod([-.42, 1.95, -.44], [-.42, 1.95, .0], .008, '#ffffff', 8);
    c.box(.1, .02, .3, .39, 1.28, -.26, '#f7e9e0'); c.add(new THREE.CylinderGeometry(.025, .025, .15, 16), '#35584e', M4(.39, 1.365, -.33)).add(new THREE.CylinderGeometry(.022, .022, .12, 16), '#e9c9a0', M4(.39, 1.35, -.24));
    const a = new THREE.Mesh(new THREE.PlaneGeometry(.86, 1.88), glassMat); a.position.set(.01, 1.0, .44); const d = new THREE.Mesh(new THREE.PlaneGeometry(.44, 1.88), glassMat); d.rotation.y = Math.PI / 2; d.position.set(-.42, 1.0, -.22);
    g.add(c.mesh(), b.mesh(), a, d); fits.shower = g; }
  { const g = new THREE.Group(), c = new Pile(chinaMat()), b = new Pile(brass), t = new Pile(paint({ map: hall, roughness: .5 }));   // basin: wall behind (-z)
    t.add(new THREE.RoundedBoxGeometry(.5, .34, .38, 3, .02), '#3d6b5d', M4(0, .58, -.01)); t.box(.46, .004, .004, 0, .58, .182, '#24453b'); c.add(new THREE.RoundedBoxGeometry(.54, .035, .42, 3, .015), china, M4(0, .768, 0));
    const bowl = new THREE.LatheGeometry([[.0, .0], [.1, .004], [.165, .05], [.185, .115], [.175, .115], [.15, .055], [.09, .018], [0, .014]].map(p => new THREE.Vector2(...p)), 40); c.add(bowl, china, M4(0, .785, .02));
    b.rod([0, .785, -.16], [0, 1.0, -.16], .012, '#ffffff', 12).rod([0, 1.0, -.16], [0, 1.0, -.03], .012, '#ffffff', 12).rod([0, 1.0, -.03], [0, .965, -.03], .012, '#ffffff', 12).rod([.07, .785, -.16], [.07, .83, -.16], .014, '#ffffff', 12); for (const x of [-.1, .1]) b.rod([x - .03, .58, .195], [x + .03, .58, .195], .007, '#ffffff', 8);
    b.add(new THREE.TorusGeometry(.27, .012, 12, 56), '#ffffff', M4(0, 1.5, -.175)); b.rod([0, 1.86, -.2], [0, 1.86, -.12], .012, '#ffffff', 10);
    const mirror = new THREE.Mesh(new THREE.CircleGeometry(.265, 48), new THREE.MeshStandardMaterial({ color: '#f3dcd4', roughness: .05, metalness: .75, envMapIntensity: 2.4 })); mirror.position.set(0, 1.5, -.178);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(.062, 24, 18), new THREE.MeshBasicMaterial({ color: '#fff3d9' })); globe.position.set(0, 1.86, -.08);
    c.add(new THREE.CylinderGeometry(.03, .026, .085, 16), '#e9c9a0', M4(-.19, .827, -.1)); b.rod([-.19, .84, -.1], [-.205, .95, -.09], .004, '#ffffff', 6);
    g.add(t.mesh(), c.mesh(), b.mesh(), mirror, globe); fits.basin = g; }
  { const g = new THREE.Group(), c = new Pile(chinaMat()), b = new Pile(brass);   // toilet: wall on the left (-x), bowl towards the room
    const oval = (rx, rz, h, y, x, tint = china, taper = .8) => { const o = new THREE.CylinderGeometry(1, taper, h, 40); o.scale(rx, 1, rz); c.add(o, tint, M4(x, y, 0)); };
    oval(.24, .165, .34, .2, .06, china, .62); oval(.255, .18, .03, .385, .065); c.add(new THREE.RoundedBoxGeometry(.2, .37, .3, 3, .03), china, M4(-.13, .19, 0));
    { const seat = new THREE.CylinderGeometry(1, 1, .022, 44); seat.scale(.245, 1, .175); c.add(seat, '#8e2f3c', M4(.07, .412, 0)); const lid = new THREE.CylinderGeometry(1, 1.02, .018, 44); lid.scale(.24, 1, .172); c.add(lid, '#9c3846', M4(.068, .434, 0)); }
    c.add(new THREE.RoundedBoxGeometry(.17, .4, .36, 4, .03), china, M4(-.235, .6, 0)).add(new THREE.RoundedBoxGeometry(.19, .035, .38, 3, .012), china, M4(-.235, .815, 0)); b.add(new THREE.CylinderGeometry(.028, .028, .014, 24), '#ffffff', M4(-.235, .838, 0));
    g.add(c.mesh(), b.mesh()); fits.toilet = g; }
  for (const k of FITS) { fits[k].traverse(o => { o.userData.fit = k; if (o.material?.transparent) o.castShadow = false; }); scene.add(fits[k]); }
  // small things that make it a room: a towel, a mat rolled by the wall, a plant
  const towel = new THREE.Group();
  { const b = new Pile(brass), t = new Pile(paint({ roughness: 1 })); b.rod([-W / 2 + .06, 1.18, .05], [-W / 2 + .52, 1.18, .05], .009, '#ffffff', 10); t.add(new THREE.RoundedBoxGeometry(.3, .62, .035, 4, .015), '#35584e', M4(-W / 2 + .29, .9, .06)).add(new THREE.BoxGeometry(.302, .05, .037), '#f3ddd1', M4(-W / 2 + .29, .68, .06)); towel.add(b.mesh(), t.mesh()); scene.add(towel); }

  const ghostMat = new THREE.LineDashedMaterial({ color: '#8e2f3c', dashSize: .05, gapSize: .035 }), ghosts = {};
  for (const k of FITS) { const f = footprint(defaultState(), k), p = [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.d], [f.x, f.y + f.d], [f.x, f.y]].map(([x, y]) => new THREE.Vector3(clamp(X(x), -W / 2 + .012, W / 2 - .025), .008, Math.max(.025, y))); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), ghostMat); l.computeLineDistances(); l.visible = false; scene.add(l); ghosts[k] = l; }

  function place(state) {   // state: where each thing is drawn at this moment
    for (const k of FITS) { const f = footprint(state, k); fits[k].position.set(X(f.x + f.w / 2), 0, f.y + f.d / 2); ghosts[k].visible = moved(state, k); }
    { const b = footprint(state, 'basin'); towel.visible = b.x + b.w < W - .56; }   // it makes room for the basin
    pipework(state);
  }
  const spot = (state, k) => { const f = footprint(state, k), x = X(f.x + f.w / 2), z = f.y + f.d / 2; return k === 'shower' ? s.where(x, .02, z + .5) : k === 'basin' ? s.where(x, .62, z + .2) : s.where(x + .02, .0, z + .34); };
  return { s, place, floor, spot, fits };
}
