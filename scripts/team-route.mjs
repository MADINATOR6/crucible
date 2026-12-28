#!/usr/bin/env node
// Crucible team router: the cloud and cross-agent layer beside ccx. Node's standard library only.
// Usage: node scripts/team-route.mjs <command> [options]   (`help` lists the commands)
// ccx stays the authority for ccx tasks (`ccx route`, `ccx verify`, `task done`); nothing here approves done,
// merges to main or grants a permission.
import { readFileSync, existsSync, readdirSync, mkdirSync, createWriteStream, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { ROOT, loadConfig, readEvents, writeEvent, killState, now, correlationId, tryGit, withoutColabLogin, readStart } from './team/core.mjs';

const HELP = {
  check: 'validate the registry, quotas, policy, job specs, the ledger and the experience store',
  'check-report': '<file> [--slice]: a worker report against the report contract',
  'check-reports': 'every slice report the specs in Reference/tasks/ name, against the report contract (the CI step)',
  'check-doc': '<file>: every link, repo path and team-route command in a doc is real',
  handoff: 'write --job J --to W [--worktree d] [--base ref] [--question q] [--last-passing c] | confirm --job J --worker W: the checkpoint a rerouted job resumes from (the run hook refuses an unconfirmed one, exit 7)',
  golden: '[--worker w] [--dry-run]: the golden prompts against each signed-in agent CLI; a failure marks the worker drifted',
  'agy-settings': '--workspace <dir> [--owns a,b] [--read-only] [--out f]: the sandbox settings for a dispatched agy run (the cloud twin of codex-dispatch.ps1)',
  route: '--step <step> | --kind compute --compute gpu | --slices a:x/,b:y/ [--coupling tight] [--id J] [--builder-maker m]',
  preflight: '--class <taskClass> [--priority P0|P1|P2] [--usd n]: the headroom check before any dispatch',
  dispatch: '--agent dots|duet|gemini-agent --job J --session S [--dry-run]: the cap check, right before a job is handed to an agent whose use nobody reads live (dispatchCap in Reference/quotas.yaml); a job let through is counted (exit 3 kill switch, 4 capped or queued)',
  signin: '[--worker w]: ask Codex, Antigravity and Colab whether they are signed in in this container; a change is recorded, exit 4 when one is not signed in or Codex\'s or Antigravity\'s check gives no usable answer (Colab\'s answers that are not about the sign-in are unknown and do not count; the run hook asks before each start and each retry)',
  usage: 'poll [agy|codex|github|colab] | status | reading --meter m (--used f for a fraction meter | --units n for a count) [--source dashboard] | record --json {...} | backfill-codex | query [--meter m] [--task t] | rollup | forecast | reconcile | alerts',
  run: '--job J --agent W --class C [--phase p] [--model m] [--timeout-min n] [--idle-min n] [--cwd dir] -- <command...>: the dispatcher hook; the agent runs in --cwd (default here), its own process group (exit 3 kill switch, also when kill stop ends a running job, 4 queued or limit, 5 stalled, 6 full access waits for the owner, 7 a handoff to write, confirm or redo)',
  swarm: 'claim --session S --job J --slices a,b | release --session S --slot n [--outcome o] | status',
  job: 'add --job J --worker W --owns a,b [--step s] [--priority P1] [--depends x] [--merge-expected] | set --job J --status s [--reason r] | list',
  heartbeat: '--job J [--phase p] [--note n]',
  kill: 'stop|drain --reason r | clear | status',
  tick: '[--no-collect] [--no-remote] [--record]: the watcher pass (jobs, meters, returns, owner rejects, alerts, cockpit); --record logs its runtime',
  meta: 'the meta-watcher: alert when the watcher has been silent too long',
  conflicts: 'owned-path overlaps and dependency cycles among active jobs',
  gate: '<spec.yaml> <slice> [--no-run] [--into ref]: the evidence gate for one slice',
  review: '--job J --reviewer W --verdict APPROVE|REQUEST_CHANGES|BLOCK --commit sha --file handoffs/x.md',
  merge: '<spec.yaml> <slice>: merge a gated slice into the current (integration) branch',
  'integrate-check': '<spec.yaml>: rerun every merged slice\'s verify at HEAD; a failure reopens the slice',
  'pr-body': '<spec.yaml>: the PR description from the gate, review and merge records',
  branches: 'agent branches by prefix, age and staleness',
  guard: 'scan <file> | diff --base ref [--tip ref] | wrap --source s <file> | injection <file> | deps --before a.json --after b.json [--lock l.json]',
  learn: 'reflect --json {...} | propose --json {...} | retrieve <query> [--task t] [--all] | verify --id x --reviewer W --evidence f --result pass|fail | outcome --id x --task t --result success|fail | rollback --id x --reason r | distill | metrics | list',
  colab: 'jobs (the menu) | make <job> <file...> [--minutes n] | quote <job.yaml> | run <job.yaml> [--runtime auto|colab|local] [--simulate-disconnect-at n]: compute jobs, free here or on Colab within an approved unit cap',
  cockpit: 'render the Obsidian cockpit (Cockpit/) from the event store and the ledger',
  help: 'this list'
};
export const COMMANDS = Object.keys(HELP);

function parse(argv) {
  const opts = { _: [] }; const dash = argv.indexOf('--');
  const head = dash < 0 ? argv : argv.slice(0, dash); opts['--'] = dash < 0 ? [] : argv.slice(dash + 1);
  for (let i = 0; i < head.length; i++) {
    const a = head[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = head[i + 1]; if (v === undefined || v.startsWith('--')) opts[k] = true; else { opts[k] = v; i++; } }
    else opts._.push(a);
  }
  return opts;
}
const list = (v) => (v && v !== true ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);
const out = (v) => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 2));
const need = (v, what) => { if (!v || v === true) throw new Usage(`missing ${what}`); return v; };
class Usage extends Error {}
const loadSpec = (rel) => loadConfig(rel, ROOT);
const sliceOf = (spec, id) => { const s = spec.slices.find((x) => x.id === id); if (!s) throw new Usage(`no slice ${id} in ${spec.id}`); return s; };

