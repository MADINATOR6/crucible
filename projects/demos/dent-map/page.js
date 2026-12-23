// Everything that belongs to one shop stands here. Change the name once and it changes on the wall, in the message and in the title.
const SAMPLE = {
  business: 'Headland Panel & Paint', place: 'Central Coast NSW',
  marks: [{ at: 'Left front door', x: .52, y: .56, kind: 1, size: 1 }, { at: 'Left rear door', x: -.60, y: .70, kind: 0, size: 2 }],   // two examples, marked as examples until the visitor makes one
};
const KINDS = ['Scratch', 'Dent', 'Crack', 'Paint chip or peeling'], SIZES = ['Coin or smaller', 'Up to a hand', 'Bigger than a hand'];
const BESIDE = ['a coin', 'your hand', 'your hand'], RADIUS = [.0135, .062, .135], WIDE = [.46, .86, 1.45], MOST = 12;
const VIEWS = { left: ['Left side (passenger)', Math.PI], front: ['Front', -Math.PI / 2], right: ['Right side (driver)', 0], rear: ['Rear', Math.PI / 2], roof: ['Roof', 0] };
const $ = id => document.getElementById(id), scene = $('scene'), calmNow = () => calm.matches, TAU = Math.PI * 2;

// WHAT THE PANELS ARE CALLED. The car's own metres: x to the nose, y up, z to its right side, which is the driver's side in Australia.
const PART = { 1: 'Front bumper', 2: 'Bonnet', 3: 'front guard', 4: 'front door', 5: 'rear door', 6: 'rear quarter panel', 7: 'sill', 8: 'Roof', 9: 'Tailgate', 10: 'Rear bumper', 11: 'door pillar', 12: 'mirror', 13: 'headlight', 14: 'tail light', 15: 'Windscreen', 16: 'window', 17: 'Rear window', 18: 'wheel' };
const GLASS = new Set([13, 14, 15, 16, 17]);                         // these scratch or crack, they do not dent
function called(part, [x, y, z]) {
  const side = z > 0 ? 'Right' : 'Left', name = PART[part]; if (!name) return '';
  if (part === 1 || part === 10) return Math.abs(z) > .54 ? `${name}, ${side.toLowerCase()} corner` : name;
  if (part === 6 && y > .97) return x > .15 ? `${side} windscreen pillar` : x < -1.05 || x < -.9 && y < 1.3 ? `${side} rear quarter panel` : 'Roof';
  if (part === 4 && y > .95 && x < -.215) return `${side} rear door`;
  if (part === 16) return x > -.155 ? `${side} front window` : x > -.31 ? `${side} door pillar` : x > -.98 ? `${side} rear window` : `${side} rear quarter window`;
  if (part === 18) return `${side} ${x > 0 ? 'front' : 'rear'} wheel`;
  return /^[A-Z]/.test(name) ? name : `${side} ${name}`;
}
// where a mark lands when the panel is chosen from the list: [look from, x, y, z]
const LIST = [['Front bumper', 'f', .62, .36], ['Front bumper, left corner', 'f', .60, -.66], ['Front bumper, right corner', 'f', .60, .66], ['Bonnet', 't', 1.45, .25]];
for (const [S, s] of [['Left', -1], ['Right', 1]]) LIST.push([S + ' headlight', 'f', .70, .66 * s], [S + ' front guard', 's', 1.20, .80, s], [S + ' front wheel', 's', 1.29, .315, s], [S + ' mirror', 'f', 1.03, .93 * s], [S + ' front door', 's', .42, .60, s], [S + ' front window', 's', .30, 1.12, s], [S + ' windscreen pillar', 's', .45, 1.15, s], [S + ' door pillar', 's', -.23, 1.15, s], [S + ' rear door', 's', -.52, .60, s], [S + ' rear window', 's', -.55, 1.14, s], [S + ' rear quarter panel', 's', -1.55, .87, s], [S + ' rear quarter window', 's', -1.12, 1.15, s], [S + ' rear wheel', 's', -1.29, .315, s], [S + ' sill', 's', 0, .252, s], [S + ' tail light', 'r', .86, .70 * s]);
LIST.push(['Windscreen', 't', .72, .2], ['Roof', 't', -.4, .2], ['Rear window', 'r', 1.18, .15], ['Tailgate', 'r', .92, .38], ['Rear bumper', 'r', .52, .30], ['Rear bumper, left corner', 'r', .52, -.68], ['Rear bumper, right corner', 'r', .52, .68]);

// the same place without a picture, for a browser that cannot draw the car
const wideOf = m => WIDE[m.size] * (m.kind === 0 ? .78 : 1);
const stand = ([name, from, a, b, s]) => ({ p: from === 's' ? [a, b, .8 * s] : from === 'f' ? [2, a, b] : from === 'r' ? [-1.9, a, b] : [a, 1.4, b], n: from === 's' ? [0, 0, s] : from === 'f' ? [1, 0, 0] : from === 'r' ? [-1, 0, 0] : [0, 1, 0], part: +Object.keys(PART).filter(k => name.toLowerCase().includes(PART[k].toLowerCase())).sort((x, y) => PART[y].length - PART[x].length)[0] });

