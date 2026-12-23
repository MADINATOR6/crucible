// Defensive normalisation for data that did not come straight from this app's own code: a restored backup,
// or anything read back from storage. It rebuilds the programme and settings from known fields only, coerces
// every value to its expected type (numbers stay finite numbers, text stays capped text) and drops what does
// not fit. The views rely on this: a restored file can never smuggle markup or a thrown error into them.
import { ACTIVITIES, EVERYDAY } from '../core/calories.js';
import { PACES } from '../core/targets.js';
import { UNITS } from '../core/foods.js';

export const LIMITS = { blocks: 100, weeks: 200, days: 14, entries: 120, sets: 120, cues: 20, items: 500 };
const TEXT_MAX = 2000;

export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e9 ? v : null);
const int = (v) => (Number.isInteger(v) && Math.abs(v) < 1e9 ? v : null);
const str = (v, max = TEXT_MAX) => (typeof v === 'string' ? v.slice(0, max) : v == null ? null : String(v).slice(0, max));
const text = (v, max = TEXT_MAX) => str(v, max) ?? '';
const bool = (v) => v === true;
const unit = (v) => (v === 'lb' ? 'lb' : 'kg');

/** 'YYYY-MM-DD' that is a real calendar date (rejects 2026-02-30). */
export function isStrictDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

const weight = (w) => (isObj(w) && num(w.value) !== null && w.value > 0 ? { value: w.value, unit: unit(w.unit), raw: str(w.raw, 100) } : null);

function cleanSet(s, index) {
  if (!isObj(s)) return null;
  const range = isObj(s.loadRange) && num(s.loadRange.min) !== null && num(s.loadRange.max) !== null
    ? { min: s.loadRange.min, max: s.loadRange.max, unit: unit(s.loadRange.unit) } : null;
  const al = isObj(s.actualLoad) && num(s.actualLoad.value) !== null && s.actualLoad.value > 0 ? { value: s.actualLoad.value, unit: unit(s.actualLoad.unit) } : null;
  return {
    index: int(s.index) ?? index + 1,
    repsMin: int(s.repsMin), repsMax: int(s.repsMax), repsRaw: str(s.repsRaw, 100),
    targetRpe: num(s.targetRpe), load: weight(s.load), loadRange: range,
    actualRpe: num(s.actualRpe), actualReps: int(s.actualReps), actualLoad: al,
    coachComment: str(s.coachComment), athleteComment: str(s.athleteComment),
    completed: bool(s.completed),
    source: isObj(s.source) ? { sheet: text(s.source.sheet, 100), row: int(s.source.row) ?? 0, col: int(s.source.col) ?? 0 } : { sheet: '', row: 0, col: 0 },
    warnings: arr(s.warnings, 30).map((w) => text(w, 60)),
    ...(isObj(s.gen) ? { gen: cleanGen(s.gen) } : {}),
  };
}

// Metadata the block generator attaches to each planned set so unfinished weeks can be re-loaded later.
// reps is a number, or [min, max] for a rep range (accessories, and main lifts the coach wrote as a range).
function genReps(v) {
  if (Array.isArray(v)) { const lo = int(v[0]), hi = int(v[1]); return v.length === 2 && lo !== null && hi !== null && lo >= 1 && hi >= lo && hi <= 100 ? [lo, hi] : null; }
  return int(v);
}
function cleanGen(g) {
  const b = g.backoff;
  const backoff = isObj(b) && num(b.drop) !== null && b.drop >= 0.03 && b.drop <= 0.30
    && int(b.topReps) !== null && b.topReps >= 1 && b.topReps <= 12
    && num(b.topRpe) !== null && b.topRpe >= 6 && b.topRpe <= 10
    && (b.rpeCap == null || (num(b.rpeCap) !== null && b.rpeCap >= 6 && b.rpeCap <= 10))
    ? { drop: b.drop, topReps: b.topReps, topRpe: b.topRpe, rpeCap: b.rpeCap ?? null } : null;
  return { slotId: text(g.slotId, 20), kind: text(g.kind, 20), family: ['squat', 'bench', 'deadlift'].includes(g.family) ? g.family : null,
    reps: genReps(g.reps), rpe: num(g.rpe), e1rmRef: num(g.e1rmRef), k: num(g.k), week: int(g.week),
    exposure: g.exposure === 'primary' || g.exposure === 'secondary' ? g.exposure : null,
    ...(g.kind === 'backoff' && backoff ? { backoff } : {}) };
}