async function main(argv) {
  const [cmd, ...rest] = argv; const o = parse(rest);
  switch (cmd) {
    case undefined: case 'help': case '--help':
      out(Object.entries(HELP).map(([k, v]) => `${k.padEnd(16)} ${v}`).join('\n')); return 0;
    case 'check': return check();
    case 'check-report': {
      const { checkReport } = await import('./team/gate.mjs');
      const r = checkReport(readFileSync(need(o._[0], 'a report file'), 'utf8'), undefined, { slice: !!o.slice });
      out(r.ok ? `report ok: ${o._[0]} (Status ${r.fields.status}, Worker ${r.fields.worker})` : `report FAILED: ${o._[0]}\n- ${r.errors.join('\n- ')}`); return r.ok ? 0 : 1;
    }
    case 'check-reports': {
      // Every slice report a task spec in Reference/tasks/ names: the contract a CI run rechecks (ccx's own reports
      // keep HANDOFF.md's format and are not slice reports).
      const { checkReport } = await import('./team/gate.mjs'); const dir = join(ROOT, 'Reference', 'tasks'); const lines = []; let bad = 0;
      for (const f of readdirSync(dir).filter((n) => /\.ya?ml$/.test(n)).sort()) {
        for (const s of loadConfig(`Reference/tasks/${f}`).slices || []) {
          if (!s.report || !existsSync(join(ROOT, s.report))) { lines.push(`skip ${s.id}: no report yet`); continue; }
          const r = checkReport(readFileSync(join(ROOT, s.report), 'utf8'), undefined, { slice: true });
          if (!r.ok) bad++; lines.push(`${r.ok ? 'ok  ' : 'FAIL'} ${s.report}${r.ok ? '' : ': ' + r.errors.join('; ')}`);
        }
      }
      out(lines.join('\n') || 'no slice reports'); return bad ? 1 : 0;
    }
    case 'handoff': {
      const ops = await import('./team/ops.mjs');
      if (o._[0] === 'write') { out(ops.handoffWrite({ job: need(o.job, '--job'), to: need(o.to, '--to'), worktree: o.worktree || null, base: o.base || null, questions: o.question ? [o.question] : [], lastPassing: o['last-passing'] || null })); return 0; }
      if (o._[0] === 'confirm') { out(ops.handoffConfirm({ job: need(o.job, '--job'), worker: need(o.worker, '--worker'), worktree: o.worktree || null })); return 0; }
      throw new Usage('handoff write --job J --to W [--worktree d] [--base ref] [--question q] [--last-passing c] | handoff confirm --job J --worker W [--worktree d]');
    }
    case 'golden': {
      const { runGolden } = await import('./team/golden.mjs');
      const res = runGolden({ workers: o.worker ? list(o.worker) : null, dryRun: !!o['dry-run'] }); out(res);
      return res.some((x) => x.ok === false) ? 1 : 0;
    }
    case 'agy-settings': {
      if (o._.length) throw new Usage(`unexpected argument ${o._[0]}: --owns takes one comma-separated list`);
      const { agySettings } = await import('./team/guard.mjs');
      const s = agySettings(need(o.workspace, '--workspace'), { owns: list(o.owns), readOnly: !!o['read-only'] });
      if (!o.out) { out(s); return 0; }
      writeFileSync(o.out, JSON.stringify(s, null, 2) + '\n'); out(`wrote ${o.out}: ${s.permissions.deny.length} deny rules${o['read-only'] ? ', read-only' : ''}`); return 0;
    }
    case 'check-doc': {
      const { checkDoc } = await import('./team/gate.mjs');
      const r = checkDoc(need(o._[0], 'a doc'), ROOT, { commands: COMMANDS });
      out(r.ok ? `doc ok: ${o._[0]} (${r.checked} links, paths and commands checked)` : `doc FAILED: ${o._[0]}\n- ${r.errors.join('\n- ')}`); return r.ok ? 0 : 1;
    }
    case 'route': {
      const { route } = await import('./team/route.mjs');
      const job = { id: o.id || 'adhoc', step: o.step, kind: o.kind || 'code', compute: o.compute, coupling: o.coupling, needsCodexCloud: !!o['codex-cloud'], priority: o.priority, builderMaker: o['builder-maker'] };
      if (o.slices) job.slices = list(o.slices).map((s, i) => { const [id, ...owns] = s.split(':'); return { id: id || `s${i + 1}`, owns: owns.join(':').split('+').filter(Boolean) }; });
      out(route(job)); return 0;
    }
    case 'preflight': {
      const { preflight } = await import('./team/usage.mjs');
      const r = preflight({ taskClass: need(o.class, '--class'), priority: o.priority || 'P1', estimatedCostUsd: Number(o.usd || 0) });
      out({ go: r.go, action: r.action, preferFallback: r.preferFallback, needsApproval: r.needsApproval, reasons: r.reasons }); return r.go ? 0 : 4;
    }
    case 'dispatch': return dispatch(o);
    case 'signin': {
      const si = await import('./team/signin.mjs');
      if (o.worker && !si.PROBES[o.worker]) throw new Usage(`no sign-in check for ${o.worker}: one of ${Object.keys(si.PROBES).join(', ')}`);
      const r = await si.checkAll(ROOT, o.worker ? [o.worker] : undefined); out(r); return r.some((x) => ['missing', 'error'].includes(x.state)) ? 4 : 0;
    }
    case 'usage': return usage(o);
    case 'run': return runHook(o);
    case 'swarm': {
      const u = await import('./team/usage.mjs');
      if (o._[0] === 'claim') { out(u.claimSlots({ sessionId: need(o.session, '--session'), jobId: need(o.job, '--job'), slices: list(need(o.slices, '--slices')), correlationId: o.correlation || null, parentSlot: o['parent-slot'] ? Number(o['parent-slot']) : null }).map((r) => ({ slot: r.subagent_slot, slice: r.slice, branch: `dot/${o.job}-${r.slice}` }))); return 0; }
      if (o._[0] === 'release') { out(u.releaseSlot({ sessionId: need(o.session, '--session'), slot: Number(need(o.slot, '--slot')), outcome: o.outcome || 'success' })); return 0; }
      const st = u.slotState(u.ledger(), u.quotas()); out({ active: st.active, activeSessions: st.activeSessions, capacity: st.capacity, sessions: Object.fromEntries(Object.entries(st.sessions).map(([k, s]) => [k, { claims: s.claims, active: [...s.active], slotHours: Math.round(s.slotHours * 100) / 100 }])) }); return 0;
    }
    case 'job': {
      const ops = await import('./team/ops.mjs');
      if (o._[0] === 'add') { out(ops.addJob({ job: need(o.job, '--job'), worker: o.worker, step: o.step, owns: list(o.owns), dependsOn: list(o.depends), priority: o.priority, mergeExpected: !!o['merge-expected'], phase: o.phase, title: o.title })); return 0; }
      if (o._[0] === 'set') { out(ops.setJob(need(o.job, '--job'), need(o.status, '--status'), o.reason ? { reason: o.reason } : {})); return 0; }
      out(Object.values(ops.jobStates(readEvents())).map((j) => ({ job: j.job, status: j.status, worker: j.worker, priority: j.priority, owns: j.owns, waitingFor: j.waitingFor, updatedAt: j.updatedAt }))); return 0;
    }
    case 'heartbeat': { const ops = await import('./team/ops.mjs'); out(ops.heartbeat(need(o.job, '--job'), o.phase || null, o.note || null)); return 0; }
    case 'kill': {
      const ops = await import('./team/ops.mjs');
      if (o._[0] === 'stop' || o._[0] === 'drain') { out(ops.killSet(o._[0], o.reason || 'no reason given')); return 0; }
      if (o._[0] === 'clear') { out(ops.killClear()); return 0; }
      out(killState()); return 0;
    }
    case 'tick': {
      const t0 = Date.now();
      const ops = await import('./team/ops.mjs'); const r = ops.tick(ROOT, now(), { collectors: !o['no-collect'], remote: !o['no-remote'] });
      try { const c = await import('./team/cockpit.mjs'); r.cockpit = c.renderCockpit(ROOT).written.length; } catch (e) { r.cockpit = `not rendered: ${e.message}`; }
      // --record (the scheduled watcher passes it): the tick's own runtime goes on cloud_watcher_runtime.
      if (o.record) { const u = await import('./team/usage.mjs'); u.recordRun({ task_class: 'cloud_watcher', agent_id: o.agent || 'claude-code-cloud', task_id: 'WATCHER', phase: 'tick', correlation_id: correlationId(), runtime_seconds: Math.round((Date.now() - t0) / 100) / 10, status: 'success', note: 'tick --record' }); r.recorded = 'cloud_watcher_runtime'; }
      out(r); return 0;
    }
    case 'meta': { const ops = await import('./team/ops.mjs'); const r = ops.meta(); out(r); return r.ok ? 0 : 1; }
    case 'conflicts': {
      const [{ conflicts }, ops] = await Promise.all([import('./team/route.mjs'), import('./team/ops.mjs')]);
      const active = Object.values(ops.jobStates(readEvents())).filter((j) => ['queued', 'running', 'review', 'reopened'].includes(j.status));
      const r = conflicts(active.map((j) => ({ id: j.job, owns: j.owns || [], dependsOn: j.dependsOn || [], mergeExpected: !!j.mergeExpected }))); out(r); return r.ok ? 0 : 1;
    }
    case 'gate': {
      const g = await import('./team/gate.mjs');
      const spec = loadSpec(need(o._[0], 'a job spec')); const slice = sliceOf(spec, need(o._[1], 'a slice id'));
      const r = g.gateSlice(slice, { root: ROOT, into: o.into || 'HEAD', run: !o['no-run'] });
      if (r.tip && !o['no-run']) r.event = g.recordGate(r).id;
      out({ job: r.job, ok: r.ok, tip: r.tip, base: r.base, tier: r.tier, needsOwner: r.needsOwner, event: r.event || null, checks: r.checks.map((c) => `${c.ok ? 'PASS' : 'FAIL'}  ${c.name}: ${c.detail}`) }); return r.ok ? 0 : 1;
    }
    case 'review': {
      const g = await import('./team/gate.mjs');
      out(g.recordReview({ job: need(o.job, '--job'), reviewer: need(o.reviewer, '--reviewer'), verdict: need(o.verdict, '--verdict'), commit: need(o.commit, '--commit'), file: need(o.file, '--file'), findings: list(o.findings) })); return 0;
    }
    case 'merge': {
      const g = await import('./team/gate.mjs');
      const spec = loadSpec(need(o._[0], 'a job spec')); out(g.mergeSlice(sliceOf(spec, need(o._[1], 'a slice id')), { root: ROOT })); return 0;
    }
    case 'integrate-check': return integrateCheck(loadSpec(need(o._[0], 'a job spec')));
    case 'pr-body': { const ops = await import('./team/ops.mjs'); out(ops.prBody(loadSpec(need(o._[0], 'a job spec')))); return 0; }
    case 'branches': { const ops = await import('./team/ops.mjs'); out(ops.branches().map((b) => `${b.stale ? 'STALE ' : ''}${b.branch}  ${b.worker || '-'}  ${b.sha}  ${b.ageDays} d${b.note ? '  (' + b.note + ')' : ''}`).join('\n')); return 0; }
    case 'guard': {
      const g = await import('./team/guard.mjs');
      // Only the lines a change adds, as the gate scans them: a whole-file scan also flags what was already there.
      if (o._[0] === 'diff') { const p = g.scanDiff(need(o.base, '--base'), o.tip || 'HEAD'); out(p.length ? p : 'no secrets or private data in the added lines'); return p.length ? 1 : 0; }
      if (o._[0] === 'deps') { const rd = (f) => (f && f !== true ? JSON.parse(readFileSync(f, 'utf8')) : null); const r = g.checkDependencies(rd(o.before), rd(need(o.after, '--after')), rd(o.lock), loadConfig('Reference/Team_Policy.yaml').supplyChain); out(r); return r.problems.length ? 1 : 0; }
      const text = readFileSync(need(o._[1], 'a file'), 'utf8');
      if (o._[0] === 'wrap') { out(g.wrapUntrusted(text, o.source || o._[1])); return 0; }
      if (o._[0] === 'injection') { const hits = g.detectInjection(text); out(hits.length ? `possible injection: ${hits.join(', ')}` : 'no injection pattern found (a tripwire, not proof)'); return hits.length ? 1 : 0; }
      if (o._[0] === 'scan') { const hits = g.scanText(text); out(hits.length ? hits : 'no secrets or private data found'); return hits.length ? 1 : 0; }
      throw new Usage('guard scan|diff|wrap|injection|deps');
    }
    case 'learn': return learn(o);
    case 'colab': {
      const c = await import('./team/colab.mjs');
      const { approvalLink, repoInfo } = await import('./team/cockpit.mjs'); const link = (id) => (units, spec) => approvalLink(repoInfo(ROOT), `${id}-colab`, { job: id, action: 'colab', decision: 'approve', maxUnits: units, spec });
      if (o._[0] === 'jobs') { out(c.menu(ROOT)); return 0; }
      if (o._[0] === 'quote') { const file = need(o._[1], 'a job spec'); const spec = loadSpec(file); out(c.quote(spec, ROOT, file, link(spec.id))); return 0; }
      if (o._[0] === 'make') {
        const m = c.make(need(o._[1], 'a job from the menu (colab jobs)'), o._.slice(2), { root: ROOT, ...(o.minutes ? { minutes: Number(o.minutes) } : {}) });
        out(`Made ${m.id} in ${m.dir}\n\nFree, on this computer:\nnode scripts/team-route.mjs colab run ${m.dir}/free.yaml\n\n${typeof m.gpu === 'string' ? `Not on Colab: ${m.gpu}` : c.quote(m.gpu, ROOT, `${m.dir}/gpu.yaml`, link(m.id))}`); return 0;
      }
      if (o._[0] !== 'run') throw new Usage('colab jobs | make <job> <file...> [--minutes n] | quote <job.yaml> | run <job.yaml>');
      const r = await c.runJob(loadSpec(need(o._[1], 'a job spec')), { runtime: o.runtime || 'auto', simulateDisconnectAt: o['simulate-disconnect-at'] ? Number(o['simulate-disconnect-at']) : null });
      out(r); return r.ok ? 0 : r.queued ? 4 : 1;
    }
    case 'cockpit': { const c = await import('./team/cockpit.mjs'); const r = c.renderCockpit(ROOT); out(`cockpit: ${r.written.length} file(s) written, ${r.unchanged} unchanged`); return 0; }
    default: throw new Usage(`unknown command ${cmd}; run help`);
  }
}