// THE MARKS: the one list that the tapes, the photos and the message are made from
let marks = [], chosen = null, beside = null, moving = false, next = 1, taken = new Set(), insured = '', ready = false, find = null;
const say = t => { $('say').textContent = t; $('say').classList.remove('gone'); clearTimeout(say.t); say.t = setTimeout(() => $('say').classList.add('gone'), 5200); };
const examples = () => marks.length > 0 && marks.every(m => m.example), vec = a => new THREE.Vector3(...a);
function look(from, a, b, s) { const [o, d] = from === 's' ? [[a, b, 3 * s], [0, 0, -s]] : from === 'f' ? [[3.5, a, b], [-1, 0, 0]] : from === 'r' ? [[-3.5, a, b], [1, 0, 0]] : [[a, 3, b], [0, -1, 0]]; return find?.(o, d); }
// under a wheel or a sill the metal looks at the floor: the mark still belongs to its side of the car
const facing = h => h.part === 18 || h.n[1] < -.5 ? [h.part === 1 ? 1 : h.part === 10 ? -1 : 0, 0, h.part === 1 || h.part === 10 ? 0 : Math.sign(h.p[2])] : h.n;
function make(hit, more = {}) { const m = { id: next++, p: hit.p, n: facing(hit), part: hit.part, name: called(hit.part, hit.p), kind: GLASS.has(hit.part) ? 2 : 1, size: 1, seed: next, said: {}, come: null, ...more }; m.come = spring(0); m.come.set(1, PRESS); marks.push(m); return m; }
function sample(i) { const s = SAMPLE.marks[i], hit = look('s', s.x, s.y, /^Left/.test(s.at) ? -1 : 1); if (hit) make(hit, { kind: s.kind, size: s.size, example: true }); }
function mine(m) { if (!m.example) return false; marks = marks.filter(x => x === m); taken.clear(); m.example = false; m.id = 1; next = 2; return true; }   // working on an example makes it the visitor's own; the other one goes
function add(hit, more) {
  if (examples()) { marks = []; next = 1; taken.clear(); say('The example marks are gone. This one is yours.'); }
  if (!marks.length) next = 1;
  if (marks.length >= MOST) return say('Twelve marks fit into one message. Remove one to add another.');
  choose(make(hit, more)); changed(true);
}
// beside: the place a finger touched when it opened an old mark close by. It may have meant a second damage, so the card offers one
function choose(m, focus) {
  chosen = m; beside = null; moving = false; document.body.classList.toggle('editing', !!m); $('edit').hidden = !m; if (m) { face(m); fill(); if (focus) $('where').focus({ preventScroll: true }); } else near.set(0); wake();
}
function changed(byHand) { marks.forEach(stick); photoList(); byHand ? L.mine('touched') : L.write(); lead(); pins(); wake(); }   // byHand: the customer did it, not the page

// THE PHOTOS: one of the whole car for each side that was hit, one of each panel, one close-up of each mark
function sideOf(m) { const [x, y, z] = m.n; if (m.part === 2 || m.part === 15) return 'front'; if (m.part === 17) return 'rear'; if (y > .75) return m.p[2] > 0 ? 'right' : 'left'; return x > .74 ? 'front' : x < -.74 ? 'rear' : z > 0 ? 'right' : 'left'; }
// no hole in the count when a mark goes: the later ones move up, and their ticked photos with them
function renumber(gone) { for (const m of marks) if (m.id > gone) m.id--; next--; taken = new Set([...taken].flatMap(k => { const n = +(/^close (\d+)$/.exec(k)?.[1] || 0); return n === gone ? [] : [n > gone ? 'close ' + (n - 1) : k]; })); }
function photosFor(list) {
  const out = [], seen = new Set(), once = (key, f) => { if (!seen.has(key)) { seen.add(key); out.push({ key, ...f() }); } };
  for (const m of list) { const s = sideOf(m); once('whole ' + s, () => ({ title: `The whole car, ${VIEWS[s][0].replace(/ \(.*/, '').toLowerCase()}`, hint: 'with the damage in view', marks: list.filter(x => sideOf(x) === s) })); }
  for (const m of list) once('panel ' + m.name, () => ({ title: m.name + ' and its neighbours', hint: 'from the height of the damage, a little to the side', marks: list.filter(x => x.name === m.name) }));
  for (const m of list) once('close ' + m.id, () => ({ title: `Mark ${m.id} close up, with ${sure(m, 'size') ? BESIDE[m.size] : 'a coin or your hand'}`, hint: 'beside the damage', marks: [m] }));
  return out;
}
const prints = new Map(); let toPrint = [];
function photoList() {
  const list = photosFor(marks), ol = $('photos'); for (const [k, p] of prints) if (!list.some(x => x.key === k)) { p.li.remove(); prints.delete(k); taken.delete(k); }
  list.forEach((f, i) => {
    let p = prints.get(f.key); if (!p) { const li = document.createElement('li'); li.innerHTML = '<label><canvas width="264" height="165" aria-hidden="true"></canvas><strong><input type="checkbox"><span></span></strong></label>'; p = { li, canvas: li.querySelector('canvas'), box: li.querySelector('input'), words: li.querySelector('span'), was: '' }; p.box.addEventListener('change', () => { p.box.checked ? taken.add(f.key) : taken.delete(f.key); count(); L.write(); }); prints.set(f.key, p); }
    p.box.checked = taken.has(f.key); p.words.innerHTML = ''; p.words.append(f.title, Object.assign(document.createElement('span'), { className: 'away', textContent: ', ' + f.hint + '. Tick when taken.' })); p.li.title = f.title + ', ' + f.hint; if (ol.children[i] !== p.li) ol.insertBefore(p.li, ol.children[i] || null);
    const now = JSON.stringify(f.marks.map(m => [m.p, m.kind, m.size, m.id])); if (p.was !== now) { p.was = now; toPrint = toPrint.filter(x => x.key !== f.key); toPrint.push(f); }
  }); count();
}
function count() { const n = prints.size, t = [...prints.keys()].filter(k => taken.has(k)).length; $('number').textContent = n - t; $('numberSays').textContent = n && n === t ? 'photos left, all taken' : t ? `photo${n - t === 1 ? '' : 's'} left to take` : `photo${n === 1 ? '' : 's'} to take`; $('flag').hidden = !examples(); }

