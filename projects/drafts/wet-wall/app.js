"use strict";
const el = id => document.getElementById(id);
const state = defaultState();
const dialog = el("message");
const media = window.matchMedia("(prefers-reduced-motion: reduce)");
let runningDemo = false;
let gesture = null;
let demoDelay = 0;
let demoFrame = 0;
let lastOpener = null;
let cachedOriginal = "";
let editedDraft = "";
const fmt = n => (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2);
const label = key => BATH.fittings[key].name.toLowerCase();
for (const [id, options] of Object.entries(BATH.options)) {
  for (const value of options) el(id).add(new Option(value,value));
}
function offset(key) {
  const f = footprint(state,key);
  return BATH.fittings[key].axis === "x" ? f.x : f.y;
}
function hasKeep(key) {
  return !moved(state,key) && (state.known.has(key) || el("keep-rest").checked);
}
function paint() {
  const selected = state.selected;
  const fit = BATH.fittings[selected];
  const n = FITS.filter(key=>moved(state,key)).length;
  el("drawing").innerHTML = drawRoom(state);
  el("room-label").textContent = (state.roomKnown ? "Your size" : "Sample") + " · " + fmt(state.width) + " × " + fmt(state.depth) + " m";
  el("runs-value").textContent = String(n).padStart(2,"0");
  el("patch-value").innerHTML = clearPatch(state).area.toFixed(2) + " <small>m²</small>";
  el("position-label").textContent = "Along the " + fit.wall;
  el("position-value").textContent = fmt(offset(selected)) + " m";
  el("position").value = Math.round(state.at[selected] * 1000);
  el("position").setAttribute("aria-valuetext", fmt(offset(selected)) + " metres along the " + fit.wall);
  for (const button of document.querySelectorAll("[data-select]")) {
    button.setAttribute("aria-pressed",String(button.dataset.select === selected));
  }
  const changed = moved(state,selected);
  const held = hasKeep(selected);
  el("keep-one").textContent = changed ? "Undo " + label(selected) + " move" : held ? "Unmark " + label(selected) : "Keep " + label(selected) + " here";
  const note = runningDemo ? "Example move" : changed ? "Move in enquiry" : held ? "Stays in enquiry" : "Sample position";
  if (el("state-note").textContent !== note) el("state-note").textContent = note;
}
function stopDemo() {
  clearTimeout(demoDelay);
  cancelAnimationFrame(demoFrame);
  if (runningDemo) {
    runningDemo = false;
    state.at.shower = BATH.fittings.shower.start;
    paint();
  }
}
/* Once interrupted, the demonstration never resumes. It never edits the brief. */
for (const type of ["pointerdown","keydown","wheel","touchstart"]) {
  window.addEventListener(type,stopDemo,{capture:true,passive:true,once:true});
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopDemo();
});
if (media.addEventListener) media.addEventListener("change",stopDemo);
if (!media.matches && !document.hidden) {
  demoDelay = window.setTimeout(() => {
    runningDemo = true;
    const start = performance.now();
    let lastDraw = -100;
    const loop = now => {
      const t = (now - start) / 1850;
      if (t >= 1) {
        stopDemo();
        return;
      }
      if (now - lastDraw >= 35) {
        const f = Math.min(1, t / .37, (1-t) / .37);
        state.at.shower = .55 * f * f * (3-2*f);
        paint();
        lastDraw = now;
      }
      demoFrame = requestAnimationFrame(loop);
    };
    demoFrame = requestAnimationFrame(loop);
  },730);
}
function selectFit(key) {
  state.selected = key;
  paint();
}
for (const button of document.querySelectorAll("[data-select]")) {
  button.addEventListener("click",() => selectFit(button.dataset.select));
}
function moveTo(key,target) {
  const before = state.at[key];
  shift(state,key,target);
  if (moved(state,key)) state.known.add(key);
  else if (before !== state.at[key]) state.known.delete(key);
  paint();
  if (Math.abs(state.at[key] - clamp(target,0,1)) > .02) el("state-note").textContent = "Another fitting is there";
}
el("position").addEventListener("input",event=>moveTo(state.selected,Number(event.target.value)/1000));
el("keep-one").addEventListener("click",()=>{
  const key = state.selected;
  if (moved(state,key)) {
    const original = BATH.fittings[key].start;
    if (!fitsHere(state,key,original)) {
      el("state-note").textContent = "Original spot is occupied";
      return;
    }
    state.at[key] = original;
    state.known.delete(key);
  } else if (hasKeep(key)) {
    if (el("keep-rest").checked) {
      for (const other of FITS) if (!moved(state,other)) state.known.add(other);
      el("keep-rest").checked = false;
    }
    state.known.delete(key);
  } else {
    state.known.add(key);
  }
  paint();
});
const model = el("model");
function svgPoint(event) {
  const point = model.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  return point.matrixTransform(model.getScreenCTM().inverse());
}
model.addEventListener("pointerdown",event=>{
  const node = event.target.closest("[data-fitting]");
  if (!node || gesture || event.button !== 0) return;
  const key = node.dataset.fitting;
  gesture = { id:event.pointerId,key,origin:svgPoint(event),start:state.at[key] };
  model.setPointerCapture(event.pointerId);
  selectFit(key);
  event.preventDefault();
});
function followPointer(event) {
  if (!gesture || event.pointerId !== gesture.id) return;
  const {key,origin,start} = gesture;
  const here = svgPoint(event);
  const fit = BATH.fittings[key];
  const span = fit.axis === "x" ? state.width - fit.size[0] : state.depth - fit.size[1];
  const {scale} = makeProjector(state);
  const axis = fit.axis === "x" ? [141*scale,56*scale] : [-132*scale,68*scale];
  const delta = ((here.x-origin.x)*axis[0] + (here.y-origin.y)*axis[1]) / (axis[0]**2 + axis[1]**2);
  if (Math.abs(delta) < .018 && state.at[key] === start) return;
  moveTo(key,Math.round((start + delta/span)*100)/100);
}
model.addEventListener("pointermove",followPointer);
/* A quick flick can reach pointerup before any intermediate move event. */
model.addEventListener("pointerup",followPointer);
for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
  model.addEventListener(type,event=>{
    if (gesture && event.pointerId === gesture.id) gesture = null;
  });
}
el("set-size").addEventListener("click",()=>{
  const w = el("room-width");
  const d = el("room-depth");
  if (!w.value || !d.value || !w.checkValidity() || !d.checkValidity()) {
    el("size-status").textContent = "Use numbers from 1.90 to 5.00 m, to two decimal places. You can also edit the final message.";
    return;
  }
  const probe = {...state,width:Number(w.value),depth:Number(d.value)};
  const startProbe = {...probe, at:defaultState().at};
  if (!FITS.every(key=>fitsHere(probe,key,probe.at[key]) && fitsHere(startProbe,key,startProbe.at[key]))) {
    el("size-status").textContent = "The fittings overlap at that size. Adjust the sketch, or put your measurements in the final message.";
    return;
  }
  state.width = probe.width;
  state.depth = probe.depth;
  state.roomKnown = true;
  el("size-status").textContent = "Your size is in the sketch and enquiry.";
  paint();
});
for (const id of ["room-width","room-depth"]) {
  el(id).addEventListener("input",()=>{
    el("size-status").textContent = "Press Use this size to update the sketch and enquiry.";
  });
}
el("keep-rest").addEventListener("change",paint);
function joinNames(names) {
  if (names.length < 2) return names.join("");
  return names.slice(0,-1).join(", ") + " and " + names[names.length-1];
}
function buildMessage() {
  const lines = ["Hi, could you give me a rough price or arrange a visit for a bathroom renovation?"];
  const missing = [];
  if (state.roomKnown) lines.push("Room: " + fmt(state.width) + " × " + fmt(state.depth) + " m (inside dimensions).");
  else missing.push("room size");
  const stationary = [];
  const changes = [];
  const undecided = [];
  for (const key of FITS) {
    const fit = BATH.fittings[key];
    if (moved(state,key) && state.known.has(key)) {
      const after = footprint(state,key);
      const before = footprint(state,key,fit.start);
      const delta = after[fit.axis] - before[fit.axis];
      const direction = fit.axis === "x" ? delta>0?"right":"left" : delta>0?"front":"back";
      changes.push(label(key) + " " + fmt(Math.abs(delta)) + " m towards the " + direction + " along the " + fit.wall);
    } else if (hasKeep(key)) stationary.push(label(key));
    else undecided.push(label(key));
  }
  if (stationary.length) lines.push("Keep in place: " + joinNames(stationary) + ".");
  if (changes.length) lines.push("Proposed moves from the sketch: " + changes.join("; ") + ".");
  if (undecided.length) missing.push("whether to keep or move the " + joinNames(undecided));
  for (const [id,title] of [["floor","Floor type"],["age","House age"],["photos","Photos"]]) {
    if (el(id).value) lines.push(title + ": " + el(id).value + ".");
    else missing.push(title.toLowerCase());
  }
  if (missing.length) lines.push("Not said yet: " + missing.join("; ") + ".");
  return lines.join("\n");
}
function syncLinks() {
  const body = encodeURIComponent(el("draft").value);
  el("mail").href = "mailto:?subject=" + encodeURIComponent("Bathroom renovation enquiry") + "&body=" + body;
  /* iOS Messages and Android SMS handlers expect different body delimiters. */
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
  el("text").href = "sms:" + (apple ? "&" : "?") + "body=" + body;
}
function openReview(event) {
  stopDemo();
  lastOpener = event.currentTarget;
  const fresh = buildMessage();
  el("draft").value = cachedOriginal === fresh && editedDraft ? editedDraft : fresh;
  cachedOriginal = fresh;
  editedDraft = el("draft").value;
  syncLinks();
  el("copy-status").textContent = "Nothing is sent or stored by this page.";
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute("open","");
  el("back").focus();
}
function closeReview() {
  if (dialog.close) dialog.close();
  else dialog.removeAttribute("open");
  if (lastOpener) lastOpener.focus();
}
el("review").addEventListener("click",openReview);
el("review-notes").addEventListener("click",openReview);
el("back").addEventListener("click",closeReview);
el("draft").addEventListener("input",()=>{
  editedDraft = el("draft").value;
  syncLinks();
});
el("copy").addEventListener("click",async()=>{
  const field = el("draft");
  try {
    if (!navigator.clipboard) throw new Error("No clipboard API");
    await navigator.clipboard.writeText(field.value);
    el("copy-status").textContent = "Message copied.";
  } catch {
    field.focus();
    field.select();
    try {
      const ok = document.execCommand("copy");
      el("copy-status").textContent = ok ? "Message copied." : "Message selected. Choose Copy on your device.";
    } catch {
      el("copy-status").textContent = "Message selected. Choose Copy on your device.";
    }
  }
});
paint();