// ---- check ----------------------------------------------------------------------------------------------------------------
async function check() {
  const errors = []; const ok = [];
  const load = (rel) => { try { return loadConfig(rel); } catch (e) { errors.push(e.message); return null; } };
  const reg = load('Reference/Agent_Registry.yaml'), q = load('Reference/quotas.yaml'), pol = load('Reference/Team_Policy.yaml');
  if (reg) {
    for (const [id, w] of Object.entries(reg.workers)) {
      if (!reg.automationValues[w.automationLevel]) errors.push(`registry: ${id} automationLevel ${w.automationLevel} is not defined`);
      if (w.tos && !reg.tosValues[w.tos]) errors.push(`registry: ${id} tos ${w.tos} is not defined`);
      for (const [rn, r] of Object.entries(w.routes || {})) if (!reg.statusValues[r.status]) errors.push(`registry: ${id}.${rn} status ${r.status} is not defined`);
      if (q && w.taskClass && !q.taskClasses[w.taskClass]) errors.push(`registry: ${id} taskClass ${w.taskClass} is not in quotas.yaml`);
      if (pol && w.branchPrefix && pol.branches.prefixes[id] && pol.branches.prefixes[id] !== w.branchPrefix) errors.push(`registry: ${id} branchPrefix ${w.branchPrefix} differs from the policy's ${pol.branches.prefixes[id]}`);
    }
    for (const [sid, s] of Object.entries(reg.steps)) for (const id of [s.primary, ...(s.fallbacks || [])]) if (!reg.workers[id]) errors.push(`registry: step ${sid} names unknown worker ${id}`);
    for (const [id, b] of Object.entries(reg.computeBackends || {})) if (q && !q.taskClasses[b.taskClass]) errors.push(`registry: backend ${id} taskClass ${b.taskClass} is not in quotas.yaml`);
    ok.push(`registry: ${Object.keys(reg.workers).length} workers, ${Object.keys(reg.steps).length} steps`);
  }
  if (q) {
    for (const [id, m] of Object.entries(q.meters)) {
      const t = { ...q.defaults.thresholds, ...(m.thresholds || {}) };
      if (!(t.info < t.warn && t.warn < t.gate && t.gate <= t.stop)) errors.push(`quotas: ${id} thresholds are not in order`);
      if (m.parent && !q.meters[m.parent]) errors.push(`quotas: ${id} parent ${m.parent} is unknown`);
      for (const c of m.children || []) if (!q.meters[c]) errors.push(`quotas: ${id} child ${c} is unknown`);
      for (const f of m.fallback || []) if (!q.meters[f] && f !== 'local_cpu') errors.push(`quotas: ${id} fallback ${f} is not a meter`);
      if (!['api', 'dashboard', 'manual', 'estimate', 'manual_reconcile'].includes(m.sourceOfTruth)) errors.push(`quotas: ${id} sourceOfTruth ${m.sourceOfTruth}`);
      // A meter nobody reads live is held by its dispatch cap, so the cap must be there and make sense.
      if (m.sourceOfTruth === 'manual_reconcile' || m.dispatchCap != null) {
        const c = m.dispatchCap || {}; const whole = (n) => Number.isInteger(n) && n > 0;
        if (!whole(c.perDay) || !whole(c.perSession) || c.perSession > c.perDay) errors.push(`quotas: ${id} needs a dispatchCap with whole numbers perDay and perSession above 0, perSession at most perDay`);
      }
    }
    if (Object.values(q.meters).some((m) => m.dispatchCap) && !(Number.isInteger(q.defaults.reconcileEveryDays) && q.defaults.reconcileEveryDays > 0)) errors.push('quotas: defaults.reconcileEveryDays must be a whole number of days above 0');
    for (const [id, c] of Object.entries(q.taskClasses)) if (c.meters.filter((m) => q.meters[m]?.dispatchCap).length > 1) errors.push(`quotas: task class ${id} names more than one meter with a dispatchCap`);
    // A capped meter stands in one task class only, so no other agent's class can dispatch against it or run past it.
    for (const id of Object.keys(q.meters).filter((m) => q.meters[m].dispatchCap)) { const n = Object.values(q.taskClasses).filter((c) => c.meters.includes(id)).length; if (n > 1) errors.push(`quotas: ${id} has a dispatchCap and stands in ${n} task classes; a capped meter belongs to one class only`); }
    for (const [id, c] of Object.entries(q.taskClasses)) for (const m of c.meters) if (!q.meters[m]) errors.push(`quotas: task class ${id} names unknown meter ${m}`);
    if (q.taskClasses.dot_internal?.meters.some((m) => ['shared_chatgpt_codex_allowance', 'codex_delegated_from_dots'].includes(m))) errors.push('quotas: dot_internal may never touch the shared Codex meter');
    ok.push(`quotas: ${Object.keys(q.meters).length} meters, ${Object.keys(q.taskClasses).length} task classes, ${Object.values(q.meters).filter((m) => m.dispatchCap).length} dispatch caps`);
  }
  if (pol && reg) {
    for (const w of Object.keys(pol.branches.prefixes)) if (!reg.workers[w] && !reg.computeBackends[w] && w !== 'claude-code-pc') errors.push(`policy: branch prefix for unknown worker ${w}`);
    for (const w of Object.keys(pol.limits.maxConcurrentPerWorker)) if (!reg.workers[w] && !reg.computeBackends[w]) errors.push(`policy: concurrency limit for unknown worker ${w}`);
    ok.push('policy: prefixes and limits name known workers');
  }
  const dir = join(ROOT, 'Reference', 'tasks');
  if (existsSync(dir) && reg && pol) for (const f of readdirSync(dir).filter((n) => n.endsWith('.yaml')).sort()) {
    const spec = load(`Reference/tasks/${f}`); if (!spec) continue;
    for (const s of spec.slices || []) {
      const w = reg.workers[s.worker]; const rv = reg.workers[s.reviewer];
      if (!w) { errors.push(`${f}: ${s.id} worker ${s.worker} is unknown`); continue; }
      const prefixes = [pol.branches.prefixes[s.worker], ...Object.entries(pol.branches.aliases).filter(([, v]) => v === s.worker).map(([p]) => p)].filter(Boolean);
      if (!prefixes.some((p) => s.branch.startsWith(p))) errors.push(`${f}: ${s.id} branch ${s.branch} lacks ${s.worker}'s prefix ${prefixes.join(' or ')}`);
      if (!s.owns?.length || !s.verify?.length) errors.push(`${f}: ${s.id} needs owns and verify`);
      if (s.report && !s.owns.includes(s.report)) errors.push(`${f}: ${s.id} report ${s.report} is not in its owned paths`);
      if (!rv) errors.push(`${f}: ${s.id} reviewer ${s.reviewer} is unknown`);
      else if (rv.maker === w.maker) errors.push(`${f}: ${s.id} reviewer ${s.reviewer} has the builder's maker (${w.maker})`);
    }
    if (spec.slices) { const { conflicts } = await import('./team/route.mjs'); const c = conflicts(spec.slices.map((s) => ({ id: s.id, owns: s.owns, dependsOn: s.dependsOn || [], mergeExpected: !!s.mergeExpected }))); if (!c.ok) errors.push(`${f}: ${c.problems.join('; ')}`); }
    ok.push(`${f}: ${(spec.slices || []).length} slice(s)${spec.kind ? `, kind ${spec.kind}` : ''}`);
  }
  if (q) {
    const u = await import('./team/usage.mjs'); const rows = u.ledger(); let bad = 0;
    for (const r of rows) { const e = u.validateRow(r, q); if (e.length) { bad++; if (bad <= 5) errors.push(`ledger ${r.row_id}: ${e.join('; ')}`); } }
    ok.push(`ledger: ${rows.length} rows${bad ? `, ${bad} invalid` : ''}`);
  }
  try { const l = await import('./team/learn.mjs'); const r = l.integrity(ROOT); if (r.bad.length) errors.push(...r.bad.map((b) => `experience store: ${b}`)); ok.push(`experience store: ${r.entries} entries, ${r.verified} verified`); } catch (e) { if (!/Cannot find module/.test(e.message)) errors.push(`experience store: ${e.message}`); }
  out([...ok.map((s) => `ok   ${s}`), ...errors.map((s) => `FAIL ${s}`)].join('\n'));
  return errors.length ? 1 : 0;
}