// THE MESSAGE
const low = s => s[0].toLowerCase() + s.slice(1);
const yours = () => marks.filter(m => !m.example), sure = (m, k) => m.example || !!m.said[k], and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const unsaid = k => yours().filter(m => !m.said[k]).map(m => m.id), which = k => `mark${unsaid(k).length > 1 ? 's' : ''} ${and(unsaid(k))} ${unsaid(k).length > 1 ? 'are' : 'is'}`;
const tells = m => m.name + [sure(m, 'kind') && low(KINDS[m.kind]), sure(m, 'size') && low(SIZES[m.size])].filter(Boolean).map((t, i) => (i ? ', ' : ': ') + t).join('');   // only what was said about it
let inList = false;   // a panel was chosen in the list and is not marked yet
const L = Letter({
  key: 'dent-map', draft: $('text'), own: $('own'), rest: $('rest'), fields: ['car'],
  notes: () => inList && !yours().some(m => m.name === $('panel').value) ? [[`“${$('panel').value}” is chosen in the list, but not marked.`, 'Mark it', () => $('put').click()]] : [],
  parts: {   // the marks know themselves what was said about them; `when` asks them, so these three are never set
    marks: { ask: 'where the damage is', when: () => !yours().length }, kind: { get ask() { return 'what ' + which('kind'); }, when: () => unsaid('kind').length > 0 }, size: { get ask() { return 'how big ' + which('size'); }, when: () => unsaid('size').length > 0 },
    car: { ask: 'the car (make, model, year, colour)' }, insured: { ask: 'whether it goes through insurance' }, touched: { ask: 'the marks', when: () => false },   // touched: the example is over, also when no mark is left
  },
  state: () => ({ marks: yours().map(({ id, p, n, part, name, kind, size, seed, said }) => ({ id, p, n, part, name, kind, size, seed, said })), next, insured, taken: [...taken] }),
  restore(o) {
    const nums = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), ids = new Set(o.marks.map(m => m.id));
    if (o.marks.length > MOST || ids.size !== o.marks.length || !['', 'yes', 'no'].includes(o.insured) || !Array.isArray(o.taken) || !Number.isInteger(o.next) || !o.marks.every(m => Number.isInteger(m.id) && m.id > 0 && m.id < o.next && nums(m.p) && nums(m.n) && PART[m.part] && (LIST.some(l => l[0] === m.name) || called(m.part, m.p) === m.name) && KINDS[m.kind] && SIZES[m.size] && Number.isFinite(m.seed) && m.said)) throw Error('these marks are no good');
    marks = o.marks.map(m => ({ ...m, said: { kind: m.said.kind === true, size: m.said.size === true }, come: spring(1) })); next = o.next; insured = o.insured; taken = new Set(o.taken); for (const r of document.querySelectorAll('[name=insured]')) r.checked = r.value === insured; $('insurer').hidden = insured !== 'yes';
  },
  compose(has, own, open) {
    const list = L.fresh() ? marks : yours(), all = photosFor(list), n = list.length, car = has('car') && $('car').value.trim(), lines = f => f.map(x => `- ${x.title}`).join('\n'), done = all.filter(x => taken.has(x.key)), todo = all.filter(x => !taken.has(x.key));
    if (!n && !insured && !car && !own) return '';
    return [`Hello ${SAMPLE.business},`, car && `Car: ${car}`, n && `My car has ${n === 1 ? 'one mark' : n + ' marks'}:\n${list.map(m => `${m.id}. ${tells(m)}`).join('\n')}`, insured && `Insurance: ${insured === 'yes' ? 'yes' : 'no, private'}`, own,
      done.length && `Photos I have taken (${done.length}):\n${lines(done)}`, todo.length && `Photos ${done.length ? 'still to take' : 'to add'} (${todo.length}):\n${lines(todo)}`, open, 'Could you tell me what happens next?'].filter(Boolean).join('\n\n');
  } });
const lead = () => { $('lead').textContent = !marks.length ? 'Mark the damage on the car, or choose the panel here. The message writes itself.' : !examples() ? 'Written from your marks.' : L.fresh() ? 'Written from the example marks. Mark your own car and it changes.' : 'The marks on the car are still the example, so they are not in the message. Mark your own.'; };

// THE CONTROLS BESIDE A MARK
const PALM = '<path d="M12.5 23c-3-1.200-4.600-3.800-6.500-7.300-.6-1.400 1-2.400 2-1.200l1.900 2.200L8.300 7.500c-.2-1.500 1.700-1.900 2.100-.4l1.400 6L12 5.200c0-1.500 2-1.500 2.100 0l.4 7.700 1.300-6.700c.3-1.400 2.200-1.100 2 .4l-.7 7 1.700-4c.5-1.300 2.200-.7 1.800.7-.8 3-1.300 5.700-2.200 8.200-1 2.700-2.800 4.500-5.900 4.500z"/>';
const DRAWN = ['<circle cx="13" cy="13" r="7"/><circle cx="13" cy="13" r="4.600"/>', PALM, PALM.replace('/>', ' transform="translate(-3 0)"/>') + '<path d="M20 20h5m-2-2 2 2-2 2"/>'];
KINDS.forEach((t, i) => $('kinds').insertAdjacentHTML('beforeend', `<label class="tape"><input type="radio" name="kind" value="${i}">${t}</label>`));
SIZES.forEach((t, i) => $('sizes').insertAdjacentHTML('beforeend', `<label class="tape"><input type="radio" name="size" value="${i}"><svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${DRAWN[i]}</svg>${t}</label>`));
function fill() {
  const m = chosen, h = $('where'); h.innerHTML = ''; h.append(Object.assign(document.createElement('i'), { textContent: m.id }), m.name);
  for (const r of $('edit').elements) if (r.name === 'kind') { r.checked = !!m.said.kind && +r.value === m.kind; r.closest('label').hidden = GLASS.has(m.part) && (r.value === '1' || r.value === '3'); } else if (r.name === 'size') r.checked = !!m.said.size && +r.value === m.size;   // pressed is only what the customer said
  $('another').hidden = !beside; $('move').setAttribute('aria-pressed', moving); $('move').textContent = moving ? 'Stop moving' : 'Move';
}
$('edit').addEventListener('change', e => { const m = chosen, r = e.target; if (!m) return; if (mine(m)) say('This mark is yours now. The other example is gone.'); m[r.name] = +r.value; m.said[r.name] = true; if (r.name === 'kind') { m.come.x = 0; m.come.set(1, PRESS); } face(m); fill(); changed(true); });
$('edit').addEventListener('submit', e => { e.preventDefault(); const id = chosen?.id; choose(null); [...$('pins').children].find(b => +b.textContent.match(/\d+/)?.[0] === id)?.focus({ preventScroll: true }); });
$('move').addEventListener('click', () => { moving = !moving; fill(); if (moving) say('Touch the new place, or use the arrow keys.'); wake(); });
$('another').addEventListener('click', () => beside && add(beside));
$('remove').addEventListener('click', () => { const m = chosen; if (!m) return; marks = marks.filter(x => x !== m); renumber(m.id); choose(null); say(`Mark ${m.id} is removed.`); changed(true); scene.focus({ preventScroll: true }); });
function place(m, hit) { if (!hit || !called(hit.part, hit.p)) return false; if (mine(m)) say('This mark is yours now. The other example is gone.'); Object.assign(m, { p: hit.p, n: facing(hit), part: hit.part, name: called(hit.part, hit.p) }); if (GLASS.has(m.part) && (m.kind === 1 || m.kind === 3)) { m.kind = 2; if (m.said.kind) { m.said.kind = false; say('This part does not dent. Is it a scratch or a crack?'); } } return true; }
function nudge(m, dx, dy) { const [n, t, b] = frame(m), o = m.p.map((x, i) => x + n[i] * .5 + (t[i] * dx + b[i] * dy) * .03); if (place(m, find(o, n.map(x => -x)))) { face(m); fill(); changed(true); } }
function frame(m, at = turn.x) { const n = vec(m.n), t = m.n[1] > .86 ? new THREE.Vector3(Math.cos(at), 0, Math.sin(at)) : new THREE.Vector3(0, 1, 0).cross(n).normalize(); t.addScaledVector(n, -t.dot(n)).normalize(); return [n, t, n.clone().cross(t)].map(v => v.toArray()); }

