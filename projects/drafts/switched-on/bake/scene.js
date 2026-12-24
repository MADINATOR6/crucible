// The furnished plan, built once in 3D and photographed straight from above. Units of plan-data.js; heights in metres * 64.
const U = 64, r = dice(21), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), P = planData.picture, K = 2;
R.setSize(P.width * K, P.height * K, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02;
document.body.append(R.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#5d6b48');
const D = 5200, cam = new THREE.PerspectiveCamera(2 * Math.atan(P.height / 2 / D) * 180 / Math.PI, P.width / P.height, 100, 9000); cam.position.set(P.x + P.width / 2, D, P.y + P.height / 2); cam.up.set(0, 0, -1); cam.lookAt(P.x + P.width / 2, 0, P.y + P.height / 2);
// daylight from everywhere: sixteen weak lamps with shadows make the soft dark under things
scene.add(new THREE.HemisphereLight('#ffffff', '#cfc4b4', .55));
for (let i = 0; i < 14; i++) { const a = i * 2.399, q = .35 + .75 * Math.sqrt((i + .5) / 14), l = new THREE.DirectionalLight('#fffaf2', .24 + (i === 3 ? .5 : 0)); l.position.set(310 + Math.cos(a) * q * 1500, 1500, 240 + Math.sin(a) * q * 1500); l.target.position.set(310, 0, 240); l.castShadow = true; Object.assign(l.shadow.camera, { left: -680, right: 680, top: 480, bottom: -480, near: 200, far: 4000 }); l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0006; l.shadow.normalBias = 1.2; scene.add(l, l.target); }
const M4 = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), oak = drawn(1024, 512, [190, 40], grain(5, 4)), wood = drawn(1024, 512, [150, 34], grain(8, 5));
const pile = o => new Pile(paint(o)), soft = (p, w, h, d, x, y, z, tint, R0 = 5, turn = 0) => p.add(new THREE.RoundedBoxGeometry(w, h, d, 4, R0), tint, new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
// garden
const lawn = drawn(1024, 1024, [420, 420], (g, w, h) => { const q = dice(9); g.fillStyle = '#6d8050'; g.fillRect(0, 0, w, h); for (let i = 0; i < 42000; i++) { const x = q() * w, y = q() * h; g.strokeStyle = ['#7f945c', '#5b6e43', '#8ca066', '#4f623c'][q() * 4 | 0]; g.globalAlpha = .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + q() * 8 - 4, y + q() * 8 - 4); g.stroke(); } });
{ const g = new THREE.PlaneGeometry(2400, 1800).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2400, u.getY(i) * 1800); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: lawn, roughness: 1 })); m.position.set(310, -14, 240); m.receiveShadow = true; scene.add(m); }
const stone = pile({ roughness: 1 }); for (let i = 0; i < 7; i++) stone.box(74, 6, 44, 235 + Math.sin(i * 1.3) * 5, -11, 478 + i * 54, ['#b9ad9b', '#a99d8b', '#c4b8a6'][i % 3]);
for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) stone.box(44, 6, 44, 600 + i * 47, -11, 268 + j * 47 - 40, ['#a59a8a', '#b2a796', '#998e7f'][(i * 3 + j) % 3]);
scene.add(stone.mesh());
const leaf = pile({ roughness: 1, side: THREE.DoubleSide }), shrub = (x, z, R0, tones) => { for (let i = 0; i < R0 * 7; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R0, h = Math.sqrt(R0 * R0 - d * d) * .9, g = new THREE.CircleGeometry(4 + r() * 5, 5); g.scale(1, .55, 1); leaf.add(g, tones[r() * tones.length | 0], new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-1.57 + (r() - .5) * 1.3, 0, r() * 6)).setPosition(x + Math.cos(a) * d, h + r() * 5, z + Math.sin(a) * d)); } };
const G1 = ['#4f6b3c', '#648049', '#3e5732', '#7b955a'], G2 = ['#6b7f5e', '#849873', '#55694b'], G3 = ['#8a9a4e', '#6f8040', '#a3b160'];
for (const [x, z, R0, t] of [[-20, 60, 34, G1], [-34, 150, 26, G3], [-16, 236, 22, G2], [-60, 330, 46, G1], [-22, 430, 30, G3], [-170, 90, 70, G2], [-220, 400, 86, G1], [90, -20, 26, G3], [160, -34, 34, G1], [300, -18, 28, G2], [360, -50, 44, G1], [560, -36, 34, G3], [640, 40, 36, G1], [670, 140, 26, G2], [830, 60, 92, G1], [850, 520, 80, G2], [130, 486, 24, G3], [330, 482, 26, G1], [420, 520, 36, G2], [560, 540, 40, G1], [60, 560, 44, G2], [-120, 560, 40, G3], [120, -110, 60, G2], [720, -110, 60, G3], [-250, -90, 60, G1], [470, -120, 40, G1]]) shrub(x, z, R0, t);
scene.add(leaf.mesh());
// floors
const F = pile({ map: oak, roughness: .7 }); for (let z = 46, i = 0; z < 430; z += 9.6, i++) { let x = 44 - (i * 83 % 120); while (x < 336) { const w = 120, a = Math.max(x, 44), b = Math.min(x + w, 336); if (b > a) F.box(b - a - .5, 4, 9.1, (a + b) / 2, -2, z + 4.8, ['#d2a673', '#c89a66', '#dab081', '#bf905d', '#d6ab7a'][r() * 5 | 0], null, i * 7 + x); x += w; } }
for (let x = 332, i = 0; x < 570; x += 9.6, i++) { let z = 254 - (i * 71 % 110); while (z < 439) { const a = Math.max(z, 254), b = Math.min(z + 110, 439); if (b > a) F.box(9.1, 4, b - a - .5, x + 4.8, -2, (a + b) / 2, ['#b98a5c', '#ad7d50', '#c29566', '#a57548'][r() * 4 | 0], null, i * 5 + z); z += 110; } }
scene.add(F.mesh());
const knit = drawn(512, 512, [60, 60], (g, w, h) => { const q = dice(6); g.fillStyle = '#eee8dc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { g.fillStyle = q() < .5 ? 'rgba(120,100,80,.13)' : 'rgba(255,255,255,.3)'; g.fillRect(q() * w, q() * h, 3, 5); } });
const C = pile({ map: knit, roughness: 1 }); C.box(238, 4, 214, 449, -1.5, 146, '#a9b3b8'); C.box(132, 2, 176, 176, 1, 182, '#c65f45'); C.box(112, 2.4, 156, 176, 1.1, 182, '#e9d6b8'); C.box(96, 2.8, 140, 176, 1.2, 182, '#c65f45'); C.box(74, 3.2, 118, 176, 1.3, 182, '#d8795b'); C.box(118, 2, 82, 446, 1, 350, '#3f6470'); C.box(106, 2.4, 70, 446, 1.1, 350, '#567f8b'); scene.add(C.mesh());
// living room: sofa on the left wall, tables, armchair, a long sideboard, a dining corner
const s = pile({ map: knit, roughness: .95 }), w = pile({ map: wood, roughness: .55 }), o = pile({ roughness: .5 });
soft(s, 58, 26, 158, 86, 15, 182, '#3d6b62', 8); soft(s, 17, 48, 158, 64, 26, 182, '#355f57', 7); soft(s, 58, 36, 16, 86, 20, 106, '#355f57', 7); soft(s, 58, 36, 16, 86, 20, 258, '#355f57', 7); soft(s, 42, 12, 66, 93, 32, 148, '#47796f', 5); soft(s, 42, 12, 66, 93, 32, 216, '#47796f', 5); soft(s, 12, 26, 28, 78, 46, 128, '#e4a13c', 5, .25); soft(s, 12, 26, 28, 78, 46, 236, '#efe3cc', 5, -.2);
soft(s, 54, 26, 52, 236, 15, 250, '#e8dcc6', 9, -.75); soft(s, 14, 46, 52, 252, 26, 266, '#d9cbb2', 7, -.75);
w.add(new THREE.CylinderGeometry(27, 27, 4, 48), '#a5713f', M4(166, 26, 172)).add(new THREE.CylinderGeometry(17, 17, 4, 40), '#8c5c31', M4(190, 20, 206)); o.add(new THREE.CylinderGeometry(6, 5, 8, 20), '#f7efe0', M4(158, 32, 166)); soft(o, 20, 2.5, 14, 176, 29, 180, '#d8543a', 1, .4); soft(o, 18, 2.5, 13, 175, 31, 179, '#f2ead9', 1, .2);
soft(w, 24, 36, 118, 311, 18, 118, '#96653a', 2); soft(o, 5, 54, 86, 312, 62, 118, '#1d1f22', 2); soft(o, 14, 8, 20, 309, 40, 166, '#e4a13c', 2);
w.add(new THREE.CylinderGeometry(38, 38, 4, 56), '#b98350', M4(120, 47, 354)); for (const a of [.6, 2.2, 3.75, 5.3]) { const x = 120 + Math.cos(a) * 46, z = 354 + Math.sin(a) * 46; soft(o, 25, 4, 25, x, 29, z, '#26302f', 6, -a); soft(o, 5, 26, 24, x + Math.cos(a) * 11, 44, z + Math.sin(a) * 11, '#26302f', 2, -a); } o.add(new THREE.SphereGeometry(9, 24, 12, 0, 6.3, 1.57, 1.57), '#eef0ea', M4(120, 58, 354)); for (const [x, z, c] of [[116, 351, '#e08a2f'], [124, 353, '#d8543a'], [119, 359, '#e4a13c']]) o.add(new THREE.SphereGeometry(4.6, 16, 12), c, M4(x, 56, z));
o.add(new THREE.CylinderGeometry(13, 10, 24, 28), '#efe3cc', M4(292, 12, 402)); soft(C, 52, 2, 26, 235, 1, 412, '#6b5a4a', 1);
// bedroom
soft(w, 112, 12, 134, 446, 12, 122, '#a5713f', 3); soft(w, 118, 58, 8, 446, 29, 51, '#96653a', 3); soft(s, 106, 16, 124, 446, 26, 118, '#f5efe4', 6); soft(s, 110, 10, 84, 446, 32, 148, '#3f6d8a', 5); soft(s, 110, 11, 18, 446, 33, 104, '#e7eef0', 5); soft(s, 44, 13, 27, 420, 38, 74, '#ffffff', 7, .05); soft(s, 44, 13, 27, 472, 38, 74, '#ffffff', 7, -.06); soft(s, 60, 5, 34, 446, 39, 172, '#e4a13c', 3, .06);
for (const x of [371, 521]) { soft(w, 28, 30, 26, x, 15, 62, '#96653a', 2); o.add(new THREE.CylinderGeometry(7, 9, 12, 28), '#f7efe0', M4(x, 42, 60)); }
soft(w, 86, 130, 30, 514, 66, 232, '#e9e1d2', 2); soft(o, 1, 131, 30, 514, 66.5, 232, '#a99e8b', .3); soft(s, 40, 22, 26, 400, 11, 228, '#c65f45', 8);
// study
soft(w, 116, 4, 44, 454, 47, 404, '#b98350', 2); for (const x of [402, 506]) soft(o, 4, 46, 40, x, 23, 404, '#26302f', 1); soft(o, 46, 26, 4, 452, 64, 416, '#1d1f22', 1); soft(o, 34, 2, 12, 452, 50, 397, '#e7eef0', 1); o.add(new THREE.CylinderGeometry(4.5, 4, 9, 18), '#d8543a', M4(494, 53, 400)); soft(o, 16, 2, 22, 418, 50, 402, '#f7efe0', .5, .3);
o.add(new THREE.CylinderGeometry(17, 17, 7, 36), '#e4a13c', M4(450, 30, 362)); { const b = new THREE.TorusGeometry(17, 3.2, 10, 30, 2.6); b.rotateX(Math.PI / 2); o.add(b, '#cf8d2b', new THREE.Matrix4().makeRotationY(-.25).setPosition(450, 46, 361)); }
soft(w, 116, 126, 19, 476, 63, 270, '#96653a', 1.5); for (let i = 0; i < 17; i++) soft(o, 4 + r() * 2.5, 3 + r() * 6, 13, 424 + i * 6.3, 128, 270, ['#d8543a', '#f2ead9', '#3f6d8a', '#e4a13c', '#3d6b62'][i % 5], .4);
soft(s, 40, 26, 40, 540, 14, 292, '#7d5a6b', 9, .5);
scene.add(C.mesh(), s.mesh(), w.mesh(), o.mesh());
const L2 = pile({ roughness: 1, side: THREE.DoubleSide }), palm = (x, z, n, l, y) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r() * .4, g = new THREE.CircleGeometry(1, 14); g.scale(l * (.8 + r() * .3) / 2, l * .16, 1); g.rotateX(-Math.PI / 2); g.translate(l / 2, 0, 0); L2.add(g, ['#5f8a4a', '#77a35a', '#4b7340'][i % 3], new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, a, -.3)).setPosition(x, y + r() * 10, z)); } };
palm(292, 402, 13, 36, 52); palm(70, 66, 11, 30, 48); palm(544, 412, 11, 26, 46); scene.add(L2.mesh());
// walls: pale inside, dark where the plan is cut; glass in the windows, leaves of the doors
const H = 150, wl = pile({ roughness: .95 }), cap = pile({ roughness: 1 }), O = planData.openings, h = planData.house, t = h.wall;
for (const [a, b, c, d] of PLAN.walls) { wl.box(c - a, H, d - b, (a + c) / 2, H / 2, (b + d) / 2, '#f3ece0'); cap.box(c - a + .4, 1.5, d - b + .4, (a + c) / 2, H + .8, (b + d) / 2, '#262a30'); }
const sill = (a, b, c, d) => { wl.box(c - a, 50, d - b, (a + c) / 2, 25, (b + d) / 2, '#f3ece0'); cap.box(c - a, 3, 2.4, (a + c) / 2, 52, (b + d) / 2, '#9fc4d6'); if (d - b > c - a) cap.box(2.4, 3, d - b, (a + c) / 2, 52, (b + d) / 2, '#9fc4d6'); };
for (const [a, b] of O.top) sill(a, h.top - t, b, h.top); for (const [a, b] of O.bottom) sill(a, h.bottom, b, h.bottom + t); for (const [a, b] of O.left) sill(h.left - t, a, h.left, b); for (const [a, b] of O.right) sill(h.right, a, h.right + t, b);
{ const [a, b] = planData.frontDoor; cap.box(b - a, 2, t + 1, (a + b) / 2, H + 2, h.bottom + t / 2, '#d8543a'); }
wl.box(46, 128, 3, 360, 64, 189, '#fffdf8').box(46, 128, 3, 360, 64, 320, '#fffdf8');
scene.add(wl.mesh(), cap.mesh());
R.render(scene, cam); document.title = 'done';
