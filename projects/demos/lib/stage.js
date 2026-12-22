// STAGE: the plumbing of a small 3D picture, without a look. Load three.min.js and kit.js first.
// const s = stage(canvas, { sun: [6, 9, 5], area: 12 }); if (!s) say so in words: this browser has no WebGL, and the page must work without it.
// s.aim({ box: [[-5,0,-3],[5,3,3]], yaw: .6, pitch: .5, slot: element }) puts that box exactly into the empty HTML element `slot`, on every screen.
// loop((dt, t) => { const moves = ...; s.render(); return moves; }) and surface(canvas, s.size) come from kit.js.
// Put the sun 50 to 110 degrees to the side of the camera: straight behind it, every shadow hides behind its own thing.
function stage(canvas, { fov = 28, sun = [6, 9, 5], sunColor = '#fff0dc', sunPower = 3, sky = '#d6e8ff', ground = '#8d7f6a', fill = .7, env = .25, area = 12, shadow = 2048, exposure = 1, tone = THREE.NeutralToneMapping } = {}) {
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, .5, 400), ray = new THREE.Raycaster(), eye = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  renderer.toneMapping = tone; renderer.toneMappingExposure = exposure; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const light = new THREE.DirectionalLight(sunColor, sunPower), hemi = new THREE.HemisphereLight(sky, ground, fill); light.position.set(...sun); light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: .5, far: area * 6 }); light.shadow.camera.updateProjectionMatrix(); light.shadow.mapSize.set(shadow, shadow); light.shadow.normalBias = .03; light.shadow.bias = -.0004; light.shadow.radius = 4;
  scene.add(light, light.target, hemi);
  if (env) { const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(new THREE.RoomEnvironment(), .04).texture; scene.environmentIntensity = env; p.dispose(); }
  let w = 1, h = 1, last = null;
  const at = e => { const r = canvas.getBoundingClientRect(); return new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
  const s = { renderer, scene, camera, light, hemi,
    size(W, H, ratio) { w = W; h = H; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; if (last) s.aim(last); else camera.updateProjectionMatrix(); },
    aim(how) { last = { yaw: .6, pitch: .5, zoom: 1, slot: null, ...last, ...how }; const { box: [a, b], yaw, pitch, zoom, slot } = last;
      const mid = V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), back = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), right = V(Math.cos(yaw), 0, -Math.sin(yaw)), up = back.clone().cross(right);
      const c = canvas.getBoundingClientRect(), r = slot ? slot.getBoundingClientRect() : c, tan = Math.tan(camera.fov * Math.PI / 360), tx = tan * Math.max(40, r.width) / h, ty = tan * Math.max(40, r.height) / h; let far = 1;
      for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) { const p = V(x, y, z).sub(mid), depth = p.dot(back); far = Math.max(far, depth + Math.abs(p.dot(right)) / tx, depth + Math.abs(p.dot(up)) / ty); }
      camera.position.copy(mid).addScaledVector(back, far / zoom); camera.up.set(0, 1, 0); camera.lookAt(mid);
      const ox = r.left + r.width / 2 - c.left - w / 2, oy = r.top + r.height / 2 - c.top - h / 2; camera.setViewOffset(w, h, -ox, -oy, w, h); camera.updateMatrixWorld(); },
    ground(e, y = 0) { ray.setFromCamera(at(e), camera); const hit = V(0, 0, 0); return ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -y), hit) ? hit : null; },   // the point on the floor under the finger
    pick(e, list) { ray.setFromCamera(at(e), camera); return ray.intersectObjects(list, true)[0] || null; },
    where(x, y, z) { eye.set(x, y, z).project(camera); return { x: (eye.x + 1) / 2 * w, y: (1 - eye.y) / 2 * h, behind: eye.z > 1 }; },   // for an HTML label that follows a thing
    render() { renderer.render(scene, camera); } };
  return s;
}