// THE CAMERA stands still like a person in the booth; the car turns on its disc. near: 0 the whole car, 1 the mark in hand.
const FOV = 28, SPAN = 2 * Math.tan(FOV * Math.PI / 360), turn = spring(Math.PI * .98), tilt = spring(.115), near = spring(0), wide = spring(Math.log(.9)), spot = [spring(0), spring(.7), spring(0)], glow = spring(0);
let gl = null, cam, car, U, room, W = 1, H = 1, boxes = {}, hover = null, down = 0;
const closest = to => turn.to + Math.atan2(Math.sin(to - turn.to), Math.cos(to - turn.to));
function face(m) {
  const flat = Math.hypot(m.n[0], m.n[2]), up = m.n[1] > .93, off = m.n[0] * m.n[2] > 0 ? -.24 : .24; if (m.part === 2) turn.set(closest(-Math.PI / 2 + (m.p[2] > 0 ? .3 : -.3)), SHOW); else if (!up) turn.set(closest(off - Math.atan2(m.n[0], m.n[2])), SHOW);
  held = m; const first = near.x < .02; m.p.forEach((x, i) => { if (first) { spot[i].x = spot[i].to = x; spot[i].v = 0; } else spot[i].set(x, SHOW); }); if (first) wide.x = Math.log(wideOf(m)); wide.set(Math.log(wideOf(m)), SHOW); near.set(1, SHOW); tiltNear = clamp(Math.asin(clamp(m.n[1], -1, 1)) * .8 + .07, .02, 1.0);
}
let tiltNear = .1, held = null;
function view(name, how = SHOW) { if (chosen) choose(null); const v = VIEWS[name]; turn.set(name === 'roof' ? closest(Math.round(turn.to / Math.PI) * Math.PI) : closest(v[1]), how); tilt.set(name === 'roof' ? 1.12 : .115, how); }
const rect = id => { const r = $(id).getBoundingClientRect(), s = scene.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, w: r.width, h: r.height }; };
function measure() { const y = scrollY; boxes = { slot: rect('slot'), spot: rect('spot'), slot2: rect('slot2') }; boxes.slot.y = $('slot').offsetTop + $('slot').offsetHeight / 2; boxes.spot.y = $('spot').offsetTop + $('spot').offsetHeight / 2; boxes.slot2.y = $('slot2').offsetTop + $('slot2').offsetHeight / 2; }
const P = typeof THREE === 'undefined' ? null : new THREE.Vector3();
function aim(t, pitch, x, y, z, ppm, cx, cy, w, h) {
  const d = h / (SPAN * ppm), c = Math.cos(t), s = Math.sin(t); if (pitch < .3) pitch = Math.min(pitch, Math.asin(Math.min(1, 2.35 / d)));
  cam.position.set(x * c + z * s, y + Math.sin(pitch) * d, -x * s + z * c + Math.cos(pitch) * d); cam.rotation.set(-pitch, 0, 0); cam.aspect = w / h; cam.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h); cam.updateMatrixWorld(); U.eye.value.copy(cam.position); U.turn.value = car.rotation.y = t; U.px.value = 1 / ppm; car.updateMatrixWorld();
}
function fit(t, pitch, box) { const c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)), a = c * 4.2 + s * 2.05, b = 1.52 * Math.cos(pitch) + (s * 4.2 + c * 1.9) * Math.sin(pitch) * .82; return Math.min(box.w / a * (1 - .07 * s), box.h / b); }
// the board stands where the mirror in the panel looks when the car has arrived, so its lines run straight over the panel and bend in the dent
function board(m, t, pitch, strength) {
  if (!m || strength <= 0) { U.boardP.value.w = 0; return; }
  const n = vec(m.n).applyAxisAngle(UP, t), v = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)), r = n.clone().multiplyScalar(2 * n.dot(v)).sub(v).normalize(), k = WIDE[m.size] / .86, side = new THREE.Vector3(0, 1, 0).cross(r).normalize(); if (side.lengthSq() < .5) side.set(1, 0, 0);
  side.applyAxisAngle(r, .16); U.boardP.value.set(...vec(m.p).applyAxisAngle(UP, t).addScaledVector(r, 1.05 * k).toArray(), strength); U.boardN.value.set(r.x, r.y, r.z, k); U.boardU.value.set(side.x, side.y, side.z, 0);
}
function setMarks(list, tape, sizeShown) {
  U.marks.value = Math.min(MOST, list.length); U.tapeOn.value = tape ? 1 : 0;
  list.slice(0, MOST).forEach((m, i) => { U.mP.value[i].set(...m.p, m.kind); U.mN.value[i].set(...m.n, RADIUS[m.size]); U.mT.value[i].set(...(m.tag || [-1, .3, 1.1, 1])); U.mS.value[i].set(m.id, m.size, (sizeShown(m) ? 1 : 0) + (GLASS.has(m.part) ? 2 : 0), clamp(m.come.x, 0, 1.15)); });
}
let between = 0;
function draw(dt) {
  if (!ready) return false; let on = false; for (const s of [turn, tilt, near, wide, glow, ...spot]) on = s.step(dt) || on; for (const m of marks) on = m.come.step(dt) || on; if (!Number.isFinite(turn.x)) turn.x = turn.to;
  const f = clamp(near.x), go = innerWidth > 820 ? clamp((scrollY - H * .12) / (H * .7)) : 0, e = go * go * (3 - 2 * go), A = boxes.slot, B = boxes.slot2, S = boxes.spot;
  const lean = mix(tilt.x, .115, e), box = { x: mix(A.x, B.x, e), y: mix(A.y, B.y, e), w: mix(A.w, B.w, e), h: mix(A.h, B.h, e) }, far = Math.log(fit(turn.x, lean, box)), close = Math.log(S.w) - wide.x, ppm = Math.exp(mix(far, close, f));
  const stand_ = () => aim(turn.x, mix(lean, tiltNear, f), spot[0].x * f, mix(.70, spot[1].x, f), spot[2].x * f, ppm, mix(box.x, S.x, f), mix(box.y, S.y, f), W, H); stand_();
  U.lit.value.set(hover?.part || 0, hover?.side || 0, clamp(glow.x), hover?.up || 0); setMarks(marks, true, m => m === chosen && near.to === 1); board(held?.kind === 1 ? held : null, turn.to, tiltNear, f * f);
  gl.setRenderTarget(null); gl.render(room, cam); overlay();
  if (toPrint.length && !down && (!on || ++between % 5 === 0)) { print(toPrint.shift()); stand_(); on = true; }   // one photo at a time; the camera goes back at once, so a tap never meets the photo's view
  return on;
}
// one photo: the same car, the same marks, from where the visitor should stand
let film_, paper;
function print(f) {
  const p = prints.get(f.key); if (!p) return; const w = 264, h = 165, m = f.marks[0], k = 2; film_ ||= new THREE.WebGLRenderTarget(w * k, h * k, { depthBuffer: true, samples: 4 }); paper ||= new Uint8Array(w * k * h * k * 4);
  const come = marks.map(x => x.come.x), a = Math.atan2(m.n[0], m.n[2]); marks.forEach(x => { x.come.x = 1; }); U.lit.value.z = 0; const W2 = w * k, H2 = h * k, kind = f.key.split(' ')[0];
  if (kind === 'whole') { const s = sideOf(m), t = s === 'front' ? -Math.PI / 2 - .5 * (Math.sign(m.p[2]) || 1) * -1 : s === 'rear' ? Math.PI / 2 - .5 * (Math.sign(m.p[2]) || 1) : VIEWS[s][1] + (m.p[0] > 0 ? -.42 : .42) * (s === 'left' ? -1 : 1), up = m.n[1] > .75 ? .42 : .10; setMarks(f.marks, false, () => false); board(null); aim(t, up, 0, .72, 0, fit(t, up, { w: W2 * .93, h: H2 * .8 }), W2 / 2, H2 * .53, W2, H2); }
  else { const off = kind === 'panel' ? (m.p[0] * m.p[2] > 0 ? -.5 : .5) : m.n[0] * m.n[2] > 0 ? -.2 : .2, pitch = clamp(Math.asin(clamp(m.n[1], -1, 1)) * .8 + .03, .02, .9), n = f.marks.length, at = [0, 1, 2].map(i => f.marks.reduce((s, x) => s + x.p[i], 0) / n), t = Math.hypot(m.n[0], m.n[2]) < .35 ? (m.p[2] > 0 ? 0 : Math.PI) : off - a; const sees = kind === 'panel' ? 2.0 : wideOf(m) * .60; if (kind === 'close') { const c = frameAt(m, t), s = RADIUS[m.size] * .9; at.forEach((_, i) => at[i] += c[i] * s * (m.tag?.[3] || 1)); } setMarks(f.marks, false, () => kind === 'close'); board(kind === 'close' && m.kind === 1 ? m : null, t, pitch, 1); aim(t, pitch, ...at, W2 / sees, W2 / 2, H2 / 2, W2, H2); }
  gl.setRenderTarget(film_); gl.render(room, cam); gl.readRenderTargetPixels(film_, 0, 0, W2, H2, paper); gl.setRenderTarget(null); marks.forEach((x, i) => { x.come.x = come[i]; });
  const pen = p.canvas.getContext('2d'), img = pen.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) { const i = ((H2 - 1 - y * k) * W2 + x * k) * 4 + c; img.data[(y * w + x) * 4 + c] = (paper[i] + paper[i + 4] + paper[i - W2 * 4] + paper[i - W2 * 4 + 4]) / 4; } pen.putImageData(img, 0, 0);
}
const frameAt = (m, t) => m.n[1] > .86 ? [Math.cos(t), 0, Math.sin(t)] : (v => v.toArray())(new THREE.Vector3(0, 1, 0).cross(vec(m.n)).normalize());

