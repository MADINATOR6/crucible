// Shared core for scripts/team-route.mjs: config, the grow-only event store, redaction, ids, kill switch.
// No dependencies: Node's standard library only (Node 22 or later).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, renameSync, appendFileSync, rmdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';

// A path git prints loses its line ending only: a folder may end in a space ("work ") or, outside Windows, a carriage
// return ("work\r"), and stripping more named its sibling. Git ends its lines with \n alone; \r\n is taken on Windows.
export const gitLine = (s) => String(s).replace(process.platform === 'win32' ? /\r?\n$/ : /\n$/, '');
export function gitRoot(cwd = process.cwd()) {
  try { return gitLine(execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); }
  catch { return cwd; }
}
export const ROOT = process.env.TEAM_ROOT || gitRoot();
export const now = () => (process.env.TEAM_NOW ? new Date(process.env.TEAM_NOW) : new Date());
export const sha256 = (text) => createHash('sha256').update(text).digest('hex');
export const rid = (n = 4) => randomBytes(n).toString('hex');

// JSON-compatible YAML: # lines may stand only above the opening brace (the registry's own rule).
export function loadConfig(rel, root = ROOT) {
  const text = readFileSync(join(root, rel), 'utf8');
  const start = text.indexOf('{');
  if (start < 0) throw new Error(`${rel}: no opening brace`);
  for (const line of text.slice(0, start).split('\n')) {
    if (line.trim() && !line.startsWith('#')) throw new Error(`${rel}: only # lines may stand above the opening brace`);
  }
  try { return JSON.parse(text.slice(start)); }
  catch (e) { throw new Error(`${rel}: ${e.message} (comments may stand only above the opening brace)`); }
}

// Canonical JSON (sorted keys): the same value always gives the same text and hash.
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  return JSON.stringify(value === undefined ? null : value);
}

const secretPatterns = new Map();
function patterns(root = ROOT) {
  if (!secretPatterns.has(root)) {
    // Without the list nothing would be hidden or found, so what needs it stops instead.
    let list; try { list = JSON.parse(readFileSync(join(root, 'ccx/policy.json'), 'utf8')).redaction.patterns; } catch { list = null; }
    if (!Array.isArray(list) || !list.length) throw new Error('the secret patterns in ccx/policy.json cannot be read: nothing is written or passed without them');
    // ccx's patterns are .NET regexes: a leading (?i) is .NET's case-insensitive switch, which JavaScript spells as a flag.
    secretPatterns.set(root, list.map((p) => (p.startsWith('(?i)') ? new RegExp(p.slice(4), 'gi') : new RegExp(p, 'g'))));
  }
  return secretPatterns.get(root);
}
// Fresh copies without the g flag, for .test(), which would otherwise carry lastIndex from one call to the next.
export const secretRegexes = (root = ROOT) => patterns(root).map((re) => new RegExp(re.source, re.flags.replace('g', '')));
// Agent author addresses are public by design; any other address is treated as private.
const PUBLIC_EMAIL = /^(noreply@anthropic\.com|[0-9]+\+[a-z0-9-]+(\[bot\])?@users\.noreply\.github\.com)$/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE = /(?<![\w.])(?:\+?61[ -]?|0)4\d{2}[ -]?\d{3}[ -]?\d{3}(?!\d)/g;
export function redactText(text, root = ROOT) {
  if (typeof text !== 'string') return text;
  // The patterns that know the markers run last, over what everything else left: so they only ever hide more. Run before
  // the addresses and phone numbers, one could take part of a number and leave the rest unknown to PHONE.
  const list = patterns(root), late = (re) => re.source.includes('\\[REDACTED');
  let out = text;
  for (const re of list) if (!late(re)) out = out.replace(re, '[REDACTED:secret]');
  out = out.replace(EMAIL, (m) => (PUBLIC_EMAIL.test(m) ? m : '[REDACTED:email]'));
  out = out.replace(PHONE, '[REDACTED:phone]');
  for (const re of list) if (late(re)) out = out.replace(re, '[REDACTED:secret]');
  return out;
}
export function redactValue(value, root = ROOT) {
  if (typeof value === 'string') return redactText(value, root);
  if (Array.isArray(value)) return value.map((v) => redactValue(v, root));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactValue(v, root)]));
  return value;
}

