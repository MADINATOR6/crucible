// RACK: seven loading pins on a gym floor, one for every day. A free hour is a plate. Metres.
function buildRack(canvas) {
  const s = stage(canvas, { fov: 26, sun: [-5, 6.5, 7], sunColor: '#fff0da', sunPower: 3.1, sky: '#ffffff', ground: '#6f665a', fill: 1.05, env: .35, area: 6.5, shadow: 2048, exposure: 1 });
  if (!s) return null;
  const { scene } = s, r = dice(5), GAP = .8, Zp = 1.35, M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  s.light.shadow.radius = 6; s.light.shadow.normalBias = .02;
  scene.background = new THREE.Color('#e7e0d0');
  // painted concrete blocks, chalk white above, a red band, charcoal below
  const wall = drawn(2048, 1024, [3.2, 1.6], (g, w, h) => {
    const q = dice(3); g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = q() < .5 ? 'rgba(150,138,118,.10)' : 'rgba(255,255,255,.3)'; g.fillRect(q() * w, q() * h, 1 + q() * 4, 1 + q() * 3); }
    const bh = h / 8, bw = w / 8;
    for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const X = x * bw + (y % 2 ? bw / 2 : 0), Y = y * bh; g.fillStyle = `rgba(${q() < .5 ? '120,108,88' : '255,255,250'},${q() * .07})`; g.fillRect(X, Y, bw, bh); g.strokeStyle = 'rgba(120,106,84,.42)'; g.lineWidth = 5; g.strokeRect(X, Y, bw, bh); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 4, Y + 6); g.lineTo(X + bw - 4, Y + 6); g.stroke(); }
  });
  const W = new THREE.PlaneGeometry(26, 16), wu = W.attributes.uv; for (let i = 0; i < wu.count; i++) wu.setXY(i, wu.getX(i) * 26, wu.getY(i) * 16);
  const back = new THREE.Mesh(W, new THREE.MeshStandardMaterial({ map: wall, roughness: .85 })); back.position.set(0, 8, 0); back.receiveShadow = true; scene.add(back);
  const band = (y, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(26, h), new THREE.MeshStandardMaterial({ color: c, roughness: .7, transparent: true, opacity: .93 })); m.position.set(0, y + h / 2, .004); m.receiveShadow = true; scene.add(m); };
  band(0, 1.02, '#2a2d31'); band(1.08, .1, '#c42520');
  // rubber floor with coloured crumbs
  const rubber = drawn(1024, 1024, [2, 2], (g, w, h) => { const q = dice(8); g.fillStyle = '#2b2d30'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.fillStyle = ['#3c3f43', '#212326', '#4a4d52', '#8c9298', '#c9ccd0', '#b9463f', '#4c78b8'][Math.min(6, q() * q() * 9 | 0)]; g.globalAlpha = .75; g.beginPath(); g.ellipse(q() * w, q() * h, 1.5 + q() * 3.5, 1 + q() * 2.5, q() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#17181a'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); });
  const fl = new THREE.PlaneGeometry(26, 14).rotateX(-Math.PI / 2), fu = fl.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * 26, fu.getY(i) * 14);
  const floor = new THREE.Mesh(fl, new THREE.MeshStandardMaterial({ map: rubber, roughness: .8 })); floor.position.z = 7; floor.receiveShadow = true; scene.add(floor);
  // things that live along the wall: kettlebells, a rope, a bench
  const I = new Pile(paint({ roughness: .5 })), bell = (x, z, k, c) => { I.add(new THREE.SphereGeometry(.13 * k, 28, 20), c, M4(x, .125 * k, z)); I.add(new THREE.TorusGeometry(.075 * k, .02 * k, 12, 30), '#1b1d20', new THREE.Matrix4().makeScale(1, 1.15, 1).setPosition(x, .27 * k, z)); I.add(new THREE.CylinderGeometry(.075 * k, .085 * k, .02, 24), '#1b1d20', M4(x, .012, z)); };
  bell(-3.75, .45, 1.15, '#2b6fd6'); bell(-4.2, .5, 1.35, '#d8302b'); bell(-4.7, .5, 1.5, '#f6c21c'); bell(3.7, .42, 1.1, '#2f9e5b'); bell(4.1, .45, 1.25, '#f08a24');
  for (let i = 0; i < 5; i++) I.add(new THREE.TorusGeometry(.31 - (i % 2) * .02, .032, 12, 60), i % 2 ? '#c8b48c' : '#b9a479', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(4.95, .035 + i * .055, .8));
  scene.add(I.mesh());
  // the pins
  const X = d => (d - 3) * GAP, steel = new Pile(new THREE.MeshStandardMaterial({ color: '#d4d8dc', roughness: .22, metalness: .9, vertexColors: true })), iron = new Pile(paint({ roughness: .55 }));
  for (let d = 0; d < 7; d++) { iron.add(new THREE.CylinderGeometry(.26, .285, .05, 48), '#111315', M4(X(d), .025, Zp)); steel.add(new THREE.CylinderGeometry(.03, .03, 1, 24), '#ffffff', M4(X(d), .5, Zp)).add(new THREE.SphereGeometry(.03, 20, 12), '#ffffff', M4(X(d), 1, Zp)); iron.add(new THREE.CylinderGeometry(.055, .065, .06, 28), '#111315', M4(X(d), .08, Zp)); }
  const pins = steel.mesh(); scene.add(pins, iron.mesh());
  // one plate: rubber with a rounded edge, a groove and a steel hub; thicker on a phone, so that its hour can be read
  const profile = [[.05, -.5], [.3, -.5], [.328, -.44], [.338, -.3], [.338, .3], [.328, .44], [.3, .5], [.285, .5], [.27, .42], [.13, .42], [.115, .5], [.05, .5]].map(p => new THREE.Vector2(...p)), geo = new THREE.LatheGeometry(profile, 64), hub = new THREE.CylinderGeometry(.052, .052, 1.02, 28);
  const mats = {}, matOf = c => mats[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .55 }), hubMat = new THREE.MeshStandardMaterial({ color: '#cfd3d7', roughness: .25, metalness: .85 });
  let thick = .165;
  function plate(day, colour) {
    const g = new THREE.Group(), a = new THREE.Mesh(geo, matOf(colour)), b = new THREE.Mesh(hub, hubMat); a.castShadow = a.receiveShadow = true; g.add(a, b); g.position.set(X(day), 3, Zp); g.rotation.y = r() * 6; scene.add(g); return g;
  }
  const level = n => .055 + (n + .5) * thick;
  const size = t => { thick = t; pins.scale.y = Math.max(1, level(GYM.most) + .06); };
  return { s, plate, level, size, get thick() { return thick; }, drop: g => scene.remove(g), at: (day, y) => s.where(X(day), y, Zp + .33), side: day => [s.where(X(day) - .39, .3, Zp), s.where(X(day) + .39, .3, Zp)] };
}
