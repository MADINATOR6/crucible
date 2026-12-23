// Operations: jobs as events, heartbeats, the watcher tick, the meta-watcher, the kill switch, branch hygiene, PR text.
import { existsSync, lstatSync, mkdtempSync, writeFileSync, unlinkSync, mkdirSync, readFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { scanText } from './guard.mjs';
import { join } from 'node:path';
import { ROOT, readEvents, writeEvent, killState, now, hours, days, tryGit, gitLine, gitNames, correlationId, sha256, rid } from './core.mjs';
import { registry, policy, conflicts, staleness } from './route.mjs';
import { usageAlerts, pollAgy, pollCodex, pollGithub, reconcile, ledger, quotas, ownerRejects } from './usage.mjs';
import { reflect, integrity } from './learn.mjs';

export const JOB_STATUSES = ['queued', 'running', 'review', 'done', 'blocked', 'failed', 'dead-letter', 'reopened'];
const ACTIVE = new Set(['queued', 'running', 'review', 'reopened']);
const META = new Set(['id', 'at', 'type']);

export function jobStates(events) {
  const jobs = {};
  for (const e of events) {
    if (e.type === 'job') {
      const prev = jobs[e.job] || { history: [] };
      const fields = Object.fromEntries(Object.entries(e).filter(([k, v]) => !META.has(k) && v !== undefined));
      jobs[e.job] = { ...prev, ...fields, createdAt: prev.createdAt || e.at, updatedAt: e.at, history: [...prev.history, { at: e.at, status: e.status, reason: e.reason || null }] };
      if (e.status === 'running' && prev.status !== 'running') jobs[e.job].startedAt = e.at;
    }
    if (e.type === 'heartbeat' && jobs[e.job]) jobs[e.job].lastHeartbeat = e.at;
    if (e.type === 'merged' && jobs[e.job]) Object.assign(jobs[e.job], { status: 'done', mergeCommit: e.mergeCommit, updatedAt: e.at, history: [...jobs[e.job].history, { at: e.at, status: 'done', reason: `merged ${e.mergeCommit.slice(0, 8)}` }] });
  }
  return jobs;
}
// Each job's outcome for the cost rollups: merged when a merge event exists, else its newest status.
export const taskOutcomes = (events) => Object.fromEntries(Object.values(jobStates(events)).map((j) => [j.job, j.mergeCommit ? 'merged' : j.status]));
export function addJob(spec, root = ROOT) {
  const reg = registry(root); const events = readEvents(root); const jobs = jobStates(events);
  if (jobs[spec.job] && ACTIVE.has(jobs[spec.job].status)) throw new Error(`${spec.job} is already ${jobs[spec.job].status}`);
  if (spec.worker && !reg.workers[spec.worker] && !reg.computeBackends[spec.worker]) throw new Error(`worker ${spec.worker} is not in the registry`);
  if (!spec.owns?.length) throw new Error('a job owns at least one path (file ownership per task)');
  const active = Object.values(jobs).filter((j) => ACTIVE.has(j.status)).map((j) => ({ id: j.job, owns: j.owns || [], dependsOn: j.dependsOn || [], mergeExpected: !!j.mergeExpected }));
  const all = [...active, { id: spec.job, owns: spec.owns, dependsOn: spec.dependsOn || [], mergeExpected: !!spec.mergeExpected }];
  const known = new Set([...Object.keys(jobs), spec.job]);
  for (const d of spec.dependsOn || []) if (!known.has(d)) throw new Error(`${spec.job} depends on unknown job ${d}`);
  const c = conflicts(all.map((j) => ({ ...j, dependsOn: j.dependsOn.filter((d) => all.some((x) => x.id === d)) })));
  if (!c.ok) throw new Error('refused: ' + c.problems.join('; '));
  const waiting = (spec.dependsOn || []).filter((d) => jobs[d]?.status !== 'done');
  return writeEvent({ type: 'job', job: spec.job, status: 'queued', worker: spec.worker || null, step: spec.step || null, priority: spec.priority || 'P1', owns: spec.owns, dependsOn: spec.dependsOn || [], mergeExpected: !!spec.mergeExpected, phase: spec.phase || 'build', correlation_id: spec.correlation_id || correlationId(), waitingFor: waiting, title: spec.title || null }, root);
}
export function setJob(job, status, extra = {}, root = ROOT) {
  if (!JOB_STATUSES.includes(status)) throw new Error(`status ${status} is not one of ${JOB_STATUSES.join(', ')}`);
  const jobs = jobStates(readEvents(root));
  if (!jobs[job]) throw new Error(`no job ${job}: add it first`);
  if (status === 'running') {
    const k = killState(root); if (k.killed) throw new Error(`kill switch (${k.mode}): nothing starts`);
    const waiting = (jobs[job].dependsOn || []).filter((d) => jobs[d]?.status !== 'done');
    if (waiting.length) throw new Error(`${job} waits for ${waiting.join(', ')}`);
  }
  return writeEvent({ type: 'job', job, status, ...extra }, root);
}
export const heartbeat = (job, phase = null, note = null, root = ROOT) => writeEvent({ type: 'heartbeat', job, phase, note: note ? String(note).slice(0, 200) : null }, root);

// ---- kill switch -------------------------------------------------------------------------------------------------------
export function killSet(mode, reason, root = ROOT) {
  if (!['stop', 'drain'].includes(mode)) throw new Error('mode is stop or drain');
  mkdirSync(join(root, 'team'), { recursive: true });
  writeFileSync(join(root, 'team', 'KILL'), `mode: ${mode}\n${String(reason || 'no reason given').slice(0, 200)}\n`);
  return writeEvent({ type: 'kill', mode, reason: String(reason || '').slice(0, 200) }, root);
}
export function killClear(root = ROOT) {
  const f = join(root, 'team', 'KILL');
  if (existsSync(f)) unlinkSync(f);
  return writeEvent({ type: 'kill', mode: 'clear' }, root);
}

// ---- alerts --------------------------------------------------------------------------------------------------------------
// Each alert key is written once; the Cockpit and the watcher's notification read the alert events.
export function raiseAlerts(alerts, root = ROOT) {
  const seen = new Set(readEvents(root).filter((e) => e.type === 'alert').map((e) => e.key));
  const fresh = [];
  for (const a of alerts) if (!seen.has(a.key)) { seen.add(a.key); fresh.push(writeEvent({ type: 'alert', ...a, text: String(a.text).slice(0, 300) }, root)); }
  return fresh;
}

// ---- the watcher tick -------------------------------------------------------------------------------------------------------
export function tick(root = ROOT, at = now(), { collectors = true, remote = true, sessionStart = process.env.TEAM_SESSION_START } = {}) {
  const pol = policy(root); const reg = registry(root); const q = quotas(root);
  const events = readEvents(root); const jobs = jobStates(events); const actions = []; const alerts = [];
  const k = killState(root);
  if (k.killed) alerts.push({ key: `kill:${k.mode}:${k.reason}`, level: 'warn', text: `kill switch on (${k.mode}): ${k.reason}`, rule: 'killSwitch' });
  if (!k.killed && sessionStart && at.getTime() - Date.parse(sessionStart) > hours(pol.killSwitch.maxSessionHours)) {
    actions.push(killSet('drain', `session past ${pol.killSwitch.maxSessionHours} hours`, root));
    alerts.push({ key: `kill:drain:session:${sessionStart}`, level: 'warn', text: `session ran past ${pol.killSwitch.maxSessionHours} hours: drained`, rule: 'killSwitch' });
  }
  // Silent or overdue running jobs: requeue once, then dead-letter.
  for (const j of Object.values(jobs).filter((x) => x.status === 'running')) {
    const last = Date.parse(j.lastHeartbeat || j.startedAt || j.updatedAt);
    const limitMin = pol.timeouts.phaseMinutes[j.phase] || pol.timeouts.phaseMinutes.build;
    const silent = at.getTime() - last > pol.timeouts.heartbeatMinutes * 60000;
    const overdue = at.getTime() - Date.parse(j.startedAt || j.updatedAt) > limitMin * 60000;
    if (!silent && !overdue) continue;
    const why = silent ? `no heartbeat for ${pol.timeouts.heartbeatMinutes} minutes` : `phase ${j.phase} past ${limitMin} minutes`;
    if (!j.requeued) { actions.push(setJob(j.job, 'queued', { requeued: true, reason: why }, root)); alerts.push({ key: `requeue:${j.job}:${j.startedAt}`, level: 'warn', text: `${j.job} requeued: ${why}`, rule: 'agentSilentMinutes', affected: [j.job] }); }
    else { actions.push(setJob(j.job, 'dead-letter', { reason: `${why}, after one requeue` }, root)); alerts.push({ key: `dead:${j.job}`, level: 'gate', text: `${j.job} dead-lettered: ${why} after one requeue`, rule: 'deadLettered', affected: [j.job] }); }
  }
  for (const j of Object.values(jobs).filter((x) => x.status === 'failed')) alerts.push({ key: `failed:${j.job}:${j.updatedAt}`, level: 'warn', text: `${j.job} failed: ${j.reason || 'see its report'}`, rule: 'taskFailed', affected: [j.job] });
  // Meters: poll what this machine can read when the last reading is older than pollMinutes.
  const polled = [];
  if (collectors) {
    const rows = ledger(root);
    const lastRead = (m) => { const r = rows.filter((x) => x.quota_meter === m && x.kind === 'reading').pop(); return r ? Date.parse(r.timestamp) : 0; };
    const due = (m) => at.getTime() - lastRead(m) > q.defaults.pollMinutes * 60000;
    for (const [name, meter, fn] of [['agy', 'antigravity_gemini_models', () => pollAgy(root)], ['codex', 'shared_chatgpt_codex_allowance', () => pollCodex(root)], ['github', 'github_api_calls', () => pollGithub(root)]]) {
      if (!due(meter)) continue;
      try { const r = fn(); polled.push({ name, ok: r.ok, reason: r.reason || null, rows: (r.rows || []).length }); } catch (e) { polled.push({ name, ok: false, reason: String(e.message).slice(0, 120) }); }
    }
    const lastRec = rows.filter((x) => x.kind === 'reconciliation').pop();
    if (!lastRec || at.getTime() - Date.parse(lastRec.timestamp) > days(q.defaults.reconcileEveryDays)) { const r = reconcile(root, at); polled.push({ name: 'reconcile', ok: true, rows: r.results.length }); }
  }
  alerts.push(...usageAlerts(root, at).map((a) => ({ ...a, rule: `quota:${a.level}` })));
  // The owner's rejections: each reason becomes one failed reflection in the experience store, as data for DISTILL.
  const learnedFrom = [];
  try {
    const seen = new Set(integrity(root).good.filter((e) => e.op === 'reflect' && String(e.signature || '').startsWith('owner-reject')).map((e) => String(e.summary).split(':')[0]));
    for (const a of ownerRejects(root)) {
      if (seen.has(a.file)) continue;
      const reason = !a.reason || /^write the reason here$/i.test(String(a.reason).trim()) ? 'no reason given' : String(a.reason).slice(0, 200);
      reflect({ task: a.job || a.meter || 'owner-decision', worker: 'owner', outcome: 'fail', signature: `owner-reject:${a.job || a.meter || 'item'}`, summary: `${a.file}: ${reason}` }, root);
      learnedFrom.push(a.file); seen.add(a.file);
    }
  } catch (e) { polled.push({ name: 'owner rejects', ok: false, reason: String(e.message).slice(0, 120) }); }
  // Work returned by agents without a callback (Dots, Duet, Gemini Agent): new remote branches under their prefixes.
  const returned = [];
  if (remote) {
    const ls = tryGit(['ls-remote', '--heads', 'origin'], root);
    if (ls.ok) {
      const known = new Set(events.filter((e) => e.type === 'returned').map((e) => `${e.branch}@${e.tip}`));
      for (const line of ls.out.split('\n').filter(Boolean)) {
        const [tip, ref] = line.split('\t'); const branch = ref.replace('refs/heads/', '');
        if (!pol.watcher.remotePrefixes.some((p) => branch.startsWith(p)) || known.has(`${branch}@${tip}`)) continue;
        returned.push(writeEvent({ type: 'returned', branch, tip }, root));
        alerts.push({ key: `returned:${branch}:${tip}`, level: 'info', text: `work returned on ${branch} (${tip.slice(0, 8)}): route it to review`, rule: 'returned' });
      }
    } else polled.push({ name: 'remote branches', ok: false, reason: 'git ls-remote failed (network or sign-in)' });
  }
  for (const [id, w] of Object.entries(reg.workers)) {
    const st = staleness(w, at);
    if (w.routes?.launch?.status === 'verified' && st.stale) alerts.push({ key: `stale:${id}:${w.lastVerifiedAt}`, level: 'info', text: `${id}: ${st.why}`, rule: 'registryStaleness' });
  }
  const obs = reg.workers.dots?.swarm?.observedConfig;
  if (obs && (at.getTime() - Date.parse(obs.lastVerifiedAt)) / days(1) > obs.verifyEveryDays) alerts.push({ key: `drift:dots-config:${obs.lastVerifiedAt}`, level: 'info', text: `Dots subagent config "${obs.subagentModel}" last confirmed ${obs.lastVerifiedAt}: ask the owner to re-check it`, rule: 'drift' });
  const fresh = raiseAlerts(alerts, root);
  const beat = writeEvent({ type: 'watcher', polled, actions: actions.length, newAlerts: fresh.length, returned: returned.length, rejectsLearned: learnedFrom.length }, root);
  return { at: at.toISOString(), kill: k, actions: actions.length, polled, returned: returned.map((r) => r.branch), newAlerts: fresh.map((a) => `${a.level}: ${a.text}`), rejectsLearned: learnedFrom, watcher: beat.id };
}
export function meta(root = ROOT, at = now()) {
  const pol = policy(root);
  const last = readEvents(root).filter((e) => e.type === 'watcher').pop();
  const age = last ? (at.getTime() - Date.parse(last.at)) / 60000 : null;
  const silent = age == null || age > pol.watcher.metaAlertAfterMinutes;
  if (silent) raiseAlerts([{ key: `meta:${last ? last.id : 'never'}`, level: 'warn', text: last ? `the watcher has been silent for ${Math.round(age)} minutes (limit ${pol.watcher.metaAlertAfterMinutes})` : 'the watcher has never run', rule: 'meta-watcher' }], root);
  return { ok: !silent, lastWatcher: last?.at || null, minutes: age == null ? null : Math.round(age) };
}

// Whether git gives a changed file back as it stands on the disk: what git stores of it, checked out again, is compared
// with its bytes. A CRLF file under "text eol=lf" comes back with LF; one under autocrlf comes back as it was. env names
// a throwaway object store, so nothing of an uncommitted file stays in the repository's own.
function sameBytes(f, cwd, env) {
  const st = lstatSync(join(cwd, f), { throwIfNoEntry: false }); if (!st?.isFile()) return true; // deleted, a link or a folder: no filter runs
  const stored = tryGit(['hash-object', '-w', '--', f], cwd, { env }); if (!stored.ok) return false;
  const back = tryGit(['cat-file', '--filters', `--path=${f}`, stored.out.trim()], cwd, { env, buffer: true });
  return back.ok && back.out.equals(readFileSync(join(cwd, f)));
}

// ---- handoff: a rerouted job resumes from a checkpoint, never from scratch -------------------------------------------------
// The failing worker's state is written down (branch, head, files touched, uncommitted work as a patch, open questions, the
// last passing command); the receiving worker confirms it before the run hook lets it start. git runs in the job's own
// worktree; the events go to the integration checkout like every other event.
export function handoffWrite({ job, to, worktree = null, base = null, questions = [], lastPassing = null }, root = ROOT) {
  const j = jobStates(readEvents(root))[job]; if (!j) throw new Error(`no job ${job}`);
  const reg = registry(root); if (!reg.workers[to]) throw new Error(`${to} is not a worker in the registry`);
  // git runs from the top of the job's checkout, whatever folder inside it --worktree names: status, ls-files and diff
  // then all name paths from the same top, and the patch applies there.
  const top = tryGit(['rev-parse', '--show-toplevel'], worktree || root); if (!top.ok) throw new Error(`${worktree || root} is not in a git checkout`);
  // Every read here throws when git fails: an empty answer would write a handoff that lists no work, or a patch that
  // restores none, and still pass. raw keeps the output as it is (NUL-separated names may start with a space).
  const cwd = gitLine(top.out);
  const raw = (args, env, buffer = false) => { const r = tryGit(args, cwd, { ...(env ? { env } : {}), buffer }); if (!r.ok) throw new Error(`git ${args.find((a) => !a.startsWith('-'))}: failed (over 64 MiB, or git failed): commit the work to the job branch, then write the handoff`); return r.out; };
  const g = (args, env) => gitLine(raw(args, env));
  const branch = g(['rev-parse', '--abbrev-ref', 'HEAD']); const head = g(['rev-parse', 'HEAD']);
  const mb = base ? g(['merge-base', base, 'HEAD']) : null;
  // team/ holds the team's own state (events, approvals, handoffs, logs), never a job's work.
  const work = (p) => p && !p.startsWith('team/');
  // Names come NUL-separated, never quoted, so one git would quote (docs/café.md) goes back to git as it is.
  const names = (args, env) => gitNames(raw(args, env, true));
  const touched = mb ? names(['diff', '--name-only', '-z', mb, 'HEAD']).filter(work) : [];
  const st = names(['status', '--porcelain=v1', '-z', '--untracked-files=all']); const uncommitted = [];
  for (let i = 0; i < st.length; i++) { if (st[i].length < 4) continue; uncommitted.push(st[i].slice(3)); if (/[RC]/.test(st[i].slice(0, 2))) uncommitted.push(st[++i]); } // a rename names its old path next
  let patch = null, patchSha256 = null;
  if (uncommitted.some(work)) {
    // New files go into a throwaway copy of the index as intent-to-add, so one git diff against HEAD holds every change
    // under the name git itself writes: a file named "-" is a file (git diff --no-index read it as stdin), and a path is
    // from the top of the checkout. The real index is never touched.
    const untracked = names(['ls-files', '--others', '--exclude-standard', '-z']).filter(work);
    const index = join(tmpdir(), `team-handoff-${rid(4)}.index`); const env = { GIT_INDEX_FILE: index };
    let diff = Buffer.alloc(0), listed = new Set();
    try {
      const real = g(['rev-parse', '--path-format=absolute', '--git-path', 'index']);
      if (existsSync(real)) copyFileSync(real, index); else g(['read-tree', 'HEAD'], env);
      if (untracked.length) g(['--literal-pathspecs', 'add', '--intent-to-add', '--', ...untracked], env);
      diff = raw(['diff', '--binary', 'HEAD', '--', '.', ':(exclude)team/'], env, true); // bytes: a Latin-1 file stays Latin-1
      listed = new Set(names(['diff', '--name-only', '-z', 'HEAD', '--', '.', ':(exclude)team/'], env));
    } finally { rmSync(index, { force: true }); }
    const lost = untracked.filter((f) => !listed.has(f));
    if (lost.length) throw new Error(`git wrote no patch for ${lost.join(', ')}: commit it to the job branch, then write the handoff`);
    // ponytail: one patch file, capped at 5 MB; a larger or binary-heavy worktree is committed to its branch instead.
    if (diff.length > 5e6) throw new Error('the uncommitted work is over 5 MB: commit it to the job branch, then write the handoff');
    if (scanText(diff.toString('utf8'), root).length) throw new Error('the uncommitted diff holds a secret or private data: it is not written down; clean it first');
    const store = mkdtempSync(join(tmpdir(), 'team-handoff-')); let changed;
    try { const own = { GIT_OBJECT_DIRECTORY: store, GIT_ALTERNATE_OBJECT_DIRECTORIES: g(['rev-parse', '--path-format=absolute', '--git-path', 'objects']) }; changed = uncommitted.filter(work).filter((f) => !sameBytes(f, cwd, own)); } finally { rmSync(store, { recursive: true, force: true }); }
    if (changed.length) throw new Error(`git would not give back the same bytes for ${changed.join(', ')} (its line ends or a filter in .gitattributes): commit it to the job branch, which stores it as git does, then write the handoff`);
    // A name of its own per handoff ('wx' never overwrites): two handoffs at one head keep both patches.
    patch = `team/handoffs/${job}-${head.slice(0, 8)}-${rid(3)}.patch`; mkdirSync(join(root, 'team', 'handoffs'), { recursive: true }); writeFileSync(join(root, patch), diff, { flag: 'wx' });
    patchSha256 = sha256(diff);
  }
  const lastOk = readEvents(root).filter((e) => e.type === 'result' && e.job === job && e.outcome === 'success').pop();
  return writeEvent({ type: 'handoff', job, from: lastRunner(job, readEvents(root)) || j.worker || null, to, phase: j.phase || null, branch, head, touched, uncommitted: uncommitted.filter(work), patch, patchSha256, questions, lastPassing: lastPassing || (lastOk ? `the run of ${lastOk.at} (exit 0)` : null) }, root);
}
export function handoffConfirm({ job, worker, worktree = null }, root = ROOT) {
  const events = readEvents(root); const h = events.filter((e) => e.type === 'handoff' && e.job === job).pop();
  if (!h) throw new Error(`no handoff for ${job}`);
  if (h.to !== worker) throw new Error(`${job} was handed to ${h.to}, not ${worker}`);
  const tip = tryGit(['rev-parse', h.branch], worktree || root);
  if (!tip.ok || tip.out.trim() !== h.head) throw new Error(`${h.branch} is at ${tip.ok ? tip.out.trim().slice(0, 8) : 'nothing'}, not the checkpoint ${h.head.slice(0, 8)}: read what changed before confirming`);
  const bad = patchProblem(h, (p) => { try { return readFileSync(join(root, p)); } catch { return null; } });
  if (bad) throw new Error(`${bad}: write a new handoff`);
  writeEvent({ type: 'handoff-confirmed', job, handoff: h.id, worker, head: h.head }, root);
  return { job, handoff: h.id, branch: h.branch, head: h.head, touched: h.touched, uncommitted: h.uncommitted, patch: h.patch, questions: h.questions, lastPassing: h.lastPassing };
}
// The worker of the job's last run, from the run hook's running events.
const lastRunner = (job, events) => events.filter((e) => e.type === 'job' && e.job === job && e.status === 'running' && e.worker).pop()?.worker || null;
// readPatch gives the patch's bytes: its hash is of the bytes written, which a text read would change.
const patchProblem = (h, readPatch) => {
  if (!h.patch) return null;
  const text = readPatch(h.patch);
  if (text == null) return `the handoff patch ${h.patch} is missing`;
  return h.patchSha256 && sha256(text) !== h.patchSha256 ? `the handoff patch ${h.patch} changed after the handoff was written` : null;
};
// What stops a run: a job that last ran on another worker and has no handoff since, a newer handoff to another worker, one
// to this worker it has not confirmed, a run outside the handed-over branch, and, until this worker's first run that really
// started (its process spawned), a checkout off the checkpoint or a patch that changed. After that the worker's own work
// moves the branch, which must still hold the checkpoint. here, contains and readPatch come from the run hook: the branch
// and HEAD of the checkout the agent runs in, an ancestry test, and the patch's text.
// ponytail: commits someone else adds to the branch between the worker's runs are not told apart from the worker's own;
// upgrade: the head each run ends at, recorded and checked at the next start.
export function handoffBlock(job, worker, events, { here = null, contains = null, readPatch = null } = {}) {
  const hi = events.findLastIndex((e) => e.type === 'handoff' && e.job === job); const h = hi < 0 ? null : events[hi];
  const started = (w, from) => events.slice(from + 1).some((e) => e.type === 'result' && e.job === job && e.worker === w && e.spawned === true);
  const last = lastRunner(job, events.slice(hi + 1));
  if (last && last !== worker) return `${job} last ran on ${last}: hand it over first (node scripts/team-route.mjs handoff write --job ${job} --to ${worker})`;
  if (!h) return null;
  if (h.to !== worker) return `${job} was handed to ${h.to} (handoff ${h.id})`;
  const ci = events.findLastIndex((e) => e.type === 'handoff-confirmed' && e.handoff === h.id && e.worker === worker);
  if (ci < 0) return `confirm the checkpoint first: node scripts/team-route.mjs handoff confirm --job ${job} --worker ${worker}`;
  const at = here ? here() : { branch: h.branch, head: h.head };
  if (!at) return `the run is not in a git checkout: run it in a checkout of ${h.branch}`;
  if (h.branch && at.branch !== h.branch) return `the run is on ${at.branch}, not the handed-over branch ${h.branch}: check it out first`;
  if (started(worker, ci)) return contains && !contains(h.head, at.head) ? `${h.branch} no longer holds the checkpoint ${h.head.slice(0, 8)}: write a new handoff` : null;
  if (at.head !== h.head) return `${h.branch} is at ${at.head ? at.head.slice(0, 8) : 'nothing'}, not the confirmed checkpoint ${h.head.slice(0, 8)}: write a new handoff`;
  const bad = readPatch ? patchProblem(h, readPatch) : null;
  return bad ? `${bad}: write a new handoff` : null;
}

// ---- branches ------------------------------------------------------------------------------------------------------------------
export function branches(root = ROOT, at = now()) {
  const pol = policy(root);
  const prefixes = { ...Object.fromEntries(Object.entries(pol.branches.prefixes).map(([w, p]) => [p, w])), ...pol.branches.aliases };
  const out = tryGit(['for-each-ref', '--format=%(refname)|%(committerdate:iso-strict)|%(objectname:short)', 'refs/heads', 'refs/remotes/origin'], root).out;
  const seen = new Map();
  for (const line of out.split('\n').filter(Boolean)) {
    const [ref, date, sha] = line.split('|');
    const name = ref.replace(/^refs\/heads\//, '').replace(/^refs\/remotes\/origin\//, '');
    if (name === 'HEAD' || seen.has(name)) continue;
    const prefix = Object.keys(prefixes).find((p) => name.startsWith(p));
    const ageDays = Math.floor((at.getTime() - Date.parse(date)) / days(1));
    seen.set(name, { branch: name, worker: prefix ? prefixes[prefix] : null, sha, ageDays, stale: ageDays > pol.branches.staleDays, note: prefix ? null : name === 'main' || name === 'master' ? 'base branch' : 'no agent prefix' });
  }
  return [...seen.values()].sort((a, b) => a.branch.localeCompare(b.branch));
}

// ---- PR description ---------------------------------------------------------------------------------------------------------------
export function prBody(spec, root = ROOT) {
  const events = readEvents(root);
  const lines = [`## ${spec.id}: ${spec.goal}`, '', '| Slice | Worker | Branch | Commit | Gate | Review | Merged |', '| --- | --- | --- | --- | --- | --- | --- |'];
  for (const s of spec.slices) {
    const gate = events.filter((e) => e.type === 'gate' && e.job === s.id).pop();
    const rv = events.filter((e) => e.type === 'review' && e.job === s.id).pop();
    const mg = events.filter((e) => e.type === 'merged' && e.job === s.id).pop();
    lines.push(`| ${s.id} | ${s.worker} | \`${s.branch}\` | ${gate ? gate.tip.slice(0, 8) : 'none'} | ${gate ? (gate.ok ? `pass (${gate.tier} risk)` : 'FAIL') : 'not run'} | ${rv ? `${rv.reviewer}: ${rv.verdict}` : 'none'} | ${mg ? mg.mergeCommit.slice(0, 8) : 'no'} |`);
  }
  const cors = [...new Set(events.filter((e) => e.correlation_id && spec.slices.some((s) => s.id === e.job)).map((e) => e.correlation_id))];
  lines.push('', `Correlation ids: ${cors.length ? cors.join(', ') : 'none recorded'}`, `Rule: ${spec.mergeRule}`, '', 'Provenance: each commit\'s author is the agent that wrote it, its subject starts with the task id, and the event log (team/events/) holds the gate, review and merge records. No commit trailers (AGENTS.md).');
  return lines.join('\n');
}