// The GitHub owner/name of origin, and the checked-out branch.
export function repoInfo(root = ROOT) {
  const url = tryGit(['remote', 'get-url', 'origin'], root);
  const m = url.ok ? url.out.trim().match(/([^/:]+)\/([^/]+?)(?:\.git)?$/) : null;
  const branch = tryGit(['rev-parse', '--abbrev-ref', 'HEAD'], root);
  return { slug: m ? `${m[1]}/${m[2]}` : null, branch: branch.ok ? branch.out.trim() : 'HEAD' };
}
export const eventsDir = (root = ROOT) => process.env.TEAM_EVENTS_DIR || join(root, 'team', 'events');
export const correlationId = () => 'cor-' + rid(6);

// One file per event: two machines that each add events merge in git without a conflict, and status is a pure
// function of the union. Events are never edited; a later event supersedes an earlier one.
// ponytail: the sequence keeps write order for events one process writes in the same millisecond. Two machines in the
// same millisecond stay in random order: they are concurrent, and a store merged through git has no global sequencer.
let eventSeq = 0;
export function writeEvent(fields, root = ROOT) {
  const at = fields.at || now().toISOString();
  eventSeq += 1;
  const id = `${at.replace(/[-:]/g, '').replace(/\.\d+/, '').slice(0, 16)}-${String(eventSeq).padStart(6, '0')}-${rid(4)}`;
  const record = redactValue({ id, at, ...fields }, root);
  const text = JSON.stringify(record);
  if (text.length > 8192) throw new Error(`event ${fields.type} is ${text.length} bytes: events hold summaries, never logs or file contents`);
  const dir = eventsDir(root);
  mkdirSync(dir, { recursive: true });
  const tmp = join(dir, `.${id}.tmp`);
  writeFileSync(tmp, text + '\n');
  renameSync(tmp, join(dir, `${id}.json`));
  return record;
}
export function readEvents(root = ROOT) {
  const dir = eventsDir(root);
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    try { out.push(JSON.parse(readFileSync(join(dir, name), 'utf8'))); } catch { out.push({ id: name, type: 'unreadable', at: null }); }
  }
  const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  return out.sort((a, b) => cmp(String(a.at), String(b.at)) || cmp(String(a.id), String(b.id)));
}

// Append-only JSONL (usage ledger, experience log): rows are never rewritten; corrections are new rows.
export function appendJsonl(rel, row, root = ROOT) {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, JSON.stringify(redactValue(row, root)) + '\n');
  return row;
}
export function readJsonl(rel, root = ROOT) {
  const file = join(root, rel);
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').filter((l) => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { return { unreadable: true, line: i + 1 }; }
  });
}

// An idempotency key names one external action (branch, PR, email, Colab job): a retry with the same key finds
// the earlier "done" event and does nothing.
export const idempotencyKey = (action, ...parts) => 'idem-' + sha256(canonical([action, ...parts])).slice(0, 24);
export function findAction(key, events) {
  return events.filter((e) => e.type === 'action' && e.key === key).pop() || null;
}
export async function once(key, fields, fn, root = ROOT) {
  const prior = findAction(key, readEvents(root));
  if (prior && prior.status === 'done') return { skipped: true, prior };
  writeEvent({ type: 'action', key, status: 'started', ...fields }, root);
  const result = await fn();
  writeEvent({ type: 'action', key, status: 'done', ...fields, result: summarise(result) }, root);
  return { skipped: false, result };
}
const summarise = (v) => (typeof v === 'string' ? v.slice(0, 300) : v && typeof v === 'object' ? JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'string' ? x.slice(0, 300) : x))) : v);

export function killState(root = ROOT, policy = null) {
  if (process.env.TEAM_KILL) return { killed: true, mode: process.env.TEAM_KILL === 'drain' ? 'drain' : 'stop', reason: 'TEAM_KILL is set', source: 'env' };
  const file = join(root, 'team', 'KILL');
  if (existsSync(file)) {
    const text = readFileSync(file, 'utf8');
    return { killed: true, mode: /^\s*mode:\s*drain\b/im.test(text) ? 'drain' : 'stop', reason: (text.split('\n').find((l) => l.trim() && !/^\s*mode:/i.test(l)) || 'team/KILL exists').trim().slice(0, 200), source: 'team/KILL' };
  }
  return { killed: false };
}

