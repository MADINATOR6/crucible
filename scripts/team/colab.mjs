// The Colab compute backend: a GPU, ML or large-memory job from colab/jobs/, run with mandatory checkpoints through
// the accelerator chain A100 -> L4 -> T4 -> CPU high-RAM, falling back to the local CPU (when the job allows it) or
// the queue. Never used for ordinary coding. Each attempt logs its runtime to the ledger with the job's correlation id
// (compute units are read by `usage poll colab`, not per attempt) and always stops its Colab session. A lost runtime
// (exit 75 or a dropped session) resumes from the last checkpoint after a backoff. Secrets reach a job only as --env
// from the environment.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { ROOT, writeEvent, idempotencyKey, correlationId, killState, now } from './core.mjs';
import { registry, route } from './route.mjs';
import { recordRun, parseColabUsage, preflight } from './usage.mjs';
import { noteSignin, colabAnswer, hostKey, REAUTH_DOC } from './signin.mjs';

export const COLAB = process.env.COLAB_CLI || '/root/.local/colab-cli/bin/colab';
const RESUME = 75;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function validateJob(spec, root = ROOT) {
  const errors = [];
  if (!spec.id) errors.push('id');
  if (!['gpu', 'high-memory', 'cpu'].includes(spec.compute)) errors.push('compute is gpu, high-memory or cpu (ordinary coding never runs here)');
  const script = spec.script || '';
  if (!script.startsWith('colab/jobs/') || !script.endsWith('.py') || script.includes('..') || !existsSync(join(root, script))) errors.push('script: an existing colab/jobs/*.py file in this repository');
  for (const k of ['checkpointDir', 'outDir']) { const p = spec[k] || ''; if (!p.startsWith('media-out/colab/') || p.includes('..')) errors.push(`${k}: a folder under media-out/colab/ (gitignored)`); }
  if (!Number.isInteger(spec.checkpointEvery) || spec.checkpointEvery < 1) errors.push('checkpointEvery: checkpoints are mandatory');
  for (const [k, v] of Object.entries(spec.env || {})) if (!/^[A-Z][A-Z0-9_]*$/.test(k) || typeof v !== 'string' || !v.startsWith('$')) errors.push(`env ${k}: name an environment variable ($NAME), never a value`);
  if (errors.length) throw new Error('job refused: ' + errors.join('; '));
  return spec;
}
const colab = (args, { timeoutSec = 600 } = {}) => {
  const r = spawnSync(COLAB, args, { encoding: 'utf8', timeout: timeoutSec * 1000 });
  return { ok: r.status === 0, code: r.status, out: (r.stdout || '') + (r.stderr || ''), error: r.error ? String(r.error.message) : null };
};
export function colabAvailable() {
  if (!existsSync(COLAB)) return { ok: false, reason: 'the Colab CLI is not installed here' };
  const u = colab(['usage'], { timeoutSec: 60 });
  if (!u.ok) return { ok: false, reason: /auth|login|credential|token|oauth/i.test(u.out) ? 'Colab CLI is not signed in (the owner signs in once)' : `colab usage failed (exit ${u.code})` };
  return { ok: true, usage: parseColabUsage(u.out) };
}

