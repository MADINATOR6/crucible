// The Colab compute backend: a GPU, ML or large-memory job from colab/jobs/, run with mandatory checkpoints through
// the accelerator chain A100 -> L4 -> T4 -> CPU high-RAM, falling back to the local CPU (when the job allows it) or
// the queue. Never used for ordinary coding. Each attempt logs its runtime to the ledger with the job's correlation id
// (compute units are read by `usage poll colab`, not per attempt) and always stops its Colab session. A lost runtime
// (exit 75 or a dropped session) resumes from the last checkpoint after a backoff. Secrets reach a job only as --env
// from the environment.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { ROOT, writeEvent, correlationId, killState, now } from './core.mjs';
import { registry, route } from './route.mjs';
import { recordRun, parseColabUsage, preflight, pollColab, ownerApprovals, meterStatus, quotas } from './usage.mjs';
import { noteSignin, colabAnswer, hostKey, REAUTH_DOC } from './signin.mjs';

export const COLAB = process.env.COLAB_CLI || '/root/.local/colab-cli/bin/colab';
const RESUME = 75;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function validateJob(spec, root = ROOT) {
  const errors = [];
  // The id names the job's events, its folders' owner and its approval file, so it is short and plain.
  if (typeof spec.id !== 'string' || !/^[A-Za-z0-9][\w.-]{0,63}$/.test(spec.id)) errors.push("id: 1 to 64 letters, digits, '.', '_' or '-', starting with a letter or digit");
  if (!['gpu', 'high-memory', 'cpu'].includes(spec.compute)) errors.push('compute is gpu, high-memory or cpu (ordinary coding never runs here)');
  const script = spec.script || '';
  if (!script.startsWith('colab/jobs/') || !script.endsWith('.py') || script.includes('..') || !existsSync(join(root, script))) errors.push('script: an existing colab/jobs/*.py file in this repository');
  for (const k of ['checkpointDir', 'outDir']) { const p = spec[k] || ''; if (!p.startsWith('media-out/colab/') || p.includes('..')) errors.push(`${k}: a folder under media-out/colab/ (gitignored)`); }
  if (!Number.isInteger(spec.checkpointEvery) || spec.checkpointEvery < 1) errors.push('checkpointEvery: checkpoints are mandatory');
  for (const [k, v] of Object.entries(spec.env || {})) if (!/^[A-Z][A-Z0-9_]*$/.test(k) || typeof v !== 'string' || !v.startsWith('$')) errors.push(`env ${k}: name an environment variable ($NAME), never a value`);
  if (errors.length) throw new Error('job refused: ' + errors.join('; '));
  return spec;
}
// The CLI repeats a start that timed out, 3 times by default (colab_cli/client.py, assign). A clear refusal at the end could
// then hide a first start that is still under way, so here one `new` is one request.
const colab = (args, { timeoutSec = 600 } = {}) => {
  const r = spawnSync(COLAB, args, { encoding: 'utf8', timeout: timeoutSec * 1000, env: { ...process.env, COLAB_CLI_ASSIGN_RETRIES: '0' } });
  return { ok: r.status === 0, code: r.status, out: (r.stdout || '') + (r.stderr || ''), error: r.error ? String(r.error.message) : null };
};
export function colabAvailable() {
  if (!existsSync(COLAB)) return { ok: false, reason: 'the Colab CLI is not installed here' };
  const u = colab(['usage'], { timeoutSec: 60 });
  if (!u.ok) return { ok: false, reason: /auth|login|credential|token|oauth/i.test(u.out) ? 'Colab CLI is not signed in (the owner signs in once)' : `colab usage failed (exit ${u.code})` };
  return { ok: true, usage: parseColabUsage(u.out), text: u.out };
}
// An error or a CLI line as a reason: one line, short enough for a ledger row and an event (both refuse over 300 characters).
const short = (x) => String(x?.code || x?.message || x).replace(/\s+/g, ' ').trim().slice(0, 200);

