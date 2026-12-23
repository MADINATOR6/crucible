// Universal usage ledger and fuel gauge: every meter in Reference/quotas.yaml, one append-only ledger.
// Rows are never edited: a correction is a new row naming the row it corrects (corrects: row_id).
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { ROOT, loadConfig, appendJsonl, readJsonl, now, rid, hours, days, tryGit, gitLine, sha256, repoInfo, withLock, redactText, redactValue, killState } from './core.mjs';

export const LEDGER = 'Reference/Usage_Ledger.jsonl';
const KINDS = new Set(['usage', 'reading', 'correction', 'reconciliation', 'calibration', 'slot', 'dispatch']);
const SOURCES = new Set(['api', 'dashboard', 'manual', 'estimate']);
const NUMERIC = ['runtime_seconds', 'tokens_in', 'tokens_out', 'actions_count', 'compute_units', 'gpu_minutes', 'units', 'used_fraction', 'headroom_before', 'headroom_after', 'estimated_cost_usd', 'official_cost_usd', 'subagent_slot'];
const AGENT_EMAIL = /^(noreply@anthropic\.com|267193182\+codex@users\.noreply\.github\.com|176961590\+gemini-code-assist\[bot\]@users\.noreply\.github\.com)$/i;

export const quotas = (root = ROOT) => loadConfig('Reference/quotas.yaml', root);
// The view every reader uses. A correction with `fix` changes only the named fields of the row it corrects; the stored
// rows stay as written, so the history of a mistake and its correction both remain in the file.
const FIXABLE = new Set(['timestamp', 'task_id', 'phase', 'correlation_id']);
export const ledger = (root = ROOT) => {
  const rows = readJsonl(LEDGER, root).filter((r) => !r.unreadable);
  const fixes = new Map();
  for (const r of rows) if (r.kind === 'correction' && r.fix) fixes.set(r.corrects, { ...(fixes.get(r.corrects) || {}), ...r.fix, fixed_by: r.row_id, fixed_at: r.timestamp });
  return fixes.size ? rows.map((r) => (fixes.has(r.row_id) ? { ...r, ...fixes.get(r.row_id) } : r)) : rows;
};
const windowMs = { hourly: hours(1), daily: days(1), weekly: days(7), monthly: days(30), live: Infinity };

export function validateRow(row, q) {
  const errors = [];
  if (!KINDS.has(row.kind)) errors.push(`kind ${row.kind} is not one of ${[...KINDS].join(', ')}`);
  if (!row.row_id || !row.timestamp || Number.isNaN(Date.parse(row.timestamp))) errors.push('row_id and an ISO timestamp are required');
  if (row.kind !== 'reconciliation' && row.kind !== 'calibration' && !q.meters[row.quota_meter]) errors.push(`unknown meter ${row.quota_meter}`);
  if (!SOURCES.has(row.source)) errors.push(`source ${row.source} is not api, dashboard, manual or estimate`);
  if (typeof row.estimated !== 'boolean' || typeof row.correction !== 'boolean') errors.push('estimated and correction must be true or false');
  if (row.kind === 'correction' && !row.corrects) errors.push('a correction names the row it corrects');
  if (row.fix != null) {
    if (row.kind !== 'correction' || typeof row.fix !== 'object') errors.push('fix belongs on a correction row and is an object');
    else for (const [k, v] of Object.entries(row.fix)) {
      if (!FIXABLE.has(k)) errors.push(`fix may change only ${[...FIXABLE].join(', ')}, not ${k}`);
      if (k === 'timestamp' && Number.isNaN(Date.parse(v))) errors.push('fix.timestamp must be an ISO time');
      // A dispatch retry answers with the stored correlation id, so a fix may not store one that no event can hold.
      if (k === 'correlation_id' && !(typeof v === 'string' && DISPATCH_ID.test(v))) errors.push("fix.correlation_id must be 1 to 80 letters, digits, '.', '_', ':' or '-', starting with a letter or digit");
    }
  }
  if (row.kind === 'usage' && !['success', 'fail', 'dead-letter', 'running'].includes(row.status)) errors.push('usage status is success, fail, dead-letter or running');
  if (row.kind === 'usage' && row.task_class && !q.taskClasses[row.task_class]) errors.push(`unknown task class ${row.task_class}`);
  if (row.kind === 'dispatch') {
    if (q.meters[row.quota_meter] && !q.meters[row.quota_meter].dispatchCap) errors.push(`a dispatch row belongs on a meter with a dispatchCap, not ${row.quota_meter}`);
    for (const k of ['agent_id', 'task_id', 'session_id']) if (typeof row[k] !== 'string' || !row[k]) errors.push(`a dispatch row names its ${k}`);
  }
  for (const k of NUMERIC) if (row[k] != null && !(typeof row[k] === 'number' && Number.isFinite(row[k]) && row[k] >= 0)) errors.push(`${k} must be a finite number of at least 0`);
  if (row.used_fraction != null && row.used_fraction > 1.5) errors.push('used_fraction above 1.5 is not a reading');
  if (row.note && String(row.note).length > 300) errors.push('note longer than 300 characters: the ledger holds numbers, never logs');
  // The Dots rule: Dot-internal subagent work never lands on the shared ChatGPT/Codex meter.
  if (row.task_class === 'dot_internal' && ['shared_chatgpt_codex_allowance', 'codex_delegated_from_dots', 'codex_cloud_tasks'].includes(row.quota_meter)) errors.push('dot_internal work never counts against the shared Codex meter');
  return errors;
}

const SETTLE_PASSES = 12, SETTLE_CHARS = 20000; // a ledger row is about 1,000 characters
export function record(fields, root = ROOT) {
  const q = quotas(root);
  const at = now().toISOString();
  const row = { row_id: 'u-' + rid(6), timestamp: at, recorded_at: at, correction: false, estimated: fields.source === 'estimate', ...fields };
  // The check is made on the row as it will be stored. The redaction can change a value (an id that held a phone number)
  // or lengthen a note, and one pass can uncover a match for the next (a keyword before an e-mail address becomes a secret
  // once the address is a marker), so it runs until nothing changes; appendJsonl's own pass then changes nothing, and the
  // stored row is the checked row. A row still changing after SETTLE_PASSES is refused rather than stored unchecked, and
  // so is one that passes SETTLE_CHARS (a pattern that matches its own marker can multiply it with each pass). Both
  // limits are fixed, so the work is bounded whatever the patterns or the text do; no rule guesses whether it converges.
  // ponytail: a note that needs more passes (one per keyword stacked before one secret) is refused, with this reason.
  let stored = redactValue(row, root), text = JSON.stringify(stored);
  for (let pass = 1; ; pass++) {
    if (text.length > SETTLE_CHARS) throw new Error(`ledger row refused: ${text.length} characters after redaction pass ${pass} (at most ${SETTLE_CHARS})`);
    const again = redactValue(stored, root), next = JSON.stringify(again);
    if (next === text) break;
    if (pass >= SETTLE_PASSES) throw new Error(`ledger row refused: its redaction does not settle (still changing after pass ${pass + 1})`);
    stored = again; text = next;
  }
  const errors = validateRow(stored, q);
  if (errors.length) throw new Error('ledger row refused: ' + errors.join('; '));
  appendJsonl(LEDGER, stored, root);
  return row;
}