// One attempt on the local CPU: the job runs as a child process with the checkpoint and output folders.
function localAttempt(spec, root, { failAt, timeoutSec }) {
  const ck = join(root, spec.checkpointDir), out = join(root, spec.outDir); mkdirSync(ck, { recursive: true }); mkdirSync(out, { recursive: true });
  const args = ['-I', '-B', join(root, spec.script), ...(spec.args || []).map(String), '--checkpoint-dir', ck, '--out', out, ...(failAt ? ['--fail-at-step', String(failAt)] : [])];
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C.UTF-8', ...Object.fromEntries(Object.entries(spec.env || {}).map(([k, v]) => [k, process.env[v.slice(1)] || ''])) };
  const t0 = Date.now(); const r = spawnSync('python3', args, { cwd: root, encoding: 'utf8', timeout: timeoutSec * 1000, env });
  return { code: r.status ?? (r.signal ? 124 : 1), seconds: (Date.now() - t0) / 1000, stderr: (r.stderr || '').trim().split('\n').slice(-1)[0] || '', accelerator: 'local CPU' };
}
// The script that runs the job on the Colab VM and prints its exit code.
const DRIVER = (argv) => `import os, subprocess, sys\nos.makedirs('/content/ckpt', exist_ok=True); os.makedirs('/content/out', exist_ok=True)\nr = subprocess.run([sys.executable, '/content/job.py', *${JSON.stringify(argv)}])\nprint('CRUCIBLE_EXIT=%d' % r.returncode)\n`;
// One attempt on a Colab VM: new session on one accelerator, upload, run a driver, download, always stop.
function colabAttempt(spec, root, { gpu, session, failAt, timeoutSec }) {
  const flags = gpu === 'CPU-highmem' ? ['--high-mem'] : ['--gpu', gpu, ...(spec.compute === 'high-memory' ? ['--high-mem'] : [])];
  // The driver is written before the session is asked for, so a folder or file that cannot be written fails the attempt
  // before any unit is spent; the error is the attempt's reason, not an exception that leaves the job "running".
  const ckLocal = join(root, spec.checkpointDir, 'ckpt.json'); const tmp = join(root, spec.checkpointDir, '..', 'driver.py');
  const argv = [...(spec.args || []).map(String), '--checkpoint-dir', '/content/ckpt', '--out', '/content/out', ...(failAt ? ['--fail-at-step', String(failAt)] : [])];
  try { mkdirSync(join(root, spec.checkpointDir), { recursive: true }); writeFileSync(tmp, DRIVER(argv)); } catch (e) {
    return { code: null, prepFailed: true, reason: `the driver could not be written before the session (${e.code || e.message})`, accelerator: gpu };
  }
  // The kill switch once more, after the driver and just before the session is asked for: a kill set while the driver
  // was written still stops the session that would spend units.
  const k = killState(root); if (k.killed) return { code: null, killed: true, reason: `kill switch (${k.mode})`, accelerator: gpu };
  const made = colab(['new', '-s', session, ...flags], { timeoutSec: 300 });
  if (!made.ok) return { code: null, allocFailed: true, reason: made.out.trim().split('\n').slice(-1)[0] || made.error || 'session not created', accelerator: gpu };
  const t0 = Date.now();
  try {
    if (!colab(['upload', '-s', session, join(root, spec.script), '/content/job.py']).ok) return { code: null, dropped: true, reason: 'upload failed', accelerator: gpu };
    if (existsSync(ckLocal)) colab(['upload', '-s', session, ckLocal, '/content/ckpt/ckpt.json']);
    const env = Object.entries(spec.env || {}).flatMap(([k, v]) => ['--env', `${k}=${process.env[v.slice(1)] || ''}`]);
    const ex = colab(['exec', '-s', session, '-f', tmp, '--timeout', String(Math.min(timeoutSec, 1800)), ...env], { timeoutSec: timeoutSec + 120 });
    const m = ex.out.match(/CRUCIBLE_EXIT=(\d+)/);
    colab(['download', '-s', session, '/content/ckpt/ckpt.json', ckLocal]);
    if (m && m[1] === '0') { mkdirSync(join(root, spec.outDir), { recursive: true }); colab(['download', '-s', session, '/content/out/result.json', join(root, spec.outDir, 'result.json')]); }
    return m ? { code: Number(m[1]), seconds: (Date.now() - t0) / 1000, accelerator: gpu } : { code: null, dropped: true, seconds: (Date.now() - t0) / 1000, reason: 'the session dropped before the job ended', accelerator: gpu };
  } finally { colab(['stop', '-s', session], { timeoutSec: 120 }); }
}