// ---- dispatch caps ----------------------------------------------------------------------------------------------------------
// Run right before a job is handed to Dots (an email), Duet or the Gemini Agent (a Desk job). Nobody reads their use live,
// so the number of jobs handed out is what is capped (usage.mjs, claimDispatch). Exit 0: hand it over (the job is counted,
// once per job and session); 4: do not, try again at the next dispatch; 3: the kill switch is on. Every answer but a dry
// run writes a dispatch event; no job event is written, since these agents send no heartbeats and the watcher would take
// a "running" job for a silent one.
async function dispatch(o) {
  const u = await import('./team/usage.mjs'); const { registry } = await import('./team/route.mjs');
  const agent = need(o.agent, '--agent'), job = need(o.job, '--job'), session = need(o.session, '--session');
  const q = u.quotas(); const workers = registry().workers;
  const meter = workers[agent] ? u.capMeterOf(workers[agent].taskClass, q) : null;
  if (!meter) throw new Usage(`dispatch is for ${Object.keys(workers).filter((id) => u.capMeterOf(workers[id].taskClass, q)).join(', ')}, whose use nobody reads live; ${agent} has no dispatchCap (start it with run)`);
  const bad = u.dispatchIdProblems({ job, session, ...(o.correlation != null ? { correlation: String(o.correlation) } : {}) }); if (bad.length) throw new Usage(bad.join('; '));
  const dry = !!o['dry-run']; const cor = o.correlation || correlationId();
  const event = (go, action, reasons, corId) => { if (!dry) writeEvent({ type: 'dispatch', job, worker: agent, meter, session, go, action, reasons: reasons.join('; ').slice(0, 280) || null, correlation_id: corId }); };
  const answer = (go, action, reasons, st = null, corId = go ? cor : null) => {
    event(go, action, reasons, corId);
    out({ go, dryRun: dry, action, meter, reasons, correlation_id: go && !dry ? corId : null, ...(st ? { day: st.day, perDay: st.perDay, inSession: st.inSession, perSession: st.perSession } : {}) });
    return go ? 0 : 4;
  };
  const stopped = (reason) => { event(false, 'killed', [reason], null); out(`not dispatched: ${reason}`); return 3; };
  const k = killState(); if (k.killed) return stopped(`kill switch (${k.mode}): ${k.reason}`);
  const pf = u.preflight({ taskClass: workers[agent].taskClass, priority: o.priority || 'P1' });
  if (!pf.go) return answer(false, pf.action, pf.reasons);
  const r = u.claimDispatch({ meter, agent, job, session, correlationId: cor, dryRun: dry });
  if (r.killed) return stopped(r.reasons[0]);
  if (r.already) {
    // The retry answers with the id its first claim stored, while that is still a valid id (a fix made by hand may not be).
    const prior = r.row.correlation_id; const ok = typeof prior === 'string' && !u.dispatchIdProblems({ correlation: prior }).length;
    return answer(true, 'already-counted', ok || prior == null ? [] : ['the stored correlation id is no valid id, so this answer carries none (usage fix can set one)'], r.state, ok ? prior : null);
  }
  return r.go ? answer(true, 'go', [], r.state) : answer(false, 'capped', r.reasons, r.state);
}

