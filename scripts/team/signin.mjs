// Sign-in checks (AUTH-1). Before the run hook starts Codex or Antigravity, and before a Colab job, the agent's own CLI is
// asked whether it is signed in in this container. A missing sign-in never fails the task: the job waits in the queue, an
// auth event records it, the Cockpit Inbox shows one "re-auth needed" line per agent and container, and route skips the
// agent here until a later check finds it signed in or the record is 24 hours old (the run hook asks again before every
// start, so an agent whose check says it is not signed in never starts). A probe's output is never stored: agy's names
// the signed-in account.
// A check that gets no usable answer (CLI absent, hung, or new wording) also queues the job: the run would not be safe to
// start. ponytail: a sign-in that expires between this check and the agent's own start still fails that one run (the run
// hook records it as failed); upgrade: the agent CLIs' own exit codes for an expired token, once they document them.
import { spawnSync } from 'node:child_process';
import { hostname } from 'node:os';
import { ROOT, readEvents, writeEvent, now, hours, sha256 } from './core.mjs';

export const REAUTH_DOC = 'Reference/Re-auth.md';
// An auth record older than this says nothing about the container any more: a cloud container lives less than a day.
export const AUTH_MAX_AGE_HOURS = 24;
// The container in events: a hash of its host name, so a container matches its own records without naming the machine.
export const hostKey = () => sha256(hostname()).slice(0, 12);

const NOT_SIGNED_IN = /not (?:logged|signed) in|(?:logged|signed) out|login required/i;
// A sign-out message wins over the exit code: "Not logged in" contains "logged in", and a CLI may exit 0 while it says it.
function ask(label, bin, args, okText) {
  const r = spawnSync(bin, args, { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.error) return { state: 'error', reason: r.error.code === 'ENOENT' ? `${label}: the CLI is not installed here` : r.error.code === 'ETIMEDOUT' ? `${label} did not answer in 30 s` : `${label} could not start (${r.error.code})` };
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  if (NOT_SIGNED_IN.test(out)) return { state: 'missing', reason: `${label}: not signed in` };
  if (r.status === 0 && okText.test(out)) return { state: 'ok' }; // the signed-in answer must say so
  return { state: 'error', reason: `${label}: exit ${r.status} and an answer this check does not know` };
}
// Codex and Antigravity answer ok, missing or error (the CLI is absent, hung or said something this check does not know);
// only ok lets the run hook start them. Colab's answer is ok, missing or unknown: unknown is a reason other than the
// sign-in (colab run and the compute route already fall back for those), and it is not recorded.
// ponytail: on Windows, spawnSync finds `codex` only as codex.cmd, which needs a shell, so the probe answers error there and
// the run waits; the run hook is the cloud path (ccx starts agents on the PC). Upgrade: codex.cmd with shell: true on win32.
export const PROBES = {
  'codex-cli': () => ask('codex login status', process.env.CODEX_BIN || 'codex', ['login', 'status'], /^logged in\b/im),
  'antigravity-cli': () => ask('agy login --status', process.env.AGY_BIN || 'agy', ['login', '--status'], /^signed in as\b/im),
  colab: async () => {
    const { colabAvailable } = await import('./colab.mjs');
    return colabAnswer(colabAvailable());
  },
};
// colabAvailable() says why Colab cannot be used; only "not signed in" is a missing sign-in.
export const colabAnswer = (avail) => (avail.ok ? { state: 'ok' } : /not signed in/i.test(avail.reason || '') ? { state: 'missing', reason: avail.reason } : { state: 'unknown', reason: avail.reason || null });
export const probe = async (worker) => (PROBES[worker] ? PROBES[worker]() : { state: 'unknown', reason: `no sign-in check for ${worker}` });

// The newest auth record for a worker in this container, while it is recent enough to count. readEvents orders events by
// their time, not their file names, so the last match is the newest (two in one millisecond keep the order of their ids).
export function signinState(worker, events, { host = hostKey(), at = now() } = {}) {
  let last = null;
  for (const e of events) if (e.type === 'auth' && e.worker === worker && e.host === host) last = e;
  if (!last || at.getTime() - Date.parse(last.at) > hours(AUTH_MAX_AGE_HOURS)) return { state: 'unknown', since: null };
  return { state: last.state, since: last.at, reason: last.reason || null };
}
// A probe's answer becomes an event only when it changes this container's record, so a signed-in agent adds no event per run.
export function noteSignin(worker, answer, root = ROOT, { host = hostKey(), at = now() } = {}) {
  if (!['ok', 'missing', 'error'].includes(answer.state)) return null;
  if (signinState(worker, readEvents(root), { host, at }).state === answer.state) return null;
  return writeEvent({ type: 'auth', worker, host, state: answer.state, reason: answer.reason || null, steps: `${REAUTH_DOC}#${worker}` }, root);
}
// Why the run hook must not start this agent in this container now, or null. Asked before the first start and before
// each retry; the answer is recorded (noteSignin), so the Inbox and route see it too.
export async function signinBlock(worker, root = ROOT) {
  if (!PROBES[worker]) return null;
  const a = await probe(worker); noteSignin(worker, a, root);
  if (a.state === 'missing') return `re-auth needed: ${worker} is not signed in in this container (${a.reason}); steps: ${REAUTH_DOC}#${worker}`;
  if (a.state === 'error') return `sign-in check failed: ${worker} gave no usable answer in this container (${a.reason}); steps: ${REAUTH_DOC}#${worker}`;
  return null;
}
// Every probe this container has, recorded; the signin command prints the result.
export async function checkAll(root = ROOT, workers = Object.keys(PROBES)) {
  const out = [];
  for (const w of workers) { const a = await probe(w); noteSignin(w, a, root); out.push({ worker: w, state: a.state, reason: a.reason || null, steps: ['missing', 'error'].includes(a.state) ? `${REAUTH_DOC}#${w}` : null }); }
  return out;
}