// A mistaken field (a run stamped after the reading that followed it, a wrong task id) is fixed by a new row.
export function fixRow(rowId, fix, reason, root = ROOT) {
  const target = readJsonl(LEDGER, root).find((r) => r.row_id === rowId);
  if (!target) throw new Error(`no ledger row ${rowId}`);
  if (!reason) throw new Error('a fix needs a reason');
  // A correlation id passes the whole dispatch id rule, as in dispatch (one the redaction would change becomes a marker,
  // which record refuses with a less helpful message). The reason is cut to 300 characters after the redaction, which can
  // lengthen it; in the rare case where the cut makes a new match, record refuses the row instead of storing it.
  // Every fixed field needs a value (a flag given none arrives as true), and a fixed task id passes the same rule as a
  // correlation id when the row is a dispatch row: an empty one would make a corrected dispatch row fail check. Other
  // rows keep the plain task id rule they were recorded under.
  for (const k of ['timestamp', 'task_id', 'phase', 'correlation_id']) if (k in fix && (typeof fix[k] !== 'string' || !fix[k])) throw new Error(`--${k.replace('_', '-')} needs a value`);
  for (const [k, name] of [['correlation_id', 'correlation-id'], ...(target.kind === 'dispatch' ? [['task_id', 'task-id']] : [])]) if (fix[k] != null) { const bad = dispatchIdProblems({ [name]: fix[k] }, root); if (bad.length) throw new Error(bad.join('; ')); }
  return record({ kind: 'correction', corrects: rowId, fix, quota_meter: target.quota_meter, provider: target.provider || null, task_id: target.task_id || null, agent_id: target.agent_id || null, source: 'manual', estimated: false, correction: true, note: redactText(String(reason), root).slice(0, 300) }, root);
}

// One usage row per meter the task class touches, so attribution never depends on which meter was asked.
export function recordRun(run, root = ROOT) {
  const q = quotas(root);
  const tc = q.taskClasses[run.task_class];
  if (!tc) throw new Error(`unknown task class ${run.task_class}`);
  const rows = [];
  for (const meterId of tc.meters) {
    const meter = q.meters[meterId];
    const est = unitsFor(meter, run, root, meterId);
    const units = est && typeof est === 'object' ? est.units : est;
    const tokensOfficial = run.tokens_source === 'api' && ['tokens'].includes(meter.unit);
    rows.push(record({
      ...(run.timestamp ? { timestamp: run.timestamp } : {}),
      kind: 'usage', quota_meter: meterId, correlation_id: run.correlation_id || null, task_id: run.task_id || null, phase: run.phase || null,
      agent_id: run.agent_id, provider: meter.provider, task_class: run.task_class, model_or_effort: run.model_or_effort || null,
      subagent_slot: run.subagent_slot ?? null, session_id: run.session_id || null, runtime_seconds: run.runtime_seconds ?? null,
      tokens_in: run.tokens_in ?? null, tokens_out: run.tokens_out ?? null, actions_count: run.actions_count ?? null,
      compute_units: meterId === 'colab_compute_units_month' ? run.compute_units ?? null : null, gpu_type: run.gpu_type || null,
      gpu_minutes: meterId === 'colab_gpu_hours' ? run.gpu_minutes ?? null : null,
      units, bucket_units: est && typeof est === 'object' ? est.buckets : null, unit: meter.unit, headroom_before: run.headroom?.[meterId]?.before ?? null, headroom_after: run.headroom?.[meterId]?.after ?? null,
      estimated_cost_usd: run.estimated_cost_usd ?? 0, official_cost_usd: run.official_cost_usd ?? null,
      status: run.status || 'success', source: tokensOfficial || (meterId === 'colab_compute_units_month' && run.compute_units_source === 'api') ? 'api' : 'estimate',
      estimated: !(tokensOfficial || (meterId === 'colab_compute_units_month' && run.compute_units_source === 'api')), note: run.note || null
    }, root));
  }
  return rows;
}
function unitsFor(meter, run, root, meterId = null) {
  const kTok = ((run.tokens_in || 0) + (run.tokens_out || 0)) / 1000;
  switch (meter.unit) {
    case 'tokens': return run.tokens_in == null && run.tokens_out == null ? null : (run.tokens_in || 0) + (run.tokens_out || 0);
    case 'session-hours': return run.runtime_seconds == null ? null : run.runtime_seconds / 3600;
    case 'minutes': return run.runtime_seconds == null ? null : run.runtime_seconds / 60;
    case 'vcpu-hours': return run.runtime_seconds == null ? null : (run.vcpus || 4) * run.runtime_seconds / 3600;
    case 'slots': return run.slots ?? (run.subagent_slot ? 1 : null);
    case 'sessions': case 'tasks': case 'calls': case 'messages': return run.count ?? 1;
    case 'compute-units': return run.compute_units ?? null;
    case 'gpu-hours': return run.gpu_minutes == null ? null : run.gpu_minutes / 60;
    case 'usd': return run.estimated_cost_usd ?? 0;
    case 'fraction': {
      // ponytail: one factor per thousand tokens (input + output) ignores the provider's input/output/cache price split.
      // Upgrade: fit separate factors once five or more runs are bracketed by full-precision readings.
      const key = estimatorKey(meter);
      if (!key || !kTok) return null;
      const last = ledger(root).filter((r) => r.quota_meter === meterId && r.kind === 'reading').pop();
      const buckets = {};
      for (const b of last?.buckets || []) { const f = calibration(`${key}:${b.bucket}`, root); if (f != null) buckets[b.bucket] = round(kTok * f); }
      if (!Object.keys(buckets).length) { const f = calibration(key, root); return f == null ? null : round(kTok * f); }
      return { units: Math.max(...Object.values(buckets)), buckets };
    }
    default: return null;
  }
}
export const estimatorKey = (meter) => (meter.provider === 'openai' ? 'codexFractionPerKiloToken' : meter.provider === 'google' ? 'agyFractionPerKiloToken' : null);
let calibrationCache = null;
export function calibration(key, root = ROOT) {
  if (!calibrationCache) {
    calibrationCache = {};
    for (const r of ledger(root)) if (r.kind === 'calibration' && r.estimator) calibrationCache[r.estimator] = r.value;
    const est = quotas(root).estimators || {};
    for (const [k, v] of Object.entries(est)) if (calibrationCache[k] == null && v && typeof v.value === 'number') calibrationCache[k] = v.value;
  }
  return calibrationCache[key] ?? null;
}
export const resetCalibrationCache = () => { calibrationCache = null; };