// ---- usage ------------------------------------------------------------------------------------------------------------------
async function usage(o) {
  const u = await import('./team/usage.mjs'); const sub = o._[0] || 'status';
  if (sub === 'poll') {
    const which = o._.slice(1).length ? o._.slice(1) : ['agy', 'codex', 'github', 'colab'];
    const fns = { agy: () => u.pollAgy(), codex: () => u.pollCodex(), github: () => u.pollGithub(), colab: () => u.pollColab() };
    const res = {}; for (const w of which) { try { const r = fns[w](); res[w] = r.ok ? `${r.rows.length} reading(s)` : `not read: ${r.reason}`; } catch (e) { res[w] = `error: ${e.message}`; } }
    out(res); return 0;
  }
  if (sub === 'status') {
    const rows = u.allStatus(); const q = u.quotas(); const ledgerRows = u.ledger();
    // A meter nobody reads live shows no current number, only its cap and the jobs handed out in the last 24 hours.
    const capOf = (id) => (q.meters[id].sourceOfTruth === 'manual_reconcile' ? u.dispatchState(id, ledgerRows, q) : null);
    if (o.json) {
      out(rows.map((s) => {
        const m = q.meters[s.id]; const t = { ...q.defaults.thresholds, ...(m.thresholds || {}) }; const d = capOf(s.id);
        return { meter: s.id, provider: m.provider, unit: m.unit, limit: m.limit ?? s.limit ?? null, window: m.window, soft: t.info, hard: t.warn, gate: t.gate, stop: t.stop,
          current_estimate: d ? null : s.used, estimated: s.estimated, tier: s.tier, last_official_value: s.officialValue ?? null, last_official_at: s.officialValueAt || null, stale: s.stale,
          source_of_truth: m.sourceOfTruth || (m.derived ? 'derived' : null), fallback_routing: m.fallback || [], resets_at: s.resetsAt || null,
          ...(d ? { dispatch_cap: { per_day: d.perDay, per_session: d.perSession, last_24h: d.day } } : {}) };
      }));
      return 0;
    }
    const bar = (x) => (x == null ? '   ?      ' : '█'.repeat(Math.round(Math.min(1, x) * 10)).padEnd(10, '░'));
    out(rows.map((s) => { const d = capOf(s.id); return d ? `${s.id.padEnd(34)} unknown — capped at ${d.perDay} dispatches/day (${d.day} in the last 24 h)${s.officialValue != null ? `; last official ${s.unit === 'fraction' ? `${Math.round(s.officialValue * 100)}%` : `${s.officialValue} ${s.unit}`} at ${s.officialValueAt}` : '; no official number yet'}` : `${s.id.padEnd(34)} ${bar(s.used)} ${s.used == null ? (s.count != null ? `${s.count} ${s.unit}`.padStart(5) : '  n/a') : String(Math.round(s.used * 100)).padStart(4) + '%'} ${(s.used == null && s.count != null ? 'no limit' : s.tier).padEnd(7)} ${s.source || '-'}${s.estimated ? ' (estimated)' : ''}${s.stale ? ' STALE' : ''}`; }).join('\n')); return 0;
  }
  if (sub === 'reading') {
    // A fraction meter takes --used (0 to 1 of its limit); a meter counted in its own unit (minutes, tasks) takes --units.
    const meter = need(o.meter, '--meter'); const m = u.quotas().meters[meter];
    if (!m) throw new Usage(`unknown meter ${meter}`);
    if (o.used != null && o.units != null) throw new Usage('usage reading takes --used or --units, not both');
    const source = o.source || 'dashboard';
    if (m.unit === 'fraction') {
      if (o.units != null) throw new Usage(`${meter} is a fraction of its limit: give --used <0 to 1>, not --units`);
      const used = Number(need(o.used, '--used'));
      if (!Number.isFinite(used) || used < 0 || used > 1) throw new Usage(`--used is the share of the limit used: a number from 0 to 1 (a page that shows more than the limit is 1), not ${o.used}`);
      out(u.manualReading({ meter, used, source, note: o.note || null })); return 0;
    }
    if (o.used != null) throw new Usage(`${meter} counts ${m.unit}, not a fraction of a limit: give --units <${m.unit}>`);
    // Tasks, calls, messages, requests, sessions and slots come in whole numbers; minutes, hours and credits need not.
    const units = Number(need(o.units, '--units')); const whole = ['tasks', 'calls', 'messages', 'requests', 'sessions', 'slots'].includes(m.unit);
    if (!Number.isFinite(units) || units < 0 || (whole && !Number.isInteger(units))) throw new Usage(`${meter} counts ${m.unit}: give ${whole ? 'a whole number' : 'a number'} of at least 0, not ${o.units}`);
    out(u.countReading(meter, units, source, o.note || `entered by hand (${source})`)); return 0;
  }
  if (sub === 'record') { out(u.recordRun(JSON.parse(need(o.json, '--json')))); return 0; }
  if (sub === 'fix') { const fix = {}; for (const k of ['timestamp', 'task_id', 'phase', 'correlation_id']) if (o[k.replace('_', '-')] != null) fix[k] = o[k.replace('_', '-')]; if (!Object.keys(fix).length) throw new Usage('usage fix --row <id> --timestamp|--task-id|--phase|--correlation-id <value> --reason <text>'); out(u.fixRow(need(o.row, '--row'), fix, need(o.reason, '--reason'))); return 0; }
  if (sub === 'backfill-codex') { const rows = u.backfillCodex(); out(`${rows.length} row(s) added from Codex rollout files`); return 0; }
  if (sub === 'query') {
    const since = o.since ? Date.now() - Number(String(o.since).replace(/d$/, '')) * 86400000 : 0;
    out(u.ledger().filter((r) => (!o.meter || r.quota_meter === o.meter) && (!o.task || r.task_id === o.task) && (!o.kind || r.kind === o.kind) && Date.parse(r.timestamp) >= since)); return 0;
  }
  if (sub === 'rollup') { const { taskOutcomes } = await import('./team/ops.mjs'); out(u.rollups(ROOT, now(), taskOutcomes(readEvents()))); return 0; }
  if (sub === 'forecast') { const q = u.quotas(), rows = u.ledger(); out(Object.keys(q.meters).map((id) => u.forecast(id, rows, q)).filter((f) => f.used != null)); return 0; }
  if (sub === 'reconcile') { out(u.reconcile(ROOT, now(), o.days ? { since: Number(o.days) * 86400000 } : {})); return 0; }
  if (sub === 'alerts') { out(u.usageAlerts()); return 0; }
  throw new Usage('usage poll|status|reading|record|fix|backfill-codex|query|rollup|forecast|reconcile|alerts');
}

