// Router: picks a worker (or a compute backend) for a job from the registry, the meters, breakers and the kill switch.
// It decides and explains; it never launches anything. ccx tasks keep `ccx route` (ccx/policy.json).
import { ROOT, loadConfig, readEvents, killState, now, days, hours } from './core.mjs';
import { preflight, quotas, ledger, slotState } from './usage.mjs';
import { signinState, REAUTH_DOC } from './signin.mjs';

export const registry = (root = ROOT) => loadConfig('Reference/Agent_Registry.yaml', root);
export const policy = (root = ROOT) => loadConfig('Reference/Team_Policy.yaml', root);
const DEAD = new Set(['failed', 'blocked']);

// A route counts as verified only while its verification is fresh (registryStaleness): an old or undated one ranks
// as untested until someone runs it again.
export function staleness(worker, at = now()) {
  if (worker.routes?.launch?.status !== 'verified') return { stale: true, why: `launch route ${worker.routes?.launch?.status || 'unknown'}` };
  if (!worker.lastVerifiedAt) return { stale: true, why: 'verified, but no date: counts as untested' };
  const age = (at.getTime() - Date.parse(worker.lastVerifiedAt)) / days(1);
  return age > (worker.verifyEveryDays || 30) ? { stale: true, why: `last verified ${worker.lastVerifiedAt} (${Math.floor(age)} days): counts as untested` } : { stale: false };
}

// Breaker per provider: open after `failures` failed results in a row or one usage-limit result; half-open after
// the cooldown (or the reset time the limit gave), when one probe may run.
// A worker whose newest golden run of any case failed has drifted: routing skips it until a passing run (golden.mjs).
export function driftState(worker, events) {
  const latest = {};
  for (const e of events) if (e.type === 'drift' && e.worker === worker && e.ok != null) latest[e.case] = e;
  const bad = Object.values(latest).filter((e) => !e.ok);
  return bad.length ? { drifted: true, why: `golden ${bad.map((e) => e.case).join(', ')} failed ${bad[bad.length - 1].at}` } : { drifted: false };
}
export function breaker(provider, events, at = now(), { failures = 3, cooldownMinutes = 30 } = {}) {
  const mine = events.filter((e) => e.type === 'result' && e.provider === provider);
  let run = 0, last = null;
  for (let i = mine.length - 1; i >= 0; i--) {
    const o = mine[i].outcome;
    if (o === 'success') break;
    if (o === 'failed' || o === 'transient' || o === 'limit') { run++; last ||= mine[i]; }
    if (o === 'limit') { run = Math.max(run, failures); break; }
  }
  if (run < failures || !last) return { state: 'closed', failures: run };
  const until = last.resetAt ? Date.parse(last.resetAt) : Date.parse(last.at) + cooldownMinutes * 60000;
  return at.getTime() >= until ? { state: 'half-open', failures: run, since: last.at } : { state: 'open', failures: run, until: new Date(until).toISOString() };
}

const overlap = (a, b) => a === b || (a.endsWith('/') && b.startsWith(a)) || (b.endsWith('/') && a.startsWith(b));
export function disjointOwns(slices) {
  for (let i = 0; i < slices.length; i++) for (let j = i + 1; j < slices.length; j++) {
    for (const a of slices[i].owns || []) for (const b of slices[j].owns || []) if (overlap(a, b)) return { ok: false, clash: [slices[i].id, slices[j].id, a, b] };
  }
  return { ok: slices.every((s) => (s.owns || []).length > 0) };
}

