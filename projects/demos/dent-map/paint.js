'use strict';
// The light of the paint booth, the paint, the glass and the marks: one small shader, no shadow maps. booth() says what light comes from
// where; the walls draw it and every shiny part mirrors it, so a long tube really bends where the metal is dented.
const MARKS = 12;
const BOOTH = `
uniform float turn, px; uniform vec3 eye; uniform sampler2D floorMap, ink; uniform vec2 sign_;
const vec3 LO = vec3(-6.2, 0., -3.7), HI = vec3(6.2, 3.35, 8.6), TAPE = vec3(.86, .56, .045);
float bar(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
float rows(float x, float gap, float a, float b, float w) { float f = mod(x, gap), v = min(w, gap * .5); float s = bar(f, a, b, v) + bar(f - gap, a, b, v) + bar(f + gap, a, b, v); return mix(s, (b - a) / gap, smoothstep(gap * .25, gap * .8, w)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
// a light box: v across it (0 = middle), u along it; three tubes behind glass
vec3 lamp(float v, float u, float w, float wide) { float len = rows(u + .7, 1.4, .045, 1.355, w), box_ = bar(v, -wide, wide, w) * len, g = wide * .56, t = (bar(v, -g - .02, -g + .02, w) + bar(v, -.02, .02, w) + bar(v, g - .02, g + .02, w)) * len;
  return vec3(1., .985, .955) * (box_ * 1.5 + t * 9. * mix(1., .5, smoothstep(.0, .12, w)) + exp(-v * v / (.10 + w * w)) * .16); }
vec2 carXZ(vec2 p) { float c = cos(turn), s = sin(turn); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float carShade(vec2 q) { vec2 e = vec2(q.x / 5.8 + .5, q.y / 3.4 + .5); return mix(1., texture2D(floorMap, clamp(e, .004, .996)).r, bar(e.x, .0, 1., .05) * bar(e.y, 0., 1., .06)); }
float word(vec2 uv, float row) { return uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1. ? 0. : texture2D(ink, vec2(uv.x * .5, 1. - (row + 1. - uv.y) * .0625)).r; }   // rows of the picture with the letters
float under(vec2 p, vec2 half_) { vec2 d = max(abs(p) - half_, 0.); return exp(-dot(d, d) * 42.); }                    // soft shadow under a thing that stands there
vec3 card(vec2 c) { float n = c.x + c.y * 6.; vec3 a = n < 1. ? vec3(.55, .54, .50) : n < 2. ? vec3(.30, .31, .32) : n < 3. ? vec3(.10, .11, .12) : n < 4. ? vec3(.035, .16, .30) : n < 5. ? vec3(.02, .07, .16) : n < 6. ? vec3(.03, .22, .22) : n < 7. ? vec3(.44, .06, .03) : n < 8. ? vec3(.25, .02, .02) : n < 9. ? vec3(.50, .22, .05) : n < 10. ? vec3(.10, .17, .07) : n < 11. ? vec3(.40, .36, .27) : vec3(.16, .10, .07); return a; }
vec3 booth(vec3 h, vec3 side, float w) {                          // colour of the booth at the point h of its shell
  vec3 c; float up = h.y / HI.y;
  if (side.y > .5) { float seam = rows(h.x, 1.4, -.006, .006, w) + rows(h.z, .7, -.006, .006, w); c = vec3(.50, .515, .525) * (1. - .16 * seam) + lamp(mod(h.z + .75, 1.5) - .75, h.x, w, .20); }
  else if (side.y < -.5) {
    vec2 p = h.xz, q = carXZ(p); float r = length(p), sh = carShade(q); c = vec3(.46, .465, .46) * (.965 + .07 * noise(p * 7.) * (1. - smoothstep(.02, .1, w)));
    float strip = bar(-p.y, 2.86, 3.24, w); if (strip > 0.) { float slot = rows(p.x, .040, .010, .036, w) * rows(p.y, .110, .008, .102, w); c = mix(c, mix(vec3(.30, .31, .31), vec3(.035, .04, .042), slot), strip); c *= 1. - .5 * (bar(-p.y, 2.845, 2.862, w) + bar(-p.y, 3.238, 3.255, w)); }
    c *= 1. - .62 * under(p - vec2(3.72, -3.28), vec2(.33, .20)) - .50 * under(p - vec2(-3.62, -3.22), vec2(.50, .16)) - .30 * under(p - vec2(2.72, -2.70), vec2(.20, .16));
    float disc = 1. - smoothstep(2.60 - w, 2.60 + w, r); if (disc > 0.) { float a = atan(q.y, q.x); vec3 d = vec3(.375, .385, .39) * (.95 + .08 * noise(vec2(r * 90., a * 3.)) + .05 * noise(q * 5.)); d *= 1. - .10 * bar(r, 1.60, 1.612, w);
      d = mix(d, vec3(.10, .12, .125), rows(a, .0872665, -.0035, .0035, w * .4 + .0006) * bar(r, 2.46, 2.54, w) * .75);
      vec2 u = vec2(q.x, -(q.y - 1.42)); float t = q.y > 0. ? word(u / vec2(1.36, .17) + .5, 1.) : word(vec2(-q.x, q.y + 1.42) / vec2(1.36, .17) + .5, 0.);
      t = max(t, q.x > 0. ? word(vec2(-q.y, -(q.x - 2.33)) / vec2(1.36, .17) + .5, 2.) : word(vec2(q.y, q.x + 2.33) / vec2(1.36, .17) + .5, 3.)); d = mix(d, vec3(.055, .10, .105), t * .80); c = mix(c, d, disc); }
    c = mix(c, vec3(.05, .055, .058), bar(r, 2.597, 2.617, w));
    float an = abs(atan(p.x, p.y)), off = abs(r - 2.80), inside = max(min(.075 - off, min(an - .42, .70 - an) * 2.8), min((.86 - an) * 1.15 - off, (an - .695) * 2.8)); c = mix(c, vec3(.012, .045, .052), smoothstep(-.030 - w, -.030 + w, inside)); c = mix(c, TAPE * (.92 + .1 * noise(p * vec2(220., 40.))), smoothstep(-w, w, inside));
    c *= mix(.20, 1., sh) * (1. - .16 * smoothstep(3.4, 6.2, abs(h.x))); }
  else {
    float u = abs(side.x) > .5 ? h.z : h.x; vec3 wall = side.x < -.5 ? vec3(.80, .765, .70) : side.x > .5 ? vec3(.69, .75, .775) : vec3(.735, .76, .762);
    float seam = rows(u, 1.4, -.007, .007, w), base = bar(h.y, -1., .16, w); c = wall * (.76 + .30 * up) * (1. - .20 * seam); c = mix(c, vec3(.17, .19, .195), base * .9);
    if (side.z < -.5) {                                                                             // the back wall: a roller door on the left, sprayed colour cards on the right
      vec2 q = vec2(h.x + 4.22, h.y); float door = bar(q.x, -1.42, 1.42, w) * bar(q.y, -1., 2.46, w), f = mod(q.y, .088) / .088, sl = mix(.55 + .62 * f - .50 * smoothstep(.90, 1., f), .80, smoothstep(.02, .06, w)); c *= 1. - .40 * bar(q.x, -1.56, 1.54, .05) * bar(q.y, -1., 2.70, .05) * (1. - door);
      c = mix(c, vec3(.55, .60, .60) * sl * (.60 + .22 * up) * (1. - .55 * bar(q.y, -1., .11, w)), door); c = mix(c, vec3(.30, .33, .335), max(bar(abs(q.x), 1.42, 1.50, w) * bar(q.y, -1., 2.46, w), bar(abs(q.x), -1., 1.50, w) * bar(q.y, 2.46, 2.70, w)) * .95); c = mix(c, vec3(.06), bar(q.x, -.17, .17, w) * bar(q.y, .30, .335, w) * .8);
      vec2 k = (h.xy - vec2(3.20, 1.34)) / vec2(.205, .235), i = floor(k), e = (fract(k) - .5) * vec2(.205, .235); if (i.x >= 1. && i.x < 6. && i.y >= 0. && i.y < 2.) { float s = hash(i + 3.) - .5; e += vec2(0., .012 * s); e = mat2(1., .05 * s, -.05 * s, 1.) * e; c *= 1. - .28 * bar(e.x + .004, -.080, .080, w + .004) * bar(e.y - .010, -.100, .090, w + .004); float in_ = bar(e.x, -.078, .078, w) * bar(e.y, -.094, .094, w); c = mix(c, card(i) * (.85 + .5 * smoothstep(-.10, .10, e.y + e.x * .4)), in_); c = mix(c, vec3(.75), in_ * bar(e.y, -.094, -.060, w)); } }
    c += lamp(h.y - 2.80, u, w, .20);
    if (side.z > .5) for (float k = 0.; k < 4.; k++) c += lamp(h.y - .86 - k * .47, u, w, .085) * .92;               // behind the camera: the long lines on the doors
    else if (abs(side.x) > .5) c += lamp(h.y - 1.45, u, w, .12);
    else if (w < .05) { vec2 s = (vec2(h.x, h.y) - vec2(sign_.x, 1.93)) / vec2(sign_.y * 8., sign_.y) + .5; float t = word(vec2(s.x, s.y), 4.), sh = word(s + vec2(-.0016, .05), 4.) * .5 + word(s + vec2(-.003, .09), 4.) * .3; c *= 1. - .34 * sh; c = mix(c, vec3(.012, .085, .095) * (1. + .6 * up), t); } }
  return c;
}
vec3 room(vec3 p, vec3 d, float rough) {                            // what a mirror at p sees in the direction d
  vec3 inv = 1. / (d + vec3(1e-5)), t3 = max((LO - p) * inv, (HI - p) * inv); float t = min(t3.x, min(t3.y, t3.z)); vec3 h = p + d * t;
  vec3 side = t == t3.y ? vec3(0., sign(d.y), 0.) : t == t3.x ? vec3(sign(d.x), 0., 0.) : vec3(0., 0., sign(d.z));
  return booth(h, side, t * (rough + min(length(fwidth(d)), .5) * .75) + .002);
}
vec3 soft(vec3 d) { vec3 c = mix(vec3(.20, .20, .195), vec3(.80, .815, .82), smoothstep(-.42, .16, d.y)); c = mix(c, vec3(1.95, 1.93, 1.88), smoothstep(.12, .95, d.y)); return c + vec3(.13, .07, -.01) * max(-d.x, 0.) + vec3(-.02, .02, .06) * max(d.x, 0.) + .30 * smoothstep(.1, 1., d.z) * (1. - abs(d.y)); }
vec3 film(vec3 c) { float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)), s = .76; if (p > s) { float d = 1. - s, n = 1. - d * d / (p + d - s); c *= n / p; c = mix(c, vec3(n), 1. - 1. / (.15 * (p - n) + 1.)); }
  c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
`;
const CARV = `attribute vec4 info; varying vec3 vP, vW, vN; varying vec4 vI; varying vec3 vO;
void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = mat3(modelMatrix) * normal; vO = normal; vI = info; gl_Position = projectionMatrix * viewMatrix * w; }`;
const CARF = `varying vec3 vP, vW, vN, vO; varying vec4 vI; uniform vec4 boardP, boardN, boardU; uniform vec3 paint; uniform float clearPane, tapeOn; uniform vec4 lit;
uniform vec4 mP[${MARKS}], mN[${MARKS}], mS[${MARKS}], mT[${MARKS}]; uniform int marks;                     // place + kind, normal + radius, number + size + chosen + how far it has come
${BOOTH}
// the line board that dent repairers hold beside the car: straight bright lines, and a dent bends them
vec3 lines(vec3 p, vec3 d) { float dn = dot(d, boardN.xyz); if (boardP.w <= 0. || dn < .03) return vec3(0.); float t = dot(boardP.xyz - p, boardN.xyz) / dn; if (t < 0.) return vec3(0.); vec3 h = (p + d * t - boardP.xyz) / boardN.w; float a = dot(h, boardU.xyz), b = dot(h, cross(boardN.xyz, boardU.xyz)), w = (t * min(length(fwidth(d)), .5) * .75 + .002) / boardN.w;
  return vec3(1., .985, .94) * boardP.w * bar(a, -.62, .62, w) * bar(b, -.335, .335, w) * (rows(b + .0275, .11, .0125, .0425, w) * 11. + .10); }
float zig(float x, float s) { float i = floor(x), f = x - i; return mix(hash(vec2(i, s)), hash(vec2(i + 1., s)), f) - .5; }
void main() {
  float ao = vI.x, edge = vI.y * .06375, mat = floor(vI.z * 255. + .5), part = floor(vI.w * 255. + .5); vec3 V = normalize(eye - vW), N = normalize(vN), c = vec3(0.); float a = 1.;
  if (!gl_FrontFacing) { if (clearPane > .5) discard; gl_FragColor = vec4(film(vec3(.030, .031, .033) * (.3 + ao)), 1.); return; }
  if (dot(N, V) < 0.) N = normalize(N - V * (dot(N, V) - .02));
  float fine = length(fwidth(vP)), bare = 0., primer = 0., cut = 0., tape = 0., pen = 0., coin = 0., shade = 0., chalk = 0., peel = 0., dish = 0., well = 0.; vec3 bump = vec3(0.), coinN = vec3(0.); vec3 nO = normalize(vO);
  for (int i = 0; i < ${MARKS}; i++) { if (i >= marks) break;
    vec3 q = vP - mP[i].xyz, n = mN[i].xyz; float onGlass = step(1.5, mS[i].z), held = mod(mS[i].z, 2.); if (onGlass > .5 && !(mat == 4. || mat == 16. || mat == 7. || mat == 13.) || abs(dot(q, n)) > .035 + dot(q, q) * 1.1) continue; float rad = mN[i].w, L = clamp(px * 44., .058, .40), H = L * .62, come = mS[i].w, reach = rad * 2.2 + max(L * 1.7, .26); if (dot(q, q) > reach * reach || dot(nO, n) < .20) continue;
    vec3 t = n.y > .86 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), n)), b = cross(n, t); vec2 u = vec2(dot(q, t), dot(q, b)); float kind = mP[i].w, s = mS[i].x, size = mS[i].y; float w = max(fine * .8, .00025);
    if (kind > .5 && kind < 1.5) { vec2 k = vec2(rad, rad * .80), e = u / k; e += .10 * vec2(sin(e.y * 2.1 + s), cos(e.x * 1.7 + s)); float r2 = dot(e, e), r = sqrt(r2) + 1e-4, A = rad * .078 * come; vec2 g = A * 3.4 * exp(-1.7 * r2) * e + A * .20 * exp(-9. * (r - 1.18) * (r - 1.18)) * (-18. * (r - 1.18)) * e / r; g /= k; bump -= (g.x * t + g.y * b) * .36; dish += clamp(g.y * 8.5, -1., 1.) * smoothstep(2.4, 1.2, r); well = max(well, smoothstep(1.35, .55, r) * come); }   // the lamp's lines bend at the rim and fade in the hollow, so it reads as pushed in and not as a glass bead
    else if (kind < .5) { float an = -.40 + .06 * sin(s * 4.); vec2 e = mat2(cos(an), sin(an), -sin(an), cos(an)) * u; for (float k = 0.; k < 3.; k++) { float l = rad * (k == 0. ? 1.15 : k == 1. ? .62 : .40), x = e.x - rad * (k == 0. ? 0. : k == 1. ? .24 : -.42), y = e.y - rad * (k == 0. ? 0. : k == 1. ? .15 : -.13) - rad * .05 * (noise(vec2(e.x / rad * 1.6, s + k * 7.)) - .5); float wd = max(.0010 + rad * (k == 0. ? .024 : .010), px * (k == 0. ? .95 : .50)) * smoothstep(l * come, l * come * .45, abs(x)) * (.72 + .45 * noise(vec2(e.x / rad * 7., k + s))); primer = max(primer, smoothstep(wd + w, wd - w, abs(y)) * min(1., wd / w * 1.6)); if (k == 0.) shade = max(shade, .62 * smoothstep(wd * 1.1 + w, wd * 1.1 - w, abs(y + wd * 1.5)) * step(.0005, wd)); } }
    else if (kind < 2.5) { for (float k = 0.; k < 4.; k++) { float an = k == 0. ? .25 : k == 1. ? 1.25 : k == 2. ? -.75 : 2.3; vec2 o = k == 0. ? vec2(0.) : k == 1. ? vec2(-.12, -.02) * rad : k == 2. ? vec2(.32, .10) * rad : vec2(-.38, -.08) * rad; vec2 e = mat2(cos(an), -sin(an), sin(an), cos(an)) * (u - o); float l = rad * (k == 0. ? 1.1 : .72), x = k == 0. ? e.x : e.x - l * .5; if (k > 0.) l *= .5; float y = e.y - rad * .16 * zig(e.x / rad * 6., s + k); float wd = (.0008 + rad * .014) * smoothstep(l * come, l * come * .3, abs(x)); float m = smoothstep(wd + w, wd - w, abs(y)) * min(1., wd / w * 1.8); cut = max(cut, m); primer = max(primer, .55 * smoothstep(wd * 1.2 + w, wd * 1.2 - w, abs(y - wd * 1.9)) * smoothstep(l * come, l * come * .3, abs(x))); } }
    else { vec2 e = u / rad; float f = noise(e * 2.1 + s) + .5 * noise(e * 5. + s) + .22 * noise(e * 13. + s), d = length(e * vec2(.9, 1.15)) - .62 * come - (f - .86) * .62; float v = w / rad; bare = max(bare, smoothstep(v, -v, d + .10 + .05 * noise(e * 9.))); peel = max(peel, smoothstep(v, -v, d)); shade = max(shade, .35 * smoothstep(.10, 0., abs(d)) * step(0., d)); }
    vec2 uu = u; if (n.y > .86) { vec3 t2 = vec3(cos(turn), 0., sin(turn)); t2 = normalize(t2 - n * dot(t2, n)); uu = vec2(dot(q, t2), dot(q, cross(n, t2))); t = t2; b = cross(n, t2); }
    if (tapeOn > .5) { vec2 p = uu - vec2(mT[i].x * (rad * 1.3 + L * .62), mT[i].y * (rad * abs(mT[i].z) + L * .42)) * (mT[i].z < 0. ? clamp(2. - L * 10., 0., 1.) : 1.); float tilt = .09 * sin(s * 3.); p = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * p; float torn = .05 * L * (noise(vec2(p.y / L * 22., s)) - .5), lg = L * .5 * come;
      float in_ = smoothstep(w, -w, abs(p.x + torn) - lg) * smoothstep(w, -w, abs(p.y) - H * .5); shade = max(shade, .40 * smoothstep(.10 * L, -.02 * L, abs(p.x + torn - .02 * L) - lg) * smoothstep(.10 * L, -.02 * L, abs(p.y + .03 * L) - H * .5) * step(.5, come)); if (in_ > tape) { tape = in_; vec2 g = p / H * .92 + .5; float id = mod(s - 1., 12.); pen = g.x > 0. && g.x < 1. && g.y > 0. && g.y < 1. ? texture2D(ink, vec2((mod(id, 6.) + g.x) * .0833333, 1. - (.375 + (floor(id / 6.) + 1. - g.y) * .0833333))).r : 0.; bump *= 1. - in_; bump += (noise(p / L * vec2(130., 22.)) - .5) * .22 * t * in_; } }
    if (held > .5) { if (size < .5) { float R0 = .0142; vec2 p = uu - vec2(mT[i].w * (rad * 1.75 + R0 * 1.5), -.002); float r = length(p), m = smoothstep(w, -w, r - R0); shade = max(shade, .55 * smoothstep(.006, -.002, length(p + vec2(-.0012, .0026)) - R0)); if (m > 0.) { coin = m; coinN = (t * p.x + b * p.y) / max(r, 1e-5) * (.75 * smoothstep(R0 - .0011, R0, r) - .5 * bar(r, R0 - .0024, R0 - .0014, w) + .35 * bar(r, R0 * .52, R0 * .56, w * 1.5)); } }
      else { vec2 p = (uu * vec2(mT[i].w, 1.) - vec2(rad * 1.24 + .062, -.004)) / vec2(.205) + .5; if (p.x > 0. && p.x < 1. && p.y > 0. && p.y < 1.) { vec2 h = texture2D(ink, vec2(.5 + p.x * .5, p.y * .5)).rg; chalk = max(chalk, max(h.g - h.r, 0.) * (.84 + .16 * noise(uu * 900.))); } } } }
  if (dot(bump, bump) > 0.) { float cs = cos(turn), sn = sin(turn); vec3 k = bump * (1. - coin); N = normalize(N + vec3(cs * k.x + sn * k.z, k.y, -sn * k.x + cs * k.z)); }
  float nv = max(dot(N, V), 0.); vec3 R = reflect(-V, N); if (dot(R, normalize(vN)) < 0.) R = reflect(R, normalize(vN)); float fr = pow(1. - nv, 5.), occ = clamp(ao * 1.35 - .10, 0., 1.);
  if (mat < .5) {                                                   // paint: pigment and metal flakes under a clear coat
    float fl = fine < .0016 ? (noise(vP.xy * 1400. + vP.z * 900.) - .5) * (1. - fine / .0016) : 0.;
    vec3 flop = mix(paint * .42, paint * vec3(1.45, 1.30, 1.22) + .001, pow(nv, 1.7));
    c = flop * soft(N) * .34 * ao + flop * soft(R) * (.80 + fl * 1.2) * mix(ao, 1., .2);
    c += (room(vW, R, .0022) + lines(vW, R) * (1. - .90 * well)) * (.058 + .942 * fr) * mix(occ, 1., .12);
  } else if (mat < 1.5) { c = vec3(.021, .022, .023) * soft(N) * ao + soft(R) * (.030 + .35 * fr) * occ; }
  else if (mat < 2.5) { float ax = vP.x > 0. ? 1.29 : -1.29; vec2 q = vP.xy - vec2(ax, .315); float r = length(q), an = atan(q.y, q.x), z = abs(vP.z) - .757; float sipe = r > .306 ? rows(an + z * 1.6, .0872665, 0., .012, .004) : 0.; float rib = r > .262 && r < .284 ? rows(an, .0349, 0., .012, .003) * .35 : 0.;
    c = vec3(.026, .026, .027) * soft(N) * ao * (1. - .75 * sipe - rib) + soft(R) * (.020 + .15 * fr) * occ * (1. - sipe); }
  else if (mat < 3.5) c = vec3(.78, .79, .80) * (soft(R) * .42 + room(vW, R, .045) * .26) * mix(ao, 1., .12);
  else if (mat < 4.5) { a = part == 15. ? .32 : .62; vec3 tint = vec3(.010, .014, .014); if (part != 16.) { if (edge < .022) { a = 1.; tint = vec3(.006); } else if (edge < .036) { float g = length(fract(vP.zy * 140.) - .5), r = .62 - (edge - .022) * 34., v = fine * 140.; a = max(a, mix(smoothstep(r + v, r - v, g), clamp(r * r * 3., 0., 1.), smoothstep(.25, .7, v))); } }
    c = tint + (room(vW, R, .0015) + lines(vW, R) * .6) * (.045 + .955 * fr) * mix(occ, 1., .4); }
  else if (mat < 5.5) c = vec3(.84, .85, .86) * room(vW, R, .012) * mix(ao, 1., .2);
  else if (mat < 6.5) c = vec3(2.6, 2.7, 2.8) * (.35 + .65 * nv);
  else if (mat < 7.5) { float ring = bar(edge, .011, .019, .0012), ring2 = bar(edge, .030, .034, .0012), cell = rows(vP.y, .012, 0., .0035, .001) * .5; c = vec3(.20, .004, .006) * soft(N) * (.35 + .35 * cell) * ao + vec3(1.5, .035, .03) * ring * .8 + vec3(.6, .012, .01) * ring2 * .5 + room(vW, R, .0025) * (.045 + .955 * fr) * occ; }
  else if (mat < 8.5) c = vec3(.050, .051, .054) * (noise(vP.xz * 420.) * .25 + .85) * soft(N) * ao;
  else if (mat < 9.5) c = vec3(.0035);
  else if (mat < 10.5) c = vec3(.42, .42, .43) * (soft(R) * .5 + .1) * ao;
  else if (mat < 11.5) { vec2 q = vP.x > 0. ? vec2(-vP.z, vP.y - .560) : vec2(vP.z, vP.y - .80), uv = q / vec2(.372, .134) + .5; float t = word(uv, 5.), rim = 1. - bar(uv.x, .018, .982, .004) * bar(uv.y, .05, .95, .01); c = mix(vec3(.80, .80, .77), vec3(.01, .07, .08), max(t, rim)) * soft(N) * .75 * ao + soft(R) * .04; }
  else if (mat < 12.5) c = vec3(.30, .30, .29) * soft(N) * ao;
  else if (mat < 13.5) c = vec3(.007, .0075, .008) * soft(N) * ao + room(vW, R, .006) * (.045 + .955 * fr) * occ;
  else if (mat < 14.5) c = vec3(.070, .073, .078) * (soft(R) * .8 + .2) * mix(ao, 1., .1);
  else if (mat > 16.5) { vec3 k = mat < 17.5 ? vec3(.20, .030, .018) : mat < 18.5 ? vec3(.40, .29, .17) : TAPE * .8; c = k * soft(N) * .85 * ao + soft(R) * (mat < 17.5 ? .045 : .012) * ao; }
  else if (mat < 15.5) c = vec3(.42, .13, .01) * soft(N) * .7 * ao + room(vW, R, .004) * (.045 + .955 * fr) * occ;
  else { a = clearPane > .5 ? .06 : 1.; c = (clearPane > .5 ? vec3(.012) : vec3(.10, .11, .12) * soft(N)) + room(vW, R, .0015) * (.050 + .95 * fr) * mix(occ, 1., .5); }
  // what the marks leave on it
  vec3 day = soft(N) * mix(ao, 1., .1);
  c *= 1. - .66 * max(dish, 0.); c += (paint * 1.7 + .012) * day * max(-dish, 0.);
  if (peel > 0.) { c = mix(c, vec3(.62, .62, .60) * day * .8, peel); c = mix(c, vec3(.20, .205, .21) * day + soft(R) * .16, bare); a = max(a, peel); }
  float bright = primer; a = max(a, max(primer * .8, cut));
  c *= 1. - shade; c = mix(c, vec3(.90, .91, .89) * (.55 + .55 * day), bright); c = mix(c, vec3(.006), cut); c = mix(c, vec3(1., .93, .70) * day * 1.05, chalk); a = max(a, chalk);
  if (coin > 0.) { float cs = cos(turn), sn = sin(turn); vec3 k = coinN, M = normalize(normalize(vN) + vec3(cs * k.x + sn * k.z, k.y, -sn * k.x + cs * k.z)); c = mix(c, vec3(.92, .72, .34) * (soft(reflect(-V, M)) * .75 + room(vW, reflect(-V, M), .10) * .16), coin); a = 1.; }
  if (lit.z > 0. && part == lit.x && (lit.y == 0. || vP.z * lit.y > 0.) && (part != 6. || (vP.x < -.9) == (lit.w < .5))) { float wide = clamp(px * 5., .016, .046), e = smoothstep(wide + fine, wide - fine, edge + .003 * noise(vP.xy * 60.) * step(.004, edge)) * step(.0008, edge); c = mix(c, c * 1.12 + paint * .25, lit.z); c = mix(c, TAPE * (.86 + .28 * noise(vP.xy * vec2(260., 260.))) * day, e * lit.z); a = max(a, e * lit.z); }
  if (tape > 0.) { c = mix(c, mix(TAPE * day * .98 + soft(R) * .02, vec3(.012, .035, .04), pen), tape); a = max(a, tape); }
  gl_FragColor = vec4(film(c), a);
}`;
const ROOMV = `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const ROOMF = `varying vec3 vW;
${BOOTH}
void main() { vec3 side = vec3(0.), q = (vW - LO) / (HI - LO); if (q.y < .0005) side.y = -1.; else if (q.y > .9995) side.y = 1.; else if (q.x < .0005) side.x = -1.; else if (q.x > .9995) side.x = 1.; else side.z = q.z < .5 ? -1. : 1.;
  float w = length(fwidth(vW)) * .6 + .0012; vec3 c = booth(vW, side, w); if (side.y < -.5) { vec3 V = normalize(eye - vW), R = reflect(-V, vec3(0., 1., 0.)); float fr = pow(1. - max(V.y, 0.), 5.); c += room(vW, R, .060) * (.022 + .38 * fr) * mix(.15, 1., carShade(carXZ(vW.xz))); } gl_FragColor = vec4(film(c), 1.); }`;

// the letters, the numbers and the hand in one picture: 1024 x 1024, red = fill, green = outline
function letters(shop) {
  const k = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), g = k.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f00';
  const line = (t, row, w, h) => { let s = h; do g.font = `700 ${s}px Sora, sans-serif`; while (g.measureText(t).width > w && s-- > 8); g.fillText(t, 256, row * 64 + 34); };
  ['LEFT SIDE', 'RIGHT SIDE', 'FRONT', 'REAR'].forEach((t, i) => line(t, i, 490, 60)); line(shop, 4, 508, 60);
  g.save(); g.translate(256, 5 * 64 + 33); g.scale(1, .72); g.font = '700 76px Sora, sans-serif'; g.scale(Math.min(1, 440 / g.measureText('EXAMPLE').width), 1); g.fillText('EXAMPLE', 0, 0); g.restore();
  for (let i = 0; i < 12; i++) { g.font = `800 ${i > 8 ? 56 : 66}px Sora, sans-serif`; g.fillText(i + 1, (i % 6 + .5) * 85.333, 384 + (Math.floor(i / 6) + .54) * 85.333); }
  const hand = grow => { g.lineCap = g.lineJoin = 'round'; const f = (w, ...p) => { g.lineWidth = w + grow; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(512 + x, 512 + y) : g.moveTo(512 + x, 512 + y)); g.stroke(); };
    f(41, [186, 300], [170, 190], [160, 104]); f(43, [226, 290], [222, 160], [220, 62]); f(42, [268, 295], [274, 180], [279, 84]); f(37, [306, 320], [322, 226], [334, 146]); f(47, [196, 420], [130, 348], [84, 288]);
    g.lineWidth = 40 + grow; g.beginPath(); g.moveTo(512 + 184, 512 + 300); g.lineTo(512 + 308, 512 + 312); g.quadraticCurveTo(512 + 318, 512 + 390, 512 + 288, 512 + 462); g.lineTo(512 + 214, 512 + 462); g.quadraticCurveTo(512 + 186, 512 + 410, 512 + 184, 512 + 300); g.closePath(); g.stroke(); g.fill(); };
  g.fillStyle = g.strokeStyle = '#0f0'; hand(19); g.fillStyle = g.strokeStyle = '#f00'; hand(0);
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}
// unpacks the car made by make_car.py: right half (mirrored here), middle parts, glass, and the shadow on the floor
async function unpack(car) {
  const packed = Uint8Array.from(atob(car.z), c => c.charCodeAt(0)), raw = new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); let at = 0;
  const two = (n, w) => { const a = new Int16Array(n * w), m = n * w; for (let i = 0; i < m; i++) a[i] = (i < w ? 0 : a[i - w]) + (raw[at + i] | raw[at + m + i] << 8); at += m * 2; return a; };
  const part = ({ n, t, x: len }, both) => {
    const P = two(n, 3), Q = two(n, 2), info = new Uint8Array(n * 4), k = both ? 2 : 1; for (let e = 0; e < 4; e++) for (let i = 0; i < n; i++) info[i * 4 + e] = (i ? info[i * 4 - 4 + e] : 0) + raw[at++];
    const pos = new Float32Array(n * 3 * k), nor = new Float32Array(n * 3 * k), inf = new Uint8Array(n * 4 * k), idx = new Uint32Array(t * 3 * k);
    for (let i = 0; i < n; i++) {
      let a = Q[i * 2] / 32767, b = Q[i * 2 + 1] / 32767, c = 1 - Math.abs(a) - Math.abs(b); if (c < 0) { const A = (1 - Math.abs(b)) * (a >= 0 ? 1 : -1); b = (1 - Math.abs(a)) * (b >= 0 ? 1 : -1); a = A; } const l = Math.hypot(a, b, c);
      for (let m = 0; m < k; m++) { const j = (i + m * n) * 3, s = m ? -1 : 1; pos[j] = P[i * 3] / 12000; pos[j + 1] = P[i * 3 + 1] / 12000; pos[j + 2] = P[i * 3 + 2] / 12000 * s; nor[j] = a / l; nor[j + 1] = b / l; nor[j + 2] = c / l * s; for (let e = 0; e < 4; e++) inf[(i + m * n) * 4 + e] = info[i * 4 + e]; }
    }
    const end = at + len; for (let i = 0, v = 0; at < end; i++) { let z = 0, f = 1, b; do { b = raw[at++]; z += (b & 127) * f; f *= 128; } while (b > 127); v += z & 1 ? -(z + 1) / 2 : z / 2; idx[i] = v; }
    if (both) for (let i = 0; i < t; i++) { idx[(t + i) * 3] = idx[i * 3] + n; idx[(t + i) * 3 + 1] = idx[i * 3 + 2] + n; idx[(t + i) * 3 + 2] = idx[i * 3 + 1] + n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('info', new THREE.BufferAttribute(inf, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g; };
  const half = part(car.half, true), whole = part(car.whole), glass = part(car.glass, true), { w, h } = car.floor;
  const shade = new THREE.DataTexture(raw.slice(at, at + w * h), w, h, THREE.RedFormat); shade.magFilter = shade.minFilter = THREE.LinearFilter; shade.unpackAlignment = 1; shade.needsUpdate = true; return { half, whole, glass, shade };
}
// finds the point under the finger without asking every triangle: triangles lie sorted in boxes of 25 cm
function finder(geometries) {
  const cells = new Map(), lists = geometries.map(g => ({ p: g.attributes.position.array, n: g.attributes.normal.array, f: g.attributes.info.array, x: g.index.array }));
  lists.forEach((g, k) => { for (let i = 0; i < g.x.length; i += 3) { let key = ''; const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let a = 0; a < 3; a++) { let m = 0; for (let v = 0; v < 3; v++) { const c = g.p[g.x[i + v] * 3 + a]; m += c / 3; if (c < lo[a]) lo[a] = c; if (c > hi[a]) hi[a] = c; } key += Math.floor(m * 4) + ','; }
    let c = cells.get(key); if (!c) cells.set(key, c = { lo: [9, 9, 9], hi: [-9, -9, -9], t: [] }); for (let a = 0; a < 3; a++) { c.lo[a] = Math.min(c.lo[a], lo[a]); c.hi[a] = Math.max(c.hi[a], hi[a]); } c.t.push(k, i); } });
  const all = [...cells.values()];
  return (o, d) => { let best = 1e9, hit = null;                              // o, d in the car's own metres
    for (const c of all) { let a = 0, b = best; for (let k = 0; k < 3 && a <= b; k++) { const i = 1 / (d[k] || 1e-9), u = (c.lo[k] - o[k]) * i, v = (c.hi[k] - o[k]) * i; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (a > b) continue;
      for (let j = 0; j < c.t.length; j += 2) { const g = lists[c.t[j]], i = c.t[j + 1], A = g.x[i] * 3, B = g.x[i + 1] * 3, C = g.x[i + 2] * 3, p = g.p;
        const e1x = p[B] - p[A], e1y = p[B + 1] - p[A + 1], e1z = p[B + 2] - p[A + 2], e2x = p[C] - p[A], e2y = p[C + 1] - p[A + 1], e2z = p[C + 2] - p[A + 2], qx = d[1] * e2z - d[2] * e2y, qy = d[2] * e2x - d[0] * e2z, qz = d[0] * e2y - d[1] * e2x, det = e1x * qx + e1y * qy + e1z * qz; if (det < 1e-12) continue;   // from the front only
        const sx = o[0] - p[A], sy = o[1] - p[A + 1], sz = o[2] - p[A + 2], u = (sx * qx + sy * qy + sz * qz) / det; if (u < 0 || u > 1) continue; const rx = sy * e1z - sz * e1y, ry = sz * e1x - sx * e1z, rz = sx * e1y - sy * e1x, v = (d[0] * rx + d[1] * ry + d[2] * rz) / det; if (v < 0 || u + v > 1) continue;
        const t = (e2x * rx + e2y * ry + e2z * rz) / det; if (t > 0 && t < best) { best = t; const w = 1 - u - v, N = [0, 1, 2].map(k => g.n[A + k] * w + g.n[B + k] * u + g.n[C + k] * v), l = Math.hypot(...N) || 1; hit = { t, p: o.map((x, k) => x + d[k] * t), n: N.map(x => x / l), mat: g.f[g.x[i] * 4 + 2], part: g.f[g.x[i] * 4 + 3] }; } } }
    return hit; };
}

// what stands in the workshop: a trolley with tape on it, a stand with masking paper, and the lamp whose straight lines show a dent
function workshop() {
  const all = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const group = (gx, gz, gr) => { const G = new THREE.Matrix4().makeRotationY(gr).setPosition(gx, 0, gz);
    return (g, mat, ao, x, y, z, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), one).premultiply(G)); const n = g.attributes.position.count, i = new Uint8Array(n * 4); for (let k = 0; k < n; k++) { i[k * 4] = 255 * ao * Math.min(1, .45 + g.attributes.position.getY(k) * .9); i[k * 4 + 1] = 255; i[k * 4 + 2] = mat; } g.setAttribute('info', new THREE.BufferAttribute(i, 4, true)); all.push(g); }; };
  const box = (w, h, d, r = .012) => new THREE.RoundedBoxGeometry(w, h, d, 2, r), rod = (r, l, n = 14) => new THREE.CylinderGeometry(r, r, l, n), ring = (r, t, w) => new THREE.LatheGeometry([[r - t, -w], [r, -w], [r, w], [r - t, w], [r - t, -w]].map(a => new THREE.Vector2(...a)), 28);
  const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), n, r, 8);
  let put = group(3.72, -3.28, -.16);                                  // the trolley
  put(box(.70, .64, .40, .02), 17, .8, 0, .49, 0); [[.70, .10], [.585, .10], [.44, .16], [.265, .16]].forEach(([y, h], i) => { put(box(.63, h, .02, .008), 17, 1, 0, y, .206 + (i === 2 ? .035 : 0)); put(rod(.007, .50, 8), 5, 1, 0, y + h * .22, .232 + (i === 2 ? .035 : 0), 0, 0, Math.PI / 2); });
  put(box(.76, .028, .46, .01), 14, 1, 0, .835, 0); for (const s of [-1, 1]) { put(box(.76, .05, .014, .005), 14, 1, 0, .866, .223 * s); put(box(.014, .05, .46, .005), 14, 1, .373 * s, .866, 0); for (const z of [-.15, .15]) { put(rod(.055, .034, 18), 1, .8, .29 * s, .055, z, 0, 0, Math.PI / 2); put(box(.05, .07, .05, .006), 10, .7, .29 * s, .135, z); } }
  put(ring(.068, .024, .024), 19, 1, -.24, .875, .06); put(ring(.068, .024, .024), 19, 1, -.225, .924, .055); put(ring(.060, .018, .012), 19, 1, -.08, .866, -.05); put(ring(.066, .024, .018), 19, 1, -.10, .915, .13, 1.30, .2, 0);
  put(rod(.047, .13, 20), 10, 1, .09, .915, -.08); put(rod(.049, .010, 20), 5, 1, .09, .983, -.08); put(rod(.034, .19, 18), 12, 1, .22, .945, -.10); put(rod(.026, .03, 16), 1, 1, .22, 1.05, -.10); put(box(.20, .035, .15, .014), 8, 1, .20, .868, .09, 0, .3, 0);
  put = group(-3.62, -3.22, .14);                                      // masking paper on its stand
  put(rod(.105, .92, 30), 18, 1, 0, 1.02, 0, 0, 0, Math.PI / 2); put(rod(.030, 1.10, 14), 10, 1, 0, 1.02, 0, 0, 0, Math.PI / 2); put(rod(.062, .10, 22), 19, 1, 0, 1.02, .19, 0, 0, Math.PI / 2);
  const s = new THREE.PlaneGeometry(.90, .56, 6, 16), a = s.attributes.position; for (let i = 0; i < a.count; i++) { const v = .28 - a.getY(i); a.setZ(i, .104 + .10 * Math.sin(v * 3.2) * v + .010 * Math.sin(a.getX(i) * 9 + v * 5) * v); } s.computeVertexNormals(); put(s, 18, 1, 0, .745, 0);
  for (const k of [-1, 1]) { put(tube([[.52 * k, 1.06, 0], [.52 * k, .95, 0], [.52 * k, .10, 0]], .016, 8), 14, 1, 0, 0, 0); put(tube([[.52 * k, .055, -.22], [.52 * k, .10, -.10], [.52 * k, .10, .10], [.52 * k, .055, .22]], .016, 12), 14, 1, 0, 0, 0); for (const z of [-.22, .22]) put(rod(.036, .024, 14), 1, .8, .52 * k, .036, z, 0, 0, Math.PI / 2); } put(rod(.012, 1.04, 8), 14, 1, 0, .22, 0, 0, 0, Math.PI / 2);
  put = group(2.72, -2.70, -.62);                                      // the line lamp
  for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3 + .5; put(tube([[0, .62, 0], [Math.cos(t) * .16, .34, Math.sin(t) * .16], [Math.cos(t) * .36, .012, Math.sin(t) * .36]], .010, 10), 14, 1, 0, 0, 0); }
  put(rod(.017, 1.25), 14, 1, 0, .95, 0); put(rod(.011, .55), 5, 1, 0, 1.62, 0); put(rod(.028, .06), 1, 1, 0, 1.40, 0); put(box(.98, .50, .05, .022), 13, 1, 0, 1.82, .045, -.10, 0, 0); put(box(.06, .16, .06, .01), 1, 1, 0, 1.72, 0);
  for (let i = 0; i < 5; i++) { const y = (i - 2) * .088; put(rod(.013, .88, 10), 6, 1, 0, 1.82 + y, .074 + .10 * y * -1, 0, 0, Math.PI / 2); }
  return THREE.mergeGeometries(all);
}