// ---- the dispatcher hook ---------------------------------------------------------------------------------------------------------
// Wraps any agent command: kill switch, preflight, readings before and after, an idle and a total time limit, token
// parsing, a result event for the provider's breaker, ledger rows with the correlation id, and retry on transient errors.
async function runHook(o) {
  const u = await import('./team/usage.mjs'); const { registry, policy } = await import('./team/route.mjs');
  const job = need(o.job, '--job'), agent = need(o.agent, '--agent'), taskClass = need(o.class, '--class'); const cmd = o['--'];
  if (!cmd.length) throw new Usage('give the command after --');
  const reg = registry(), pol = policy(); const w = reg.workers[agent] || reg.computeBackends[agent];
  if (!w) throw new Usage(`agent ${agent} is not in the registry`);
  // Dots, Duet and the Gemini Agent are handed jobs with dispatch, which counts them against their cap; run never starts
  // them, whatever class it is given, and no run counts against their meters.
  const qc = u.quotas(); const capped = u.capMeterOf(w.taskClass, qc) || u.capMeterOf(taskClass, qc);
  if (capped) throw new Usage(`run starts command-line agents; ${agent} with task class ${taskClass} would count against ${capped}, whose jobs are handed out with dispatch (Reference/Cloud device.md, Dispatch caps)`);
  const k = killState(); if (k.killed) { out(`not started: kill switch (${k.mode}): ${k.reason}`); return 3; }
  const { fullAccess } = await import('./team/guard.mjs'); const fa = fullAccess(cmd);
  // Full access waits for the owner's approval of this job, read again before each start (below): the usage poll runs a
  // program, and an approval withdrawn meanwhile stops the run.
  const faBlock = () => (fa && !u.ownerApprovals().some((a) => a.job === job && a.action === 'full-access') ? `full access (no sandbox: ${fa}) needs the owner's approval for this job: team/approvals/${job}-full-access.json` : null);
  const queueForOwner = (reason) => { writeEvent({ type: 'job', job, status: 'queued', needs: 'full-access', reason }); out({ started: false, action: 'owner-approval', reasons: [reason] }); return 6; };
  const fb = faBlock(); if (fb) return queueForOwner(fb);
  // The agent runs in --cwd (its own clone or worktree; default the current directory), and a handoff's branch and
  // checkpoint are checked there: the branch checked out and its HEAD, not only where the branch's ref points.
  const cwd = resolve(o.cwd || process.cwd());
  const here = () => { const b = tryGit(['rev-parse', '--abbrev-ref', 'HEAD'], cwd), h = tryGit(['rev-parse', 'HEAD'], cwd); return b.ok && h.ok ? { branch: b.out.trim(), head: h.out.trim() } : null; };
  const contains = (ancestor, head) => tryGit(['merge-base', '--is-ancestor', ancestor, head], cwd).ok;
  const readPatch = (p) => { try { return readFileSync(join(ROOT, p)); } catch { return null; } };
  const { handoffBlock } = await import('./team/ops.mjs'); const hb = handoffBlock(job, agent, readEvents(), { here, contains, readPatch });
  if (hb) { out({ started: false, action: 'handoff', reasons: [hb] }); return 7; }
  const pf = u.preflight({ taskClass, priority: o.priority || 'P1', estimatedCostUsd: Number(o.usd || 0) });
  if (!pf.go) { writeEvent({ type: 'job', job, status: 'queued', reason: pf.reasons.join('; ').slice(0, 280) }); out({ started: false, action: pf.action, reasons: pf.reasons }); return 4; }
  // The agent's sign-in in this container (signin.mjs), asked again before each retry below: only a signed-in answer lets
  // it start. A missing sign-in, or a check with no usable answer, queues the job (the task does not fail) and puts one
  // item in the Inbox for this container; route skips the agent here until a later check finds it signed in or the
  // record is 24 hours old.
  const si = await import('./team/signin.mjs');
  const queueForSignin = (reason) => writeEvent({ type: 'job', job, status: 'queued', needs: 'reauth', worker: agent, host: si.hostKey(), reason });
  const sb = await si.signinBlock(agent);
  if (sb) { queueForSignin(sb); out({ started: false, action: 'reauth', reasons: [sb] }); return 4; }
  const cor = o.correlation || correlationId(); const q = u.quotas(); const meters = q.taskClasses[taskClass].meters;
  const poll = () => { const res = {}; if (/^agy_/.test(taskClass)) res.agy = u.pollAgy(); if (/^codex_/.test(taskClass)) res.codex = u.pollCodex(); return res; };
  const headroom = () => Object.fromEntries(u.allStatus().filter((s) => meters.includes(s.id)).map((s) => [s.id, s.used == null ? null : Math.round((1 - s.used) * 1e6) / 1e6]));
  poll(); const before = headroom();
  // The row is stamped when the run starts: after the first reading, and before the second (agy's is taken after the run,
  // Codex's is the last snapshot inside the run's own rollout), so reconcile finds the run between the two.
  const startedAt = now().toISOString();
  const attempts = Math.max(1, Math.min(Number(o.attempts || pol.limits.maxAttemptsPerJob), pol.limits.maxAttemptsPerJob));
  let result = null;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    // Checked again just before each start, in the same order as above: the usage poll and a retry's wait take time, in
    // which the kill switch can be set, the owner's approval withdrawn or the checkout moved off the handed-over branch.
    const guards = () => { const k = killState(); const f = k.killed ? null : faBlock(); return [k, f, k.killed || f ? null : handoffBlock(job, agent, readEvents(), { here, contains, readPatch })]; };
    let [k2, fb2, hb2] = guards();
    // A retry starts after a wait, in which a sign-in can lapse: asked again (it can take 30 s), and then the guards once
    // more, so they stay the last checks before the start. A missing sign-in queues the job; it has not failed.
    if (attempt > 1 && !(k2.killed || fb2 || hb2)) {
      const sb2 = await si.signinBlock(agent);
      if (sb2) { queueForSignin(sb2); result = { ...result, outcome: 'reauth' }; break; }
      [k2, fb2, hb2] = guards();
    }
    if (k2.killed || fb2 || hb2) {
      if (!result) { if (k2.killed) { out(`not started: kill switch (${k2.mode}): ${k2.reason}`); return 3; } if (fb2) return queueForOwner(fb2); out({ started: false, action: 'handoff', reasons: [hb2] }); return 7; }
      result = { ...result, outcome: k2.killed ? 'killed' : fb2 ? 'owner-approval' : 'handoff' }; break; // no retry
    }
    writeEvent({ type: 'job', job, status: 'running', worker: agent, phase: o.phase || 'build', correlation_id: cor, attempt });
    result = await spawnWatched(cmd, { job, cor, cwd, timeoutMin: Number(o['timeout-min'] || pol.timeouts.phaseMinutes[o.phase || 'build'] || 120), idleMin: Number(o['idle-min'] || pol.timeouts.heartbeatMinutes) });
    writeEvent({ type: 'result', job, provider: w.provider, worker: agent, outcome: result.outcome, exit: result.code, spawned: result.spawned, colabLogin: result.colabLogin, runtime_seconds: result.seconds, correlation_id: cor, resetAt: result.resetAt || null, attempt });
    if (result.outcome !== 'transient' || attempt === attempts) break;
    const base = Number(process.env.TEAM_RETRY_BACKOFF_MS) || 60000; // the tests shorten the wait with TEAM_RETRY_BACKOFF_MS
    await new Promise((r) => setTimeout(r, Math.min(base * 2 ** (attempt - 1), base * 5))); // backoff 1, 2, 4 minutes, at most 5
  }
  poll(); const after = headroom();
  const tokens = parseTokens(result.stdout);
  u.recordRun({ timestamp: startedAt, task_class: taskClass, agent_id: agent, task_id: job, phase: o.phase || 'build', correlation_id: cor, model_or_effort: o.model || null, runtime_seconds: result.seconds, tokens_in: tokens?.in ?? null, tokens_out: tokens?.out ?? null, tokens_source: tokens ? 'api' : null, status: result.outcome === 'success' ? 'success' : 'fail', headroom: Object.fromEntries(meters.map((m) => [m, { before: before[m] ?? null, after: after[m] ?? null }])), note: tokens?.note || null });
  if (result.outcome !== 'reauth') writeEvent({ type: 'job', job, status: result.outcome === 'success' ? 'review' : 'failed', reason: result.outcome === 'success' ? null : `${result.outcome} (exit ${result.code})`, correlation_id: cor });
  out({ job, correlation_id: cor, outcome: result.outcome, exit: result.code, seconds: result.seconds, tokens, log: result.log, colabLogin: result.colabLogin, headroom: { before, after } });
  return result.outcome === 'success' ? 0 : result.outcome === 'killed' ? 3 : result.outcome === 'stalled' ? 5 : result.outcome === 'owner-approval' ? 6 : result.outcome === 'handoff' ? 7 : ['limit', 'transient', 'reauth'].includes(result.outcome) ? 4 : result.code || 1;
}
function spawnWatched(cmd, { job, cor, cwd = process.cwd(), timeoutMin, idleMin }) {
  return new Promise((resolve) => {
    const logDir = join(ROOT, 'team', 'logs'); mkdirSync(logDir, { recursive: true });
    const log = join(logDir, `${job}-${cor}.log`); const stream = createWriteStream(log, { flags: 'a' });
    const started = Date.now(); let stdout = ''; let lastOut = Date.now(); let lastBeat = Date.now(); let stalled = false; let timedOut = false; let killed = false; let spawned = false;
    // The agent gets a process group of its own, so a stop, a stall, a time limit or a signal to this hook ends all it
    // started, its shell's background jobs too: SIGTERM to the group, SIGKILL 10 s later. When the agent's own process
    // ends, for any reason, what is left of its group is ended too (SIGTERM, SIGKILL 3 s later, at once for a stopped
    // run), and the run closes only once the group is gone. This hook keeps its signal handlers until then, and a signal
    // that comes while the group is being reaped kills the rest at once. On Windows taskkill /T ends the tree while its
    // root runs.
    // ponytail: a process that leaves the group (setsid, a daemon), and on Windows one whose parent has already ended,
    // keeps running; upgrade: a cgroup or a container per run.
    const posix = process.platform !== 'win32';
    const { cmd: run, hidden } = withoutColabLogin(cmd);
    const child = spawn(run[0], run.slice(1), { cwd, env: { ...process.env, TEAM_CORRELATION_ID: cor, TEAM_JOB: job }, stdio: ['ignore', 'pipe', 'pipe', ...(hidden ? ['pipe'] : [])], detached: posix, windowsHide: true });
    // With the login hidden, a starter runs first and says on descriptor 3 whether the agent itself started.
    let said = '', hid = false; if (hidden) child.stdio[3].on('data', (d) => { said += d; }); else child.on('spawn', () => { spawned = true; });
    const killTree = (sig) => { if (!child.pid) return; try { if (posix) process.kill(-child.pid, sig); else spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* the group is gone */ } };
    const alive = () => { try { process.kill(-child.pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const reap = async (grace) => {
      if (!child.pid) return;
      if (!posix) { killTree('SIGKILL'); return; }
      if (!alive()) return;
      killTree('SIGTERM');
      for (const t = Date.now(); alive() && !hurry && Date.now() - t < grace;) await pause(100);
      if (alive()) killTree('SIGKILL');
      for (const t = Date.now(); alive() && Date.now() - t < 5000;) await pause(100);
    };
    let ending = false, escalate = null, reaping = null, hurry = false;
    const end = () => { if (ending) return; ending = true; killTree('SIGTERM'); escalate = setTimeout(() => killTree('SIGKILL'), 10000); };
    const onSignal = () => { killed = true; hurry = true; end(); };
    const signals = ['SIGINT', 'SIGTERM', 'SIGHUP']; for (const s of signals) process.on(s, onSignal);
    const onData = (d) => { const s = d.toString(); stream.write(s); if (stdout.length < 4e6) stdout += s; lastOut = Date.now(); if (Date.now() - lastBeat > 300000) { lastBeat = Date.now(); writeEvent({ type: 'heartbeat', job, phase: 'run', correlation_id: cor }); } };
    child.stdout.on('data', onData); child.stderr.on('data', onData);
    const timer = setInterval(() => {
      if (idleMin > 0 && Date.now() - lastOut > idleMin * 60000) { stalled = true; end(); }
      if (Date.now() - started > timeoutMin * 60000) { timedOut = true; end(); }
      // kill stop ends a run already going; kill drain lets it finish.
      if (killState().mode === 'stop') { killed = true; end(); }
    }, 1000);
    child.on('error', (e) => { stdout += `\nspawn failed: ${e.message}`; });
    child.on('exit', () => { reaping = reap(ending ? 0 : 3000); });
    child.on('close', async (code) => {
      clearInterval(timer);
      await (reaping || reap(0)); // nothing the agent started outlives the run, and a signal meanwhile still reaches it
      clearTimeout(escalate); for (const s of signals) process.off(s, onSignal);
      if (!killed && killState().mode === 'stop') killed = true; // a stop set while the run was ending counts
      if (hidden) { const r = readStart(said), no = r.error; hid = r.hidden; spawned = no === null; if (no !== null) { stdout += `\nspawn failed: ${no}`; stream.write(`\nspawn failed: ${no}\n`); } }
      stream.end();
      const seconds = Math.round((Date.now() - started) / 100) / 10; const tail = stdout.slice(-20000);
      let outcome = code === 0 ? 'success' : 'failed';
      if (killed) outcome = 'killed'; else if (stalled) outcome = 'stalled'; else if (timedOut) outcome = 'timeout';
      else if (code !== 0 && /usage limit|rate limit|quota (?:exceeded|exhausted)|limit reached|\b429\b/i.test(tail)) outcome = 'limit';
      else if (code !== 0 && /\b(50[0234]|529)\b|overloaded|at capacity|temporarily unavailable|ECONNRESET|ETIMEDOUT/i.test(tail)) outcome = 'transient';
      const reset = tail.match(/(?:resets?|try again)\s+(?:at|in)\s+([0-9T:\-.Z ]{10,30})/i);
      resolve({ code: code ?? 1, outcome, seconds, stdout, spawned, colabLogin: !hidden ? 'none here' : hid ? 'hidden' : 'could not be hidden', log: log.replace(ROOT + '/', ''), resetAt: reset ? reset[1].trim() : null });
    });
  });
}
// Token counts from the agent's own output: agy and claude JSON, or Codex's closing "tokens used" line.
export function parseTokens(text) {
  const s = String(text || '').trim();
  const tryJson = (t) => { try { return JSON.parse(t); } catch { return null; } };
  const j = tryJson(s) || tryJson(s.slice(s.lastIndexOf('\n{') + 1));
  if (j?.usage) {
    const x = j.usage;
    if (x.input_tokens != null) return { in: x.input_tokens, out: x.output_tokens || 0, note: [x.thinking_tokens != null ? `thinking ${x.thinking_tokens}` : null, x.cache_read_tokens != null ? `cache_read ${x.cache_read_tokens}` : null, x.cache_read_input_tokens != null ? `cache_read ${x.cache_read_input_tokens}` : null].filter(Boolean).join(', ') || null };
  }
  const m = s.match(/tokens used\s*:?\s*\n?\s*([\d,]+)/i);
  return m ? { in: Number(m[1].replace(/,/g, '')), out: 0, note: 'Codex prints one total (uncached input + output)' } : null;
}

// ---- integration check -------------------------------------------------------------------------------------------------------
async function integrateCheck(spec) {
  const g = await import('./team/gate.mjs'); const ops = await import('./team/ops.mjs');
  const merged = readEvents().filter((e) => e.type === 'merged');
  const head = (await import('./team/core.mjs')).git(['rev-parse', 'HEAD']).trim(); const res = [];
  for (const s of spec.slices.filter((x) => merged.some((m) => m.job === x.id))) {
    const v = g.runVerify(s.verify, head, ROOT);
    const ok = v.every((x) => x.ok);
    res.push({ slice: s.id, ok, checks: v.map((x) => `${x.ok ? 'PASS' : 'FAIL'} ${x.cmd} (exit ${x.code}${x.flaky ? ', flaky' : ''})`) });
    if (!ok) { writeEvent({ type: 'job', job: s.id, status: 'reopened', reason: `verify failed at ${head.slice(0, 8)} after the merge: ${v.find((x) => !x.ok).cmd}` }); ops.raiseAlerts([{ key: `reopen:${s.id}:${head}`, level: 'warn', text: `${s.id} reopened: its check failed at ${head.slice(0, 8)}`, rule: 'reopen', affected: [s.id] }]); }
  }
  out({ head, slices: res }); return res.every((r) => r.ok) ? 0 : 1;
}

// ---- learning -----------------------------------------------------------------------------------------------------------------------
async function learn(o) {
  const l = await import('./team/learn.mjs'); const sub = o._[0] || 'list';
  if (sub === 'reflect') { out(l.reflect(JSON.parse(need(o.json, '--json')))); return 0; }
  if (sub === 'propose') { out(l.propose(JSON.parse(need(o.json, '--json')))); return 0; }
  if (sub === 'retrieve') { const r = l.retrieve(o._.slice(1).join(' '), { task: o.task || null, all: !!o.all, k: Number(o.k || 5) }); out(o.context ? r.context : r.hits.map((h) => ({ id: h.id, score: h.score, status: h.status, text: h.text }))); return 0; }
  if (sub === 'verify') { out(l.verify({ id: need(o.id, '--id'), reviewer: need(o.reviewer, '--reviewer'), evidence: need(o.evidence, '--evidence'), result: need(o.result, '--result'), heldOut: o['held-out'] || null })); return 0; }
  if (sub === 'outcome') { out(l.outcome({ id: need(o.id, '--id'), task: need(o.task, '--task'), result: need(o.result, '--result') })); return 0; }
  if (sub === 'rollback') { out(l.rollback({ id: need(o.id, '--id'), reason: need(o.reason, '--reason') })); return 0; }
  if (sub === 'distill') { out(l.distill()); return 0; }
  if (sub === 'metrics') { out(l.metrics()); return 0; }
  if (sub === 'list') { out(l.current().map((e) => `${e.status.padEnd(10)} ${e.id}  ${e.type}/${e.scope}  c${e.confidence}  ${e.text.slice(0, 90)}`).join('\n') || 'the store is empty'); return 0; }
  throw new Usage('learn reflect|propose|retrieve|verify|outcome|rollback|distill|metrics|list');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }).catch((e) => {
    console.error(e instanceof Usage ? `usage: ${e.message}` : `error: ${e.message}`);
    process.exitCode = e instanceof Usage ? 2 : 1;
  });
}
