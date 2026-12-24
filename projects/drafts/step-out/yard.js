// YARD: the back of an invented house on a slope, and a deck that is as long as you pull it.
// x runs along the house, y up from the door sill, z out into the yard. Metres.
function buildYard(canvas) {
  const Y = DECK.yard, half = Y.width / 2;
  const s = stage(canvas, { fov: 30, sun: [7.5, 8, 9], sunColor: '#ffe2b4', sunPower: 3.3, sky: '#dfeae6', ground: '#6b6a4c', fill: 1.05, env: .22, area: 11, shadow: 2048, exposure: 1.02 });
  if (!s) return null;
  const { scene } = s, r = dice(11), ground = z => -Y.initialDrop - Y.fallPerMetre * Math.max(z, 0);
  { const sky = document.createElement('canvas'); sky.width = 64; sky.height = 256; const g = sky.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, '#b9c9c6'); f.addColorStop(.5, '#d9ddcd'); f.addColorStop(1, '#d3dbd0'); g.fillStyle = f; g.fillRect(0, 0, 64, 256); const t = new THREE.CanvasTexture(sky); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  scene.fog = new THREE.Fog('#d3dbd0', 15, 46);
  const wood = drawn(1024, 512, [2.4, .5], grain(3, 6)), rough = drawn(1024, 512, [3, .8], grain(9, 9));

  // ground: a mown slope with leaf litter, and blades where the light catches them
  const turf = drawn(1024, 1024, [7, 7], (g, w, h) => {
    const q = dice(4);
    g.fillStyle = '#6f7d45'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = q() * w, y = q() * h, R = 30 + q() * 90, c = ['122,136,70', '92,108,58', '140,138,84', '104,116,60'][q() * 4 | 0]; for (const a of [0, w, -w]) for (const b of [0, h, -h]) { const e = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, R); e.addColorStop(0, `rgba(${c},.34)`); e.addColorStop(1, `rgba(${c},0)`); g.fillStyle = e; g.fillRect(x + a - R, y + b - R, R * 2, R * 2); } }
    for (let i = 0; i < 15000; i++) { const x = q() * w, y = q() * h; g.strokeStyle = ['#8b9a58', '#59683a', '#a3a566', '#74844a'][q() * 4 | 0]; g.globalAlpha = .5; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + q() * 8 - 4, y - 4 - q() * 9); g.stroke(); }
    for (let i = 0; i < 420; i++) { g.globalAlpha = .75; g.fillStyle = ['#a9764a', '#c69a62', '#7d5a3a', '#b58a5c'][q() * 4 | 0]; g.save(); g.translate(q() * w, q() * h); g.rotate(q() * 6); g.beginPath(); g.ellipse(0, 0, 8, 2, 0, 0, 7); g.fill(); g.restore(); }
  });
  const land = new THREE.PlaneGeometry(90, 70, 90, 70); land.rotateX(-Math.PI / 2);
  const lp = land.attributes.position;
  for (let i = 0; i < lp.count; i++) { const x = lp.getX(i), z = lp.getZ(i) - 12; lp.setZ(i, z); const far = clamp((Math.abs(x) - 8) / 10); lp.setY(i, ground(z) + far * .35 * Math.sin(x * .4 + z * .3)); land.attributes.uv.setXY(i, x, z); }
  land.computeVertexNormals();
  const lawn = new THREE.Mesh(land, new THREE.MeshStandardMaterial({ map: turf, roughness: 1, color: '#e6e8d8' })); lawn.receiveShadow = true; scene.add(lawn);
  const blade = new THREE.BufferGeometry();
  { const p = [], n = []; for (let i = 0; i < 6; i++) { const a = r() * 6.28, ox = (r() - .5) * .09, oz = (r() - .5) * .09, w = .007, h = .05 + r() * .06, lean = .035; p.push(ox - Math.cos(a) * w, 0, oz - Math.sin(a) * w, ox + Math.cos(a) * w, 0, oz + Math.sin(a) * w, ox + Math.sin(a) * lean, h, oz + Math.cos(a) * lean); for (let k = 0; k < 3; k++) n.push(0, 1, 0); }
    blade.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); }
  const tufts = new THREE.InstancedMesh(blade, bothSides(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .95 })), 12000), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), K = new THREE.Vector3(), C = new THREE.Color();
  for (let i = 0; i < 12000; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * (3 + r() * 9), x = Math.cos(a) * q, z = Math.abs(Math.sin(a) * q) + .06, k = x > 2.3 && x < 5 && z > .3 && z < 4.6 ? .22 : .5 + r() * .8; tufts.setMatrixAt(i, M.compose(P.set(x, ground(z) - .01, z), Q.setFromEuler(E.set(0, r() * 6.28, 0)), K.set(k, k * (r() < .06 ? 2 : 1), k))); tufts.setColorAt(i, C.set(['#8b9a55', '#7d8d4a', '#9a9f60', '#727f45'][r() * 4 | 0])); }
  tufts.receiveShadow = true; scene.add(tufts);

  // the house: charcoal weatherboard, a wide door that stands open, a zinc roof
  const W = new Pile(paint({ map: rough, roughness: .72 })), left = -4.1, right = 11, doorL = -1.75, doorR = 1.35, doorH = 2.2;
  for (let y = ground(-1) - .2, i = 0; y < 2.75; y += .16, i++) {
    const tone = ['#46534f', '#42504c', '#4a5753'][i % 3], wall = (a, b) => W.box(b - a, .175, .03, (a + b) / 2, y + .08, -.03, tone, [-.11, 0, 0], i);
    if (y > -.1 && y < doorH) { wall(left, doorL); wall(doorR, 3.15); wall(4.75, right); if (y < .75 || y > 2) wall(3.15, 4.75); } else wall(left, right);
  }
  W.box(.12, 3.3, .12, left, 1.1, 0, '#e9e2d2'); W.box(.03, 3.4, 6, left - .02, 1.1, -3, '#3d4945');
  scene.add(W.mesh());
  const T = new Pile(paint({ roughness: .5 })), frame = '#efe8d8';
  T.box(.09, doorH + .1, .16, doorL, doorH / 2, -.02, frame).box(.09, doorH + .1, .16, doorR, doorH / 2, -.02, frame).box(doorR - doorL + .18, .11, .18, (doorL + doorR) / 2, doorH + .02, -.02, frame).box(doorR - doorL + .18, .05, .3, (doorL + doorR) / 2, -.01, .0, '#a49a88');
  T.box(1.78, .08, .14, 3.95, 2.02, 0, frame).box(1.78, .08, .18, 3.95, .78, .02, frame).box(.08, 1.3, .14, 3.15, 1.4, 0, frame).box(.08, 1.3, .14, 4.75, 1.4, 0, frame).box(.05, 1.2, .08, 3.95, 1.4, 0, frame);
  // leaves of the sliding door, pushed to one side
  for (const [x, z] of [[-1.28, -.05], [-1.15, -.12]]) T.box(.06, 2.1, .05, x - .4, 1.07, z, '#d9d1bf').box(.06, 2.1, .05, x + .4, 1.07, z, '#d9d1bf').box(.86, .07, .05, x, 2.09, z, '#d9d1bf').box(.86, .09, .05, x, .06, z, '#d9d1bf');
  T.box(right - left + 1, .16, .05, (left + right) / 2, 2.74, .56, '#eee7d8').box(right - left + 1, .02, .62, (left + right) / 2, 2.69, .27, '#e4ddcd');
  T.rod([left + .16, 2.6, .2], [left + .16, -.4, .06], .04, '#e9e2d2');
  scene.add(T.mesh());
  const zinc = new Pile(paint({ roughness: .38, metalness: .55 }));
  zinc.box(right - left + 1.1, .03, 7, (left + right) / 2, 3.95, -2.75, '#aeb8b6', [.35, 0, 0]);
  for (let x = left - .5; x < right + .5; x += .2) zinc.box(.03, .05, 7, x, 3.97, -2.75, '#b9c3c1', [.35, 0, 0]);
  zinc.rod([left - .5, 2.76, .64], [right + .5, 2.76, .64], .07, '#c3cbc8', 10);
  scene.add(zinc.mesh());
  // the room behind the door: warm, real, a little deep
  const room = new Pile(paint({ map: wood, roughness: .7 }));
  room.box(6.4, .05, 4.2, .4, -.04, -2.2, '#b98a5c').box(6.4, 2.7, .05, .4, 1.3, -4.2, '#f0dcc0').box(.05, 2.7, 4.2, -2.8, 1.3, -2.2, '#ecd8bd').box(6.4, .05, 4.2, .4, 2.62, -2.2, '#f3e6d2').box(.05, 2.7, 4.2, 5.2, 1.3, -2.2, '#ecd8bd');
  room.box(2.3, .9, .6, .4, .45, -3.85, '#5b7568').box(2.4, .05, .66, .4, .93, -3.85, '#e8d9c0').box(1.7, .04, .26, .5, 1.62, -4.05, '#9a6b41');
  for (let i = 0; i < 9; i++) room.box(.05 + r() * .06, .14 + r() * .13, .1, -.2 + i * .17, 1.74, -4.03, ['#c9572f', '#f0e2c4', '#6d8f86', '#e2a93b', '#394c49'][i % 5]);
  room.box(1.7, .4, .8, -1.5, .22, -2.7, '#c98a4b').box(1.7, .5, .2, -1.5, .6, -3.05, '#bd7d40');
  scene.add(room.mesh(false, true));
  const lamp = new THREE.PointLight('#ffcf8c', 13, 9, 1.7); lamp.position.set(.3, 2, -2); scene.add(lamp);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff0cf' })); bulb.position.set(.3, 1.92, -2); scene.add(bulb);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshStandardMaterial({ color: '#cfe0dc', transparent: true, opacity: .2, roughness: .08, metalness: .4 })); glass.position.set(3.95, 1.4, -.01); scene.add(glass);
  // a wall lamp and a pot make the corner lived in
  const small = new Pile(paint({ roughness: .55 }));
  small.box(.1, .24, .1, 1.72, 1.9, .06, '#23302c').box(.3, .03, .2, 1.72, 2.04, .1, '#23302c');
  scene.add(small.mesh());

  // bush in the mist
  const near = gumLeaves(['#73875a', '#8b9b68', '#5e7350', '#a0a873']), far = gumLeaves(['#7e9071', '#8f9f80', '#728568'], 8);
  for (const [x, z, seed, tall, wide, leaf] of [[-7.6, -2.6, 21, 9.5, 2.7, near], [-10.8, -6, 5, 11, 3, near], [-6.2, -8.5, 9, 12, 3, near], [-14.5, -9, 33, 13, 3.4, far], [-9.6, -13, 14, 14, 3.5, far], [-3.4, -13, 41, 14, 3.4, far], [2, -14, 52, 14, 3.4, far], [-19, -14, 63, 16, 4, far], [-13.8, -18, 3, 16, 4, far], [-16.5, -3, 77, 11, 3, near], [-22, -6, 88, 13, 3.4, far]]) { const t = gum(leaf, seed, tall, wide); t.position.set(x, ground(z) - .1, z); t.rotation.y = seed; scene.add(t); }
  const strap = new Pile(bothSides(paint({ roughness: .75, side: THREE.DoubleSide })));   // lomandra clumps along the wall and the slope
  const clump = (x, z, n, size) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, l = size * (.6 + r() * .6), o = .25 + r() * .4, y = ground(z), g = new THREE.PlaneGeometry(.025, l, 1, 4), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getY(k) + l / 2) / l, w = p.getX(k) * (1 - t * .9), out = t * t * l * o * 1.6 + .04; p.setXYZ(k, x + Math.cos(a) * out - Math.sin(a) * w, y + l * (t - t * t * o * .7), z + Math.sin(a) * out + Math.cos(a) * w); } g.computeVertexNormals(); strap.add(g, ['#7e9450', '#617a40', '#94a35e', '#506a39'][r() * 4 | 0]); } };
  for (const [x, z, n, l] of [[-3.5, .45, 46, .7], [-3, .8, 34, .5], [-4.4, .9, 46, .7], [-5.4, 1.8, 40, .6], [3.6, .4, 44, .65], [4.5, .45, 50, .75], [5.6, .5, 40, .7], [-4.6, 4.6, 40, .55], [5.4, 4.4, 46, .6]]) clump(x, z, n, l);
  scene.add(strap.mesh());

  // ---- the deck
  const tones = ['#b8622f', '#a95526', '#c4703a', '#9f4f25', '#bd6a37', '#ae5c30', '#c97b45'], deckMat = paint({ map: wood, roughness: .46 }), under = paint({ map: rough, roughness: .7 });
  const most = Math.ceil(Y.depthMax / Y.boardPitch) + 1, unit = new Pile(deckMat).box(Y.width, Y.boardThickness, 1, 0, 0, 0, '#ffffff').parts[0];
  const boards = Array.from({ length: most }, (_, i) => { const g = unit.clone(), u = g.attributes.uv, c = g.attributes.color, n = new THREE.Color(tones[r() * tones.length | 0]); for (let k = 0; k < u.count; k++) { u.setXY(k, u.getX(k) + i * .73, u.getY(k) * .09 + i * .19); c.setXYZ(k, n.r, n.g, n.b); } const b = new THREE.Mesh(g, deckMat); b.castShadow = b.receiveShadow = true; scene.add(b); return b; });
  let body = null, shown = -1;
  // the tape that lies on the boards
  const TX = -1.35, strip = drawn(128, 1024, [1, 1], (g, w, h) => {
    g.fillStyle = '#ffc81f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2a25';
    for (let i = 0; i < 100; i++) { const y = i * h / 100, l = i % 10 === 0 ? 1 : i % 5 === 0 ? .42 : .24; g.fillRect(0, y - 1.5, w * l, i % 10 ? 3 : 5); }
    g.font = '700 74px "Hind Madurai", sans-serif'; g.textAlign = 'center';
    for (let i = 1; i < 10; i++) { g.save(); g.translate(w * .66, i * h / 10 - 30); g.fillText(String(i * 10), 0, 14); g.restore(); }
  });
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(.13, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: strip, roughness: .4 })); tape.receiveShadow = true; scene.add(tape);
  strip.repeat.set(1, 1);

  // what stands on it; every set grows in when there is room for it
  const sets = DECK.furniture.map(() => { const g = new THREE.Group(); scene.add(g); return { g, k: spring(0) }; });
  const teak = () => new Pile(paint({ map: wood, roughness: .6 })), put = (i, pile, x, z) => { const m = pile.mesh(); m.position.set(x, 0, z); sets[i].g.add(m); return m; };
  { const b = teak(); for (let i = 0; i < 4; i++) b.box(1.5, .025, .085, 0, .44, -.14 + i * .095, '#d8b27c'); for (const x of [-.62, .62]) b.box(.06, .43, .34, x, .215, 0, '#caa06a'); put(0, b, 2.0, .42); const c = new Pile(paint({ roughness: .95 })); c.add(new THREE.RoundedBoxGeometry(.42, .13, .4, 4, .05), '#e8e0cc', new THREE.Matrix4().makeTranslation(1.6, .52, .42)); sets[0].g.add(c.mesh()); }
  const easy = (x, z, turn) => { const c = teak(), cloth = new Pile(paint({ roughness: .95 })); for (const a of [-.3, .3]) c.rod([a, 0, .32], [a, .56, .26], .022, '#cf9d63').rod([a, 0, -.34], [a, .86, -.42], .022, '#cf9d63').box(.06, .03, .7, a, .57, -.06, '#d8aa70'); cloth.add(new THREE.RoundedBoxGeometry(.54, .12, .58, 4, .05), '#e9dcc0', new THREE.Matrix4().makeRotationX(.12).setPosition(0, .36, 0)); cloth.add(new THREE.RoundedBoxGeometry(.54, .56, .12, 4, .05), '#e9dcc0', new THREE.Matrix4().makeRotationX(-.3).setPosition(0, .64, -.33)); const g = new THREE.Group(); g.add(c.mesh(), cloth.mesh()); g.position.set(x, 0, z); g.rotation.y = turn; return g; };
  sets[1].g.add(easy(-.2, .85, .35), easy(1.45, .85, -.35));
  { const t = new Pile(paint({ roughness: .5 })); t.add(new THREE.CylinderGeometry(.24, .24, .03, 28), '#24352f', new THREE.Matrix4().makeTranslation(0, .44, 0)); t.rod([0, 0, 0], [0, .44, 0], .02, '#24352f'); t.add(new THREE.CylinderGeometry(.04, .035, .09, 16), '#f4ede0', new THREE.Matrix4().makeTranslation(.07, .5, .02)); put(1, t, .62, .9); }
  { const table = teak(); for (let i = 0; i < 8; i++) table.box(1.4, .03, .094, 0, .73, -.35 + i * .1, ['#c48c55', '#cf9860', '#ba8049'][i % 3]); for (const x of [-.6, .6]) for (const z of [-.3, .3]) table.box(.06, .72, .06, x, .36, z, '#b0763f'); table.box(1.2, .07, .03, 0, .67, .3, '#b0763f').box(1.2, .07, .03, 0, .67, -.3, '#b0763f');
    const chair = (x, z, f) => { for (const a of [-.2, .2]) { table.rod([x + a, 0, z - f * .2], [x + a, .82, z - f * .26], .018, '#26332e'); table.rod([x + a, 0, z + f * .2], [x + a, .45, z + f * .18], .018, '#26332e'); } for (let i = 0; i < 4; i++) table.box(.44, .02, .09, x, .455, z - .15 + i * .1, '#d6a56c'); for (let i = 0; i < 3; i++) table.box(.44, .07, .018, x, .6 + i * .1, z - f * (.235 + i * .008), '#d6a56c'); };
    const dress = () => { const d = new Pile(paint({ roughness: .4 })); for (const [x, z] of [[-.35, .2], [.35, .2], [-.35, -.2], [.35, -.2]]) d.add(new THREE.CylinderGeometry(.12, .09, .015, 28), '#f5f1e6', new THREE.Matrix4().makeTranslation(x, .755, z)).add(new THREE.CylinderGeometry(.03, .026, .1, 14), '#8fb3a8', new THREE.Matrix4().makeTranslation(x + .17, .79, z)); d.add(new THREE.LatheGeometry([[0, 0], [.06, 0], [.075, .08], [.04, .17], [.05, .2]].map(p => new THREE.Vector2(...p)), 20), '#e06a35', new THREE.Matrix4().makeTranslation(0, .745, 0)); for (let i = 0; i < 16; i++) { const a = r() * 6.28; d.rod([0, .9, 0], [Math.cos(a) * .14, 1.06 + r() * .12, Math.sin(a) * .14], .004, '#6d8450', 4).add(new THREE.SphereGeometry(.022, 8, 6), ['#f7d774', '#fff2c4'][i % 2], new THREE.Matrix4().makeTranslation(Math.cos(a) * .14, 1.07 + r() * .12, Math.sin(a) * .14)); } return d; };
    chair(-.35, -.62, 1); chair(.35, -.62, 1); chair(-.35, .62, -1); chair(.35, .62, -1);
    const a = table.mesh(), d = dress().mesh(); for (const i of [2, 3]) for (const m of [a, d]) { const c = m.clone(); c.position.set(.45, 0, i === 2 ? 1.16 : 1.5); sets[i].g.add(c); } }
  { const b = new Pile(paint({ roughness: .4, metalness: .3 })); b.box(.95, .5, .5, 0, .55, 0, '#26332e').box(1.35, .04, .54, 0, .84, 0, '#b9c0bc'); b.add(new THREE.CylinderGeometry(.27, .27, .9, 28, 1, false, 0, Math.PI), '#1d2824', new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0, .86, 0)); b.rod([-.3, 1.02, .27], [.3, 1.02, .27], .014, '#d9dedb'); for (const x of [-.42, .42]) b.rod([x, 0, .18], [x, .4, .18], .025, '#26332e').rod([x, 0, -.18], [x, .4, -.18], .025, '#26332e'); for (const x of [-.25, 0, .25]) b.add(new THREE.CylinderGeometry(.03, .03, .03, 14), '#ffc81f', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, .7, .26)); const m = put(3, b, -1.0, .42); m.scale.setScalar(.92); }

  function deck(d) {
    if (d === shown) return;
    shown = d;
    boards.forEach((b, i) => { const a = i * Y.boardPitch, w = Math.min(Y.boardWidth, d - a); b.visible = w > .008; if (b.visible) { b.scale.z = w; b.position.set(0, -Y.boardThickness / 2, a + w / 2); } });
    if (body) { scene.remove(body); body.traverse(o => o.geometry?.dispose()); }
    body = new THREE.Group(); scene.add(body);
    const u = new Pile(under), m = DECK.model(DECK.snap(d)), drop = -ground(d), dark = '#8d4b27', post = '#7d4424';
    u.box(Y.width, .19, .035, 0, -.118, d - .02, '#a65a2f').box(.035, .19, d, -half + .018, -.118, d / 2, '#a65a2f').box(.035, .19, d, half - .018, -.118, d / 2, '#a65a2f');
    for (let x = -half + .45; x < half - .2; x += .45) u.box(.045, .14, d - .06, x, -.09, d / 2, dark);
    for (const z of [d - .22, d > 2.2 ? (d - .22) / 2 : null]) if (z) { u.box(Y.width - .1, .14, .07, 0, -.25, z, dark); for (const x of [-half + .14, -half / 3, half / 3, half - .14]) { const g0 = ground(z); u.box(.1, -.18 - g0 + .1, .1, x, (g0 - .28) / 2, z, post); } }
    // steps, off the end, down to a stone on the grass
    const rise = drop / m.steps, zs = d - .72, wide = 1.15;
    for (let i = 1; i < m.steps; i++) for (const o of [-.075, .075]) u.box(.142, .035, wide, half + .28 * (i - .5) + o, -rise * i - .017, zs, tones[(i * 2 + (o > 0)) % 7]);
    const run = .28 * (m.steps - 1), len = Math.hypot(run + .1, drop), tilt = -Math.atan2(drop - rise, run || .28);
    for (const z of [zs - wide / 2 + .03, zs + wide / 2 - .03]) u.box(len * .96, .17, .04, half + run / 2, -drop / 2 - .1, z, dark, [0, 0, tilt]);
    // the sketch shows a rail once the far edge is high
    if (m.rail) { const H = 1, R = '#9c5129', rod = '#2b3833', side = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i <= n; i++) u.box(.075, H + .1, .075, mix(ax, bx, i / n), H / 2 - .05, mix(az, bz, i / n), R); if (ax === bx) u.box(.1, .035, L + .09, ax, H + .01, (az + bz) / 2, '#b8622f'); else u.box(L + .09, .035, .1, (ax + bx) / 2, H + .01, az, '#b8622f'); for (let k = 1; k < L / .12 - .5; k++) { const t = k * .12 / L; u.rod([mix(ax, bx, t), .06, mix(az, bz, t)], [mix(ax, bx, t), H, mix(az, bz, t)], .007, rod, 5); } }; side(-half + .05, d - .05, half - .05, d - .05); side(half - .05, .1, half - .05, zs - wide / 2 - .04); side(-half + .05, .1, -half + .05, d - .05); }
    body.add(u.mesh());
    const stone = new THREE.Mesh(new THREE.RoundedBoxGeometry(.62, .09, 1.3, 3, .03), new THREE.MeshStandardMaterial({ color: '#c9b48e', roughness: .9 })); stone.position.set(half + .28 * (m.steps - 1) + .3, -drop + .035, zs); stone.receiveShadow = stone.castShadow = true; body.add(stone);
    tape.scale.z = d; tape.position.set(TX, .006, d / 2);
    { const uv = tape.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, i % 2 ? 1 : 0, i < 2 ? 0 : -d); uv.needsUpdate = true; }
  }
  // the builder's own sign on the lawn
  const board = drawn(1024, 512, [1, 1], (g, w, h) => { grain(15, 3)(g, w, h); g.fillStyle = '#e9cf9e90'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2a25'; g.textAlign = 'center'; g.font = '700 168px "Zilla Slab", Rockwell, Georgia, serif'; g.fillText('Reednotch', w / 2, 232); g.fillText('Decks', w / 2, 400); }); board.repeat.set(1, 1);
  const sign = new THREE.Group(), stake = new Pile(under); stake.box(.06, 1.05, .05, -.38, .3, -.03, '#8d4b27').box(.06, 1.05, .05, .38, .3, -.03, '#8d4b27').box(1.12, .57, .035, 0, .62, 0, '#c9954f');
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.08, .53), new THREE.MeshStandardMaterial({ map: board, roughness: .7 })); face.position.set(0, .62, .02); sign.add(stake.mesh(), face); scene.add(sign);
  const plant = (x, z) => { sign.position.set(x, ground(z), z); sign.rotation.y = .5; sign.visible = z > 0; };
  const spots = d => ({ grip: s.where(TX, .02, d + .02), steps: s.where(half + .14 * DECK.model(DECK.snap(d)).steps, ground(d) * .5, d - .15), drop: s.where(.45, ground(d) * .55 - .12, d + .02) });
  return { s, deck, sets, spots, plant };
}