// WHAT FLOATS OVER THE PICTURE: a name at the finger, and a button for the keyboard on every mark
const screen = (p) => { P.set(...p).applyAxisAngle(UP, turn.x); const ahead = P.clone().sub(cam.position); P.project(cam); return [(P.x + 1) / 2 * W, (1 - P.y) / 2 * H, ahead]; }, UP = P && new THREE.Vector3(0, 1, 0);
// where the tape sticks: beside the mark, and as far as it can on the mark's own panel, clear of gaps, handles and other marks.
// On a small part (a mirror, a lamp) there is no room beside the mark: from afar the tape sits on the part itself (tall < 0) and slides off the damage as one comes closer.
const PLACES = [[-1, .3], [-.9, 1], [-.9, -1], [0, 1.1], [0, -1.1], [1, .3], [.9, 1], [.9, -1]], tapeLong = px => clamp(px * 44, .058, .40);
const centre = (m, L, at) => { const [, t, b] = frame(m, at), r = RADIUS[m.size], [dx, dy, tall] = m.tag, k = tall < 0 ? clamp(2 - L * 10) : 1; return m.p.map((v, i) => v + (t[i] * dx * (r * 1.3 + L * .62) + b[i] * dy * (r * Math.abs(tall) + L * .42)) * k); };
function stick(m) {
  const tall = m.kind === 0 ? .55 : 1.1; if (!find || !boxes.slot) { m.tag = [-1, .3, tall, 1]; return; }
  const px = 1 / Math.min(fit(-2.49, .115, boxes.slot), innerWidth > 820 ? fit(-2.49, .115, boxes.slot2) : 1e9), far = tapeLong(px), key = [...m.p, m.size, m.kind, far.toFixed(3), ...marks.map(o => o.p[0] + o.p[1] + o.size)].join(); if (m.stuck === key) return; m.stuck = key;
  const up = m.n[1] > .86, turns = up ? [0, 1.57, 3.14, 4.71] : [0], back = m.n.map(v => -v); let best = -1e9, pick = null;
  for (const snug of [0, 1]) PLACES.forEach(([dx, dy], i) => { m.tag = [dx, dy, snug ? -tall : tall, dx > 0 ? -1 : 1]; let sum = -5 * snug * turns.length;
    for (const at of turns) for (const L of up ? [far] : [far, .09]) { const [n, t, b] = frame(m, at), c = centre(m, L, at); let s = 0;
      for (const x of [-.5, 0, .5]) for (const y of [-.32, 0, .32]) { const h = find(c.map((v, k) => v + (t[k] * x + b[k] * y) * L + n[k] * .4), back); if (!x && !y && h?.part !== m.part) s -= 9; if (!h) continue; const own = h.part === m.part && h.p[2] * m.p[2] >= (Math.abs(m.p[2]) > .3 ? 0 : -9), even = h.n[0] * n[0] + h.n[1] * n[1] + h.n[2] * n[2] > .8; s += own ? (even ? 1 : .35) : -.6; if (own && !x && !y) s += 3; }
      for (const o of marks) if (o !== m) { const q = o.p.map((v, k) => v - c[k]), u = Math.abs(q[0] * t[0] + q[1] * t[1] + q[2] * t[2]), w = Math.abs(q[0] * b[0] + q[1] * b[1] + q[2] * b[2]), r = RADIUS[o.size]; if (Math.hypot(...q) < 1 && u < r + L * .5 && w < r * .7 + L * .31) s -= 4; if (o.tag) { const e = centre(o, L, at).map((v, k) => v - c[k]); if (Math.hypot(...e) < L * 1.05) s -= 4; } }
      sum += s * (L === far ? 1 : .4); }
    if (sum / turns.length - i * .05 > best) { best = sum / turns.length - i * .05; pick = m.tag; } });
  m.tag = pick;
}
const seen = m => { const n = vec(m.n).applyAxisAngle(UP, turn.x), p = vec(m.p).applyAxisAngle(UP, turn.x); return n.dot(cam.position.clone().sub(p).normalize()) > .06; };
function tagTo(x, y) { const tag = $('name'), w = tag.offsetWidth; tag.style.transform = `translate(${clamp(x - w / 2, 8, W - w - 8)}px,${Math.max(8, y - 58)}px)`; }
function overlay() {
  if (tagAt) tagTo(...screen(tagAt)); document.body.classList.toggle('above', tilt.to > .45);
  [...$('pins').children].forEach((b, i) => { const m = marks[i]; if (!m) return; const [x, y] = screen(m.p); b.style.transform = `translate(${clamp(x, 26, W - 26).toFixed(1)}px,${clamp(y, 26, H - 26).toFixed(1)}px)`; });
  const deg = Math.round(((-turn.x * 180 / Math.PI) % 360 + 360) % 360) % 360, s = Object.keys(VIEWS).find(k => tilt.to > .5 ? k === 'roof' : k !== 'roof' && Math.cos(turn.x - VIEWS[k][1]) > .7072) || 'front'; if (scene.dataset.side !== s) { scene.dataset.side = s; scene.setAttribute('aria-valuetext', VIEWS[s][0]); for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.view === s); } scene.setAttribute('aria-valuenow', deg);
}
function pins() { const box = $('pins'); while (box.children.length > marks.length) box.lastChild.remove(); marks.forEach((m, i) => { let b = box.children[i]; if (!b) { b = document.createElement('button'); b.type = 'button'; box.append(b); b.addEventListener('click', () => choose(marks[[...box.children].indexOf(b)], true)); b.addEventListener('focus', () => { if (b.matches(':focus-visible') && !chosen) { const m = marks[[...box.children].indexOf(b)]; turn.set(closest(.1 - Math.atan2(m.n[0], m.n[2]))); } }); } b.textContent = `Mark ${m.id}`; b.setAttribute('aria-label', `Mark ${m.id}, ${tells(m)}. Change it.`); }); }

