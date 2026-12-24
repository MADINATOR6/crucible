// HOUSE: one invented house whose front always looks at you. The sun goes round it. Metres; the front wall is z = 0.
function buildHouse(canvas) {
  const s = stage(canvas, { fov: 27, area: 15, shadow: 2048, env: .2, fill: 1 });
  if (!s) return null;
  const { scene, light, hemi, renderer, camera } = s, r = dice(31), V = (x, y, z) => new THREE.Vector3(x, y, z);
  light.shadow.radius = 3;

  // the sky follows the sun: two colours, a glow and the disc itself
  const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: V(0, 1, 0) }, disc: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low, glow, sun; uniform float disc;
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 a = fract(sin(vec4(dot(i, vec2(12.9, 78.2)), dot(i + vec2(1, 0), vec2(12.9, 78.2)), dot(i + vec2(0, 1), vec2(12.9, 78.2)), dot(i + 1., vec2(12.9, 78.2)))) * 43758.5); return mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y); }
      void main(){ vec3 v = normalize(d); float h = clamp(v.y * 2.3, 0., 1.), c = max(dot(v, sun), 0.);
        vec3 k = mix(low, top, pow(h, .62)); k = mix(k, glow, pow(c, 3.) * .6 + pow(c, 40.) * .35);
        vec2 p = v.xz / (v.y + .13); float cl = n(p * vec2(.9, 2.6)) * .5 + n(p * vec2(2., 6.)) * .3 + n(p * vec2(5., 13.)) * .2;
        k = mix(k, mix(low, glow, .55) * 1.06, smoothstep(.5, .85, cl) * .6 * smoothstep(.02, .2, v.y));
        k += disc * smoothstep(.9993, .9997, c) * vec3(1., .95, .8);
        gl_FragColor = vec4(k, 1.);
        #include <colorspace_fragment>
      }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), sky); dome.frustumCulled = false; scene.add(dome);
  scene.fog = new THREE.Fog('#ffffff', 45, 150);

  // ground, hills, garden
  const grass = drawn(1024, 1024, [6, 6], (g, w, h) => {
    const q = dice(8);
    g.fillStyle = '#7c8f4c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const x = q() * w, y = q() * h; g.strokeStyle = ['#92a55b', '#687c3e', '#a3b16a', '#5c7038'][q() * 4 | 0]; g.globalAlpha = .55; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + q() * 6 - 3, y - 3 - q() * 7); g.stroke(); }
  });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
  { const u = lawn.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 320, u.getY(i) * 320); }
  lawn.receiveShadow = true; scene.add(lawn);
  for (const [z, high, tone, k] of [[-120, 13, '#8c9a86', 3], [-85, 8, '#74855f', 9]]) {
    const n = 90, g = new THREE.PlaneGeometry(300, 1, n, 1), p = g.attributes.position;
    for (let i = 0; i <= n; i++) { const x = p.getX(i), y = high * (.45 + .3 * Math.sin(x * .021 + k) + .17 * Math.sin(x * .053 + k * 2) + .06 * Math.sin(x * .19)); p.setY(i, y); p.setY(i + n + 1, -2); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: tone })); m.position.z = z; scene.add(m);
  }
  const leaf = gumLeaves(['#6f8748', '#87995a', '#5a7340', '#9aa765'], 12);
  for (const [x, z, seed, tall, wide] of [[-13, -8, 4, 5.8, 2.1], [11.6, -9.5, 17, 6.2, 2.2], [-18, -13, 23, 6, 2.3], [17.5, -14, 8, 7.2, 2.6], [-21, -8, 35, 6.4, 2.3], [23, -10, 41, 6.6, 2.3]]) { const t = gum(leaf, seed, tall, wide); t.position.set(x, 0, z); t.rotation.y = seed; scene.add(t); }
  const bushTex = drawn(256, 256, [1, 1], (g, w, h) => { const q = dice(3); for (let i = 0; i < 420; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * 104; g.fillStyle = ['#5d7440', '#748b4d', '#4b6136', '#8c9f5f'][q() * 4 | 0]; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 12, 5.5, q() * 3, 0, 7); g.fill(); } });
  const bushMat = bothSides(new THREE.MeshStandardMaterial({ map: bushTex, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .9, vertexColors: true }));
  const bush = new Pile(bushMat), ball = (x, z, R, y = R * .8, tint = '#ffffff') => { for (let i = 0; i < 34; i++) { const d = V(r() - .5, (r() - .5) * .9 + .1, r() - .5).normalize(), g = new THREE.PlaneGeometry(R * 1.05, R * 1.05); const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)).setPosition(x + d.x * R * .62, y + d.y * R * .62, z + d.z * R * .62); g.applyMatrix4(m); const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, d.x, d.y + .3, d.z); bush.add(g, new THREE.Color(tint).multiplyScalar(.8 + r() * .3)); } };
  for (let i = 0; i < 6; i++) ball(-4.9 + i * .82, .95, .5 + r() * .08);
  for (let i = 0; i < 4; i++) ball(3.3 + i * .9, .85, .46 + r() * .1, undefined, '#e3efd0');
  for (let i = 0; i < 9; i++) { ball(-7 - i * .95, -1.4 - i * .1, .95 + r() * .15); ball(8 + i * .95, -1.6 - i * .1, .95 + r() * .15); }
  ball(-6.1, 2.6, .55); ball(6.9, 2.5, .6, undefined, '#f0e6c0');
  scene.add(bush.mesh());

  // ---- the house
  const brick = drawn(512, 512, [2, 2], (g, w, h) => { const q = dice(2); g.fillStyle = '#d8d0c4'; g.fillRect(0, 0, w, h); const bh = h / 24, bw = w / 8.5; for (let y = 0; y < 24; y++) for (let x = -1; x < 9; x++) { const t = 226 + q() * 24; g.fillStyle = `rgb(${t},${t - 5},${t - 13})`; g.fillRect(x * w / 8 + (y % 2 ? w / 16 : 0) + 1.5, y * bh + 1.5, w / 8 - 3, bh - 3); } });
  const cedar = drawn(1024, 512, [2.4, .5], grain(7, 4));
  const W = new Pile(paint({ map: brick, roughness: .9 })), T = new Pile(paint({ map: cedar, roughness: .65 })), P = new Pile(paint({ roughness: .6 })), Z = new Pile(paint({ roughness: .42, metalness: .35 }));
  const gable = (x0, x1, z0, z1, wall, ridge, pile, tint) => {   // a wall block with a gable on both ends; uv in metres
    const xm = (x0 + x1) / 2, shape = new THREE.Shape([[x0, 0], [x1, 0], [x1, wall], [xm, ridge], [x0, wall]].map(p => new THREE.Vector2(...p)));
    return { shape, holes(list) { for (const [a, b, c, d] of list) shape.holes.push(new THREE.Path([[a, c], [a, d], [b, d], [b, c]].map(p => new THREE.Vector2(...p)))); return this; },
      build() { pile.add(new THREE.ExtrudeGeometry(shape, { depth: .25, bevelEnabled: false }), tint, new THREE.Matrix4().makeTranslation(0, 0, z1 - .25)); pile.box(.25, wall, z1 - z0, x0 + .125, wall / 2, (z0 + z1) / 2 - .13, tint).box(.25, wall, z1 - z0, x1 - .125, wall / 2, (z0 + z1) / 2 - .13, tint).box(x1 - x0, wall, .2, xm, wall / 2, z0, tint); } };
  };
  const roof = (x0, x1, z0, z1, wall, ridge, tint) => {
    const xm = (x0 + x1) / 2, half = (x1 - x0) / 2, a = Math.atan2(ridge - wall, half), len = half / Math.cos(a) + .42, o = .4;
    for (const f of [-1, 1]) { const cx = xm + f * Math.cos(a) * len / 2, cy = ridge + .19 - Math.sin(a) * len / 2, L = z1 - z0 + o * 2; Z.box(len, .09, L, cx, cy, (z0 + z1) / 2, tint, [0, 0, -f * a]); for (let z = z0 - o + .02; z <= z1 + o; z += .42) Z.box(len, .05, .025, cx + f * Math.sin(a) * .06, cy + Math.cos(a) * .06, z, tint, [0, 0, -f * a]); P.box(len, .2, .04, cx, cy - .05, z1 + o, '#33302e', [0, 0, -f * a]); }
    Z.box(.24, .07, z1 - z0 + o * 2, xm, ridge + .24, (z0 + z1) / 2, tint);
  };
  gable(-5.4, .1, -9, 0, 2.9, 5.5, W, '#fffaf2').holes([[-4.5, -.8, .35, 3.55]]).build(); roof(-5.4, .1, -9, 0, 2.9, 5.5, '#4a4a4c');
  gable(2.9, 7.1, -8, -.6, 2.7, 4.6, Z, '#5a5754').holes([[3.9, 6.1, .8, 2.3]]).build(); roof(2.9, 7.1, -8, -.6, 2.7, 4.6, '#4a4a4c');
  for (let x = 2.95; x < 7.1; x += .3) if (x < 3.8 || x > 6.2) Z.box(.025, 2.7 + Math.min(x - 2.9, 7.1 - x) * .9, .05, x, (2.7 + Math.min(x - 2.9, 7.1 - x) * .9) / 2, -.58, '#5f5c59'); else Z.box(.025, 2.3 + Math.min(x - 2.9, 7.1 - x) * .9 - .02 - 2.0, .05, x, 2.3 + (.38 + Math.min(x - 2.9, 7.1 - x) * .9 - .06) / 2, -.58, '#5f5c59');
  // the entry between them: cedar, a red door, a flat roof with a warm soffit
  for (let x = .15; x < 2.9; x += .13) if (x < .5 || x > 1.75) T.box(.115, 2.75, .05, x, 1.375, -1.6, ['#b9743f', '#a9642f', '#c4824b', '#b06b37'][r() * 4 | 0]);
  P.box(3, .24, 9.4, 1.5, 2.9, -4.2, '#33302e'); T.box(2.75, .03, 2.1, 1.5, 2.765, -.55, '#c98a54');
  P.box(1.1, 2.3, .07, 1.12, 1.15, -1.6, '#c8351f').box(.06, 2.4, .16, .53, 1.2, -1.56, '#33302e').box(.06, 2.4, .16, 1.71, 1.2, -1.56, '#33302e').box(1.24, .07, .16, 1.12, 2.36, -1.56, '#33302e'); P.rod([.72, .75, -1.52], [.72, 1.65, -1.52], .022, '#e0b45c');
  T.box(1.1, .4, .06, 1.12, 2.58, -1.6, '#b06b37'); P.box(3.1, .16, 2.5, 1.5, .06, -.5, '#cfc6b8').box(2.2, .1, .5, 1.3, .0, .95, '#cfc6b8');
  for (let i = 0; i < 7; i++) P.box(1.5, .07, .62, 1.25 + Math.sin(i * .8) * .08, .0, 1.75 + i * .86, i % 2 ? '#d6cdbf' : '#c9bfb0');
  // window frames
  const F = '#2d2a29', bar = (a, b, c, d) => P.box(Math.abs(b - a) + .06, Math.abs(d - c) + .06, .1, (a + b) / 2, (c + d) / 2, -.1, F);
  bar(-4.5, -4.5, .35, 3.55); bar(-.8, -.8, .35, 3.55); bar(-4.5, -.8, .35, .35); bar(-4.5, -.8, 3.55, 3.55); bar(-3.27, -3.27, .35, 3.55); bar(-2.03, -2.03, .35, 3.55); bar(-4.5, -.8, 2.55, 2.55);
  for (const [a, b, c, d] of [[3.9, 3.9, .8, 2.3], [6.1, 6.1, .8, 2.3], [3.9, 6.1, .8, .8], [3.9, 6.1, 2.3, 2.3], [5, 5, .8, 2.3]]) P.box(Math.abs(b - a) + .06, Math.abs(d - c) + .06, .1, (a + b) / 2, (c + d) / 2, -.7, F);
  P.box(.75, 1.9, .75, -4.2, 5.3, -5.5, '#efe7da').box(.85, .1, .85, -4.2, 6.27, -5.5, '#33302e');
  // a pot with a small tree beside the door, a bench, the letter box
  P.add(new THREE.CylinderGeometry(.3, .22, .55, 24), '#d8b089', new THREE.Matrix4().makeTranslation(2.4, .42, -.55)); P.rod([2.4, .6, -.55], [2.42, 1.35, -.55], .03, '#7b6248');
  // the photographer's camera waits on the lawn
  { const K = '#24211f', cx = -4.3, cz = 4.6; for (const a of [.4, 2.5, 4.6]) P.rod([cx, 1.25, cz], [cx + Math.sin(a) * .5, 0, cz + Math.cos(a) * .5], .022, '#b98a4f'); P.rod([cx, 1.15, cz], [cx, 1.45, cz], .03, K).box(.36, .27, .2, cx, 1.58, cz, K).box(.16, .08, .16, cx, 1.75, cz, K); P.rod([cx, 1.58, cz - .08], [cx, 1.58, cz - .36], .1, '#3a3532', 20).rod([cx, 1.58, cz - .33], [cx, 1.58, cz - .37], .112, '#d9a441', 20); }
  scene.add(W.mesh(), T.mesh(), P.mesh(), Z.mesh());
  { const top = new Pile(bushMat); const keep2 = bush.parts; ball(2.42, -.55, .42, 1.6, '#f2f7dc'); top.parts = bush.parts; bush.parts = []; scene.add(top.mesh()); }
  // what is behind the glass: rooms that light up when the day goes
  const inside = new THREE.MeshStandardMaterial({ map: drawn(1024, 512, [1, 1], (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#f6dcae'); l.addColorStop(1, '#a87443'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7d4f2b'; g.fillRect(0, h * .84, w, h); g.fillStyle = '#c0593a'; g.beginPath(); g.roundRect(w * .1, h * .62, w * .36, h * .24, 18); g.fill(); g.fillStyle = '#d97450'; g.fillRect(w * .13, h * .7, w * .3, h * .07);
    g.fillStyle = '#6d4526'; g.fillRect(w * .6, h * .3, w * .3, h * .54); for (let i = 0; i < 26; i++) { g.fillStyle = ['#e9d7b4', '#38524c', '#c96a3f', '#e5b04d'][i % 4]; g.fillRect(w * (.615 + (i % 13) * .021), h * (i < 13 ? .37 : .55), w * .016, h * .1); }
    g.fillStyle = '#fff3cf'; g.beginPath(); g.ellipse(w * .5, h * .3, 44, 28, 0, 0, 7); g.fill(); g.fillRect(w * .498, 0, 4, h * .28);
  }), emissive: '#ffffff', emissiveIntensity: 0, roughness: 1 }); inside.emissiveMap = inside.map; inside.map.repeat.set(1, 1);
  for (const [w, h, x, y, z] of [[4.4, 3.5, -2.65, 1.95, -.8], [2.6, 1.8, 5, 1.55, -1.3]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), inside); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); }
  const glass = new THREE.MeshStandardMaterial({ color: '#8fa7b4', transparent: true, opacity: .26, roughness: .04, metalness: .9 });
  for (const [w, h, x, y, z] of [[3.7, 3.2, -2.65, 1.95, -.12], [2.2, 1.5, 5, 1.55, -.72]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.position.set(x, y, z); scene.add(m); }
  const porch = new THREE.PointLight('#ffc27a', 0, 9, 1.6); porch.position.set(1.4, 2.45, -.2); scene.add(porch);
  const spill = new THREE.PointLight('#ffbf78', 0, 10, 1.5); spill.position.set(-2.6, 1.6, 1.3); scene.add(spill);

  // ---- the sun: bearing of the front, east, north and up of the sun
  const C = c => new THREE.Color(c), steps = [   // elevation, zenith, horizon, glow, sun colour, sun power, ambient, lamps, exposure
    [-14, '#0b1430', '#26304f', '#3a4266', '#ff8a4a', 0, .5, 1, 1.05], [-5, '#22345e', '#c08a8c', '#ff9a62', '#ff8a4a', 0, .72, 1, 1.05], [1, '#6483ad', '#ffc08a', '#ffb060', '#ff8a3c', 1.5, .85, .7, 1.02],
    [8, '#6f9cc8', '#ffe0b0', '#ffd690', '#ffb56b', 3.5, .95, .12, 1], [22, '#5f9ad0', '#f4ead2', '#fff0c8', '#ffe0ae', 3.9, 1.05, 0, 1], [55, '#4a8ccb', '#dcebf0', '#ffffff', '#fff6e6', 4, 1.2, 0, .98]].map(q => q.map((v, i) => typeof v === 'string' ? C(v) : v));
  const u = sky.uniforms, sunAt = V(0, 1, 0);
  function shine(sun, bearing) {
    const e = sun.elevation; let i = 0; while (i < steps.length - 2 && e > steps[i + 1][0]) i++;
    const a = steps[i], b = steps[i + 1], t = clamp((e - a[0]) / (b[0] - a[0])), num = k => mix(a[k], b[k], t), col = (k, to) => to.copy(a[k]).lerp(b[k], t);
    const rad = Math.PI / 180, z = sun.east * Math.sin(bearing * rad) + sun.north * Math.cos(bearing * rad), x = sun.east * Math.sin((bearing - 90) * rad) + sun.north * Math.cos((bearing - 90) * rad);
    sunAt.set(x, sun.up, z);
    u.sun.value.copy(sunAt); col(1, u.top.value); col(2, u.low.value); col(3, u.glow.value); u.disc.value = e > -1 ? 1 : 0;
    scene.fog.color.copy(u.low.value).lerp(u.top.value, .15);
    light.position.set(x, Math.max(sun.up, .04), z).multiplyScalar(45); col(4, light.color); light.intensity = num(5); light.castShadow = num(5) > .05;
    col(1, hemi.color).lerp(C('#ffffff'), .45); hemi.groundColor.set('#8c7a5c'); hemi.intensity = num(6) * 1.5; scene.environmentIntensity = .3 * num(6);
    const lamps = num(7); inside.emissiveIntensity = .12 + lamps * .85; porch.intensity = lamps * 16; spill.intensity = lamps * 9;
    renderer.toneMappingExposure = num(8);
  }
  // small photographs of the same house for the contact strip, one at a time, taken into the corner of the big canvas
  function snap(pen, x, y, w, h, sun, bearing) {
    const k = renderer.getPixelRatio(), was = [camera.aspect, camera.position.clone(), camera.quaternion.clone(), camera.view && { ...camera.view }], W = Math.ceil(w / k), H = Math.ceil(h / k);
    shine(sun, bearing);
    camera.clearViewOffset(); camera.aspect = w / h; camera.position.set(5.5, 2.6, 22); camera.lookAt(.6, 2.7, 0); camera.updateProjectionMatrix();
    renderer.setScissorTest(true); renderer.setScissor(0, 0, W, H); renderer.setViewport(0, 0, W, H); renderer.render(scene, camera);
    pen.drawImage(canvas, 0, canvas.height - Math.round(H * k), Math.round(W * k), Math.round(H * k), x, y, w, h);
    const size = renderer.getSize(new THREE.Vector2()); renderer.setScissorTest(false); renderer.setViewport(0, 0, size.x, size.y);
    camera.aspect = was[0]; camera.position.copy(was[1]); camera.quaternion.copy(was[2]); if (was[3]) camera.setViewOffset(was[3].fullWidth, was[3].fullHeight, was[3].offsetX, was[3].offsetY, was[3].width, was[3].height); else camera.updateProjectionMatrix();
  }
  return { s, shine, snap };
}