// ---- collectors -------------------------------------------------------------------------------------------------
function run(cmd, args, timeoutMs = 30000) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: timeoutMs, stdio: ['ignore', 'pipe', 'pipe'] });
  return { code: r.status, out: r.stdout || '', err: r.stderr || '', failed: r.error ? String(r.error.message) : null };
}
// agy usage --json: each group has buckets with remaining_fraction and reset_time; a disabled bucket has none.
export function parseAgyUsage(json, q) {
  const groups = json?.command?.data?.groups || [];
  const out = [];
  for (const [meterId, meter] of Object.entries(q.meters)) {
    if (!meter.agyGroup) continue;
    const g = groups.find((x) => x.name === meter.agyGroup);
    if (!g) continue;
    const buckets = (g.buckets || []).filter((b) => typeof b.remaining_fraction === 'number' && !b.disabled).map((b) => ({ bucket: b.id, used: round(1 - b.remaining_fraction), precision: 0, resets_at: b.reset_time || null }));
    if (!buckets.length) continue;
    out.push({ meterId, buckets });
  }
  return out;
}
export function pollAgy(root = ROOT, injected = null) {
  const q = quotas(root);
  let json = injected;
  if (!json) {
    const r = run(process.env.AGY_BIN || 'agy', ['usage', '--json']);
    if (r.code !== 0) return { ok: false, reason: (r.failed || r.err || 'agy usage failed').slice(0, 200) };
    try { json = JSON.parse(r.out); } catch { return { ok: false, reason: 'agy usage printed no JSON' }; }
  }
  const rows = parseAgyUsage(json, q).map(({ meterId, buckets }) => reading(meterId, buckets, 'api', `agy usage --json`, root));
  return { ok: true, rows };
}
export function newestCodexRollout(base = join(homedir(), '.codex', 'sessions')) {
  let best = null;
  const walk = (dir, depth) => {
    if (depth > 4 || !existsSync(dir)) return;
    for (const name of readdirSync(dir)) {
      const p = join(dir, name); const s = statSync(p);
      if (s.isDirectory()) walk(p, depth + 1);
      else if (/^rollout-.*\.jsonl$/.test(name) && (!best || s.mtimeMs > best.mtime)) best = { path: p, mtime: s.mtimeMs };
    }
  };
  walk(base, 0);
  return best?.path || null;
}
export function parseCodexRollout(text) {
  let last = null;
  for (const line of text.split('\n')) {
    if (!line.includes('"rate_limits"')) continue;
    try {
      const o = JSON.parse(line);
      const rl = o?.payload?.rate_limits || o?.rate_limits || o?.payload?.info?.rate_limits;
      if (rl && rl.primary) last = { rl, at: o.timestamp || null };
    } catch { /* a partial line while Codex is writing */ }
  }
  if (!last) return null;
  return { buckets: codexBuckets(last.rl), observedAt: last.at, credits: last.rl.credits || null };
}
// Codex reports whole percents: each reading is good to half a point either way.
const codexBuckets = (rl) => ['primary', 'secondary'].filter((k) => rl[k]).map((k) => ({
  bucket: `${k}-${rl[k].window_minutes}m`, used: round(rl[k].used_percent / 100), precision: 0.005,
  resets_at: rl[k].resets_at ? new Date(rl[k].resets_at * 1000).toISOString() : null
}));
const billable = (tu) => (tu ? { tokens_in: Math.max(0, (tu.input_tokens || 0) - (tu.cached_input_tokens || 0)), tokens_out: tu.output_tokens || 0, cached: tu.cached_input_tokens || 0 } : null);
// One rollout file = one Codex run: its first and last rate_limits snapshot and the token totals at each.
// Account and user ids in session_meta are never copied; the session id is kept only as a short hash.
export function summariseRollout(text) {
  const s = { sessionHash: null, model: null, cli: null, startAt: null, first: null, last: null, prompt: '' };
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let o; try { o = JSON.parse(line); } catch { continue; }
    s.startAt ||= o.timestamp || null;
    const p = o.payload || {};
    if (o.type === 'session_meta') { s.sessionHash = 'codex-' + sha256(String(p.id || p.session_id || '')).slice(0, 12); s.cli = p.cli_version || null; }
    if (o.type === 'turn_context' && p.model) s.model = p.model + (p.effort ? ` ${p.effort}` : p.reasoning_effort ? ` ${p.reasoning_effort}` : '');
    // The prompt is the user's own message; Codex also injects AGENTS.md and the environment as user items, never the prompt.
    if (!s.userMessage && o.type === 'event_msg' && p.type === 'user_message') s.userMessage = String(p.message || '').slice(0, 4000);
    if (!s.prompt && o.type === 'response_item' && p.role === 'user') { const t = (p.content || []).map((c) => c.text || '').join(' '); if (!/^\s*(# AGENTS\.md instructions|<environment_context>|<user_instructions>)/.test(t)) s.prompt = t.slice(0, 4000); }
    if (p.rate_limits?.primary) { const snap = { at: o.timestamp, rl: p.rate_limits, tokens: p.info?.total_token_usage || null }; s.first ||= snap; s.last = snap; }
  }
  if (s.userMessage) s.prompt = s.userMessage;
  delete s.userMessage;
  return s;
}
// The task a prompt is about: the id it names most often (an incidental mention of another task loses).
export function promptTask(prompt) {
  const ids = prompt.match(/\b[A-Z][A-Z0-9]{1,15}(?:-[A-Z0-9]+)*-\d+\b/g) || [];
  const n = {}; for (const id of ids) n[id] = (n[id] || 0) + 1;
  return ids.reduce((best, id) => (best == null || n[id] > n[best] ? id : best), null);
}
export const promptPhase = (prompt) => { const head = prompt.slice(0, 300); return /review|verif/i.test(head) ? 'review' : /plan/i.test(head) ? 'plan' : null; };
export function codexRolloutFiles(base = join(homedir(), '.codex', 'sessions')) {
  const out = [];
  const walk = (dir, depth) => { if (depth > 4 || !existsSync(dir)) return; for (const n of readdirSync(dir).sort()) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p, depth + 1); else if (/^rollout-.*\.jsonl$/.test(n)) out.push(p); } };
  walk(base, 0);
  return out;
}
// Readings and usage rows from Codex's own rollout files; a run already in the ledger is skipped.
export function backfillCodex(root = ROOT, files = codexRolloutFiles()) {
  const seen = new Set(ledger(root).map((r) => r.session_id).filter(Boolean));
  const added = [];
  for (const f of files) {
    const s = summariseRollout(readFileSync(f, 'utf8'));
    if (!s.first || !s.sessionHash || seen.has(s.sessionHash)) continue;
    const task = promptTask(s.prompt); const phase = promptPhase(s.prompt);
    const base = { task_class: 'codex_cli', agent_id: 'codex-cli', task_id: task, phase, session_id: s.sessionHash, model_or_effort: s.model, tokens_source: 'api', status: 'success' };
    const t1 = billable(s.first.tokens), t2 = billable(s.last.tokens);
    if (t1) added.push(...recordRun({ ...base, timestamp: s.startAt, tokens_in: t1.tokens_in, tokens_out: t1.tokens_out, note: `backfill from the Codex rollout: first turn (${t1.cached} cached input tokens not counted)` }, root));
    added.push(recordReading('shared_chatgpt_codex_allowance', codexBuckets(s.first.rl), 'api', 'backfill: Codex rollout rate_limits (whole percents)', root, s.first.at, s.sessionHash));
    if (s.last.at !== s.first.at) {
      if (t1 && t2 && (t2.tokens_in + t2.tokens_out > t1.tokens_in + t1.tokens_out)) added.push(...recordRun({ ...base, timestamp: s.last.at, tokens_in: t2.tokens_in - t1.tokens_in, tokens_out: t2.tokens_out - t1.tokens_out, note: `backfill: rest of the run (${t2.cached - t1.cached} cached input tokens not counted)` }, root));
      added.push(recordReading('shared_chatgpt_codex_allowance', codexBuckets(s.last.rl), 'api', 'backfill: Codex rollout rate_limits (whole percents)', root, s.last.at, s.sessionHash));
    }
    seen.add(s.sessionHash);
  }
  return added;
}
export function pollCodex(root = ROOT, file = newestCodexRollout()) {
  if (!file) return { ok: false, reason: 'no Codex rollout file on this machine (Codex not run here yet)' };
  const parsed = parseCodexRollout(readFileSync(file, 'utf8'));
  if (!parsed) return { ok: false, reason: 'the newest rollout holds no rate_limits event' };
  const row = reading('shared_chatgpt_codex_allowance', parsed.buckets, 'api', 'Codex rollout rate_limits', root, parsed.observedAt);
  return { ok: true, rows: [row], credits: parsed.credits };
}
export function pollGithub(root = ROOT, injected = null) {
  let json = injected;
  if (!json) {
    const r = run('gh', ['api', 'rate_limit']);
    if (r.code !== 0) return { ok: false, reason: (r.err || 'gh api rate_limit failed').slice(0, 200) };
    try { json = JSON.parse(r.out); } catch { return { ok: false, reason: 'gh printed no JSON' }; }
  }
  const core = json?.resources?.core;
  if (!core || !core.limit) return { ok: false, reason: 'no core rate limit in the answer' };
  const rows = [reading('github_api_calls', [{ bucket: 'core', used: round(1 - core.remaining / core.limit), resets_at: new Date(core.reset * 1000).toISOString(), limit: core.limit }], 'api', 'gh api rate_limit', root)];
  // Actions minutes this month: wall-clock minutes of this repository's workflow runs. Standard runners are free on a
  // public repository; billable minutes need the owner's billing scope, which no agent token has.
  const slug = injected ? null : repoInfo(root).slug;
  if (slug) {
    const t = now(); const monthStart = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1)).toISOString().slice(0, 10);
    const a = run('gh', ['api', `repos/${slug}/actions/runs?per_page=100&created=%3E%3D${monthStart}`]);
    try {
      const j = JSON.parse(a.out);
      const mins = (j.workflow_runs || []).reduce((s, w) => s + Math.max(0, (Date.parse(w.updated_at) - Date.parse(w.run_started_at || w.created_at)) / 60000), 0);
      rows.push(countReading('github_actions_minutes', mins, 'api', `${j.total_count} workflow run(s) since ${monthStart}${j.total_count > 100 ? ', the first 100 counted' : ''}`, root));
    } catch { /* reported by the rate-limit row's success alone; Actions stays unknown */ }
  }
  return { ok: true, rows };
}
// colab usage needs a signed-in CLI; without one it prints a sign-in URL and fails, which is reported, not logged.
export function parseColabUsage(text) {
  if (/accounts\.google\.com|failed to fetch|EOF/i.test(text)) return null;
  // The CLI's own three lines and nothing looser (colab_cli/consumption.py, format_consumption_status), each exactly once:
  // a number on another line, a negative one, or two lines that could disagree are no reading, and no reading refuses the job.
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const num = (label, unit) => {
    const own = lines.filter((l) => l.toLowerCase().startsWith(label.toLowerCase()));
    const v = own.length === 1 && own[0].startsWith(label + ' ') && own[0].endsWith(unit) ? own[0].slice(label.length + 1, own[0].length - unit.length) : '';
    return /^[0-9]{1,9}(?:\.[0-9]{1,9})?$/.test(v) ? Number(v) : null; // so many digits and no more: a longer one could read as Infinity
  };
  const balance = num('Current balance:', ' compute units'), rate = num('Usage rate:', '/hr'), active = num('Active assignments:', '');
  return balance == null || rate == null || !Number.isInteger(active) ? null : { balance, rate, active };
}
export function pollColab(root = ROOT, injectedText = null) {
  // The same CLI as the jobs (colab.mjs COLAB): the Colab CLI lives in its own folder, not on PATH.
  // ponytail: a second copy of colab.mjs's default path; one constant in core.mjs once CAPS-1's edit of the import line has merged.
  const text = injectedText ?? (() => { const r = run(process.env.COLAB_CLI || '/root/.local/colab-cli/bin/colab', ['usage'], 20000); return r.out + r.err; })();
  const parsed = parseColabUsage(text);
  if (!parsed) return { ok: false, reason: 'Colab CLI is not signed in (the owner signs in once; no code is ever asked for)' };
  const q = quotas(root); const limit = q.meters.colab_compute_units_month.limit;
  const row = reading('colab_compute_units_month', [{ bucket: 'month', used: round(Math.max(0, limit - parsed.balance) / limit), balance: parsed.balance, rate_per_hour: parsed.rate }], 'api', 'colab usage', root);
  return { ok: true, rows: [row] };
}
export function recordReading(meterId, buckets, source, note, root = ROOT, observedAt = null, sessionId = null) {
  const worst = buckets.reduce((a, b) => (b.used > a.used ? b : a));
  return record({ kind: 'reading', quota_meter: meterId, used_fraction: worst.used, headroom_after: round(1 - worst.used), buckets, window_resets_at: worst.resets_at || null, observed_at: observedAt, source, estimated: source === 'estimate', session_id: sessionId, note }, root);
}
const reading = recordReading;
// A count reading for a meter measured in its own unit (minutes, runs) rather than a fraction of a limit.
export function countReading(meterId, units, source, note, root = ROOT) {
  return record({ kind: 'reading', quota_meter: meterId, units: round(units), used_fraction: null, buckets: [], source, estimated: source === 'estimate', note }, root);
}
export function manualReading({ meter, used, source = 'dashboard', note = null }, root = ROOT) {
  return reading(meter, [{ bucket: 'manual', used: round(Number(used)), resets_at: null }], source, note || `entered by hand (${source})`, root);
}
const round = (x) => Math.round(x * 1e6) / 1e6;
const obsTime = (r) => Date.parse(r.observed_at || r.timestamp);
// An official reading is one not made by the dispatcher: read by a poller (api), or typed in from a product page or by
// the owner (dashboard, manual).
const isOfficial = (r) => r.kind === 'reading' && r.source !== 'estimate' && !r.estimated;