// THE FINGER
const at = e => { const r = scene.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function touch(x, y) { for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [11, 11], [-11, -11], [11, -11], [-11, 11]]) { const h = ray(x + a, y + b); if (h && called(h.part, h.p)) return h; } return null; }   // a finger on a gap means the panel beside it
function ray(x, y) { if (!find) return null; const o = cam.position.clone(), d = new THREE.Vector3(x / W * 2 - 1, 1 - y / H * 2, .5).unproject(cam).sub(o).normalize(); o.applyAxisAngle(UP, -turn.x); d.applyAxisAngle(UP, -turn.x); return find(o.toArray(), d.toArray()); }
const ppmNow = () => 1 / U.px.value;
// the name of the touched panel, if there is one: on another panel than the mark's only the tape and the damage itself count as the mark
function markAt(x, y, name) { let best = null, far = 1e9; const L = tapeLong(U.px.value); for (const m of marks) { if (!seen(m)) continue; const r = RADIUS[m.size], c = centre(m, L), [tx, ty] = screen(c), [mx, my] = screen(m.p), d = Math.min(Math.hypot(tx - x, ty - y) - 6, Math.hypot(mx - x, my - y) - Math.min(30, r * ppmNow() * .8)); if (d < (name && name !== m.name ? 4 : 24) && d < far) { far = d; best = m; } } return best; }
let tagAt = null;                                                      // while the page shows itself, the name stays at its panel
function point(hit, x, y) {
  tagAt = null;
  const name = hit ? called(hit.part, hit.p) : ''; scene.classList.toggle('on', !!name); const tag = $('name'); tag.style.opacity = name ? 1 : 0; if (name) { tag.textContent = name; tagTo(x, y); }
  if (name) { const up = hit.part === 6 && hit.p[1] > .97, roof = name === 'Roof'; hover = { part: roof ? 8 : hit.part, side: roof || /^[A-Z][a-z]+$/.test(PART[hit.part]) || hit.part === 1 || hit.part === 10 || hit.part === 17 ? 0 : Math.sign(hit.p[2]), up: up && hit.p[0] > .15 ? 1 : 0, name }; glow.set(1, HAND_); } else glow.set(0, HAND_); wake();
}
const HAND_ = [16, 1];
let from = null;
function hands() {
  scene.addEventListener('pointerdown', e => { if (e.button) return; const [x, y] = at(e), m = markAt(x, y); down = 1; from = { turn: turn.x, tilt: tilt.x, mark: chosen && m === chosen ? m : null, last: x, time: e.timeStamp, speed: 0 }; const hit = touch(x, y); if (hit && !m) point(hit, x, y); });
  for (const t of ['pointerup', 'pointercancel']) scene.addEventListener(t, () => { down = 0; if (from?.moved && !from.mark && !chosen && !calmNow()) turn.set(turn.to + clamp(from.speed * 170, -1.5, 1.5), [4, 1]); if (from?.moved && from.mark) { fill(); face(from.mark); changed(true); } from = null; wake(); });
  drag(scene, (e, dx, dy) => {
    if (!from) return; const [x, y] = at(e); $('name').style.opacity = 0;
    if (from.mark) { from.moved = true; const hit = touch(x, y); if (place(from.mark, hit)) { point(hit, x, y); fill(); } return; }
    if (!from.moved) { from.moved = true; glow.set(0, HAND_); } const k = chosen ? 1 / (ppmNow() * 1.6) : 1.15 / (boxes.slot.w / 4.2 * 1.35); turn.set(from.turn + dx * k, HAND); if (e.pointerType === 'mouse' && !chosen) tilt.set(clamp(from.tilt + dy * .004, .03, 1.15), HAND);
    const ms = Math.max(1, e.timeStamp - from.time); from.speed = mix(from.speed, (x - from.last) * k / ms, .4); from.last = x; from.time = e.timeStamp;
  }, e => {
    const [x, y] = at(e), hit = touch(x, y), m = markAt(x, y, hit && called(hit.part, hit.p)); if (e.pointerType !== 'mouse') setTimeout(() => { $('name').style.opacity = 0; glow.set(0, HAND_); }, 900);
    if (moving && chosen) { if (place(chosen, hit)) { moving = false; face(chosen); fill(); changed(true); } return; }
    if (m && m !== chosen) { choose(m); beside = hit; return fill(); } if (hit && called(hit.part, hit.p)) return m ? null : add(hit); if (chosen) return choose(null); turn.set(turn.to + (x > boxes.slot.x ? -.8 : .8));
  });
  scene.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !down) { const [x, y] = at(e); point(e.target.closest('button') ? null : touch(x, y), x, y); } }); scene.addEventListener('pointerleave', () => point(null));
}
scene.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (e.target !== scene || !k) return; if (k[0]) { e.preventDefault(); turn.set(turn.to - k[0] * Math.PI / 12, PRESS); } });
$('edit').addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (moving && chosen && k) { e.preventDefault(); nudge(chosen, ...k); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && chosen) { moving ? (moving = false, fill()) : choose(null); } });
$('views').addEventListener('click', e => { const b = e.target.closest('button'); if (b) view(b.dataset.view); });

