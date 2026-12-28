// The Colab compute backend: a GPU, ML or large-memory job from colab/jobs/, run with mandatory checkpoints through
// the accelerator chain A100 -> L4 -> T4 -> CPU high-RAM, falling back to the local CPU (when the job allows it) or
// the queue. Never used for ordinary coding. An accelerator without a measured price (Reference/quotas.yaml,
// colabUnitsPerHour) is left out. The owner's approval of a job names a unit cap and the hash of what runs: the cap sets
// how long the sessions of that job may last, all runs together. Each attempt logs its runtime and its estimated units to
// the ledger with the job's correlation id and always stops its Colab session. A lost runtime (exit 75 or a dropped
// session) resumes from the last checkpoint after a backoff. Secrets reach a job only as --env from the environment.
// colab/vm.py carries the files and runs the job on the Colab machine; colab/jobs/catalog.json is the menu.
import { spawnSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync, statSync, lstatSync, realpathSync, copyFileSync, renameSync, rmSync, readdirSync } from 'node:fs';
import { join, resolve, dirname, basename, extname, sep } from 'node:path';
import { ROOT, sha256, rid, loadConfig, redactText, writeEvent, correlationId, killState, now, withoutColabLogin, readStart } from './core.mjs';
import { registry, route } from './route.mjs';
import { recordRun, parseColabUsage, preflight, pollColab, ownerApprovals, meterStatus, quotas, ledger } from './usage.mjs';
import { noteSignin, colabAnswer, hostKey, REAUTH_DOC } from './signin.mjs';

export const COLAB = process.env.COLAB_CLI || '/root/.local/colab-cli/bin/colab';
const RESUME = 75;
const POLL = Number(process.env.COLAB_POLL_MS) || 20000, SAVE = Number(process.env.COLAB_SAVE_MS) || 300000; // between two looks at the job, and between two copies of its checkpoint
const MAX_UPLOAD = 500 * 1024 * 1024, MAX_MINUTES = 720;
const RESERVE = 300; // seconds of the cap kept for the last download and the stop
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CATALOG = 'colab/jobs/catalog.json', HELPER = 'colab/vm.py';
export const catalog = (root = ROOT) => (existsSync(join(root, CATALOG)) ? JSON.parse(readFileSync(join(root, CATALOG), 'utf8')).jobs : {});
const entryOf = (spec, root) => Object.values(catalog(root)).find((e) => e.script === spec.script) || null;
const minutesOf = (spec) => spec.maxMinutes ?? 60;