// ---- meter status, tiers and the dispatch gate --------------------------------------------------------------------
function thresholdsOf(meter, q) { return { ...q.defaults.thresholds, ...(meter.thresholds || {}) }; }
export function tierOf(used, t) {
  if (used == null) return 'unknown';
  return used >= t.stop ? 'stop' : used >= t.gate ? 'gate' : used >= t.warn ? 'warn' : used >= t.info ? 'info' : 'ok';
}
export function meterStatus(meterId, rows, q, at = now(), only = null) {
  const meter = q.meters[meterId];
  if (!meter) throw new Error(`unknown meter ${meterId}`);
  if (meter.derived && meter.children) {
    // In a preflight, a plan-level summary is judged on the children the job actually draws on, never on a sibling.
    const use = only ? meter.children.filter((c) => only.has(c)) : [];
    const kids = (use.length ? use : meter.children).map((c) => meterStatus(c, rows, q, at));
    const known = kids.filter((k) => k.used != null);
    const worst = known.reduce((a, b) => (!a || b.used > a.used ? b : a), null);
    return { id: meterId, unit: meter.unit, used: worst ? worst.used : null, tier: worst ? worst.tier : 'unknown', source: worst?.source || null, officialAt: worst?.officialAt || null, officialValue: worst?.officialValue ?? null, officialValueAt: worst?.officialValueAt || null, stale: kids.some((k) => k.stale), estimated: kids.some((k) => k.estimated), derivedFrom: meter.children };
  }
  const mine = rows.filter((r) => r.quota_meter === meterId);
  if (meterId === 'dots_subagent_slots') {
    const st = slotState(rows, q);
    return { id: meterId, unit: meter.unit, limit: st.capacity, window: meter.window, used: st.capacity ? round(st.active / st.capacity) : null, tier: tierOf(st.capacity ? st.active / st.capacity : null, thresholdsOf(meter, q)), source: 'estimate', officialAt: null, stale: false, estimated: true, resetsAt: null, totals: { rows: 0, units: st.active, estimatedRows: 0 }, slots: { active: st.active, activeSessions: st.activeSessions, capacity: st.capacity } };
  }
  const lastReading = mine.filter((r) => r.kind === 'reading').sort((a, b) => obsTime(a) - obsTime(b)).pop() || null;
  const winMs = windowMs[meter.window] ?? days(7);
  let used = null, source = null, officialAt = null, estimated = false, buckets = null, count = null;
  if (lastReading) {
    source = lastReading.source; officialAt = lastReading.observed_at || lastReading.timestamp; estimated = lastReading.estimated;
    const since = obsTime(lastReading);
    const later = meter.unit === 'fraction' ? mine.filter((r) => r.kind === 'usage' && Date.parse(r.timestamp) > since) : [];
    // A bucket whose reset time has passed is empty again; runs after the reading add their per-bucket estimate.
    buckets = (lastReading.buckets || []).map((b) => {
      const reset = !!(b.resets_at && Date.parse(b.resets_at) <= at.getTime());
      const extra = later.reduce((s, r) => s + (r.bucket_units ? r.bucket_units[b.bucket] || 0 : r.units || 0), 0);
      return { bucket: b.bucket, used: round((reset ? 0 : b.used) + extra), resetsAt: reset ? null : b.resets_at || null, estimated: extra > 0 || reset, precision: b.precision ?? 0 };
    });
    used = buckets.length ? Math.max(...buckets.map((b) => b.used)) : lastReading.used_fraction;
    if (used == null && lastReading.units != null) { count = lastReading.units; if (meter.limit) used = count / meter.limit; }
    if (buckets.some((b) => b.estimated)) estimated = true;
  } else if (meter.limit != null && meter.unit !== 'fraction' && mine.some((r) => r.kind === 'usage' || r.kind === 'correction')) {
    const from = at.getTime() - winMs;
    const total = mine.filter((r) => (r.kind === 'usage' || r.kind === 'correction') && Date.parse(r.timestamp) >= from && r.units != null).reduce((s, r) => s + (r.kind === 'correction' ? r.units_delta || 0 : r.units), 0);
    used = meter.limit === 0 ? (total > 0 ? 1 : 0) : total / meter.limit;
    source = 'estimate'; estimated = mine.some((r) => r.estimated);
  }
  // The newest official value as read, before any estimate is added for runs after it, and whatever estimate came later.
  const official = mine.filter(isOfficial).sort((a, b) => obsTime(a) - obsTime(b)).pop() || null;
  const officialValue = !official ? null : (official.buckets || []).length ? round(Math.max(...official.buckets.map((b) => b.used))) : official.used_fraction ?? official.units ?? null;
  const officialValueAt = official ? official.observed_at || official.timestamp : null;
  const stale = !!(officialValueAt && officialIsOld(meter, officialValueAt, q, at));
  const totals = windowTotals(mine, at, winMs);
  const binding = buckets && buckets.length ? buckets.reduce((a, b) => (b.used > a.used ? b : a)) : null;
  return { id: meterId, unit: meter.unit, limit: meter.limit, window: meter.window, used: used == null ? null : round(used), tier: tierOf(used, thresholdsOf(meter, q)), source, officialAt, officialValue, officialValueAt, count, stale, estimated, resetsAt: binding ? binding.resetsAt : lastReading?.window_resets_at || null, buckets, totals };
}
function windowTotals(rows, at, winMs) {
  const from = Number.isFinite(winMs) ? at.getTime() - winMs : 0;
  const inWin = rows.filter((r) => r.kind === 'usage' && Date.parse(r.timestamp) >= from);
  return { rows: inWin.length, units: round(inWin.reduce((s, r) => s + (r.units || 0), 0)), estimatedRows: inWin.filter((r) => r.estimated).length };
}
export function allStatus(root = ROOT, at = now()) {
  const q = quotas(root); const rows = ledger(root);
  return Object.keys(q.meters).map((id) => meterStatus(id, rows, q, at));
}

