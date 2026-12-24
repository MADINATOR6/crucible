// CEILING: you stand in an invented room and look up. The plaster opens inside the stain, and above it lies the roof.
function buildCeiling(canvas) {
  const { room, roof } = LEAK, s = stage(canvas, { fov: 58, sun: [-6, .6, 4], sunColor: '#cfe2ee', sunPower: 1.35, sky: '#dfe9ee', ground: '#fbf6ec', fill: 1.75, env: .3, area: 6, exposure: 1 });
  if (!s) return null;
  const { scene, camera, light } = s, r = dice(17), Y = room.ceiling, L = room.left, W = room.right, B = room.back, near = 7, tilt = roof.pitch * Math.PI / 180;
  light.castShadow = false;
  scene.background = new THREE.Color('#aebfc9');
  const M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

  // plaster with a stain and an opening, both worked out in the shader, so they stay sharp wherever they are
  const spot = { value: new THREE.Vector3(0, 0, .6) };
  const plaster = new THREE.MeshStandardMaterial({ color: '#e9ebe8', roughness: .97, side: THREE.DoubleSide });
  plaster.onBeforeCompile = sh => {
    sh.uniforms.spot = spot;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 at;').replace('#include <begin_vertex>', '#include <begin_vertex>\n at = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 at; uniform vec3 spot;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y); }
      float cloud(vec2 p){ return soft(p)*.55 + soft(p*2.3+7.)*.28 + soft(p*5.1+3.)*.17; }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q = at.xz - spot.xy; float turn = atan(q.y, q.x), d = length(q);
      float edge = spot.z * (1. + (soft(vec2(cos(turn), sin(turn)) * 3.4 + 9.) - .5) * .13 + (soft(vec2(cos(turn), sin(turn)) * 13.) - .5) * .05);
      if (d < edge) discard;
      float rough = cloud(at.xz * 2.1 + 4.), wide = .93 + (cloud(vec2(cos(turn), sin(turn)) * 1.5 + 2.) - .5) * .4;
      float in1 = smoothstep(wide, wide - .1, d), ring1 = smoothstep(.035, 0., abs(d - wide + .035)), wide2 = wide * .83 + (soft(q * 5.) - .5) * .06, ring2 = smoothstep(.028, 0., abs(d - wide2));
      vec3 base = diffuseColor.rgb * (.975 + .05 * cloud(at.xz * 9.));
      base = mix(base, vec3(.60, .43, .21), in1 * (.34 + rough * .3));
      base = mix(base, vec3(.33, .18, .06), ring1 * .8 + ring2 * .42);
      base = mix(base, vec3(.25, .13, .04), smoothstep(edge + .12, edge, d) * .5 * smoothstep(.1, .5, spot.z));
      base = mix(base, vec3(.97, .96, .93), smoothstep(edge + .022, edge + .012, d));
      float wall = min(min(at.x - ${L.toFixed(1)}, ${W.toFixed(1)} - at.x), at.z - (${B.toFixed(1)}));
      base *= .74 + .26 * smoothstep(0., 1.1, wall);
      diffuseColor.rgb = base;`);
  };
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W - L, near - B, 1, 1).rotateX(Math.PI / 2), plaster); top.position.set((L + W) / 2, Y, (B + near) / 2); scene.add(top);

  // walls: storm blue paint, a white cornice, a window with rain, a door
  const paintMat = new THREE.MeshStandardMaterial({ color: '#5b7f8d', roughness: .95 });
  const wall = (w, h, x, y, z, turn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paintMat); m.position.set(x, y, z); m.rotation.y = turn; scene.add(m); };
  wall(W - L, 4, 0, Y - 2, B, 0); wall(near - B, 4, W, Y - 2, (B + near) / 2, -Math.PI / 2);
  const zs = [[B, -1.75], [.15, near]]; for (const [a, b] of zs) wall(b - a, 4, L, Y - 2, (a + b) / 2, Math.PI / 2); wall(1.9, .32, L, Y - .16, -.8, Math.PI / 2); wall(1.9, 1.6, L, -.1, -.8, Math.PI / 2);
  const P = new Pile(paint({ roughness: .55 })), white = '#f4f3ee';
  const cornice = (x0, z0, x1, z1, nx, nz) => { for (const [o, h, w] of [[.012, .11, .024], [.035, .075, .05], [.06, .035, .075]]) { const len = Math.hypot(x1 - x0, z1 - z0); P.box(nx ? w : len, h, nx ? len : w, (x0 + x1) / 2 + nx * o, Y - h / 2 - .002, (z0 + z1) / 2 + nz * o, white); } };
  cornice(L, B, W, B, 0, 1); cornice(L, B, L, near, 1, 0); cornice(W, B, W, near, -1, 0);
  for (const z of [-1.77, .17, -.8]) P.box(.11, 1.65, z === -.8 ? .05 : .09, L + .02, 1.46, z, white); for (const y of [2.27, .66]) P.box(.13, .09, 2.1, L + .02, y, -.8, white); P.box(.06, .05, 1.9, L + .02, 1.5, -.8, white);
  P.box(1.02, .1, .09, 1.35, 2.1, B + .03, white).box(.1, 2.2, .09, .84, 1.05, B + .03, white).box(.1, 2.2, .09, 1.86, 1.05, B + .03, white).box(.94, 2.06, .05, 1.35, 1.03, B + .02, '#e6e4dc'); for (const y of [1.55, .6]) P.box(.66, .72, .02, 1.35, y, B + .05, '#d8d6cd');
  // a tall bookshelf and a framed picture, so that the room is lived in
  P.box(1.25, .05, .34, -1.45, 1.98, B + .18, '#a5713f').box(1.25, .04, .34, -1.45, 1.58, B + .18, '#a5713f').box(1.25, .04, .34, -1.45, 1.18, B + .18, '#a5713f').box(.05, 2, .34, -2.07, 1, B + .18, '#a5713f').box(.05, 2, .34, -.83, 1, B + .18, '#a5713f').box(1.25, 2, .02, -1.45, 1, B + .02, '#7d5230');
  for (const y of [1.6, 1.2]) for (let x = -2.02; x < -.95;) { const w = .025 + r() * .035, h = .2 + r() * .11; if (r() < .88) P.box(w - .004, h, .2, x + w / 2, y + h / 2, B + .2, ['#d96a3b', '#e9e2d0', '#2f4c5a', '#d9b64a', '#7d9a8c', '#8d3b34'][r() * 6 | 0]); x += w; }
  P.add(new THREE.CylinderGeometry(.13, .1, .2, 24), '#d96a3b', M4(-1.15, 2.1, B + .2)); P.box(.8, .6, .03, -.1, 1.72, B + .02, '#22343e').box(.7, .5, .034, -.1, 1.72, B + .024, '#e9e2d0');
  P.rod([L + .1, 2.36, -1.95], [L + .1, 2.36, .36], .014, '#22343e', 12);
  scene.add(P.mesh(false, false));
  const pic = new THREE.Mesh(new THREE.CircleGeometry(.16, 40), new THREE.MeshStandardMaterial({ color: '#d96a3b' })); pic.position.set(-.1, 1.74, B + .045); scene.add(pic);
  const cloth = new THREE.PlaneGeometry(.46, 1.75, 60, 1), cp = cloth.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 62) * .035); cloth.computeVertexNormals();
  for (const z of [-1.82, .22]) { const m = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: '#e8dfca', side: THREE.DoubleSide, roughness: 1 })); m.rotation.y = Math.PI / 2; m.position.set(L + .1, 1.48, z); scene.add(m); }
  const wet = drawn(512, 512, [1, 1], (g, w, h) => { const q = dice(2), f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#93a8b5'); f.addColorStop(.7, '#c4d1d6'); f.addColorStop(1, '#8fa08f'); g.fillStyle = f; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(66,88,80,${.1 + q() * .15})`; g.beginPath(); g.ellipse(q() * w, h * (.85 + q() * .3), 60 + q() * 70, 40 + q() * 70, 0, 0, 7); g.fill(); } for (let i = 0; i < 260; i++) { const x = q() * w, y = q() * h; g.strokeStyle = `rgba(255,255,255,${.15 + q() * .4})`; g.lineWidth = .8 + q() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 18 + q() * 46); g.stroke(); } });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.6), new THREE.MeshBasicMaterial({ map: wet })); wet.repeat.set(1, 1); pane.rotation.y = Math.PI / 2; pane.position.set(L - .03, 1.46, -.8); scene.add(pane);
  // the lamp hangs to the side, clear of the mark
  const lampAt = [1.32, 2.0, .2], H = new Pile(paint({ roughness: .5 })); H.rod([lampAt[0], Y, lampAt[2]], [lampAt[0], lampAt[1] + .16, lampAt[2]], .006, '#22343e', 6); H.add(new THREE.CylinderGeometry(.06, .06, .025, 24), white, M4(lampAt[0], Y - .012, lampAt[2])); const lampAll = new THREE.Group(); lampAll.add(H.mesh(false, false)); scene.add(lampAll);
  const shade = new THREE.Mesh(new THREE.SphereGeometry(.2, 36, 18, 0, 6.29, 0, 1.6), new THREE.MeshStandardMaterial({ color: '#d9f240', roughness: .4, side: THREE.DoubleSide, emissive: '#b8cc20', emissiveIntensity: .22 })); shade.position.set(...lampAt); lampAll.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.07, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff1cf' })); bulb.position.set(lampAt[0], lampAt[1] + .02, lampAt[2]); lampAll.add(bulb);
  const warm = new THREE.PointLight('#ffd9a0', 1.9, 7, 1.7); warm.position.set(lampAt[0], lampAt[1] - .1, lampAt[2]); scene.add(warm);

  // ---- above the plaster: ties, rafters, battens and corrugated steel, all rising from the outside wall
  const pine = drawn(1024, 512, [2, .4], grain(4, 5)), T = new Pile(paint({ map: pine, roughness: .8 })), rise = x => DRIP.roofAt(x), span = (W - L) / Math.cos(tilt), mid = (L + W) / 2;
  for (let z = B - 3.4, i = 0; z < 2.6; z += .55, i++) { if (z > B - .2) T.box(W - L, .1, .042, mid, Y + .062, z, ['#e2b77c', '#d6a868', '#e8c08a'][i % 3], null, i); T.box(span + .7, .15, .045, mid - .2, rise(mid - .2) + .05, z + .046, ['#dcae72', '#e6bd86'][i % 2], [0, 0, tilt], i + 5); if (i % 2) T.box(.075, rise(.9) - Y - .05, .04, .9, (rise(.9) + Y) / 2 + .03, z - .02, '#cfa063', null, i); }
  for (let k = 0; k < 8; k++) { const x = L - .1 + k * .7; T.box(.075, .04, 9, x, rise(x) + .165, -1.5, '#c9995c', [0, 0, tilt], k); }
  T.box(.1, .1, 9, L + .02, Y + .13, -1.5, '#cfa063').box(.045, .24, 9, W - .02, rise(W) - .02, -1.5, '#d6a868');
  scene.add(T.mesh(false, false));
  const steel = new THREE.PlaneGeometry(9.6, span + 1.2, 780, 1), sp = steel.attributes.position; steel.rotateX(Math.PI / 2); steel.rotateY(Math.PI / 2);
  for (let i = 0; i < sp.count; i++) sp.setY(i, Math.sin(sp.getZ(i) * 2 * Math.PI / .076) * .012); steel.computeVertexNormals();
  const zinc = new THREE.MeshStandardMaterial({ color: '#a9c0cb', roughness: .38, metalness: .5, side: THREE.DoubleSide });
  const sheet = new THREE.Mesh(steel, zinc); sheet.rotation.z = tilt; sheet.position.set(mid - .25, rise(mid - .25) + .2, -1.5); scene.add(sheet);
  // a vent pipe with its boot in the middle, the gutter outside the wall, the ridge at the top
  const V = new Pile(paint({ roughness: .35 })), px = 1.02, pz = -1.35; V.rod([px, Y - 0 + .02, pz], [px, 5, pz], .052, '#f3f5f4', 28); V.add(new THREE.CylinderGeometry(.075, .15, .1, 32), '#2b3a42', new THREE.Matrix4().makeRotationZ(tilt).setPosition(px, rise(px) + .15, pz)); V.add(new THREE.CylinderGeometry(.062, .062, .05, 28), '#d5dbda', M4(px, Y + .3, pz));
  V.box(.14, .012, 6, L - .2, rise(L) - .02, 0, '#e8edec').box(.012, .1, 6, L - .27, rise(L) + .03, 0, '#e8edec').box(.02, .18, 6, L - .12, rise(L) - .02, 0, white);
  scene.add(V.mesh(false, false));
  const gap = new THREE.MeshBasicMaterial({ color: '#eaf6fb' }), slit = (w, h, x, y, z, tz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 9), gap); m.position.set(x, y, z); m.rotation.z = tz; scene.add(m); };
  slit(.012, .05, L - .03, rise(L) + .16, -1.5); slit(.03, .012, W - .06, rise(W) + .19, -1.5, tilt);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.06, .006, 8, 40), gap); halo.rotation.set(Math.PI / 2, 0, 0); halo.position.set(px, rise(px) + .095, pz); halo.rotation.y = tilt; scene.add(halo);
  // a few drops under the steel, spread alike and none beside the pipe: they point to no place
  const drop = new THREE.InstancedMesh(new THREE.SphereGeometry(.009, 10, 8), new THREE.MeshStandardMaterial({ color: '#eefaff', roughness: .02, metalness: .3, emissive: '#7fa6b8', emissiveIntensity: .3 }), 900), m = new THREE.Matrix4();
  for (let i = 0; i < 900; i++) { const x = L + r() * (W - L), z = B - 2 + r() * 5, k = i % 3 || Math.hypot(x - px, z - pz) < .75 ? 0 : .5 + r() * .7; m.makeScale(k, k * 1.4, k).setPosition(x, rise(x) + .183, z); drop.setMatrixAt(i, m); } scene.add(drop);
  const torch = new THREE.PointLight('#f2fbff', 5, 3.2, 1.4); scene.add(torch);

  function at(x, z, open) { spot.value.set(x, z, open); torch.position.set(x - .1, Math.min(Y + .5, rise(x) - .12), z + .42); torch.intensity = 1.2 + 3.2 * open; }
  function frame(up, low) {   // desk, upright phone, phone held sideways
    camera.fov = up ? 70 : low ? 56 : 58; camera.clearViewOffset(); lampAll.visible = !up;
    const x = up ? 0 : low ? -1.15 : -.35; camera.position.set(x, up ? -.2 : .35, up ? 3.3 : 2.15); camera.lookAt(x, up ? 1.75 : 2.52, up ? -1.2 : -1.25); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  return { s, at, frame, handle: (x, z) => s.where(x, Y, z - .6) }   // on the rim of the opening, so that the roof stays in view;
}