// THE SHEET
$('panel').append(...LIST.map(([n]) => new Option(n))); $('panel').value = 'Left front door';
$('panel').addEventListener('change', () => { inList = true; L.write(); });
$('put').addEventListener('click', () => { inList = false; const l = LIST.find(x => x[0] === $('panel').value), n = marks.filter(m => !m.example && m.name === l[0]).length; let hit = ready ? look(...l.slice(1)) : null; if (hit && n) hit = look(l[1], l[2] + [.12, -.12, .2, -.2][n % 4] * .8, l[3] + [.05, -.05][n % 2], l[4]) || hit; if (hit && called(hit.part, hit.p) !== l[0]) hit = look(...l.slice(1)); add(hit || stand(l), { name: l[0] }); scrollTo({ top: 0 }); $('where').focus({ preventScroll: true }); });
document.querySelectorAll('[name=insured]').forEach(r => r.addEventListener('change', () => { insured = r.value; $('insurer').hidden = insured !== 'yes'; L.mine('insured'); lead(); }));
$('car').addEventListener('input', () => { L[$('car').value.trim() ? 'mine' : 'drop']('car'); lead(); });
$('clean').addEventListener('click', () => { inList = false; choose(null); marks = []; next = 1; taken.clear(); changed(true); $('told').textContent = $('own').value.trim() ? 'The car is clean. Your own words are still in the message.' : 'The car is clean.'; });
const who = () => ['name', 'phone'].map(k => $('who-' + k).value.trim()).filter(Boolean).join(', '), letter = () => (who() && 'From: ' + who() + '\n\n') + $('text').value;   // name and phone go on top of the message and are stored nowhere
$('text').addEventListener('copy', e => { if ($('text').selectionEnd - $('text').selectionStart === $('text').value.length) { e.clipboardData.setData('text/plain', letter()); e.preventDefault(); } });   // the whole text copied by hand brings the name along
$('copy').addEventListener('click', async () => { const box = $('text'); if (!box.value.trim()) { $('told').textContent = 'There is nothing to copy yet. Mark the damage first.'; return; } let ok = false; try { await navigator.clipboard.writeText(letter()); ok = true; } catch { box.focus(); box.select(); try { ok = document.execCommand('copy'); } catch {} } $('told').textContent = ok ? 'Copied. Nothing was sent.' : 'This browser did not let the page copy. The text is marked: copy it by hand.'; });
// Send opens the phone's own share menu (messages, mail, any chat) with the words written; without one it copies and opens the messages app. The guest picks the person and presses send there, never this page.
const shares = !!navigator.share; $('share').hidden = !shares && !matchMedia('(pointer: coarse)').matches; $('copy').textContent = $('share').hidden ? 'Copy the message' : 'Copy'; $('copy').classList.toggle('dark', $('share').hidden);
$('share').onclick = () => { if (!$('text').value.trim()) { $('told').textContent = 'There is nothing to send yet. Mark the damage first.'; return; } if (shares) navigator.share({ text: letter() }).catch(e => { if (e.name !== 'AbortError') $('copy').click(); }); else { $('copy').click(); location.href = 'sms:?&body=' + encodeURIComponent(letter()); } };