// The commits a shallow clone cut its history at. Each looks as if it added every file it holds, so its author says
// nothing about who added a file. null: the clone is shallow and the list cannot be read, or git cannot say whether it is
// shallow (it failed, or is older than 2.15 and echoes the flag back); nothing then counts.
function shallowBoundary(root) {
  const s = tryGit(['rev-parse', '--is-shallow-repository'], root); const v = s.ok ? s.out.trim() : '';
  if (v === 'false') return new Set();
  if (v !== 'true') return null;
  const p = tryGit(['rev-parse', '--path-format=absolute', '--git-path', 'shallow'], root);
  try { return new Set(readFileSync(gitLine(p.out), 'utf8').split('\n').map((l) => l.trim()).filter(Boolean)); } catch { return null; }
}
// An owner approval is a file in team/approvals/ whose last commit has a non-agent author, read as committed at HEAD:
// an uncommitted edit or an untracked file never counts, and only "decision": "approve" approves. In a shallow clone a
// file whose last commit is the cut never counts: git fetch --unshallow shows who really added it.
// ponytail: the check trusts the local .git (refs/replace, info/grafts and the shallow list can all fake history); agy
// and Codex runs cannot write .git. Upgrade: the owner's signed commits.
export function ownerApprovals(root = ROOT, { all = false } = {}) {
  // Names come NUL-separated (never quoted) and go back as literal pathspecs: "[a].json" would otherwise match a.json
  // and read the owner's commit of that file as this one's author.
  const ls = tryGit(['--literal-pathspecs', 'ls-tree', '-r', '-z', '--name-only', 'HEAD', '--', 'team/approvals/'], root);
  const cut = shallowBoundary(root);
  if (!ls.ok || !cut) return [];
  const out = [];
  for (const rel of ls.out.split('\0').filter((n) => n.endsWith('.json'))) {
    const last = tryGit(['--literal-pathspecs', '--no-replace-objects', 'log', '-1', '--format=%H%x00%ae', '--', rel], root);
    const [hash, email] = last.out.trim().split('\0');
    if (!last.ok || !email || AGENT_EMAIL.test(email) || cut.has(hash)) continue;
    const blob = tryGit(['show', `HEAD:${rel}`], root);
    try { if (blob.ok) out.push({ ...JSON.parse(blob.out), file: rel, author: '[owner]' }); } catch { /* unreadable approval never counts */ }
  }
  return out.filter((a) => all || a.decision === 'approve');
}
// The owner's rejections, each with its reason: the watcher turns them into experience-store candidates.
export const ownerRejects = (root = ROOT) => ownerApprovals(root, { all: true }).filter((a) => a.decision === 'reject');
export function preflight({ taskClass, priority = 'P1', estimatedCostUsd = 0 }, root = ROOT, at = now()) {
  const q = quotas(root); const rows = ledger(root);
  const tc = q.taskClasses[taskClass];
  if (!tc) return { go: false, action: 'refuse', reasons: [`unknown task class ${taskClass}`] };
  const ids = new Set(tc.meters);
  for (const id of [...ids]) { let p = q.meters[id]?.parent; while (p) { ids.add(p); p = q.meters[p]?.parent; } }
  const direct = new Set(tc.meters);
  const statuses = [...ids].map((id) => meterStatus(id, rows, q, at, direct));
  const approvals = ownerApprovals(root);
  const reasons = []; let go = true, action = 'go', preferFallback = false; const needsApproval = [];
  for (const s of statuses) {
    if (q.meters[s.id].budget) continue; // dollar budgets: the hard gate below
    if (s.tier === 'stop') { go = false; action = 'reroute'; reasons.push(`${s.id} is at ${pct(s.used)} (stop): reroute to ${(q.meters[s.id].fallback || []).join(', ') || 'nothing; queue'}`); }
    else if (s.tier === 'gate') {
      const ok = approvals.some((a) => a.meter === s.id && (!a.until || Date.parse(a.until) > at.getTime()));
      if (!ok) { go = false; if (action === 'go') action = 'queue'; needsApproval.push(s.id); reasons.push(`${s.id} is at ${pct(s.used)} (gate): owner approval needed to continue${priority === 'P0' ? ' (P0: raised in the Inbox)' : ''}`); }
      else reasons.push(`${s.id} is past the gate with the owner's approval`);
    } else if (s.tier === 'warn') { preferFallback = true; reasons.push(`${s.id} is at ${pct(s.used)} (warn): prefer ${(q.meters[s.id].fallback || []).join(', ') || 'a cheaper route'}`); }
    else if (s.tier === 'unknown') reasons.push(`${s.id}: no reading or limit (${q.defaults.unknownPolicy})`);
    if (s.stale) reasons.push(`${s.id}: official reading is stale (${s.officialValueAt})`);
  }
  // Dollar budgets are hard gates, not notifications.
  if (estimatedCostUsd > 0) {
    for (const [id, m] of Object.entries(q.meters).filter(([, m]) => m.budget)) {
      const spent = rows.filter((r) => r.quota_meter === id && r.kind === 'usage').reduce((s, r) => s + (r.official_cost_usd ?? r.estimated_cost_usd ?? 0), 0);
      if (spent + estimatedCostUsd > m.limit && !approvals.some((a) => a.meter === id && Number(a.usd) >= spent + estimatedCostUsd)) {
        go = false; action = 'needs-approval'; needsApproval.push(id); reasons.push(`${id}: ${estimatedCostUsd} USD would pass the budget of ${m.limit} USD (hard gate)`);
      }
    }
  }
  return { go, action, preferFallback, needsApproval, reasons, meters: statuses };
}
const pct = (x) => (x == null ? 'unknown' : `${Math.round(x * 100)}%`);