// opts.env adds variables for this one git call (GIT_INDEX_FILE for a throwaway index); opts.buffer returns the bytes
// as git wrote them (a patch of a file that is not UTF-8 stays byte for byte).
export function git(args, cwd = ROOT, opts = {}) {
  // A program that git's settings or environment name for diffs (GIT_EXTERNAL_DIFF, diff.external, textconv) could leave
  // changes out, so git makes every diff itself.
  const d = args.findIndex((a) => !a.startsWith('-')); if (args[d] === 'diff') args = [...args.slice(0, d + 1), '--no-ext-diff', '--no-textconv', ...args.slice(d + 1)];
  return execFileSync('git', args, { cwd, encoding: opts.buffer ? 'buffer' : 'utf8', stdio: ['ignore', 'pipe', opts.quiet ? 'ignore' : 'pipe'], maxBuffer: 64 * 1024 * 1024, env: opts.env ? { ...process.env, ...opts.env } : process.env });
}
export function tryGit(args, cwd = ROOT, opts = {}) {
  try { return { ok: true, out: git(args, cwd, { ...opts, quiet: true }) }; } catch (e) { return { ok: false, out: String(e.stdout || ''), code: e.status }; }
}
// Names git lists with -z, from its bytes. A name that is no UTF-8 cannot be told from another such name, nor handed back
// to git, so it stops the caller.
export function gitNames(bytes) {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes).split('\0'); } catch { throw new Error('a file name here is not UTF-8: rename that file (`git status` shows it with a backslash and numbers), then try again'); }
}
// The Colab CLI's login is one file that every program of this user can read (keyrings.alt; Re-auth.md). An agent and a
// job never need it, so they start with an empty file in its place: a bind mount in a mount namespace of their own, which
// ends with them. When that cannot be set up, the program is not started. The starter says "ok" on file descriptor 3 just
// before the program takes its place, and the error when the program cannot start; readStart reads that. hidden is null
// when there is no login here, and then cmd is the command as it was.
// ponytail: it takes away the easy read, not the power: a program that runs as root with no sandbox can undo the mount.
// Upgrade: a user account per agent.
export const colabLogin = () => join(process.env.XDG_DATA_HOME || join(process.env.HOME || '/nonexistent', '.local', 'share'), 'python_keyring', 'keyring_pass.cfg');
const STARTER = `import os, subprocess, sys
os.set_inheritable(3, False)
try:
    subprocess.run(["mount", "--bind", "/dev/null", sys.argv[1]], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    assert os.path.getsize(sys.argv[1]) == 0
    os.write(3, b"ok")
    os.execvp(sys.argv[2], sys.argv[2:])
except BaseException as e:
    os.write(3, ("error: " + (getattr(e, "strerror", None) or "the Colab login could not be hidden")).encode())
    os._exit(127)`;
export function withoutColabLogin(cmd) {
  const file = colabLogin(); if (process.platform !== 'linux' || !existsSync(file)) return { cmd, hidden: null };
  return { cmd: ['unshare', '--mount', 'python3', '-I', '-c', STARTER, file, ...cmd], hidden: true };
}
// What the starter said: whether the login was hidden, and why the program did not start (null when it did).
export const readStart = (said) => ({ hidden: said.startsWith('ok'), error: said === 'ok' ? null : /error: (.*)/s.exec(said)?.[1] || 'the Colab login could not be hidden' });
// One caller at a time for a read-then-write on a shared file (the Dots slot rows): an atomic mkdir of
// team/locks/<name>, held only while fn runs. A caller waits up to waitMs, then fails rather than write unlocked.
// ponytail: a lock left by a crashed caller is never taken over (removing it safely needs the holder's pid and a host
// id); the error names it so a person can remove it. Upgrade: a pid file and a liveness check before a takeover.
export function withLock(name, fn, root = ROOT, { waitMs = 15000 } = {}) {
  const dir = join(root, 'team', 'locks', name); mkdirSync(dirname(dir), { recursive: true });
  const until = Date.now() + waitMs; const pause = new Int32Array(new SharedArrayBuffer(4));
  for (;;) {
    try { mkdirSync(dir); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      if (Date.now() > until) { let age = '?'; try { age = Math.round((Date.now() - statSync(dir).mtimeMs) / 1000); } catch { /* gone meanwhile */ } throw new Error(`team/locks/${name} is held (for ${age} s): if no other team-route command is running, remove that folder and try again`); }
      Atomics.wait(pause, 0, 0, 20 + Math.floor(Math.random() * 30));
    }
  }
  try { return fn(); } finally { try { rmdirSync(dir); } catch { /* already removed by a person */ } }
}
export const days = (n) => n * 86400000;
export const hours = (n) => n * 3600000;
