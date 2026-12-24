// MODEL: small helpers for building things out of three.js. Every size is in metres.
const dice = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// a picture drawn in code, used as a material; `metres` says how much of the world it covers
function drawn(w, h, metres, draw, colour = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / metres[0], 1 / metres[1]);
  return t;
}
// timber: grain runs along u. Pale, so the tint of each board gives the colour.
const grain = (seed, knots = 5) => (g, w, h) => {
  const r = dice(seed);
  g.fillStyle = '#e9e4dc';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) {
    const y = r() * h, x = r() * w, l = w * (.2 + r() * .8), dark = r();
    g.strokeStyle = dark < .72 ? `rgba(96,62,38,${.05 + r() * .2})` : `rgba(255,248,236,${.1 + r() * .3})`;
    g.lineWidth = .5 + r() * 2.2;
    for (const o of [0, -w]) { g.beginPath(); g.moveTo(x + o, y); g.bezierCurveTo(x + o + l * .3, y + r() * 5 - 2, x + o + l * .6, y + r() * 5 - 2, x + o + l, y); g.stroke(); }
  }
  for (let i = 0; i < knots; i++) {
    const x = r() * w, y = r() * h;
    for (let k = 7; k > 0; k--) { g.strokeStyle = `rgba(84,48,26,${.5 - k * .05})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, k * 3.4, k * 1.3, 0, 0, 7); g.stroke(); }
  }
};
// a pile collects boxes and other shapes of one material and becomes one mesh
class Pile {
  constructor(material) { this.material = material; this.parts = []; }
  add(geometry, tint = '#ffffff', matrix = null) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (matrix) g.applyMatrix4(matrix);
    const n = g.attributes.position.count, c = new THREE.Color(tint), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    this.parts.push(g);
    return this;
  }
  // a box by its middle; the picture runs along its longest side and starts at a place of its own
  box(w, h, d, x, y, z, tint, turn = null, seed = 0) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    const long = w >= h && w >= d ? 0 : d >= h ? 2 : 1, off = (seed * .37 + x * 1.7 + y * 2.3 + z * 3.1) % 7;
    for (let i = 0; i < p.count; i++) {
      const q = [p.getX(i), p.getY(i), p.getZ(i)], face = Math.abs(n.getX(i)) > .5 ? 0 : Math.abs(n.getY(i)) > .5 ? 1 : 2;
      const axes = [0, 1, 2].filter(a => a !== face), u = axes.includes(long) ? long : axes[0], v = axes.find(a => a !== u);
      uv.setXY(i, q[u] + off, q[v] + off * 1.3);
    }
    const m = new THREE.Matrix4();
    if (turn) m.makeRotationFromEuler(new THREE.Euler(...turn));
    m.setPosition(x, y, z);
    return this.add(g, tint, m);
  }
  rod(a, b, r, tint, sides = 8, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), sides);
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    m.setPosition(A.add(B).multiplyScalar(.5));
    return this.add(g, tint, m);
  }
  mesh(cast = true, receive = true) {
    if (!this.parts.length) return new THREE.Group();
    const m = new THREE.Mesh(THREE.mergeGeometries(this.parts), this.material);
    for (const g of this.parts) g.dispose();
    this.parts = [];
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }
}
// leaves and blades are lit from both sides alike: three.js would turn the normal of a back face down and make it black
const bothSides = material => { material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;'); }; return material; };
const paint = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .8, vertexColors: true, ...o });
let barkPicture = null;
const bark = () => barkPicture ||= drawn(256, 512, [1, 1], (g, w, h) => {
  const r = dice(6);
  g.fillStyle = '#ddd2c0'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, a = 8 + r() * 26, b = 40 + r() * 130; g.fillStyle = `rgba(${['156,140,122', '236,228,214', '186,160,132', '128,118,108'][r() * 4 | 0]},${.12 + r() * .25})`; for (const o of [0, h, -h]) { g.beginPath(); g.ellipse(x, y + o, a, b, .06, 0, 7); g.fill(); } }
});
// one gum tree: a pale, bent trunk and heads of long hanging leaves
function gum(leafTexture, seed, tall = 7, spread = 2.2) {
  const r = dice(seed), g = new THREE.Group(), wood = new Pile(paint({ map: bark(), roughness: .9 })), heads = [];
  const limb = (from, to, r0, r1) => {
    const mid = from.clone().lerp(to, .5).add(new THREE.Vector3((r() - .5) * .5, .2, (r() - .5) * .5));
    const curve = new THREE.CatmullRomCurve3([from, mid, to]);
    let p = curve.getPoint(0);
    for (let i = 1; i <= 7; i++) { const q = curve.getPoint(i / 7), k = (i - .5) / 7; wood.rod(p.toArray(), q.toArray(), r0 + (r1 - r0) * (i - 1) / 7, '#efe6d8', 12, r0 + (r1 - r0) * k * 1.1); p = q; }
  };
  const top = new THREE.Vector3((r() - .5) * tall * .16, tall * .55, (r() - .5) * tall * .1);
  limb(new THREE.Vector3(0, -.3, 0), top, tall * .026, tall * .016);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.28 + r(), l = spread * (.45 + r() * .6), end = top.clone().add(new THREE.Vector3(Math.cos(a) * l, tall * (.12 + r() * .3), Math.sin(a) * l));
    limb(top.clone().multiplyScalar(.8 + r() * .2), end, tall * .011, tall * .004);
    heads.push(end);
  }
  g.add(wood.mesh());
  const card = new THREE.PlaneGeometry(1, 1), pos = [], uvs = [], cols = [], nor = [], m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const h of heads) for (let i = 0; i < 26; i++) {
    const dir = new THREE.Vector3(r() - .5, (r() - .5) * .75, r() - .5).normalize().multiplyScalar(spread * .52 * Math.cbrt(r())), s = tall * (.075 + r() * .06);
    m.compose(h.clone().add(dir), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .9, r() * 6.28, (r() - .5) * .8)), new THREE.Vector3(s, s, s));
    const out = dir.clone().normalize().add(new THREE.Vector3(0, .55, 0)).normalize(), lit = .62 + .38 * (dir.y / (spread * .4) * .5 + .5) + r() * .12;
    for (const k of [0, 2, 1, 2, 3, 1]) { v.fromBufferAttribute(card.attributes.position, k).applyMatrix4(m); pos.push(v.x, v.y, v.z); uvs.push(card.attributes.uv.getX(k), card.attributes.uv.getY(k)); nor.push(out.x, out.y, out.z); cols.push(lit, lit, lit * .94); }
  }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  b.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  b.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const leaves = new THREE.Mesh(b, bothSides(new THREE.MeshStandardMaterial({ map: leafTexture, vertexColors: true, alphaTest: .45, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .85 })));
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  g.add(leaves);
  return g;
}
const gumLeaves = (tones, seed = 5) => drawn(256, 256, [1, 1], (g, w, h) => {
  const r = dice(seed);
  for (let i = 0; i < 74; i++) {
    const a = 1.57 + (r() - .5) * 1.9, x = w * (.16 + r() * .68), y = h * (.08 + r() * .6), l = 34 + r() * 34;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = tones[r() * tones.length | 0];
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(l * .4, -7.5, l, 0);
    g.quadraticCurveTo(l * .4, 6, 0, 0);
    g.fill();
    g.restore();
  }
});
// THRIFT: a slow machine moves with fewer pixels and gets one sharp picture when it rests. draw(dt) answers true while something moves.
function thrift(s, draw) {
  const full = () => Math.min(2, devicePixelRatio || 1);
  let last = 0, late = 0, slow = false, soft = false;
  const ratio = r => { s.renderer.setPixelRatio(r); };
  return dt => {
    const now = performance.now(), gap = last ? now - last : 0;
    if (!slow && gap > 70 && gap < 3000 && ++late > 1) slow = true;
    if (slow && !soft && last) { soft = true; ratio(full() * .5); }
    const moves = draw(Math.min(dt * (gap > 50 ? Math.min(3, gap / 50) : 1), .15));
    last = moves ? now : 0;
    if (!moves && soft) { soft = false; ratio(full()); draw(0); }
    return moves;
  };
}
