"use strict";

const get = (id) => document.getElementById(id);
const stains = LEAK_GUIDE.stains;
const fields = LEAK_GUIDE.fields;
const spots = [...document.querySelectorAll(".spot")];
const openButtons = [...document.querySelectorAll("[data-open]")];
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const state = {
  viewed: "middle",
  chosen: null,
  lift: 47,
  showing: true,
  frame: 0,
  timer: 0,
  opener: null
};

function elevation(height) {
  state.lift = height;
  get("roofAssembly").setAttribute("transform", "translate(0 " + -height + ")");
  const { source, waypoint, end } = stains[state.viewed];
  const sy = source[1] - height;
  const knee = Math.max(sy + 6, waypoint[1] - height * 0.64);
  const trace = [
    "M", source[0], sy,
    "L", waypoint[0], knee,
    "L", waypoint[0], waypoint[1],
    "L", end[0], end[1]
  ].join(" ");
  get("traceBack").setAttribute("d", trace);
  get("traceLine").setAttribute("d", trace);
  for (const id of ["sourceRing", "sourceCore"]) {
    get(id).setAttribute("cx", source[0]);
    get(id).setAttribute("cy", sy);
  }
}

function liftRoof(target) {
  cancelAnimationFrame(state.frame);
  if (motion.matches || document.hidden) {
    elevation(target);
    return;
  }
  const start = state.lift;
  const when = performance.now();
  function step(now) {
    const t = Math.min(1, (now - when) / 490);
    elevation(start + (target - start) * (1 - Math.pow(1 - t, 3)));
    if (t < 1) state.frame = requestAnimationFrame(step);
  }
  state.frame = requestAnimationFrame(step);
}

function viewStain(key, userChoice, target) {
  state.viewed = key;
  if (userChoice) state.chosen = key;
  const info = stains[key];
  for (const spot of spots) {
    const match = spot.dataset.stain === key;
    spot.classList.toggle("example-spot", match && !state.chosen);
    spot.setAttribute("aria-pressed", String(spot.dataset.stain === state.chosen));
  }
  const prefix = state.chosen ? "Your mark " : "Sample ";
  get("selection").textContent = prefix + info.badge + " / " + info.name;
  get("photoTitle").textContent = info.photo;
  get("photoDetail").textContent = info.detail;
  get("drawing-desc").textContent = "A blue dashed line shows an illustrative route to ceiling position " + info.badge + ", " + info.name + ".";
  elevation(state.lift);
  liftRoof(target);
}

// One short, explicitly marked demonstration. It never writes to the enquiry.
function stopShow() {
  if (!state.showing) return;
  state.showing = false;
  clearTimeout(state.timer);
  cancelAnimationFrame(state.frame);
}

for (const event of ["pointerdown", "keydown", "wheel", "touchstart"]) {
  window.addEventListener(event, stopShow, { capture: true, passive: true, once: true });
}

if (!motion.matches) {
  state.timer = window.setTimeout(() => {
    if (!state.showing || document.hidden) return;
    viewStain("wall", false, 65);
    state.timer = window.setTimeout(() => {
      if (!state.showing) return;
      viewStain("middle", false, 47);
      state.showing = false;
    }, 1500);
  }, 740);
} else {
  state.showing = false;
}

motion.addEventListener("change", () => {
  stopShow();
  cancelAnimationFrame(state.frame);
  elevation(state.chosen ? 65 : 47);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopShow();
});

for (const spot of spots) {
  spot.addEventListener("click", () => {
    stopShow();
    const key = spot.dataset.stain;
    // The chosen detail determines the opening; taps are never a leak diagnosis.
    const heights = { wall: 61, middle: 69, corner: 66 };
    viewStain(key, true, heights[key]);
    updateMessage();
  });
}

function makeFields() {
  const form = get("details");
  for (const item of fields) {
    const label = document.createElement("label");
    label.className = "field";
    const title = document.createElement("span");
    title.textContent = item.label;
    const control = document.createElement(item.choices ? "select" : "input");
    control.id = item.id;
    control.name = item.id;
    if (item.choices) {
      control.add(new Option("Leave blank", ""));
      for (const choice of item.choices) control.add(new Option(choice, choice));
    } else {
      control.type = "text";
      control.maxLength = 72;
      control.placeholder = item.hint;
    }
    label.append(title, control);
    form.append(label);
  }
  form.addEventListener("input", updateMessage);
  form.addEventListener("change", updateMessage);
  form.addEventListener("submit", (event) => event.preventDefault());
}

function buildMessage() {
  const lines = [LEAK_GUIDE.greeting];
  const missing = [];
  if (state.chosen) lines.push("Ceiling mark: " + stains[state.chosen].note + ".");
  for (const item of fields) {
    const value = get(item.id).value.trim().replace(/\s+/g, " ");
    if (value) lines.push(item.key + ": " + value);
    else missing.push(item.missing);
  }
  if (missing.length) lines.push("Not said yet: " + missing.join(", ") + ".");
  return lines.join("\n");
}

function updateMessage() {
  const message = buildMessage();
  get("message").textContent = message;
  get("emailLink").href = "mailto:?subject=Roofing%20enquiry&body=" + encodeURIComponent(message);
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  get("smsLink").href = "sms:" + (ios ? "&" : "?") + "body=" + encodeURIComponent(message);
  get("feedback").textContent = "";
  get("clearSpot").hidden = !state.chosen;
}

function openNote(opener) {
  stopShow();
  state.opener = opener;
  get("explorer").hidden = true;
  get("notepad").hidden = false;
  updateMessage();
  window.scrollTo(0, 0);
  get("noteHeading").focus({ preventScroll: true });
}

for (const button of openButtons) {
  button.addEventListener("click", () => openNote(button));
}
get("back").addEventListener("click", () => {
  get("explorer").hidden = false;
  get("notepad").hidden = true;
  const visible = openButtons.find((button) => button.offsetWidth > 0);
  const target = state.opener?.offsetWidth ? state.opener : visible;
  window.scrollTo(0, 0);
  target?.focus({ preventScroll: true });
});
get("clearSpot").addEventListener("click", () => {
  state.chosen = null;
  viewStain("middle", false, 47);
  updateMessage();
  get("room").focus();
});

function manualCopy() {
  const range = document.createRange();
  range.selectNodeContents(get("message"));
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  try {
    if (document.execCommand("copy")) return true;
  } catch {
    // A denied clipboard leaves the exact text highlighted for a manual copy.
  }
  return false;
}
get("copy").addEventListener("click", async () => {
  let copied = false;
  try {
    if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(buildMessage());
    copied = true;
  } catch {
    copied = manualCopy();
  }
  get("feedback").textContent = copied ? "Message copied." : "Message selected. Use your device’s Copy command.";
});

makeFields();
updateMessage();