const FAMILIES = ['squat', 'bench', 'deadlift'];
const famNums = (o) => Object.fromEntries(FAMILIES.map((f) => [f, isObj(o) ? num(o[f]) : null]));
const famText = (o) => Object.fromEntries(FAMILIES.map((f) => [f, isObj(o) ? str(o[f], 12) : null]));
function cleanGenerated(g) {
  return {
    at: text(g.at, 40), rev: int(g.rev) ?? 0, focus: text(g.focus, 20), weeks: int(g.weeks) ?? 0, daysPerWeek: int(g.daysPerWeek) ?? 0, progression: text(g.progression, 20),
    rotate: num(g.rotate) ?? 0, seed: text(g.seed, 60), deloadWeek: text(g.deloadWeek, 10), fromBlock: int(g.fromBlock), athleteAsOf: isStrictDate(g.athleteAsOf) ? g.athleteAsOf : null,
    e1rmStart: famNums(g.e1rmStart), confidence: famText(g.confidence),
    emphasis: FAMILIES.includes(g.emphasis) ? g.emphasis : null, layoffWeeks: int(g.layoffWeeks), checkIn: typeof g.checkIn === 'boolean' ? g.checkIn : null,
    deadliftStance: g.deadliftStance === 'sumo' || g.deadliftStance === 'conventional' ? g.deadliftStance : null,
    rationale: arr(g.rationale, 120).filter(isObj).map((r) => ({ scope: text(r.scope, 12), text: text(r.text, 400) })),
    warnings: arr(g.warnings, 60).map((w) => text(w, 300)),
  };
}

function cleanEntry(e) {
  if (!isObj(e)) return null;
  return {
    exerciseId: str(e.exerciseId, 100), name: text(e.name, 200), rawName: text(e.rawName, 200),
    supersetGroup: str(e.supersetGroup, 10), tempo: str(e.tempo, 10), cues: arr(e.cues, LIMITS.cues).map((c) => text(c, 300)),
    sets: arr(e.sets, LIMITS.sets).map(cleanSet).filter(Boolean),
  };
}

function cleanWeek(w) {
  if (!isObj(w) || int(w.number) === null) return null;
  const t = isObj(w.target) ? { squat: num(w.target.squat), bench: num(w.target.bench), deadlift: num(w.target.deadlift), total: num(w.target.total) } : null;
  return {
    number: w.number, label: text(w.label, 300), target: t, avgCalories: num(w.avgCalories), avgBodyweightKg: num(w.avgBodyweightKg),
    bodyLog: arr(w.bodyLog, 31).filter(isObj).map((b) => ({ weekday: str(b.weekday, 12), bodyweightKg: num(b.bodyweightKg), calories: num(b.calories), raw: text(b.raw, 300) })),
    days: arr(w.days, LIMITS.days).filter((d) => isObj(d) && int(d.number) !== null).map((d) => ({ number: d.number, entries: arr(d.entries, LIMITS.entries).map(cleanEntry).filter(Boolean) })),
  };
}