// job: { id, step, kind: code|docs|research|compute, slices?, coupling?, compute?, needsCodexCloud?, priority?, builderMaker? }
export function route(job, root = ROOT, at = now()) {
  const reg = registry(root), pol = policy(root), q = quotas(root), events = readEvents(root);
  const why = [];
  const kill = killState(root);
  // kill: true tells a caller this refusal is the kill switch, which it keeps even if the switch clears a moment later.
  if (kill.killed) return { worker: null, queued: true, kill: true, reason: `kill switch (${kill.mode}): ${kill.reason}` };
  const rank = (w) => reg.automationValues[w.automationLevel]?.rank ?? 9;

  // Compute jobs go to a compute backend, never to a peer; and only GPU, ML or large-memory jobs spend Colab units.
  // The CPU backup's own registry line is read too, so a backup that never ran is named as unproven. A job spec says
  // 'high-memory' (colab.mjs validateJob); 'highmem' is the older spelling of the same class.
  if (job.kind === 'compute') {
    const cpu = reg.computeBackends.local_cpu, cpuSt = staleness(cpu, at);
    const cpuNote = cpuSt.stale ? `local_cpu unproven (${cpuSt.why})` : `local_cpu verified ${cpu.lastVerifiedAt}`;
    if (!['gpu', 'high-memory', 'highmem'].includes(job.compute)) return { worker: null, backend: 'local_cpu', taskClass: 'local_cpu', backendProven: !cpuSt.stale, reason: `a CPU job runs locally; Colab units are for GPU, ML or large-memory jobs; ${cpuNote}` };
    const colab = reg.computeBackends.colab;
    const pf = preflight({ taskClass: 'colab_compute', priority: job.priority }, root, at);
    if (colab.routes.launch.status === 'blocked') return { worker: null, backend: 'local_cpu', taskClass: 'local_cpu', backendProven: !cpuSt.stale, fallbackChain: colab.fallbackChain, reason: `Colab is blocked (${colab.routes.launch.evidence}); the chain falls through to ${cpuNote}`, meters: pf.reasons };
    // Colab not signed in in this container (the run's own check, signin.mjs) falls through to the CPU backup like a block.
    const cs = signinState('colab', events, { at });
    if (cs.state === 'missing') return { worker: null, backend: 'local_cpu', taskClass: 'local_cpu', backendProven: !cpuSt.stale, fallbackChain: colab.fallbackChain, reauth: `${REAUTH_DOC}#colab`, reason: `Colab is not signed in in this container since ${cs.since} (re-auth: ${REAUTH_DOC}#colab); the chain falls through to ${cpuNote}` };
    if (!pf.go) return { worker: null, backend: pf.action === 'reroute' ? 'local_cpu' : null, queued: pf.action !== 'reroute', taskClass: 'colab_compute', ...(pf.action === 'reroute' ? { backendProven: !cpuSt.stale } : {}), reason: pf.reasons.join('; ') + (pf.action === 'reroute' ? `; ${cpuNote}` : '') };
    return { worker: null, backend: 'colab', taskClass: 'colab_compute', fallbackChain: colab.fallbackChain, reason: 'GPU or high-memory compute job', meters: pf.reasons };
  }
  if (job.compute && job.compute !== 'cpu') why.push('normal coding never uses Colab units: the compute request is ignored for a non-compute job');

  // Jobs that genuinely need Codex Cloud go there directly; nothing else may spend the shared Codex meter through it.
  if (job.needsCodexCloud) {
    const w = reg.workers['codex-cloud'];
    const pf = preflight({ taskClass: 'codex_cloud', priority: job.priority }, root, at);
    return { worker: pf.go ? 'codex-cloud' : null, queued: !pf.go, taskClass: 'codex_cloud', reason: `needs Codex Cloud features; route ${w.routes.launch.status} (${w.automationLevel})${pf.go ? '' : ': ' + pf.reasons.join('; ')}` };
  }

  // Swarm: 2-6 independent or loosely coupled slices prefer Dots; tight coupling needs disjoint owns per slice.
  const slices = job.slices || [];
  if (slices.length >= 2) {
    const sw = pol.swarm.dots;
    if (slices.length > sw.maxParallelSubagents) return { worker: null, reason: `${slices.length} slices: ${sw.moreThanSix}` };
    const dj = disjointOwns(slices);
    if (job.coupling === 'tight' && !dj.ok) {
      why.push(`tightly coupled slices without disjoint owned paths (${dj.clash ? dj.clash.join(' / ') : 'a slice owns nothing'}): one agent instead`);
    } else {
      const dots = reg.workers.dots;
      const st = slotState(ledger(root), q);
      const pf = preflight({ taskClass: 'dot_internal', priority: job.priority }, root, at);
      const free = st.capacity - st.active;
      if (staleness(dots, at).stale) why.push(`Dots: ${staleness(dots, at).why}`);
      else if (free < slices.length) why.push(`Dots has ${free} free subagent slot(s), the job needs ${slices.length}`);
      else if (!pf.go) why.push(`Dots meter: ${pf.reasons.join('; ')}`);
      else {
        const branches = slices.map((s) => `dot/${job.id}-${s.id}`);
        const unproven = dots.routes.returnWork.status !== 'verified';
        return { worker: 'dots', taskClass: 'dot_internal', quotaSource: 'dots_separate_allowance', slices: slices.length, branches, perSliceEvidence: pol.evidenceGate.perSlice, preferFallback: pf.preferFallback,
          reason: `${slices.length} ${job.coupling || 'independent'} slices fit one Dot (max ${sw.maxParallelSubagents})${job.coupling === 'tight' ? ', each on its own branch with disjoint owned paths' : ''}${unproven ? '; Dots has never returned a branch, so the evidence gate holds every slice until it does' : ''}`,
          briefRules: [sw.recursionCap, sw.preserveCodex] };
      }
    }
  }

  // One worker: the step's primary, then its fallbacks, ranked by automation, freshness, quota and step order.
  const step = reg.steps[job.step];
  if (!step) return { worker: null, reason: `unknown step ${job.step}` };
  const candidates = [step.primary, ...(step.fallbacks || [])].filter((id) => id !== 'codex-cloud');
  const scored = [];
  for (const [order, id] of candidates.entries()) {
    const w = reg.workers[id];
    if (!w) continue;
    if (DEAD.has(w.routes?.launch?.status)) { why.push(`${id}: launch ${w.routes.launch.status}`); continue; }
    if (step.differentMakerFromBuilder && job.builderMaker && w.maker === job.builderMaker) { why.push(`${id}: same maker as the builder`); continue; }
    const br = breaker(w.provider, events, at);
    if (br.state === 'open') { why.push(`${id}: ${w.provider} breaker open until ${br.until}`); continue; }
    const dr = driftState(id, events);
    if (dr.drifted) { why.push(`${id}: drifted (${dr.why}); rerun node scripts/team-route.mjs golden`); continue; }
    const si = signinState(id, events, { at });
    if (si.state === 'missing' || si.state === 'error') { why.push(`${id}: ${si.state === 'missing' ? 'not signed in' : `its sign-in check failed (${si.reason})`} in this container since ${si.since} (re-auth: ${REAUTH_DOC}#${id})`); continue; }
    const pf = preflight({ taskClass: w.taskClass, priority: job.priority }, root, at);
    if (!pf.go) { why.push(`${id}: ${pf.reasons.filter((r) => /stop|gate|budget/.test(r)).join('; ')}`); continue; }
    const st = staleness(w, at);
    scored.push({ id, score: rank(w) * 10 + (st.stale ? 50 : 0) + (pf.preferFallback ? 20 : 0) + (br.state === 'half-open' ? 5 : 0) + order, taskClass: w.taskClass, stale: st, warn: pf.preferFallback, halfOpen: br.state === 'half-open', automation: w.automationLevel });
  }
  scored.sort((a, b) => a.score - b.score);
  if (!scored.length) return { worker: null, queued: true, reason: 'no worker can take it now: ' + why.join('; ') };
  const pick = scored[0];
  return {
    worker: pick.id, taskClass: pick.taskClass, automation: pick.automation,
    reason: [`${pick.id} (${pick.automation}${pick.stale.stale ? ', ' + pick.stale.why : ''}${pick.warn ? ', its meter is past warn' : ''}${pick.halfOpen ? ', breaker half-open: one probe' : ''})`, ...why].join('; '),
    fallbacks: scored.slice(1).map((s) => s.id)
  };
}