// ---- forecasts ------------------------------------------------------------------------------------------------------
// Two readings closer than this say nothing about the next days: 1% in 27 seconds would read as 133% an hour.
const FORECAST_MIN_SPAN = hours(1);
export function forecast(meterId, rows, q, at = now()) {
  const s = meterStatus(meterId, rows, q, at);
  if (s.used == null) return { id: meterId, used: null, ratePerHour: null, note: 'no reading or limit: no forecast' };
  const meter = q.meters[meterId];
  const readings = rows.filter((r) => r.quota_meter === meterId && r.kind === 'reading');
  const resetAt = s.resetsAt ? Date.parse(s.resetsAt) : null;
  // Burn rate from readings since the last fall (a reset): the slope between the first and the latest of them.
  let pts = readings.map((r) => ({ t: obsTime(r), u: r.used_fraction })).sort((a, b) => a.t - b.t);
  for (let i = pts.length - 1; i > 0; i--) if (pts[i].u < pts[i - 1].u) { pts = pts.slice(i); break; }
  let rate = null;
  const spanned = pts.length >= 2 && pts[pts.length - 1].t - pts[0].t >= FORECAST_MIN_SPAN;
  if (spanned) rate = Math.max(0, (pts[pts.length - 1].u - pts[0].u) / ((pts[pts.length - 1].t - pts[0].t) / hours(1)));
  else if (meter.limit && meter.unit !== 'fraction') {
    const from = at.getTime() - days(7);
    const units = rows.filter((r) => r.quota_meter === meterId && r.kind === 'usage' && Date.parse(r.timestamp) >= from).reduce((x, r) => x + (r.units || 0), 0);
    rate = units / meter.limit / (7 * 24);
  }
  const project = (h) => {
    if (rate == null) return null;
    const end = at.getTime() + hours(h);
    if (resetAt && resetAt < end) return round(rate * ((end - resetAt) / hours(1)));
    return round(Math.min(1.5, s.used + rate * h));
  };
  const gate = thresholdsOf(meter, q).gate;
  let hoursToGate = null;
  if (rate && rate > 0 && s.used < gate) { hoursToGate = (gate - s.used) / rate; if (resetAt && at.getTime() + hours(hoursToGate) > resetAt) hoursToGate = null; }
  return { id: meterId, used: s.used, ratePerHour: rate == null ? null : round(rate), at24h: project(24), at72h: project(72), at7d: project(168), hoursToGate: hoursToGate == null ? null : Math.round(hoursToGate * 10) / 10, resetsAt: s.resetsAt, basis: spanned ? `${pts.length} readings` : rate != null ? 'usage rows, last 7 days' : 'readings less than an hour apart: no forecast yet' };
}

// ---- alerts ---------------------------------------------------------------------------------------------------------
export function usageAlerts(root = ROOT, at = now()) {
  const q = quotas(root); const rows = ledger(root); const alerts = [];
  for (const id of Object.keys(q.meters)) {
    if (q.meters[id].derived) continue; // a plan summary repeats its parts' alerts; only the parts alert
    const s = meterStatus(id, rows, q, at);
    const affected = [...new Set(rows.filter((r) => r.quota_meter === id && r.kind === 'usage' && r.task_id).map((r) => r.task_id))].slice(-5);
    const query = `node scripts/team-route.mjs usage query --meter ${id}`;
    // A meter nobody reads live (manual_reconcile) says when its number was read, and gets no forecast.
    const live = q.meters[id].sourceOfTruth !== 'manual_reconcile';
    if (['info', 'warn', 'gate', 'stop'].includes(s.tier)) alerts.push({ key: `usage:${id}:${s.tier}:${s.resetsAt || 'window'}`, level: s.tier, meter: id, text: live ? `${id} at ${pct(s.used)} (${s.tier})${s.stale ? ', reading stale' : ''}${s.estimated ? ', partly estimated' : ''}` : `${id}: the last reading said ${pct(s.used)} (${s.tier}) at ${s.officialAt}${s.estimated ? ', an estimate' : ''}; nobody reads it live`, query, affected });
    const f = live ? forecast(id, rows, q, at) : {};
    if (f.hoursToGate != null && f.hoursToGate <= 72) alerts.push({ key: `forecast:${id}:${s.resetsAt || 'window'}`, level: 'forecast', meter: id, text: `${id} forecast to reach ${Math.round(thresholdsOf(q.meters[id], q).gate * 100)}% in about ${f.hoursToGate < 48 ? `${Math.round(f.hoursToGate)} hours` : `${Math.round(f.hoursToGate / 24)} days`}`, query, affected });
    if (s.stale) alerts.push({ key: `stale:${id}:${s.officialValueAt}`, level: 'stale', meter: id, text: `${id}: official source last read ${s.officialValueAt}`, query, affected });
  }
  return alerts;
}

// ---- rollups --------------------------------------------------------------------------------------------------------
// A run's quota share: the largest share of any window it used, official where a reconciliation gave one.
export function quotaShares(rows) {
  const official = {};
  for (const r of rows) if (r.kind === 'correction' && r.corrects && r.bucket && r.units != null) (official[r.corrects] ||= {})[r.bucket] = r.units;
  const share = {};
  for (const r of rows) {
    if (r.kind !== 'usage' || r.unit !== 'fraction') continue;
    const b = { ...(r.bucket_units || {}), ...(official[r.row_id] || {}) };
    const vals = Object.values(b).filter((v) => typeof v === 'number');
    share[r.row_id] = vals.length ? Math.max(...vals) : r.units ?? (r.headroom_before != null && r.headroom_after != null ? Math.max(0, r.headroom_before - r.headroom_after) : 0);
  }
  return share;
}
export function rollups(root = ROOT, at = now(), outcomes = {}) {
  const all = ledger(root); const shares = quotaShares(all);
  const rows = all.filter((r) => r.kind === 'usage');
  const by = (key) => {
    const m = {};
    for (const r of rows) {
      const k = key(r) || 'unattributed';
      const e = (m[k] ||= { rows: 0, usdEstimated: 0, usdOfficial: 0, runtimeHours: 0, slotHours: 0, gpuHours: 0, sessionHours: 0, tokens: 0, quotaFraction: 0 });
      e.rows++; e.usdEstimated += r.estimated_cost_usd || 0; e.usdOfficial += r.official_cost_usd || 0;
      if (r.quota_meter === 'claude_code_cloud_sessions') e.sessionHours += r.units || 0;
      if (r.quota_meter === 'dots_subagent_slots') e.slotHours += (r.units || 0) * (r.runtime_seconds || 0) / 3600;
      if (r.quota_meter === 'colab_gpu_hours') e.gpuHours += r.units || 0;
      if (r.unit === 'tokens') e.tokens += r.units || 0;
      if (r.unit === 'fraction') e.quotaFraction += shares[r.row_id] || 0;
      if (r.quota_meter && r.unit !== 'tokens' && r.runtime_seconds && ['claude_code_cloud_sessions', 'antigravity_sandbox_resources', 'colab_session_minutes'].includes(r.quota_meter)) e.runtimeHours += r.runtime_seconds / 3600;
    }
    for (const e of Object.values(m)) for (const k of Object.keys(e)) e[k] = round(e[k]);
    return m;
  };
  const day = (r) => r.timestamp.slice(0, 10);
  const week = (r) => isoWeek(new Date(r.timestamp));
  const perTask = by((r) => r.task_id);
  const thisWeek = isoWeek(at);
  const weekRows = rows.filter((r) => week(r) === thisWeek);
  const weekTask = {};
  for (const r of weekRows) { const k = r.task_id || 'unattributed'; weekTask[k] = (weekTask[k] || 0) + (shares[r.row_id] || 0) + (r.official_cost_usd ?? r.estimated_cost_usd ?? 0); }
  const top10 = Object.entries(weekTask).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([task, cost]) => ({ task, cost: round(cost) }));
  // Top burners per provider, ranked on each meter in its own unit (tokens and quota shares never add up together).
  const burners = {};
  for (const r of weekRows) { const k = `${r.provider || 'unknown'}\u0000${r.quota_meter}`; const who = `${r.agent_id || '?'} / ${r.task_id || 'unattributed'}`; ((burners[k] ||= {})[who] = (burners[k][who] || 0) + (r.unit === 'fraction' ? shares[r.row_id] || 0 : r.units || 0)); }
  const top3 = {};
  for (const [k, m] of Object.entries(burners)) { const [p, meter] = k.split('\u0000'); const list = Object.entries(m).filter(([, u]) => u > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([who, units]) => ({ meter, who, units: round(units) })); if (list.length) (top3[p] ||= []).push(...list); }
  const tasksWith = (pred) => Object.entries(perTask).filter(([t]) => pred(outcomes[t]));
  const avg = (list) => (list.length ? round(list.reduce((s, [, e]) => s + e.quotaFraction + e.usdEstimated, 0) / list.length) : null);
  const allUsage = rows.filter((r) => r.kind === 'usage');
  return {
    perTask, perAgent: by((r) => r.agent_id), perProvider: by((r) => r.provider), perDay: by(day), perWeek: by(week),
    top10, top3PerProvider: top3,
    costPerTask: avg(Object.entries(perTask)), costPerMergedPr: avg(tasksWith((o) => o === 'merged')), costPerFailedTask: avg(tasksWith((o) => o === 'failed' || o === 'dead-letter')),
    attributedShare: allUsage.length ? round(allUsage.filter((r) => r.task_id && r.correlation_id).length / allUsage.length) : null
  };
}
export function isoWeek(d) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dayNum);
  const y = t.getUTCFullYear(); const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}