// One attempt on the local CPU: the job runs as a child process with the checkpoint and output folders.
function localAttempt(spec, root, { failAt, timeoutSec }) {
  const ck = join(root, spec.checkpointDir), out = join(root, spec.outDir);
  try { mkdirSync(ck, { recursive: true }); mkdirSync(out, { recursive: true }); } catch (e) { return { code: null, prepFailed: true, reason: `the job's folders could not be made (${short(e)})`, accelerator: 'local CPU' }; }
  const args = ['-I', '-B', join(root, spec.script), ...(spec.args || []).map(String), '--checkpoint-dir', ck, '--out', out, ...(failAt ? ['--fail-at-step', String(failAt)] : [])];
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C.UTF-8', ...Object.fromEntries(Object.entries(spec.env || {}).map(([k, v]) => [k, process.env[v.slice(1)] || ''])) };
  // The kill switch last, just before Python starts: an attempt is a new run, drain included.
  const k = killState(root); if (k.killed) return { code: null, refused: true, kill: true, reason: `kill switch (${k.mode})`, accelerator: 'local CPU' };
  const t0 = Date.now(); const r = spawnSync('python3', args, { cwd: root, encoding: 'utf8', timeout: timeoutSec * 1000, env });
  return { code: r.status ?? (r.signal ? 124 : 1), seconds: (Date.now() - t0) / 1000, stderr: (r.stderr || '').trim().split('\n').slice(-1)[0] || '', accelerator: 'local CPU' };
}
// Stops a session and says whether that is certain: `stop` exits 0 only once the server let the session go. Otherwise (it
// failed, or knows no such session) a server count of no active sessions settles it, but only for a session that `new`
// said was there: one whose `new` failed may still be starting, and is not counted yet. Not certain after two tries: the
// session may be charging, or start to, and the job ends.
function closeSession(session, started = true) {
  for (let n = 0; n < 2; n++) {
    if (colab(['stop', '-s', session], { timeoutSec: 120 }).ok) return true;
    if (!started) continue;
    const u = colab(['usage'], { timeoutSec: 60 });
    if (u.ok && parseColabUsage(u.out)?.active === 0) return true;
  }
  return false;
}
// The two answers of the CLI (colab_cli/commands/session.py, assign_runtime) that say the server refused, so nothing was
// started (`new` asks once, see `colab` above). A timeout, a 502 to 504 or any other failure leaves that open.
const REFUSED = /^\[colab\] (?:Allocation refused \(precondition failed\)|Backend rejected accelerator )/m;
// The script that runs the job on the Colab VM and prints its exit code.
const DRIVER = (argv) => `import os, subprocess, sys\nos.makedirs('/content/ckpt', exist_ok=True); os.makedirs('/content/out', exist_ok=True)\nr = subprocess.run([sys.executable, '/content/job.py', *${JSON.stringify(argv)}])\nprint('CRUCIBLE_EXIT=%d' % r.returncode)\n`;
// One attempt on a Colab VM: new session on one accelerator, upload, run a driver, download, always stop.
function colabAttempt(spec, root, { gpu, session, failAt, timeoutSec, refusal }) {
  const flags = gpu === 'CPU-highmem' ? ['--high-mem'] : ['--gpu', gpu, ...(spec.compute === 'high-memory' ? ['--high-mem'] : [])];
  // The folders and the driver are written before the session is asked for, so one that cannot be written fails the
  // attempt before any unit is spent; the error is the attempt's reason, not an exception.
  const ckLocal = join(root, spec.checkpointDir, 'ckpt.json'); const tmp = join(root, spec.checkpointDir, '..', 'driver.py');
  const argv = [...(spec.args || []).map(String), '--checkpoint-dir', '/content/ckpt', '--out', '/content/out', ...(failAt ? ['--fail-at-step', String(failAt)] : [])];
  try { mkdirSync(join(root, spec.checkpointDir), { recursive: true }); mkdirSync(join(root, spec.outDir), { recursive: true }); writeFileSync(tmp, DRIVER(argv)); } catch (e) {
    return { code: null, prepFailed: true, reason: `the driver and folders could not be written before the session (${short(e)})`, accelerator: gpu };
  }
  // Every reason to refuse, asked once here: nothing stands between this and `colab new`, the call that spends units.
  const no = refusal(); if (no) return { code: null, refused: true, ...no, accelerator: gpu };
  const made = colab(['new', '-s', session, ...flags], { timeoutSec: 300 });
  // A `new` that failed without a clear no may still start the session: only a stop that worked lets the job go on.
  if (!made.ok) { const left = !(made.code === 1 && REFUSED.test(made.out)) && !closeSession(session, false); return { left, code: null, allocFailed: true, reason: short(made.out.trim().split('\n').slice(-1)[0] || made.error || 'session not created'), accelerator: gpu }; }
  const t0 = Date.now();
  const work = () => {
    if (!colab(['upload', '-s', session, join(root, spec.script), '/content/job.py']).ok) return { code: null, dropped: true, reason: 'upload failed', accelerator: gpu };
    if (existsSync(ckLocal)) colab(['upload', '-s', session, ckLocal, '/content/ckpt/ckpt.json']);
    const env = Object.entries(spec.env || {}).flatMap(([k, v]) => ['--env', `${k}=${process.env[v.slice(1)] || ''}`]);
    const ex = colab(['exec', '-s', session, '-f', tmp, '--timeout', String(Math.min(timeoutSec, 1800)), ...env], { timeoutSec: timeoutSec + 120 });
    const m = ex.out.match(/CRUCIBLE_EXIT=(\d+)/);
    colab(['download', '-s', session, '/content/ckpt/ckpt.json', ckLocal]);
    // A finished job whose result cannot be fetched is no success: the session, and the result with it, is about to go.
    const fetched = () => colab(['download', '-s', session, '/content/out/result.json', join(root, spec.outDir, 'result.json')]).ok;
    if (m && m[1] === '0' && !fetched() && !fetched()) return { code: null, lostResult: true, seconds: (Date.now() - t0) / 1000, reason: 'the job finished, but its result could not be downloaded', accelerator: gpu };
    return m ? { code: Number(m[1]), seconds: (Date.now() - t0) / 1000, accelerator: gpu } : { code: null, dropped: true, seconds: (Date.now() - t0) / 1000, reason: 'the session dropped before the job ended', accelerator: gpu };
  };
  let r; try { r = work(); } catch (e) { r = { code: 1, seconds: (Date.now() - t0) / 1000, reason: `the attempt stopped on an error (${short(e)})`, accelerator: gpu }; }
  return { ...r, left: !closeSession(session) };
}