// Queue order: priority with aging (one level per agingHours waited) and a starvation guard.
export function queueOrder(items, root = ROOT, at = now()) {
  const pol = policy(root).priorities;
  const level = (p) => Math.max(0, pol.levels.indexOf(p));
  return items.map((it) => {
    const waited = (at.getTime() - Date.parse(it.queuedAt)) / hours(1);
    const effective = waited >= pol.starvationHours ? -1 : Math.max(0, level(it.priority) - Math.floor(waited / pol.agingHours));
    return { ...it, effective, waitedHours: Math.round(waited * 10) / 10 };
  }).sort((a, b) => a.effective - b.effective || Date.parse(a.queuedAt) - Date.parse(b.queuedAt));
}

// Overlapping owned paths between active jobs are refused unless both say mergeExpected; dependencies must be acyclic.
export function conflicts(jobs) {
  const problems = [];
  for (let i = 0; i < jobs.length; i++) for (let j = i + 1; j < jobs.length; j++) {
    const a = jobs[i], b = jobs[j];
    for (const x of a.owns || []) for (const y of b.owns || []) if (overlap(x, y) && !(a.mergeExpected && b.mergeExpected)) problems.push(`${a.id} and ${b.id} both own ${x === y ? x : `${x} / ${y}`}`);
  }
  const ids = new Set(jobs.map((j) => j.id)); const deps = Object.fromEntries(jobs.map((j) => [j.id, (j.dependsOn || []).filter((d) => ids.has(d))]));
  const state = {}; const order = [];
  const visit = (id, path) => {
    if (state[id] === 2) return; if (state[id] === 1) { problems.push(`dependency cycle: ${[...path, id].join(' -> ')}`); return; }
    state[id] = 1; for (const d of deps[id]) visit(d, [...path, id]); state[id] = 2; order.push(id);
  };
  for (const id of ids) visit(id, []);
  for (const j of jobs) for (const d of j.dependsOn || []) if (!ids.has(d)) problems.push(`${j.id} depends on unknown job ${d}`);
  return { ok: problems.length === 0, problems, order };
}