// ---- reconciliation ---------------------------------------------------------------------------------------------------
// Pairs consecutive official readings of each bucket: the rise between them is the official use, and the runs logged in
// between carry the tokens. A bucket's first pass calibrates its estimator; later passes measure drift and write
// corrections. Rounded readings (precision) are used only when the rise is at least four times their uncertainty.
// Each reading pair is reconciled once (the reconciliation row lists the pairs it used).
export function reconcile(root = ROOT, at = now(), { since = days(7) } = {}) {
  const q = quotas(root); const rows = ledger(root); const from = at.getTime() - since; const results = [];
  // A pair is compared once, unless a fix row later moved or relabelled a run inside it: then it is compared again.
  const doneAt = new Map(); for (const r of rows) if (r.kind === 'reconciliation') for (const p of r.pairs || []) doneAt.set(p, Date.parse(r.timestamp));
  const pairsUsed = [];
  for (const [meterId, meter] of Object.entries(q.meters)) {
    if (meter.unit !== 'fraction' || meter.derived) continue;
    const key = estimatorKey(meter);
    const readings = rows.filter((r) => r.quota_meter === meterId && r.kind === 'reading' && ['api', 'dashboard', 'manual'].includes(r.source) && obsTime(r) >= from).sort((a, b) => obsTime(a) - obsTime(b));
    const runs = rows.filter((r) => r.kind === 'usage' && r.quota_meter === meterId);
    const per = {}; const unattributed = []; const unmetered = []; let skippedRounded = 0;
    for (let i = 1; i < readings.length; i++) {
      const a = readings[i - 1], b = readings[i]; const pair = `${a.row_id}>${b.row_id}`;
      const between = runs.filter((r) => Date.parse(r.timestamp) > obsTime(a) && Date.parse(r.timestamp) <= obsTime(b));
      if (doneAt.has(pair) && !between.some((r) => r.fixed_at && Date.parse(r.fixed_at) > doneAt.get(pair))) continue;
      let used = false;
      for (const xb of b.buckets || []) {
        const xa = (a.buckets || []).find((x) => x.bucket === xb.bucket);
        if (!xa || (xa.resets_at && xb.resets_at && xa.resets_at !== xb.resets_at)) continue; // a reset in between
        const rise = xb.used - xa.used; const unc = (xa.precision || 0) + (xb.precision || 0);
        if (unc && Math.abs(rise) < 4 * unc) { skippedRounded++; continue; }
        if (!between.length) { if (rise > 0.001) unattributed.push({ bucket: xb.bucket, from: a.observed_at || a.timestamp, to: b.observed_at || b.timestamp, rise: round(rise) }); used = true; continue; }
        // A run without token counts cannot calibrate anything: its share of the rise is reported, not learned from.
        if (between.some((r) => r.tokens_in == null && r.tokens_out == null)) { unmetered.push({ bucket: xb.bucket, from: a.observed_at || a.timestamp, to: b.observed_at || b.timestamp, rise: round(rise), runs: between.length }); used = true; continue; }
        const e = (per[xb.bucket] ||= { official: 0, kTok: 0, estimated: 0, known: true, runs: new Map() });
        e.official += Math.max(0, rise); used = true; // a fall is a refund: no use
        for (const r of between) { e.kTok += ((r.tokens_in || 0) + (r.tokens_out || 0)) / 1000; const u = r.bucket_units ? r.bucket_units[xb.bucket] : null; if (u == null) e.known = false; else e.estimated += u; e.runs.set(r.row_id, r); }
      }
      if (used) pairsUsed.push(pair);
    }
    const out = { meter: meterId, buckets: {}, unattributed, unmetered, skippedRounded };
    for (const [bucket, e] of Object.entries(per)) {
      const r = { official: round(e.official), kiloTokens: round(e.kTok), runs: e.runs.size, estimated: e.known ? round(e.estimated) : null, drift: null };
      if (!e.known || e.estimated === 0) {
        if (key && e.kTok > 0) {
          r.calibrated = e.official / e.kTok; record({ kind: 'calibration', estimator: `${key}:${bucket}`, value: e.official / e.kTok, quota_meter: meterId, source: 'api', estimated: false, note: `calibrated: ${round(e.official)} of ${bucket} for ${round(e.kTok)}k tokens over ${e.runs.size} run(s)` }, root);
          // Each run's official share of the rise, split by tokens, so per-task cost uses the official number.
          for (const run of e.runs.values()) { const share = e.official * (((run.tokens_in || 0) + (run.tokens_out || 0)) / 1000 / e.kTok); record({ kind: 'correction', corrects: run.row_id, quota_meter: meterId, bucket, task_id: run.task_id, agent_id: run.agent_id, provider: run.provider, task_class: run.task_class, units: round(share), units_delta: round(share - (run.bucket_units?.[bucket] || 0)), unit: 'fraction', source: 'api', estimated: false, correction: true, note: 'reconciliation: the official share of the rise between readings (first calibration)' }, root); }
        }
      } else {
        r.drift = e.official ? round(Math.abs(e.estimated - e.official) / e.official) : null;
        r.flag = r.drift != null && r.drift > q.defaults.driftLimit;
        if (r.flag) {
          for (const run of e.runs.values()) {
            const share = e.estimated ? ((run.bucket_units?.[bucket] || 0) / e.estimated) * e.official : 0;
            record({ kind: 'correction', corrects: run.row_id, quota_meter: meterId, bucket, task_id: run.task_id, agent_id: run.agent_id, provider: run.provider, task_class: run.task_class, units: round(share), units_delta: round(share - (run.bucket_units?.[bucket] || 0)), unit: 'fraction', source: 'api', estimated: false, correction: true, note: 'reconciliation: the official share of the rise between readings' }, root);
          }
          if (key && e.kTok > 0) { r.recalibrated = e.official / e.kTok; record({ kind: 'calibration', estimator: `${key}:${bucket}`, value: e.official / e.kTok, quota_meter: meterId, source: 'api', estimated: false, note: `drift ${Math.round(r.drift * 100)}%: recalibrated` }, root); }
        }
      }
      out.buckets[bucket] = r;
    }
    const lastOfficial = rows.filter((r) => r.quota_meter === meterId && isOfficial(r)).sort((x, y) => obsTime(x) - obsTime(y)).pop();
    out.stale = !!(lastOfficial && officialIsOld(meter, lastOfficial.observed_at || lastOfficial.timestamp, q, at));
    if (!Object.keys(out.buckets).length) out.note = readings.length < 2 ? 'fewer than two official readings in the period' : 'no new comparable reading pair with runs in between';
    results.push(out);
  }
  resetCalibrationCache();
  const row = record({ kind: 'reconciliation', quota_meter: null, source: 'api', estimated: false, pairs: pairsUsed, results, note: `pass over ${Math.round(since / days(1))} days` }, root);
  return { results, row_id: row.row_id, pairs: pairsUsed.length };
}