export async function runJob(spec, { root = ROOT, runtime = 'auto', simulateDisconnectAt = null, backoffMs = [5000, 20000, 60000], timeoutSec = 1800 } = {}) {
  validateJob(spec, root);
  const k = killState(root); if (k.killed) { const reason = `kill switch (${k.mode})`; writeEvent({ type: 'job', job: spec.id, status: 'queued', reason }, root); return { ok: false, queued: true, reason }; }
  const reg = registry(root); const chain = reg.computeBackends.colab.fallbackChain.filter((x) => !['local_cpu', 'queue'].includes(x));
  const cor = correlationId();
  let use = runtime, why = null, signedOut = false;
  // A job that waits because Colab is not signed in says so, so the Inbox lists it under re-auth needed: colab.
  const waits = (text) => (signedOut ? { needs: 'reauth', worker: 'colab', host: hostKey(), reason: `re-auth needed: colab is not signed in in this container; ${text}; steps: ${REAUTH_DOC}#colab` } : { reason: text });
  // Why Colab may not open a session now, or null: { reason, kill }. This is the one place that decides. It is asked when
  // the job starts, to choose the backend, and by colabAttempt immediately before every `colab new`, so whatever changes
  // while the job runs or prepares (a kill, an approval taken back, a meter at its stop, a registry line that blocks Colab, a
  // lost sign-in, an empty balance) stops the next session. In order: the owner's approval of this job, the off switch;
  // the CLI's sign-in; the meters as the ledger has them; the live balance, recorded as a reading and judged; then the compute route (route.mjs: registry,
  // sign-in, meters) and the kill switch, both after the slow CLI call. What cannot be read counts as a refusal.
  // kill: true is the kill switch, a decision the job keeps even if the switch clears before the next read.
  const colabRefusal = () => {
    // Only the job's own file counts, so removing that file always closes Colab for the job again.
    const approval = `team/approvals/${spec.id}-colab.json`;
    const off = () => (ownerApprovals(root).some((a) => a.file === approval && a.job === spec.id && a.action === 'colab') ? null
      : { reason: `Colab is off for this job until the owner approves it: ${approval} with {"job": "${spec.id}", "action": "colab", "decision": "approve"}, committed by the owner`, kill: false });
    const killed = () => { const k = killState(root); return k.killed ? { reason: `kill switch (${k.mode})`, kill: true } : null; };
    try {
      const k = killed(); if (k) return k;
      // The off switch: without the owner's approval of this one job, nothing below is asked, not even the CLI.
      const closed = off(); if (closed) return closed;
      const avail = colabAvailable(); const ans = colabAnswer(avail); signedOut = ans.state === 'missing';
      noteSignin('colab', ans, root); // a missing sign-in shows in the Inbox as re-auth needed: colab
      if (!avail.ok) return { reason: avail.reason, kill: false };
      // The ledger is read after the slow CLI call and before the new reading, which would hide a full meter set meanwhile.
      const before = preflight({ taskClass: 'colab_compute' }, root);
      if (!before.go) return { reason: before.reasons.join('; '), kill: false };
      const poll = pollColab(root, avail.text);
      if (!poll.ok) return { reason: 'the live Colab balance could not be read', kill: false };
      // The live balance is judged alone too, so no other row (one with a later time, say) can hide it.
      const live = meterStatus(poll.rows[0].quota_meter, poll.rows, quotas(root));
      if (['gate', 'stop'].includes(live.tier)) return { reason: `${live.id} is at ${Math.round(live.used * 100)}% by the live balance`, kill: false };
      const rt = route({ id: spec.id, kind: 'compute', compute: spec.compute }, root);
      if (rt.backend !== 'colab') return { reason: rt.reason, kill: rt.kill === true };
      return off() || killed(); // both read again, after the slow CLI call
    } catch (e) { return { reason: `the Colab check failed (${short(e)})`, kill: false }; }
  };
  if (runtime !== 'local' && spec.compute !== 'cpu') {
    const no = colabRefusal(); why = no ? no.reason : null;
    // A kill queues the job, also when the switch has cleared since: a kill never moves it to the CPU.
    if (no?.kill) { writeEvent({ type: 'job', job: spec.id, status: 'queued', reason: why }, root); return { ok: false, queued: true, reason: why }; }
    if (why) { use = 'local'; if (runtime === 'colab') { writeEvent({ type: 'job', job: spec.id, status: 'queued', ...waits(`Colab asked for and unavailable: ${why}`) }, root); return { ok: false, queued: true, reason: why }; } }
    else use = 'colab';
  } else use = 'local';
  if (use === 'local' && spec.compute !== 'cpu' && !spec.allowCpuFallback) { writeEvent({ type: 'job', job: spec.id, status: 'queued', ...waits(`Colab unavailable (${why}); the job does not allow the CPU fallback`) }, root); return { ok: false, queued: true, reason: why }; }
  writeEvent({ type: 'job', job: spec.id, status: 'running', worker: use === 'colab' ? 'colab' : 'local_cpu', phase: 'build', correlation_id: cor, reason: why ? `fallback to the local CPU: ${why}` : null }, root);
  const resultFile = join(root, spec.outDir, 'result.json'); const written = () => { try { return statSync(resultFile).mtimeMs; } catch { return null; } }; const before = written();
  const attempts = []; let gi = 0; let failAt = simulateDisconnectAt; let result = null, left = null;
  // An error nobody foresaw ends the job as failed with its reason, never as a job that says "running" for ever.
  // ponytail: an attempt already running (spawnSync, up to timeoutSec) is not interrupted; the upgrade runs `colab exec`
  // with spawn, watches team/KILL and stops the session at once.
  try { for (let n = 1; n <= (spec.maxAttempts || 4); n++) {
    // A name no other run has: the CLI keeps sessions by name, so a stop could otherwise end an older run's session.
    const session = `crucible-${cor.slice(4)}-${n}`;
    const local = () => localAttempt(spec, root, { failAt, timeoutSec });
    let a = use === 'colab' ? colabAttempt(spec, root, { gpu: chain[gi] || 'T4', session, failAt, timeoutSec, refusal: colabRefusal }) : local();
    // Colab refused just before the session: the job resumes on the CPU like a job refused at the start, or waits.
    if (a.refused && !a.kill) {
      why = a.reason; use = runtime === 'colab' || !spec.allowCpuFallback ? 'queue' : 'local';
      writeEvent({ type: 'heartbeat', job: spec.id, phase: 'build', note: `attempt ${n}: Colab refused (${why}); ${use === 'local' ? 'the local CPU resumes from the checkpoint' : 'the job waits in the queue'}` }, root);
      if (use === 'queue') { result = `Colab refused before attempt ${n}: ${why}`; break; }
      a = local();
    }
    // Nothing ran and no unit was spent, so no usage row: a kill queues the job with its checkpoint, on either backend
    // (it never moves a job to the CPU), and a folder or driver that could not be written fails it.
    if (a.kill) { use = 'queue'; result = `${a.reason} before attempt ${n}: the job waits with its checkpoint`; break; }
    attempts.push({ attempt: n, runtime: use, ...a });
    if (a.left) left = session; // set before anything that can fail, so the end of the job always names it
    if (a.prepFailed) { result = a.reason; break; }
    recordRun({ task_class: use === 'colab' ? 'colab_compute' : 'local_cpu', agent_id: use === 'colab' ? 'colab' : 'local_cpu', task_id: spec.id, phase: 'build', correlation_id: cor, runtime_seconds: a.seconds || 0, gpu_type: use === 'colab' ? a.accelerator : null, gpu_minutes: use === 'colab' && a.accelerator !== 'CPU-highmem' ? (a.seconds || 0) / 60 : null, status: a.code === 0 ? 'success' : 'fail', note: a.reason || (a.code === RESUME ? 'lost runtime (exit 75): resume from the checkpoint' : short(a.stderr || '') || null) }, root);
    if (a.lostResult) result = a.reason;
    if (left || a.lostResult) break;
    if (a.allocFailed) { gi++; if (gi >= chain.length) { use = spec.allowCpuFallback ? 'local' : 'queue'; if (use === 'queue') break; } continue; }
    if (a.code === 0) { result = 'success'; break; }
    if (a.code === RESUME || a.dropped) {
      failAt = null; // the resume must not fail again on purpose: the simulated disconnect happens once
      writeEvent({ type: 'heartbeat', job: spec.id, phase: 'build', note: `attempt ${n} lost its runtime; resuming from the checkpoint` }, root);
      await sleep(backoffMs[Math.min(n - 1, backoffMs.length - 1)]);
      continue;
    }
    result = `failed with exit ${a.code}`; break;
  } } catch (e) { use = use === 'queue' ? 'local' : use; result = `the job stopped on an error (${short(e)})`; }
  // A session that may still run is the last word, also over a finished job: its result is kept, and somebody must look.
  if (left) { use = 'colab'; result = `the Colab session ${left} may still be running and using units: run "colab sessions" and stop it by hand${attempts.at(-1)?.code === 0 ? ' (the job itself finished; its result is kept)' : result ? ` (${result})` : ''}`; }
  const ok = result === 'success';
  // Only a finished attempt has a result; a file this run did not write, from an earlier run of the job, is not its result.
  let out = null; if (attempts.at(-1)?.code === 0 && written() !== before) try { out = JSON.parse(readFileSync(resultFile, 'utf8')); } catch { /* no result */ }
  writeEvent({ type: 'job', job: spec.id, status: ok ? 'review' : use === 'queue' ? 'queued' : 'failed', reason: ok ? null : result || 'attempts used up', correlation_id: cor }, root);
  return { ok, queued: use === 'queue', job: spec.id, correlation_id: cor, runtime: use, fallbackReason: why, reason: ok ? null : result || 'attempts used up', attempts: attempts.map(({ stderr, ...x }) => x), result: out };
}