function cleanReport(r) {
  const rep = isObj(r) ? r : {};
  const byType = {};
  if (isObj(rep.warningsByType)) for (const [k, v] of Object.entries(rep.warningsByType)) if (/^[a-z0-9_]{1,40}$/.test(k) && int(v) !== null) byType[k] = v;
  const n = (k) => int(rep[k]) ?? 0;
  return {
    blocks: n('blocks'), weeks: n('weeks'), days: n('days'), entries: n('entries'), sets: n('sets'), completedSets: n('completedSets'),
    placeholders: n('placeholders'), dateRepsConverted: n('dateRepsConverted'), assumedKgLoads: n('assumedKgLoads'), numericCommentsAsReps: n('numericCommentsAsReps'),
    warningsByType: byType,
    warnings: arr(rep.warnings, LIMITS.items).filter(isObj).map((w) => ({ code: text(w.code, 40), sheet: text(w.sheet, 100), ref: str(w.ref, 20), raw: text(w.raw, 200) })),
    unparsedCells: arr(rep.unparsedCells, LIMITS.items).filter(isObj).map((c) => ({ sheet: text(c.sheet, 100), ref: text(c.ref, 20), raw: text(c.raw, 200), reason: text(c.reason, 200) })),
  };
}

/** Returns a clean programme, or null when `p` is not a programme at all. */
export function sanitizeProgramme(p) {
  if (!isObj(p) || !Array.isArray(p.blocks)) return null;
  const blocks = arr(p.blocks, LIMITS.blocks).filter((b) => isObj(b) && int(b.number) !== null).map((b) => ({
    id: text(b.id, 20) || `b${b.number}`, number: b.number, name: text(b.name, 200), goal: text(b.goal, 1000), instructions: text(b.instructions, 1000),
    weeks: arr(b.weeks, LIMITS.weeks).map(cleanWeek).filter(Boolean),
    ...(isObj(b.generated) ? { generated: cleanGenerated(b.generated) } : {}),
  }));
  const results = isObj(p.overview) ? arr(p.overview.results, 200).filter(isObj).map((r) => ({
    date: isStrictDate(r.date) ? r.date : null, squat: num(r.squat), bench: num(r.bench), deadlift: num(r.deadlift), totalText: text(r.totalText, 40), comment: text(r.comment, 300),
  })) : [];
  return {
    schema: 1, isExample: bool(p.isExample), importedAt: text(p.importedAt, 40),
    // The athlete's choice at import: does what the workbook says was done count in Progress and Coach? On unless
    // they said no, so programmes saved before the choice existed keep their history.
    workbookHistory: p.workbookHistory !== false,
    source: { fileName: text(isObj(p.source) ? p.source.fileName : '', 200), sheetCount: int(isObj(p.source) ? p.source.sheetCount : 0) ?? 0 },
    overview: { results }, blocks, report: cleanReport(p.report),
  };
}

export const DEFAULT_SETTINGS = Object.freeze({
  unit: 'kg', theme: 'system', barByUnit: {}, customBar: {}, plateMode: 'calibrated', plateMeasured: { kg: {}, lb: {} }, collar: true, plateCounts: null, programmeStart: null, blockStarts: {},
  dayWeekdays: { 1: 1, 2: 2, 3: 4, 4: 5 },
  keepAwake: true, vibrate: true, lastBackupAt: null, backupSnoozeUntil: null,
  meetDate: null, sex: null, // optional: projection to meet day, and the IPF GL category (male/female)
  shareBg: 'transparent', weeklySummary: false, // share-image background; weekly summary notification (Android)
  shareBarEnd: 'right', // which way the bar's loaded end points in the bar share image
  heightCm: null, birthYear: null, bodyFatPct: null, sleepHours: 8, everyday: 'mixed', // resting burn and daily energy (with sex)
  goal: 'maintain', goalPace: 'hold', // eating target (src/core/targets.js)
  customFoods: [], meals: [], // My meals (src/core/foods.js)
  // Session swaps (src/core/swaps.js, src/core/session.js). exerciseSwaps: { fromId: toId } for every time an
  // exercise is planned; sessionSwaps: { 'block:week:day:entry': { from, to, gen } } for one planned session;
  // skippedDays: { 'block:week:day': { on, gen } }. `gen` is the block's generated.at ('example' for example data, '' when imported), so
  // nothing here follows a block that was removed and replaced under the same number.
  exerciseSwaps: {}, sessionSwaps: {}, skippedDays: {},
});
export const MAX_SWAPS = 400;