export function validateJob(spec, root = ROOT) {
  const errors = [];
  // The id names the job's events, its folders' owner and its approval file, so it is short and plain.
  if (typeof spec.id !== 'string' || !/^[A-Za-z0-9][\w.-]{0,63}$/.test(spec.id)) errors.push("id: 1 to 64 letters, digits, '.', '_' or '-', starting with a letter or digit");
  else if (redactText(spec.id, root) !== spec.id) errors.push('id: it reads like a phone number or a secret, so the ledger would hide it and lose count of the units');
  if (!['gpu', 'high-memory', 'cpu'].includes(spec.compute)) errors.push('compute is gpu, high-memory or cpu (ordinary coding never runs here)');
  const script = spec.script || '';
  if (!script.startsWith('colab/jobs/') || !script.endsWith('.py') || script.includes('..') || !existsSync(join(root, script))) errors.push('script: an existing colab/jobs/*.py file in this repository');
  // Each is a folder of its own in the job's folder, since a fetched one takes its place.
  for (const k of ['checkpointDir', 'outDir']) if (!/^media-out\/colab\/[A-Za-z0-9][\w.-]*\/[A-Za-z0-9][\w.-]*$/.test(spec[k] || '') || ['in', 'move'].includes(basename(spec[k]))) errors.push(`${k}: a folder media-out/colab/<job>/<name> (gitignored), not in or move`);
  if (spec.checkpointDir === spec.outDir || dirname(spec.checkpointDir || '') !== dirname(spec.outDir || '')) errors.push('checkpointDir and outDir: two folders in the same job folder');
  if (!Number.isInteger(spec.checkpointEvery) || spec.checkpointEvery < 1) errors.push('checkpointEvery: checkpoints are mandatory');
  const whole = (k, most) => { if (spec[k] !== undefined && !(Number.isInteger(spec[k]) && spec[k] >= 1 && spec[k] <= most)) errors.push(`${k}: a whole number from 1 to ${most}`); };
  whole('maxAttempts', 10); whole('maxMinutes', MAX_MINUTES);
  if (spec.args !== undefined && !(Array.isArray(spec.args) && spec.args.every((a) => ['string', 'number'].includes(typeof a)))) errors.push('args: a list of words and numbers');
  if (spec.accelerators !== undefined && !(Array.isArray(spec.accelerators) && spec.accelerators.length && spec.accelerators.every((a) => typeof a === 'string'))) errors.push('accelerators: a list of names');
  for (const [k, v] of Object.entries(spec.env || {})) if (!/^[A-Z][A-Z0-9_]*$/.test(k) || typeof v !== 'string' || !v.startsWith('$')) errors.push(`env ${k}: name an environment variable ($NAME), never a value`);
  if (!errors.length && spec.inputs !== undefined) errors.push(...inputErrors(spec, root));
  if (errors.length) throw new Error('job refused: ' + errors.join('; '));
  return spec;
}
// A job's files: only for a script on the menu, only copies that `colab make` put in the job's own in/ folder, and only as
// they were then.
function inputErrors(spec, root) {
  const entry = entryOf(spec, root), dir = join(root, dirname(spec.checkpointDir), 'in');
  if (!entry) return [`inputs: only a job in ${CATALOG} gets files`];
  if (!Array.isArray(spec.inputs) || !spec.inputs.length || spec.inputs.length > 50) return ['inputs: 1 to 50 files'];
  const errors = []; let bytes = 0;
  for (const i of spec.inputs) {
    const file = join(root, String(i?.path)); const st = lstatSync(file, { throwIfNoEntry: false });
    if (!st?.isFile() || dirname(file) !== dir || realpathSync(dir) !== join(realpathSync(root), dirname(spec.checkpointDir), 'in')) { errors.push("inputs: plain files in the job's own in/ folder"); continue; }
    if (!entry.types.includes(extname(file).slice(1).toLowerCase())) errors.push(`inputs: this job takes ${entry.types.join(', ')}`);
    if (sha256(readFileSync(file)) !== i.sha256) errors.push('inputs: a file changed since the job was made');
    bytes += st.size;
  }
  if (spec.compute !== 'cpu' && bytes > MAX_UPLOAD) errors.push('inputs: more than 500 MB for Colab');
  return errors;
}
// What the owner approves: every line of the job's file, the script and the code that carries it, its files and its packages. Any change to
// one of them needs a new approval.
// copies: the very bytes and menu entry a session will use, where the files here may have changed since.
export function jobHash(spec, root = ROOT, copies = null) {
  const of = (rel) => (copies ? sha256(copies[rel]) : existsSync(join(root, rel)) ? sha256(readFileSync(join(root, rel))) : null);
  const e = copies ? copies.entry : entryOf(spec, root);
  return sha256(JSON.stringify([Object.entries(spec).sort(([a], [b]) => (a < b ? -1 : 1)), of(spec.script), of(HELPER), e ? [e.packages, e.gpuPackages || []] : []])).slice(0, 32);
}
// Units an hour on this accelerator as measured, or null: an accelerator nobody measured is not used, because a cap in
// units would then say nothing about time. High memory costs more and was never measured either.
const priceOf = (gpu, spec, root) => { const v = spec.compute === 'high-memory' ? null : quotas(root).estimators?.colabUnitsPerHour?.[gpu]; return typeof v === 'number' && v > 0 ? v : null; };
const chainFor = (spec, root) => registry(root).computeBackends.colab.fallbackChain.filter((x) => !['local_cpu', 'queue'].includes(x) && (!spec.accelerators || spec.accelerators.includes(x)) && priceOf(x, spec, root));
const spentOn = (id, root) => ledger(root).filter((r) => r.kind === 'usage' && r.task_id === id && r.quota_meter === 'colab_compute_units_month').reduce((sum, r) => sum + (r.units || 0), 0);
// The CLI repeats a start that timed out, 3 times by default (colab_cli/client.py, assign). A clear refusal at the end could
// then hide a first start that is still under way, so here one `new` is one request.
const colab = (args, { timeoutSec = 600 } = {}) => {
  const r = spawnSync(COLAB, args, { encoding: 'utf8', timeout: Math.max(1, Math.floor(timeoutSec * 1000)), env: { ...process.env, COLAB_CLI_ASSIGN_RETRIES: '0' } });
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

// The job's own words on its command line: its settings, then its files, checkpoint and results where they are for it.
const jobArgs = (spec, root, { files, ck, out, failAt }) => [...(spec.args || []).map(String), ...(entryOf(spec, root) ? ['--checkpoint-every', String(spec.checkpointEvery)] : []),
  ...(spec.inputs || []).flatMap((i) => ['--input', files(i.path)]), '--checkpoint-dir', ck, '--out', out, ...(failAt ? ['--fail-at-step', String(failAt)] : [])];
// Runs a program and waits: over at its time limit, or when the kill switch says stop (drain lets it finish).
function watched(cmd, { cwd, env, timeoutSec, root }) {
  const { cmd: line, hidden } = withoutColabLogin(cmd);
  return new Promise((done) => {
    const t0 = Date.now(); let err = '', said = '', ended = null;
    const child = spawn(line[0], line.slice(1), { cwd, env, detached: true, stdio: ['ignore', 'ignore', 'pipe', ...(hidden ? ['pipe'] : [])] });
    const end = (why) => { ended ||= why; try { process.kill(-child.pid, 'SIGKILL'); } catch { /* it has ended */ } };
    const clock = setInterval(() => { const k = killState(root); if (k.killed && k.mode !== 'drain') end(`kill switch (${k.mode})`); else if (Date.now() - t0 > timeoutSec * 1000) end('time'); }, 1000);
    child.stderr.on('data', (d) => { err = (err + d).slice(-4000); });
    if (hidden) child.stdio[3].on('data', (d) => { said += d; });
    child.on('error', (e) => { clearInterval(clock); done({ code: 127, seconds: 0, notStarted: short(e) }); });
    child.on('close', (code) => { clearInterval(clock); const no = hidden && !ended ? readStart(said).error : null; done({ code: ended === 'time' ? 124 : code ?? 1, seconds: (Date.now() - t0) / 1000, stderr: err.trim().split('\n').pop() || '', ...(no ? { notStarted: no } : {}), ...(ended && ended !== 'time' ? { stopped: ended } : {}) }); });
  });
}
// A program here gets the search path and what the network needs, no other variable: no key and no token.
const plainEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(?:PATH|HOME|LANG|(?:https?|no)_proxy|SSL_CERT_(?:FILE|DIR)|(?:REQUESTS|CURL)_CA_BUNDLE)$/i.test(k)));
// The Python that has a menu job's packages: a private environment, made once for each list of packages.
async function pythonFor(spec, root) {
  const e = entryOf(spec, root); const wants = e ? [...e.packages, ...e.localPackages] : []; if (!wants.length) return { python: 'python3' };
  const dir = join(process.env.HOME || '/root', '.cache', 'crucible-colab', `env-${sha256(wants.join('\n')).slice(0, 12)}`), python = join(dir, 'bin', 'python');
  if (existsSync(join(dir, 'ready'))) return { python };
  mkdirSync(dirname(dir), { recursive: true });
  for (const cmd of [['python3', '-m', 'venv', '--clear', dir], [python, '-m', 'pip', 'install', '-q', '--no-input', '--disable-pip-version-check', ...(e.localIndex ? ['--extra-index-url', e.localIndex] : []), ...wants]]) {
    const r = await watched(cmd, { cwd: root, env: plainEnv(), timeoutSec: 900, root });
    if (r.stopped) return { stopped: r.stopped };
    if (r.code !== 0) return { error: `its packages could not be installed (${short(r.notStarted || r.stderr || r.code)})` };
  }
  writeFileSync(join(dir, 'ready'), ''); return { python };
}
// One attempt on the local CPU: the job runs as a child process with the checkpoint and output folders.
async function localAttempt(spec, root, { failAt, timeoutSec }) {
  const accelerator = 'local CPU', ck = join(root, spec.checkpointDir), out = join(root, spec.outDir);
  try { mkdirSync(ck, { recursive: true }); mkdirSync(out, { recursive: true }); } catch (e) { return { code: null, prepFailed: true, reason: `the job's folders could not be made (${short(e)})`, accelerator }; }
  const off = () => { const k = killState(root); return k.killed ? { code: null, refused: true, kill: true, reason: `kill switch (${k.mode})`, accelerator } : null; };
  const early = off(); if (early) return early;
  const py = await pythonFor(spec, root);
  if (py.stopped) return { code: null, refused: true, kill: true, reason: py.stopped, accelerator };
  if (py.error) return { code: null, prepFailed: true, reason: py.error, accelerator };
  const args = ['-I', '-B', join(root, spec.script), ...jobArgs(spec, root, { files: (p) => join(root, p), ck, out, failAt })];
  const env = { ...plainEnv(), LANG: 'C.UTF-8', ...Object.fromEntries(Object.entries(spec.env || {}).map(([k, v]) => [k, process.env[v.slice(1)] || ''])) };
  // The kill switch last, just before Python starts: an attempt is a new run, drain included.
  const no = off(); if (no) return no;
  const r = await watched([py.python, ...args], { cwd: root, env, timeoutSec, root });
  return r.notStarted ? { code: null, prepFailed: true, reason: `the job could not start (${r.notStarted})`, accelerator } : { ...r, ...(r.code === 124 ? { reason: `not done within ${Math.round(timeoutSec / 60)} minutes; the checkpoint is kept` } : {}), accelerator };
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
const cost = (seconds, price) => Math.ceil(seconds * price / 0.36) / 10000;
// The files a job's checkpoint folder holds, and those this job fetched from Colab. Only these go up again: a file a run
// here left, another job's, or one laid beside them is not known to be the job's own.
const filesIn = (dir) => (existsSync(dir) ? readdirSync(dir).filter((n) => !n.includes('.part') && lstatSync(join(dir, n)).isFile()) : []);
const savedFile = (spec, root) => join(root, `${spec.checkpointDir}.sha256.json`);
const savedList = (spec, root) => { const l = existsSync(savedFile(spec, root)) ? JSON.parse(readFileSync(savedFile(spec, root), 'utf8')) : {}; return l.job === spec.id ? l.files : {}; };
const noteSaved = (spec, root) => { const dir = join(root, spec.checkpointDir); writeFileSync(savedFile(spec, root), JSON.stringify({ job: spec.id, files: Object.fromEntries(filesIn(dir).map((n) => [n, sha256(readFileSync(join(dir, n)))])) })); };
// The helper's own exit codes on the Colab machine (colab/vm.py).
const VM_CODES = { 70: 'its packages could not be installed on Colab', 71: 'the helper on the Colab machine failed', 124: 'the time its unit cap buys is used up; the checkpoint is kept' };
// One attempt on a Colab machine: a new session on one accelerator, the files up, the job started there on its own, a look
// at it every POLL, its checkpoint fetched every SAVE, the results down, always a stop. allowed() says no, or how long the
// session may last: { no } or { seconds, price }.
async function colabAttempt(spec, root, { gpu, session, failAt, allowed, hash }) {
  const flags = gpu === 'CPU-highmem' ? ['--high-mem'] : ['--gpu', gpu];
  // The folders, the driver and the files' package are written before the session is asked for, so one that cannot be
  // written fails the attempt before any unit is spent; the error is the attempt's reason, not an exception.
  const ck = join(root, spec.checkpointDir), out = join(root, spec.outDir), dir = join(ck, '..'), driver = join(dir, 'driver.py'), move = join(dir, 'move');
  const copies = { entry: entryOf(spec, root) }; // the helper runs from its copy too: the bytes that were checked
  const helper = (...args) => { const r = spawnSync('python3', ['-I', '-B', '-c', String(copies[HELPER]), ...args], { encoding: 'utf8', timeout: 300000 }); if (r.status !== 0) throw new Error((r.stderr || String(r.error || 'failed')).trim().split('\n').pop()); return r.stdout; };
  let parts;
  try {
    mkdirSync(ck, { recursive: true }); mkdirSync(out, { recursive: true }); for (const f of [spec.script, HELPER]) copies[f] = readFileSync(join(root, f)); writeFileSync(driver, copies[HELPER]);
    // Only what the owner approved and what the job itself wrote goes up: copies, checked after copying, and packed with
    // a checksum for each part. A file laid beside them, or changed since, stops the attempt.
    rmSync(move, { recursive: true, force: true }); for (const d of ['in', 'ckpt']) mkdirSync(join(move, 'new', d), { recursive: true });
    writeFileSync(join(move, 'new', 'job.py'), copies[spec.script]); if (jobHash(spec, root, copies) !== hash) throw new Error('the job changed since its run began');
    let bytes = 0; const copy = (from, to, wanted, what) => { copyFileSync(from, to); if (sha256(readFileSync(to)) !== wanted) throw new Error(what); bytes += statSync(to).size; };
    for (const i of spec.inputs || []) copy(join(root, i.path), join(move, 'new', 'in', basename(i.path)), i.sha256, 'an input changed since the job was made');
    const own = savedList(spec, root); for (const name of filesIn(ck)) copy(join(ck, name), join(move, 'new', 'ckpt', name), own[name], 'the checkpoint folder holds a file that did not come from this job on Colab; move the folder away to start over there');
    if (bytes > MAX_UPLOAD) throw new Error('more than 500 MB to upload');
    parts = JSON.parse(helper('pack', join(move, 'up'), ...['job.py', 'in', 'ckpt'].map((x) => `${x}=${join(move, 'new', x)}`))); rmSync(join(move, 'new'), { recursive: true, force: true });
  } catch (e) { return { code: null, prepFailed: true, reason: `the driver and folders could not be written before the session (${short(e)})`, accelerator: gpu }; }
  // Every reason to refuse, asked once here: nothing stands between this and `colab new`, the call that spends units.
  const go = allowed(gpu); if (go.no) return { code: null, refused: true, ...go.no, accelerator: gpu };
  const note = { job: spec.id, session, gpu, at: now().toISOString(), price: go.price, made: false }; const noted = (more) => writeFileSync(openNote(spec, root), JSON.stringify(Object.assign(note, more)) + '\n');
  try { noted({}); } catch (e) { return { code: null, prepFailed: true, reason: `the session could not be noted down before it was asked for (${short(e)})`, accelerator: gpu }; }
  const t0 = Date.now(); const spent = () => (Date.now() - t0) / 1000;
  const made = colab(['new', '-s', session, ...flags], { timeoutSec: 300 });
  // A `new` that failed without a clear no may still start the session: only a stop that worked lets the job go on.
  // Such a session may also have cost something before it was stopped, so its time counts.
  if (!made.ok) { const no = made.code === 1 && REFUSED.test(made.out), left = !no && !closeSession(session, false); return { ...(no ? {} : { seconds: spent(), units: cost(spent(), go.price) }), left, code: null, allocFailed: true, reason: short(made.out.trim().split('\n').slice(-1)[0] || made.error || 'session not created'), accelerator: gpu }; }
  let price = go.price, limit = go.seconds;
  // No call may outlast the cap: past the limit only the reserve is left, the calls get shorter with it, and then there are
  // none. The kill switch is read before each.
  const ask = (args, most = 120) => {
    const k = killState(root); if (k.killed && k.mode !== 'drain') throw Object.assign(new Error('killed'), { stopped: `kill switch (${k.mode})` });
    const time = Math.min(most, limit + RESERVE * 0.6 - spent()); return time < 2 ? { ok: false, out: '' } : colab(args, { timeoutSec: time });
  };
  const run = (mode, env = []) => { writeFileSync(driver, copies[HELPER]); return ask(['exec', '-s', session, '-f', driver, '--timeout', '110', '--env', `CRUCIBLE_VM_MODE=${mode}`, ...env.flatMap((x) => ['--env', x])], 130); };
  // A folder comes back in parts with their checksums, and takes the old one's place only once it is whole.
  const fetch = (what, place) => {
    try {
      const said = run('fetch', [`CRUCIBLE_VM_WHAT=${what}`]); const list = [...said.out.matchAll(/^PART (fetch-[a-z]+\.\d{3,}) ([0-9a-f]{64})\s*$/gm)].map((m) => [m[1], m[2]]);
      if (!list.length || !/^CRUCIBLE_STATE=packed\s*$/m.test(said.out)) return false;
      const down = join(move, 'down'); rmSync(down, { recursive: true, force: true }); mkdirSync(down);
      for (const [name] of list) if (!ask(['download', '-s', session, `/content/${name}`, join(down, name)], 300).ok) return false;
      helper('unpack', down, down, JSON.stringify(list));
      rmSync(place, { recursive: true, force: true }); renameSync(join(down, what), place); if (what === 'ckpt') noteSaved(spec, root); return true;
    } catch (e) { if (e.stopped) throw e; return false; }
  };
  const work = async () => {
    noted({ made: true });
    const live = colab(['usage'], { timeoutSec: 60 }); const rate = live.ok ? parseColabUsage(live.out)?.rate : null;
    if (rate > price) { limit = Math.min(limit, (limit + RESERVE) * price / rate - RESERVE); price = rate; noted({ price }); } // the server charges more than the table says
    const argv = jobArgs(spec, root, { files: (p) => `in/${basename(p)}`, ck: 'ckpt', out: 'out', failAt }); const e = copies.entry;
    const lost = (reason) => (spent() > limit ? { code: 124, reason: VM_CODES[124], accelerator: gpu } : { code: null, dropped: true, reason, accelerator: gpu }); // out of time is no lost runtime: it is not tried again
    const up = (file, name) => ask(['upload', '-s', session, file, `/content/${name}`], 300).ok;
    if (!up(driver, 'vm.py')) return lost('upload failed');
    for (const [name] of parts) if (!up(join(move, name), name)) return lost('upload failed');
    writeFileSync(join(move, 'job.json'), JSON.stringify({ argv, packages: e ? [...e.packages, ...(e.gpuPackages || [])] : [], parts, deadline_seconds: Math.max(1, Math.floor(limit - spent())), deadline_at: (t0 + limit * 1000) / 1000, release_at: (t0 + (limit + RESERVE) * 1000) / 1000 }));
    if (!up(join(move, 'job.json'), 'job.json')) return lost('upload failed');
    if (!/^CRUCIBLE_STATE=started\s*$/m.test(run('start', Object.entries(spec.env || {}).map(([k, v]) => `${k}=${process.env[v.slice(1)] || ''}`)).out)) return lost('the job did not start on the Colab machine');
    for (let silent = 0, saved = Date.now(); ;) {
      await sleep(POLL);
      if (spent() > limit + 60) return { code: 124, reason: VM_CODES[124], accelerator: gpu };
      const said = run('poll').out; const end = said.match(/^CRUCIBLE_EXIT=(-?\d+)\s*$/m);
      if (!end) {
        silent = /^CRUCIBLE_STATE=running\s*$/m.test(said) ? 0 : silent + 1; if (silent >= 3) return lost('the session dropped before the job ended');
        if (!silent && Date.now() - saved > SAVE) { fetch('ckpt', ck); saved = Date.now(); }
        continue;
      }
      fetch('ckpt', ck); const code = Number(end[1]);
      // A finished job whose result cannot be fetched is no success: the session, and the result with it, is about to go.
      if (code === 0 && !fetch('out', out) && !fetch('out', out)) return { code: null, lostResult: true, reason: 'the job finished, but its result could not be downloaded', accelerator: gpu };
      return { code, ...(code ? { said: said.split('\n').filter((l) => l.startsWith('| ')).map((l) => l.slice(2)) } : {}), ...(VM_CODES[code] ? { reason: VM_CODES[code] } : {}), accelerator: gpu };
    }
  };
  let r; try { r = await work(); } catch (e) { r = e.stopped ? { code: null, stopped: e.stopped, accelerator: gpu } : { code: 1, reason: `the attempt stopped on an error (${short(e)})`, accelerator: gpu }; }
  const left = !closeSession(session); const seconds = spent();
  return { ...r, seconds, units: cost(seconds, price), left };
}

// One run of a job at a time: two would each count on the whole unit cap, and write the same checkpoint.
export async function runJob(spec, opts = {}) {
  const root = opts.root || ROOT; validateJob(spec, root); const lock = join(root, dirname(spec.checkpointDir), 'run.lock');
  try { mkdirSync(dirname(lock), { recursive: true }); } catch { return runLocked(spec, opts); } // that job fails on its folders, with the reason
  for (let n = 0; ; n++) {
    try { writeFileSync(lock, String(process.pid), { flag: 'wx' }); break; } catch (e) {
      let alive = true; try { process.kill(Number(readFileSync(lock, 'utf8')) || process.pid, 0); } catch (x) { alive = x.code === 'EPERM'; }
      if (e.code !== 'EEXIST' || alive || n) { const reason = `another run of this job is under way (${spec.id})`; return { ok: false, queued: true, reason }; }
      rmSync(lock, { force: true }); // its process is gone
    }
  }
  try { return await runLocked(spec, opts); } finally { rmSync(lock, { force: true }); }
}
// The Colab session a job has open, written before the session is asked for and removed once it is stopped and counted. One
// left over means that a run ended in between: nobody knows what that session used.
const openNote = (spec, root) => join(root, dirname(spec.checkpointDir), 'session.json');
// So the next run stops that session and counts all the time since it was asked for, the most it can have used. Until that is
// certain, or when the note cannot be read or is another job's, the job opens no other: returns the reason, or null.
// A `new` nobody saw answered may still be starting, so a server count of no active sessions settles it only an hour later.
function settle(spec, root) {
  const file = openNote(spec, root); if (!existsSync(file)) return null;
  let n; try { n = JSON.parse(readFileSync(file, 'utf8')); } catch { n = {}; }
  if (n.job && n.job !== spec.id) return `the job's folder belongs to ${n.job}, which has a Colab session that is not settled: run that job again first`;
  const seconds = () => (now() - Date.parse(n.at)) / 1000; const named = /^crucible-[0-9a-f]+-\d+$/.test(n.session) && seconds() >= 0 && n.price > 0;
  if (!named || !closeSession(n.session, n.made === true || seconds() > 3600)) return `an earlier run of this job ended before it had stopped and counted its Colab session, and that session may still be running: run "colab sessions", stop it by hand, and run the job again an hour after its start (${dirname(spec.checkpointDir)}/session.json)`;
  const time = seconds();
  recordRun({ task_class: 'colab_compute', agent_id: 'colab', task_id: spec.id, phase: 'build', runtime_seconds: time, gpu_type: n.gpu || null, gpu_minutes: time / 60, compute_units: cost(time, n.price), status: 'fail', note: 'a run ended before it had counted this session: all the time since its start is counted' }, root);
  rmSync(file, { force: true }); return null;
}
async function runLocked(spec, { root = ROOT, runtime = 'auto', simulateDisconnectAt = null, backoffMs = [5000, 20000, 60000] } = {}) {
  const k = killState(root); if (k.killed) { const reason = `kill switch (${k.mode})`; writeEvent({ type: 'job', job: spec.id, status: 'queued', reason }, root); return { ok: false, queued: true, reason }; }
  const chain = chainFor(spec, root), hash = jobHash(spec, root);
  const cor = correlationId();
  let use = runtime, why = null, signedOut = false, closedByOwner = false, balance = null;
  // A job that waits because Colab is not signed in says so, so the Inbox lists it under re-auth needed: colab.
  const waits = (text) => (signedOut ? { needs: 'reauth', worker: 'colab', host: hostKey(), reason: `re-auth needed: colab is not signed in in this container; ${text}; steps: ${REAUTH_DOC}#colab` }
    : closedByOwner ? { needs: 'colab', worker: 'colab', units: spec.units ?? null, spec: hash, reason: text } : { reason: text }); // the Inbox shows the approval link
  // Why Colab may not open a session now, or null: { reason, kill }. This is the one place that decides. It is asked when
  // the job starts, to choose the backend, and by colabAttempt immediately before every `colab new`, so whatever changes
  // while the job runs or prepares (a kill, an approval taken back, a meter at its stop, a registry line that blocks Colab, a
  // lost sign-in, an empty balance) stops the next session. In order: the owner's approval of this job, the off switch;
  // the CLI's sign-in; the meters as the ledger has them; the live balance, recorded as a reading and judged; then the compute route (route.mjs: registry,
  // sign-in, meters) and the kill switch, both after the slow CLI call. What cannot be read counts as a refusal.
  // kill: true is the kill switch, a decision the job keeps even if the switch clears before the next read.
  // gpu: the accelerator the next session would use. Its price and what is left of the cap set the session's length.
  let limit = null;
  const colabRefusal = (gpu) => {
    // Only the job's own file counts, so removing that file always closes Colab for the job again.
    const approval = `team/approvals/${spec.id}-colab.json`;
    const granted = () => ownerApprovals(root).find((a) => a.file === approval && a.job === spec.id && a.action === 'colab');
    // An approval holds for the job as it was shown to the owner, up to a number of units.
    const off = () => { const a = granted(); closedByOwner = !(a && a.spec === hash && Number.isFinite(a.maxUnits) && a.maxUnits > 0);
      return closedByOwner ? { reason: `Colab is off for this job until the owner approves it: ${approval} with {"job": "${spec.id}", "action": "colab", "decision": "approve", "maxUnits": a number, "spec": "${hash}"}, committed by the owner${a ? ' (the approval there has no unit cap, or is for another version of the job)' : ''}`, kill: false } : null; };
    const killed = () => { const k = killState(root); return k.killed ? { reason: `kill switch (${k.mode})`, kill: true } : null; };
    try {
      const k = killed(); if (k) return k;
      // The off switch: without the owner's approval of this one job, nothing below is asked, not even the CLI.
      const closed = off(); if (closed) return closed;
      const open = settle(spec, root); if (open) return { reason: open, kill: false };
      const price = gpu && priceOf(gpu, spec, root); if (!price) return { reason: 'no accelerator with a measured price fits this job (Reference/quotas.yaml, colabUnitsPerHour)', kill: false };
      const cap = granted().maxUnits, rest = cap - spentOn(spec.id, root); const seconds = Math.min(minutesOf(spec) * 60, rest * 3600 / price - RESERVE);
      if (!(seconds >= 120)) return { reason: `the ${cap} units approved for this job do not buy another session (${Math.max(0, rest).toFixed(2)} left)`, kill: false };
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
      balance ??= avail.usage.balance; const needs = (seconds + RESERVE) * price / 3600;
      if (avail.usage.balance < needs) return { reason: `the balance of ${avail.usage.balance} units does not cover the ${needs.toFixed(2)} this session may use`, kill: false };
      limit = { seconds, price };
      const rt = route({ id: spec.id, kind: 'compute', compute: spec.compute }, root);
      if (rt.backend !== 'colab') return { reason: rt.reason, kill: rt.kill === true };
      const last = off() || killed(); if (last) return last; // both read again, after the slow CLI call
      return granted().maxUnits === cap ? null : { reason: 'the owner changed the approved units while this was being checked: run the job again', kill: false };
    } catch (e) { return { reason: `the Colab check failed (${short(e)})`, kill: false }; }
  };
  if (runtime !== 'local' && spec.compute !== 'cpu') {
    const no = colabRefusal(chain[0]); why = no ? no.reason : null;
    // A kill queues the job, also when the switch has cleared since: a kill never moves it to the CPU.
    if (no?.kill) { writeEvent({ type: 'job', job: spec.id, status: 'queued', reason: why }, root); return { ok: false, queued: true, reason: why }; }
    if (why) { use = 'local'; if (runtime === 'colab') { writeEvent({ type: 'job', job: spec.id, status: 'queued', ...waits(`Colab asked for and unavailable: ${why}`) }, root); return { ok: false, queued: true, reason: why }; } }
    else use = 'colab';
  } else use = 'local';
  if (use === 'local' && spec.compute !== 'cpu' && !spec.allowCpuFallback) { writeEvent({ type: 'job', job: spec.id, status: 'queued', ...waits(`Colab unavailable (${why || 'this run was asked to stay local'}); the job does not allow the CPU fallback`) }, root); return { ok: false, queued: true, reason: why }; }
  writeEvent({ type: 'job', job: spec.id, status: 'running', worker: use === 'colab' ? 'colab' : 'local_cpu', phase: 'build', correlation_id: cor, reason: why ? `fallback to the local CPU: ${why}` : null }, root);
  const resultFile = join(root, spec.outDir, 'result.json'); const written = () => { try { return statSync(resultFile).mtimeMs; } catch { return null; } }; const before = written();
  const attempts = []; let gi = 0; let failAt = simulateDisconnectAt; let result = null, left = null;
  // An error nobody foresaw ends the job as failed with its reason, never as a job that says "running" for ever.
  // The kill switch in stop mode ends a running attempt (on Colab within one POLL and the call under way).
  try { for (let n = 1; n <= (spec.maxAttempts ?? 4); n++) {
    // A name no other run has: the CLI keeps sessions by name, so a stop could otherwise end an older run's session.
    const session = `crucible-${cor.slice(4)}-${n}`;
    const local = () => localAttempt(spec, root, { failAt, timeoutSec: minutesOf(spec) * 60 });
    let a = await (use === 'colab' ? colabAttempt(spec, root, { gpu: chain[gi], session, failAt, hash, allowed: (gpu) => { const no = colabRefusal(gpu); return no ? { no } : limit; } }) : local());
    // Colab refused just before the session: the job resumes on the CPU like a job refused at the start, or waits.
    if (a.refused && !a.kill) {
      why = a.reason; use = runtime === 'colab' || !spec.allowCpuFallback ? 'queue' : 'local';
      writeEvent({ type: 'heartbeat', job: spec.id, phase: 'build', note: `attempt ${n}: Colab refused (${why}); ${use === 'local' ? 'the local CPU resumes from the checkpoint' : 'the job waits in the queue'}` }, root);
      if (use === 'queue') { result = `Colab refused before attempt ${n}: ${why}`; break; }
      a = await local();
    }
    // Nothing ran and no unit was spent, so no usage row: a kill queues the job with its checkpoint, on either backend
    // (it never moves a job to the CPU), and a folder or driver that could not be written fails it.
    if (a.kill) { use = 'queue'; result = `${a.reason} before attempt ${n}: the job waits with its checkpoint`; break; }
    attempts.push({ attempt: n, runtime: use, ...a });
    if (a.left) left = session; // set before anything that can fail, so the end of the job always names it
    if (a.prepFailed) { result = a.reason; break; }
    recordRun({ task_class: use === 'colab' ? 'colab_compute' : 'local_cpu', agent_id: use === 'colab' ? 'colab' : 'local_cpu', task_id: spec.id, phase: 'build', correlation_id: cor, runtime_seconds: a.seconds || 0, gpu_type: use === 'colab' ? a.accelerator : null, compute_units: use === 'colab' ? a.units ?? 0 : null, gpu_minutes: use === 'colab' && a.accelerator !== 'CPU-highmem' ? (a.seconds || 0) / 60 : null, status: a.code === 0 ? 'success' : 'fail', note: a.reason || (a.code === RESUME ? 'lost runtime (exit 75): resume from the checkpoint' : short(a.stderr || '') || null) }, root);
    // What is counted leaves the note: a session that may still run is counted from here on.
    if (use === 'colab') { const f = openNote(spec, root); if (!a.left) rmSync(f, { force: true }); else writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), at: now().toISOString() }) + '\n'); }
    if (a.lostResult) result = a.reason;
    if (left || a.lostResult) break;
    if (a.stopped) { use = 'queue'; result = `${a.stopped} during attempt ${n}: the job waits with its last checkpoint`; break; }
    if (a.allocFailed) { gi++; if (gi >= chain.length) { use = spec.allowCpuFallback ? 'local' : 'queue'; if (use === 'queue') break; } continue; }
    if (a.code === 0) { result = 'success'; break; }
    if (a.code === RESUME || a.dropped) {
      failAt = null; // the resume must not fail again on purpose: the simulated disconnect happens once
      writeEvent({ type: 'heartbeat', job: spec.id, phase: 'build', note: `attempt ${n} lost its runtime; resuming from the checkpoint` }, root);
      await sleep(Number(process.env.COLAB_BACKOFF_MS) || backoffMs[Math.min(n - 1, backoffMs.length - 1)]);
      continue;
    }
    result = `failed with exit ${a.code}${a.reason ? `: ${a.reason}` : ''}`; break;
  } } catch (e) { use = use === 'queue' ? 'local' : use; result = `the job stopped on an error (${short(e)})`; }
  // A session that may still run is the last word, also over a finished job: its result is kept, and somebody must look.
  if (left) { use = 'colab'; result = `the Colab session ${left} may still be running and using units: run "colab sessions" and stop it by hand${attempts.at(-1)?.code === 0 ? ' (the job itself finished; its result is kept)' : result ? ` (${result})` : ''}`; }
  const ok = result === 'success';
  // What the server says is left, before and after. ponytail: it may lag behind the sessions, so the ledger keeps the estimate.
  let units; if (attempts.some((a) => a.units !== undefined)) { const u = colab(['usage'], { timeoutSec: 60 }); units = { estimated: Math.round(attempts.reduce((s, a) => s + (a.units || 0), 0) * 10000) / 10000, balanceBefore: balance, balanceAfter: (u.ok && parseColabUsage(u.out)?.balance) ?? null }; }
  // Only a finished attempt has a result; a file this run did not write, from an earlier run of the job, is not its result.
  let out = null; if (attempts.at(-1)?.code === 0 && written() !== before) try { out = JSON.parse(readFileSync(resultFile, 'utf8')); } catch { /* no result */ }
  writeEvent({ type: 'job', job: spec.id, status: ok ? 'review' : use === 'queue' ? 'queued' : 'failed', reason: ok ? null : result || 'attempts used up', correlation_id: cor }, root);
  return { ok, queued: use === 'queue', job: spec.id, correlation_id: cor, runtime: use, fallbackReason: why, reason: ok ? null : result || 'attempts used up', attempts: attempts.map(({ stderr, ...x }) => x), result: out, ...(units ? { units } : {}), ...(ok ? { files: spec.outDir } : {}) };
}