// ---- Dots slots ---------------------------------------------------------------------------------------------------------
export function slotState(rows, q) {
  const meter = q.meters.dots_subagent_slots;
  const sessions = {};
  for (const r of rows.filter((x) => x.kind === 'slot')) {
    const s = (sessions[r.session_id] ||= { claimed: new Set(), active: new Set(), claims: 0, slotHours: 0, open: {} });
    if (r.action === 'claim') { s.claims++; s.claimed.add(r.subagent_slot); s.active.add(r.subagent_slot); s.open[r.subagent_slot] = Date.parse(r.timestamp); }
    if (r.action === 'release') { s.active.delete(r.subagent_slot); if (s.open[r.subagent_slot]) s.slotHours += (Date.parse(r.timestamp) - s.open[r.subagent_slot]) / hours(1); delete s.open[r.subagent_slot]; }
  }
  const active = Object.values(sessions).reduce((n, s) => n + s.active.size, 0);
  const activeSessions = Object.values(sessions).filter((s) => s.active.size).length;
  return { sessions, active, activeSessions, capacity: meter.perSession * meter.maxConcurrentDots, perSession: meter.perSession, maxConcurrentDots: meter.maxConcurrentDots };
}
// The read of the slot rows and the claim's own rows happen under one lock, so two claims at once cannot both see room.
export function claimSlots(args, root = ROOT) { return withLock('slots', () => claimUnlocked(args, root), root); }
function claimUnlocked({ sessionId, jobId, slices, correlationId = null, parentSlot = null }, root) {
  const q = quotas(root); const st = slotState(ledger(root), q);
  if (parentSlot != null) throw new Error('a Dot subagent never starts another subagent (recursion cap)');
  const s = st.sessions[sessionId];
  // A Dot with no slot running counts as a new active session, even one that ran before.
  if (!s?.active.size && st.activeSessions >= st.maxConcurrentDots) throw new Error(`${st.activeSessions} Dot session(s) already active; the limit is ${st.maxConcurrentDots}`);
  const used = s ? s.claims : 0;
  if (used + slices.length > st.perSession) throw new Error(`a Dot runs at most ${st.perSession} subagents in total; ${used} used, ${slices.length} asked`);
  return slices.map((slice, i) => record({ kind: 'slot', action: 'claim', session_id: sessionId, task_id: jobId, subagent_slot: used + i + 1, slice, quota_meter: 'dots_subagent_slots', task_class: 'dot_internal', correlation_id: correlationId, source: 'estimate', estimated: true }, root));
}
export function releaseSlot({ sessionId, slot, outcome = 'success' }, root = ROOT) {
  return record({ kind: 'slot', action: 'release', session_id: sessionId, subagent_slot: slot, status_note: outcome, quota_meter: 'dots_subagent_slots', task_class: 'dot_internal', source: 'estimate', estimated: true }, root);
}

// ---- dispatch caps (manual_reconcile meters: Dots, Duet, the Gemini Agent) -----------------------------------------------
// Nobody can read these agents' use live, so the number of jobs handed to them is what is limited: perDay in any 24
// hours (a rolling window, so no time zone decides where a day ends) and perSession in one dispatching session.
export const capMeterOf = (taskClass, q) => (q.taskClasses[taskClass]?.meters || []).find((id) => q.meters[id]?.dispatchCap) || null;
export function dispatchState(meterId, rows, q, { session = null, at = now() } = {}) {
  const cap = q.meters[meterId].dispatchCap;
  const mine = rows.filter((r) => r.kind === 'dispatch' && r.quota_meter === meterId);
  // A row stamped after `at` still counts: a clock that went back never frees a place.
  const within = (ms) => mine.filter((r) => Date.parse(r.timestamp) > at.getTime() - ms).length;
  return { perDay: cap.perDay, perSession: cap.perSession, day: within(days(1)), week: within(days(7)), inSession: session ? mine.filter((r) => r.session_id === session).length : 0 };
}
// Job and session ids are stored as given: an id the redaction would change (an e-mail address, a phone number) would
// never match its own row again, and a long one would not fit an event, so both are refused before anything is written.
const DISPATCH_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/;
export function dispatchIdProblems(ids, root = ROOT) {
  return Object.entries(ids).filter(([, v]) => typeof v !== 'string' || !DISPATCH_ID.test(v) || redactText(v, root) !== v)
    .map(([k]) => `--${k} must be 1 to 80 letters, digits, '.', '_', ':' or '-', starting with a letter or digit, and nothing the redaction would hide (an e-mail address, a phone number)`);
}
// The check and the row it writes happen under one lock, so two dispatchers at once cannot both take the last place.
// A dry run checks and writes nothing.
export function claimDispatch({ meter, agent, job, session, correlationId = null, dryRun = false }, root = ROOT) {
  const bad = dispatchIdProblems({ job, session, ...(correlationId != null ? { correlation: correlationId } : {}) }, root); if (bad.length) throw new Error(bad.join('; '));
  return withLock('dispatch', () => {
    const q = quotas(root); const rows = ledger(root); const at = now(); const st = dispatchState(meter, rows, q, { session, at });
    // The kill switch is read again under the lock: one set while this dispatcher waited for the lock stops it.
    const k = killState(root); if (k.killed) return { go: false, killed: true, reasons: [`kill switch (${k.mode}): ${k.reason}`], state: st };
    // The same job in the same session is counted once while its place still counts (24 hours), so a dispatcher that
    // retries after a failed e-mail takes no second place; an older one, or the same job in a later session, competes for
    // a place again.
    const counted = rows.find((r) => r.kind === 'dispatch' && r.quota_meter === meter && r.task_id === job && r.session_id === session && Date.parse(r.timestamp) > at.getTime() - days(1));
    if (counted) return { go: true, already: true, reasons: [], state: st, row: counted };
    const reasons = [];
    if (st.day >= st.perDay) reasons.push(`${meter}: ${st.day} job(s) handed out in the last 24 hours; the cap is ${st.perDay} a day`);
    if (st.inSession >= st.perSession) reasons.push(`${meter}: ${st.inSession} job(s) handed out in session ${session}; the cap is ${st.perSession} a session`);
    if (reasons.length || dryRun) return { go: !reasons.length, reasons, state: st };
    const row = record({ kind: 'dispatch', quota_meter: meter, provider: q.meters[meter].provider, agent_id: agent, task_id: job, session_id: session, correlation_id: correlationId, source: 'estimate', estimated: true, note: 'one job handed out; the use it causes is read by hand at the reconcile' }, root);
    return { go: true, reasons, state: { ...st, day: st.day + 1, week: st.week + 1, inSession: st.inSession + 1 }, row };
  }, root);
}
// When a meter's newest official number is old. A meter nobody reads live (manual_reconcile) is read by hand once a week,
// so its number is old from the moment its reconcile is due (defaults.reconcileEveryDays or more); any other meter's after
// defaults.officialStaleAfterHours. meterStatus, reconcile and reconcileDue all ask this, so they agree at every boundary.
function officialIsOld(meter, officialAt, q, at) {
  const age = at.getTime() - Date.parse(officialAt);
  return meter.sourceOfTruth === 'manual_reconcile' ? age >= days(q.defaults.reconcileEveryDays) : age > hours(q.defaults.officialStaleAfterHours);
}
// The manual_reconcile meters whose newest official number (a reading typed from a product page, or the owner's own) is
// old (officialIsOld) or missing: the Inbox asks the owner for it.
export function reconcileDue(rows, q, at = now()) {
  const every = q.defaults.reconcileEveryDays;
  return Object.entries(q.meters).filter(([, m]) => m.sourceOfTruth === 'manual_reconcile').map(([id, m]) => {
    const last = rows.filter((r) => r.quota_meter === id && isOfficial(r)).sort((a, b) => obsTime(a) - obsTime(b)).pop();
    const lastAt = last ? last.observed_at || last.timestamp : null;
    return { meter: id, unit: m.unit, collector: m.collector || null, everyDays: every, lastOfficialAt: lastAt, due: !lastAt || officialIsOld(m, lastAt, q, at) };
  }).filter((x) => x.due);
}