/** A key of `table`, never an inherited or non-string one (an array like ["lose"] would otherwise pass). */
const keyOf = (table, v) => typeof v === 'string' && Object.hasOwn(table, v);
export const MAX_ACTIVITIES = 20000;

/** Cardio and work entries for the daily energy estimate; unknown kinds, malformed rows and repeated ids are dropped. */
export function sanitizeActivities(list) {
  if (!Array.isArray(list)) return [];
  const ids = new Set();
  return list.slice(0, MAX_ACTIVITIES).filter((a) => isObj(a) && typeof a.id === 'string' && a.id && a.id.length <= 100 && !ids.has(a.id) && ids.add(a.id)
    && isStrictDate(a.date) && keyOf(ACTIVITIES, a.kind) && Number.isFinite(a.minutes) && a.minutes > 0 && a.minutes <= 1440)
    .map((a) => ({ id: a.id, date: a.date, kind: a.kind, minutes: a.minutes, createdAt: String(a.createdAt ?? '') }));
}

const nutr = (v, max) => (num(v) !== null && v >= 0 && v <= max ? v : null);
const shortName = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : null);
const id100 = (v) => typeof v === 'string' && v && v.length <= 100;

// The sanitisers cut what is over these limits; `overLimit` is asked before a save, so nothing is cut in silence.
const MAX_CUSTOM_FOODS = 50, MAX_MEALS = 30, MAX_MEAL_ITEMS = 15, MAX_ITEM_AMOUNT = 5000;
/** Why these own foods and saved meals cannot be stored whole, in words for the athlete, or null. */
export function overLimit({ customFoods = [], meals = [] }) {
  if (customFoods.length > MAX_CUSTOM_FOODS) return `Your own foods are full (${MAX_CUSTOM_FOODS}). Delete one you no longer use, then add this one.`;
  if (meals.length > MAX_MEALS) return `Saved meals are full (${MAX_MEALS}). Delete one under "Add your own food", then save this one.`;
  if (meals.some((m) => m.items.length > MAX_MEAL_ITEMS)) return `A meal holds up to ${MAX_MEAL_ITEMS} foods. Remove some, or save it as two meals.`;
  if (meals.some((m) => m.items.some((it) => it.amount > MAX_ITEM_AMOUNT))) return `An amount can be up to ${MAX_ITEM_AMOUNT.toLocaleString('en-AU')}. Correct it, then save the meal.`;
  return null;
}
/** Your own foods, per 100 g from a label: { id, name, kcal, protein, fat, carbs }. */
function sanitizeCustomFoods(list) {
  if (!Array.isArray(list)) return [];
  const ids = new Set();
  return list.slice(0, MAX_CUSTOM_FOODS).filter((f) => isObj(f) && id100(f.id) && !ids.has(f.id) && ids.add(f.id) && shortName(f.name)
    && nutr(f.kcal, 1000) !== null && nutr(f.protein, 100) !== null && nutr(f.fat, 100) !== null && nutr(f.carbs, 120) !== null)
    .map((f) => ({ id: f.id, name: shortName(f.name), kcal: f.kcal, protein: f.protein, fat: f.fat, carbs: f.carbs }));
}
/** Saved meals: { id, name, items: [{ food, amount, unit }] }. Unknown foods are skipped when totalled. */
function sanitizeMeals(list) {
  if (!Array.isArray(list)) return [];
  const ids = new Set();
  return list.slice(0, MAX_MEALS).filter((m) => isObj(m) && id100(m.id) && !ids.has(m.id) && ids.add(m.id) && shortName(m.name) && Array.isArray(m.items))
    .map((m) => ({ id: m.id, name: shortName(m.name), items: m.items.slice(0, MAX_MEAL_ITEMS).filter((it) => isObj(it) && id100(it.food) && keyOf(UNITS, it.unit) && nutr(it.amount, MAX_ITEM_AMOUNT) > 0)
      .map((it) => ({ food: it.food, amount: it.amount, unit: it.unit })) }))
    .filter((m) => m.items.length);
}
export const MAX_INTAKE = 20000;
/** What you ate: { id, date, label, kcal, protein, fat, carbs }, totalled per day for the goal card. */
export function sanitizeIntake(list) {
  if (!Array.isArray(list)) return [];
  const ids = new Set();
  return list.slice(0, MAX_INTAKE).filter((e) => isObj(e) && id100(e.id) && !ids.has(e.id) && ids.add(e.id) && isStrictDate(e.date) && shortName(e.label)
    && nutr(e.kcal, 20000) !== null && nutr(e.protein, 2000) !== null && nutr(e.fat, 2000) !== null && nutr(e.carbs, 3000) !== null)
    .map((e) => ({ id: e.id, date: e.date, label: shortName(e.label), kcal: e.kcal, protein: e.protein, fat: e.fat, carbs: e.carbs, createdAt: String(e.createdAt ?? '') }));
}