export async function runJob(spec, { root = ROOT, runtime = 'auto', simulateDisconnectAt = null, backoffMs = [5000, 20000, 60000], timeoutSec = 1800 } = {}) {
  validateJob(spec, root);
  const k = killState(root); if (k.killed) { const reason = `kill switch (${k.mode})`; writeEvent({ type: 'job', job: spec.id, status: 'queued', reason }, root); return { ok: false, queued: true, reason }; }
  const reg = registry(root); const chain = reg.computeBackends.colab.fallbackChain.filter((x) => !['local_cpu', 'queue'].includes(x));
  const cor = correlationId(); const key = idempotencyKey('colab-job', spec.id, spec.script, spec.args || []);
  let use = runtime, why = null, signedOut = false;
  // A job that waits because Colab is not signed in says so, so the Inbox lists it under re-auth needed: colab.
  const waits = (text) => (signedOut ? { needs: 'reauth', worker: 'colab', host: hostKey(), reason: `re-auth needed: colab is not signed in in this container; ${text}; steps: ${REAUTH_DOC}#colab` } : { reason: text });
  // Why Colab may not open a session now, or null. Asked before the first Colab session and again before every retry
  // (after a failed allocation or a lost runtime), so a meter at its stop, a lost sign-in or a registry line that blocks
  // Colab, set while the job runs, also stops the next session. The compute route (route.mjs) decides with the preflight,
  // so a signed-in CLI spends no units while the registry blocks Colab: Colab opens only through a reviewed registry
  // change the owner approves.
  // The answer is null or { reason, kill }: kill says route() refused for the kill switch, a decision the job keeps
  // even if the switch clears before the next read.
  const colabRefusal = () => {
    const pf = preflight({ taskClass: 'colab_compute' }, root); if (!pf.go) return { reason: pf.reasons.join('; '), kill: false };
    const rt = route({ id: spec.id, kind: 'compute', compute: spec.compute }, root);
    return rt.backend === 'colab' ? null : { reason: rt.reason, kill: rt.kill === true };
  };
  if (runtime !== 'local' && spec.compute !== 'cpu') {
    const avail = colabAvailable(); const ans = colabAnswer(avail); signedOut = ans.state === 'missing';
    noteSignin('colab', ans, root); // a missing sign-in shows in the Inbox as re-auth needed: colab
    const no = avail.ok ? colabRefusal() : { reason: avail.reason, kill: false }; why = no ? no.reason : null;
    // A kill that route() saw queues the job, also when the switch has cleared since: a kill never moves it to the CPU.
    if (no?.kill) { writeEvent({ type: 'job', job: spec.id, status: 'queued', reason: why }, root); return { ok: false, queued: true, reason: why }; }
    if (why) { use = 'local'; if (runtime === 'colab') { writeEvent({ type: 'job', job: spec.id, status: 'queued', ...waits(`Colab asked for and unavailable: ${why}`) }, root); return { ok: false, queued: true, reason: why }; } }
    else use = 'colab';
  } else use = 'local';
  if (use === 'local' && spec.compute !== 'cpu' && !spec.allowCpuFallback) { writeEvent({ type: 'job', job: spec.id, status: 'queued', ...waits(`Colab unavailable (${why}); the job does not allow the CPU fallback`) }, root); return { ok: false, queued: true, reason: why }; }
  writeEvent({ type: 'job', job: spec.id, status: 'running', worker: use === 'colab' ? 'colab' : 'local_cpu', phase: 'build', correlation_id: cor, reason: why ? `fallback to the local CPU: ${why}` : null }, root);
  const attempts = []; let gi = 0; let failAt = simulateDisconnectAt; let result = null;
  for (let n = 1; n <= (spec.maxAttempts || 4); n++) {
    // A retry on Colab asks again; refused, it resumes on the CPU like a job refused at the start, or waits.
    const no = use === 'colab' && n > 1 ? colabRefusal() : null;
    // The kill switch last, just before the attempt starts, drain included: an attempt is a new run (on Colab a new
    // session that spends units), and a kill set while the checks above ran still stops it. A kill seen by any check
    // queues the job with its checkpoint and a job event, and so does a kill that route() saw, though the switch has
    // cleared since (no.kill); it resumes once cleared. colabAttempt reads the switch once more after writing its
    // driver, just before `colab new`.
    // ponytail: an attempt already running (spawnSync, up to timeoutSec) is not interrupted; the upgrade runs `colab exec`
    // with spawn, watches team/KILL and stops the session at once.
    const k = killState(root);
    if (k.killed || no?.kill) { use = 'queue'; result = `${k.killed ? `kill switch (${k.mode})` : no.reason} before attempt ${n}: the job waits with its checkpoint`; break; }
    if (no) {
      why = no.reason; use = runtime === 'colab' || !spec.allowCpuFallback ? 'queue' : 'local';
      writeEvent({ type: 'heartbeat', job: spec.id, phase: 'build', note: `attempt ${n}: Colab refused (${why}); ${use === 'local' ? 'the local CPU resumes from the checkpoint' : 'the job waits in the queue'}` }, root);
      if (use === 'queue') { result = `Colab refused before attempt ${n}: ${why}`; break; }
    }
    const session = `crucible-${key.slice(5, 15)}-${n}`;
    const a = use === 'colab' ? colabAttempt(spec, root, { gpu: chain[gi] || 'T4', session, failAt, timeoutSec }) : localAttempt(spec, root, { failAt, timeoutSec });
    attempts.push({ attempt: n, runtime: use, ...a });
    // Nothing ran and no unit was spent: no usage row. A kill queues the job; a driver it could not write fails it.
    if (a.killed) { use = 'queue'; result = `${a.reason} before the Colab session of attempt ${n}: the job waits with its checkpoint`; break; }
    if (a.prepFailed) { result = a.reason; break; }
    recordRun({ task_class: use === 'colab' ? 'colab_compute' : 'local_cpu', agent_id: use === 'colab' ? 'colab' : 'local_cpu', task_id: spec.id, phase: 'build', correlation_id: cor, runtime_seconds: a.seconds || 0, gpu_type: use === 'colab' ? a.accelerator : null, gpu_minutes: use === 'colab' && a.accelerator !== 'CPU-highmem' ? (a.seconds || 0) / 60 : null, status: a.code === 0 ? 'success' : 'fail', note: a.reason || (a.code === RESUME ? 'lost runtime (exit 75): resume from the checkpoint' : a.stderr || null) }, root);
    if (a.allocFailed) { gi++; if (gi >= chain.length) { use = spec.allowCpuFallback ? 'local' : 'queue'; if (use === 'queue') break; } continue; }
    if (a.code === 0) { result = 'success'; break; }
    if (a.code === RESUME || a.dropped) {
      failAt = null; // the resume must not fail again on purpose: the simulated disconnect happens once
      writeEvent({ type: 'heartbeat', job: spec.id, phase: 'build', note: `attempt ${n} lost its runtime; resuming from the checkpoint` }, root);
      await sleep(backoffMs[Math.min(n - 1, backoffMs.length - 1)]);
      continue;
    }
    result = `failed with exit ${a.code}`; break;
  }
  const ok = result === 'success';
  let out = null; try { out = JSON.parse(readFileSync(join(root, spec.outDir, 'result.json'), 'utf8')); } catch { /* no result */ }
  writeEvent({ type: 'job', job: spec.id, status: ok ? 'review' : use === 'queue' ? 'queued' : 'failed', reason: ok ? null : result || 'attempts used up', correlation_id: cor }, root);
  return { ok, queued: use === 'queue', job: spec.id, correlation_id: cor, runtime: use, fallbackReason: why, reason: ok ? null : result || 'attempts used up', attempts: attempts.map(({ stderr, ...x }) => x), result: out };
}