// The menu, as text.
export function menu(root = ROOT) {
  const more = existsSync(join(root, CATALOG)) ? JSON.parse(readFileSync(join(root, CATALOG), 'utf8')).elsewhere || {} : {};
  return [...Object.entries(catalog(root)).map(([k, e]) => `${k}: ${e.does}\n  files: ${e.types.join(', ')}\n  ${e.choose}\n  node scripts/team-route.mjs colab make ${k} <file...> [--minutes n]`), ...Object.entries(more).map(([k, v]) => `${k}: ${v}`)].join('\n\n');
}
// What the paid run may cost, and what the owner has to do for it. Nothing is asked of Colab.
export function quote(spec, root = ROOT, file = '<job.yaml>', link = null) {
  validateJob(spec, root); if (spec.compute === 'cpu') return `Free: this job runs on this computer. node scripts/team-route.mjs colab run ${file}`;
  const chain = chainFor(spec, root); if (!chain.length) return 'No accelerator with a measured price fits this job, so it cannot run on Colab.';
  const gpu = chain[0], price = priceOf(gpu, spec, root), units = spec.units ?? Math.ceil((minutesOf(spec) * 60 + RESERVE) * price / 360) / 10, spent = spentOn(spec.id, root);
  const mb = (spec.inputs || []).reduce((s, i) => s + statSync(join(root, i.path)).size, 0) / 1048576;
  const minutes = Math.floor(Math.min(minutesOf(spec) * 60, units * 3600 / price - RESERVE) / 60);
  return [`Colab ${gpu}: at most ${units} compute units, which buy ${minutes} minutes of work (${price} units an hour as measured, ${RESERVE / 60} minutes kept for the end).${spent ? ` Used so far: ${spent.toFixed(2)}.` : ''}`,
    'How long this job really takes on Colab is not known before its first run. It stops when it is done, and only the time used is charged.',
    ...(spec.inputs ? [`It sends ${spec.inputs.length} file(s), ${mb.toFixed(1)} MB, to a Google machine that is deleted afterwards.`] : []),
    ...(Object.keys(spec.env || {}).length ? [`It also sends the value of ${Object.values(spec.env).join(', ')}.`] : []),
    ...(link ? [`Approve (the owner's own commit): ${link(units, jobHash(spec, root))}`] : []), `Then: node scripts/team-route.mjs colab run ${file}`].join('\n');
}
// Makes a job from the menu out of files the user named: neutral copies in media-out/colab/<id>/in/ (the repository is
// public, and file names could reach an event), free.yaml for this computer and gpu.yaml for Colab.
export function make(name, files, { root = ROOT, minutes = 60 } = {}) {
  const e = catalog(root)[name]; if (!e) throw new Error(`no job ${name} on the menu (colab jobs)`);
  if (!files.length) throw new Error('name the file or files');
  const kept = (loadConfig('ccx/policy.json', root).privacy?.excludePaths || []).map((p) => p.replace(/\/+$/, '').toLowerCase());
  for (const f of files) {
    if (!statSync(f, { throwIfNoEntry: false })?.isFile()) throw new Error(`not a file: ${f}`);
    if (kept.some((p) => [resolve(f), realpathSync(f)].some((x) => (x.split(sep).join('/').toLowerCase() + '/').includes(`/${p}/`)))) throw new Error('that file is in a private folder: it never goes into a job');
    if (!e.types.includes(extname(f).slice(1).toLowerCase())) throw new Error(`${name} takes ${e.types.join(', ')}`);
  }
  let id; do id = `${name}-${now().toISOString().slice(0, 10).replace(/-/g, '')}-${rid(3)}`; while (redactText(id, root) !== id);
  const dir = `media-out/colab/${id}`; mkdirSync(join(root, dir, 'in'), { recursive: true });
  const names = {}; const inputs = files.map((f, n) => {
    const stem = String(n + 1).padStart(2, '0'); let to = `${dir}/in/${stem}${extname(f).toLowerCase()}`;
    // Only the sound of a recording is needed for captions, so only that goes in: smaller, and no faces.
    const sound = e.soundOnly && spawnSync('ffmpeg', ['-v', 'error', '-y', '-protocol_whitelist', 'file', '-i', resolve(f), '-vn', '-ac', '1', '-ar', '16000', join(root, dir, 'in', `${stem}.flac`)], { encoding: 'utf8', timeout: 600000 }).status === 0;
    if (sound) to = `${dir}/in/${stem}.flac`; else if (e.soundOnly) throw new Error('the sound could not be taken out of that file (is ffmpeg installed?); the recording itself never goes in'); else copyFileSync(f, join(root, to));
    names[basename(to)] = resolve(f); return { path: to, sha256: sha256(readFileSync(join(root, to))) };
  });
  writeFileSync(join(root, dir, 'names.json'), JSON.stringify(names, null, 2) + '\n');
  const base = { script: e.script, inputs, checkpointEvery: e.checkpointEvery };
  const free = { id: `${id}-free`, compute: 'cpu', ...base, args: e.cpuArgs, checkpointDir: `${dir}/free-ckpt`, outDir: `${dir}/free-out`, maxMinutes: MAX_MINUTES };
  const gpu = { id, compute: 'gpu', allowCpuFallback: false, ...base, args: e.gpuArgs, checkpointDir: `${dir}/ckpt`, outDir: `${dir}/out`, maxMinutes: minutes, accelerators: e.accelerators };
  const price = priceOf(chainFor(gpu, root)[0], gpu, root); if (price) gpu.units = Math.ceil((minutes * 60 + RESERVE) * price / 360) / 10;
  validateJob(free, root); writeFileSync(join(root, dir, 'free.yaml'), JSON.stringify(free, null, 2) + '\n');
  let paid = null; try { validateJob(gpu, root); writeFileSync(join(root, dir, 'gpu.yaml'), JSON.stringify(gpu, null, 2) + '\n'); paid = gpu; } catch (x) { paid = x.message; }
  return { id, dir, free, gpu: paid };
}