/**
 * Days the athlete has confirmed their food log is the whole day: { date, kcal }, where `kcal` is the day's
 * log total at the moment of confirming. The total is the confirmation: a day only counts as finished while
 * its log still adds up to it, so editing the food takes the day back to unfinished with nothing to clear.
 */
const MAX_DAY_KCAL = 200000; // a day is several entries of up to 20,000 each, so its total needs more room than one entry
export function sanitizeFinishedDays(list) {
  if (!Array.isArray(list)) return [];
  const dates = new Set();
  return list.slice(0, MAX_INTAKE).filter((d) => isObj(d) && isStrictDate(d.date) && !dates.has(d.date) && dates.add(d.date)
    && nutr(d.kcal, MAX_DAY_KCAL) !== null)
    .map((d) => ({ date: d.date, kcal: d.kcal }));
}

/** Whitelist and coerce settings (never trust stored or restored values). */
export function sanitizeSettings(s) {
  const out = { ...DEFAULT_SETTINGS, barByUnit: {}, customBar: {}, plateMeasured: { kg: {}, lb: {} }, blockStarts: {}, dayWeekdays: { ...DEFAULT_SETTINGS.dayWeekdays }, customFoods: [], meals: [],
    exerciseSwaps: {}, sessionSwaps: {}, skippedDays: {} };
  if (!isObj(s)) return out;
  for (const k of ['keepAwake', 'vibrate', 'weeklySummary']) if (typeof s[k] === 'boolean') out[k] = s[k];
  if (['transparent', 'dark', 'light'].includes(s.shareBg)) out.shareBg = s.shareBg;
  if (['right', 'left'].includes(s.shareBarEnd)) out.shareBarEnd = s.shareBarEnd;
  for (const k of ['lastBackupAt', 'backupSnoozeUntil', 'meetDate']) if (isStrictDate(s[k])) out[k] = s[k];
  if (s.sex === 'male' || s.sex === 'female') out.sex = s.sex;
  if (num(s.heightCm) !== null && s.heightCm >= 100 && s.heightCm <= 250) out.heightCm = s.heightCm;
  if (Number.isInteger(s.birthYear) && s.birthYear >= 1900 && s.birthYear <= 2100) out.birthYear = s.birthYear;
  if (num(s.bodyFatPct) !== null && s.bodyFatPct >= 3 && s.bodyFatPct <= 60) out.bodyFatPct = s.bodyFatPct;
  if (num(s.sleepHours) !== null && s.sleepHours >= 3 && s.sleepHours <= 14) out.sleepHours = s.sleepHours;
  out.customFoods = sanitizeCustomFoods(s.customFoods);
  out.meals = sanitizeMeals(s.meals);
  if (keyOf(EVERYDAY, s.everyday)) out.everyday = s.everyday;
  if (keyOf(PACES, s.goal)) { out.goal = s.goal; out.goalPace = keyOf(PACES[s.goal], s.goalPace) ? s.goalPace : Object.keys(PACES[s.goal])[0]; }
  if (s.unit === 'kg' || s.unit === 'lb') out.unit = s.unit;
  if (['system', 'dark', 'light'].includes(s.theme)) out.theme = s.theme;
  out.collar = s.collar !== false;
  out.plateMode = s.plateMode === 'gym' ? 'gym' : 'calibrated';
  out.plateMeasured = { kg: {}, lb: {} };
  if (isObj(s.plateMeasured)) for (const u of ['kg', 'lb']) if (isObj(s.plateMeasured[u])) for (const [k, v] of Object.entries(s.plateMeasured[u])) if (/^\d+(\.\d+)?$/.test(k) && num(v) !== null && v > 0 && v < 100) out.plateMeasured[u][k] = v;
  if (isObj(s.barByUnit)) for (const u of ['kg', 'lb']) if (typeof s.barByUnit[u] === 'string' && /^[a-z0-9_-]{1,20}$/i.test(s.barByUnit[u])) out.barByUnit[u] = s.barByUnit[u];
  if (isObj(s.customBar)) for (const u of ['kg', 'lb']) if (num(s.customBar[u]) !== null && s.customBar[u] > 0 && s.customBar[u] < 500) out.customBar[u] = s.customBar[u];
  if (isObj(s.plateCounts)) {
    out.plateCounts = {};
    for (const u of ['kg', 'lb']) if (isObj(s.plateCounts[u])) {
      out.plateCounts[u] = {};
      for (const [k, v] of Object.entries(s.plateCounts[u])) if (/^\d+(\.\d+)?$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 200) out.plateCounts[u][k] = v;
    }
  }
  out.programmeStart = isStrictDate(s.programmeStart) ? s.programmeStart : null;
  if (isObj(s.blockStarts)) for (const [k, v] of Object.entries(s.blockStarts)) if (/^\d{1,3}$/.test(k) && isStrictDate(v)) out.blockStarts[k] = v;
  if (isObj(s.dayWeekdays)) for (const [k, v] of Object.entries(s.dayWeekdays)) if (/^\d{1,2}$/.test(k) && Number.isInteger(v) && v >= 1 && v <= 7) out.dayWeekdays[k] = v;
  // Catalogue ids only for a standing swap; a planned entry without one ("custom:Name") can still be swapped for a session.
  const catId = (v) => typeof v === 'string' && /^[a-z0-9_]{1,60}$/.test(v);
  const exId = (v) => typeof v === 'string' && v.length >= 1 && v.length <= 220;
  const gen = (v) => (typeof v === 'string' ? v.slice(0, 40) : '');
  const entries = (o) => (isObj(o) ? Object.entries(o).slice(-MAX_SWAPS) : []); // full: the oldest record makes room for the new one
  for (const [k, v] of entries(s.exerciseSwaps)) if (catId(k) && catId(v) && k !== v) out.exerciseSwaps[k] = v;
  for (const [k, v] of entries(s.sessionSwaps)) if (/^\d{1,3}:\d{1,3}:\d{1,2}:\d{1,3}$/.test(k) && isObj(v) && exId(v.from) && (catId(v.to) || v.to === v.from)) out.sessionSwaps[k] = { from: v.from, to: v.to, gen: gen(v.gen) };
  for (const [k, v] of entries(s.skippedDays)) if (/^\d{1,3}:\d{1,3}:\d{1,2}$/.test(k) && isObj(v) && isStrictDate(v.on)) out.skippedDays[k] = { on: v.on, gen: gen(v.gen) };
  return out;
}