// START
document.title = `Show the damage on the car – ${SAMPLE.business} (example)`;
function without() { document.body.classList.add('flat'); for (const n of [...scene.attributes].map(x => x.name)) if (n !== 'id') scene.removeAttribute(n); $('nopicture').hidden = false; $('views').hidden = true; document.querySelector('h1').textContent = 'Choose the panel. Get the list.'; if (!L.load()) for (const s of SAMPLE.marks) make(stand(LIST.find(l => l[0] === s.at)), { name: s.at, kind: s.kind, size: s.size, example: true }); changed(); }
async function start() {
  try { gl = new THREE.WebGLRenderer({ canvas: scene.querySelector('canvas'), antialias: true, powerPreference: 'high-performance' }); if (typeof DecompressionStream === 'undefined') throw 0; } catch { gl = null; return without(); }
  gl.toneMapping = THREE.NoToneMapping; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.setClearColor(0xd9dddd); cam = new THREE.PerspectiveCamera(FOV, 1, .05, 90);
  const [parts] = await Promise.all([unpack(CAR), document.fonts.load('700 60px Sora', 'Aa1').catch(() => {})]), v4 = () => Array.from({ length: MOST }, () => new THREE.Vector4());
  U = { turn: { value: 0 }, px: { value: .004 }, eye: { value: new THREE.Vector3() }, floorMap: { value: parts.shade }, ink: { value: letters(SAMPLE.business) }, sign_: { value: new THREE.Vector2(0, .5) }, paint: { value: new THREE.Color(.0022, .046, .056) }, clearPane: { value: 0 }, tapeOn: { value: 1 }, lit: { value: new THREE.Vector4() }, marks: { value: 0 }, boardP: { value: new THREE.Vector4() }, boardN: { value: new THREE.Vector4() }, boardU: { value: new THREE.Vector4() }, mP: { value: v4() }, mN: { value: v4() }, mS: { value: v4() }, mT: { value: v4() } };
  const mat = (vertexShader, fragmentShader, o) => new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, ...o }), body = mat(CARV, CARF, { side: THREE.DoubleSide }), pane = mat(CARV, CARF, { uniforms: { ...U, clearPane: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  room = new THREE.Scene(); car = new THREE.Group(); room.add(car); car.add(new THREE.Mesh(parts.half, body), new THREE.Mesh(parts.whole, body), new THREE.Mesh(parts.glass, pane)); for (const m of car.children) m.frustumCulled = false;
  room.add(new THREE.Mesh(new THREE.BoxGeometry(12.4, 3.35, 45).translate(0, 1.675, 18.8), mat(ROOMV, ROOMF, { side: THREE.BackSide }))); room.add(new THREE.Mesh(workshop(), body)); find = finder([parts.half, parts.whole, parts.glass]);
  surface(gl.domElement, (w, h, r) => { W = w; H = h; gl.setPixelRatio(r); gl.setSize(w, h, false); measure(); marks.forEach(stick); }); addEventListener('scroll', wake, { passive: true }); ready = true; hands(); loop(draw);
  if (L.load()) { changed(); turn.x = turn.to = -Math.PI * .5 - .8; if (marks.length) say('Your marks are still here.'); return; }
  sample(0); marks[0].come.x = 1; changed(); const rest = -Math.PI * .5 - .92; turn.x = turn.to = rest - 1.35;
  show([500, () => { turn.set(closest(rest), [2.5, 1]); }], [1900, () => { const m = SAMPLE.marks[1], hit = look('s', m.x, m.y, -1), [x, y] = screen(hit.p); point(hit, x, y); tagAt = hit.p; }], [3000, () => { turn.set(closest(rest)); point(null); if (marks.length < 2 && marks[0]?.example) { sample(1); changed(); } }]);
}
start();
