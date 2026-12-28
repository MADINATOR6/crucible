// Evidence gate for one slice of team work: the report contract, owned paths, size caps, risk tier, private data,
// the verify commands at the slice commit, a test that fails on the base, a review by a different maker, and a
// conflict-free merge. It decides eligibility for the integration branch; merging to main stays the owner's.
import { existsSync, readFileSync, mkdtempSync, rmSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { ROOT, git, gitNames, tryGit, sha256, readEvents, writeEvent, now } from './core.mjs';
import { registry, policy } from './route.mjs';
import { scanDiff, scanText, protectedPaths, ownedUnder, shellList, commandAt, RESERVED, scriptsIn, saidTo, SHELL } from './guard.mjs';
import { ownerApprovals } from './usage.mjs';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Lines inside a fenced block are quoted output (another agent's report, a log), never this report's own fields or
// headings.
const FENCE = /^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm;
const unfenced = (text) => text.replace(FENCE, '');
const field = (text, name) => { const m = unfenced(text).match(new RegExp('^' + esc(name) + '[ \\t]*(.*)$', 'm')); return m ? m[1].trim() : null; };
export function section(text, heading) {
  const fenced = [...text.matchAll(FENCE)].map((m) => [m.index, m.index + m[0].length]);
  const outside = (i) => !fenced.some(([a, b]) => i >= a && i < b);
  const start = [...text.matchAll(new RegExp('^' + esc(heading) + '[ \\t]*$', 'gm'))].map((m) => m.index).find(outside);
  if (start === undefined) return '';
  const from = start + heading.length;
  const next = [...text.matchAll(/^## /gm)].map((m) => m.index).find((i) => i >= from && outside(i));
  return text.slice(from, next === undefined ? text.length : next);
}

// ---- report contract -------------------------------------------------------------------------------------------------
// HANDOFF.md, Report format: "Untested: <items> - <next owner>". Also read: "(<who>)" and "Next owner: <who>", where who
// is the owner, the user, the integrator, an agent or a worker in the registry. "file ownership checks" names nobody.
const WHO = ['owner', 'user', 'integrator', 'reviewer', 'launcher', 'claude', 'codex', 'gemini', 'antigravity', 'dots', 'duet', 'colab'];
// "Next owner:" counts only with a known name after it (an agent, a worker id, the owner, the user ...): "Next owner:"
// alone, or "Next owner: none", names nobody. After " - " or "(", the who must end there (at the end, before a mark or a
// small word such as to, and, with, on, or "will run"), and "(..., <who>)" must close on it: "smoke - user interface",
// "(user interface)" and "(logged-in user)" name nobody. A "Next owner:" left empty, or none, at the end of the line names nobody,
// whatever stands before it.
const ENDS = '(?=\\s*(?:$|[.,;:!?/()\\[\\]&+]|(?:to|and|or|with|on|in|at|for|after|before|by|when|once|if|via|then|next)\\b|(?:will|must|should|can|has to|needs to|is to)\\s+(?:re-?)?(?:run|check|test|do|verify|confirm|try|review|read|finish|handle|take|look|repeat|measure)\\b))';
export function namesNextOwner(untested, reg = { workers: {} }) {
  const who = `(?:the\\s+)?(?:${[...WHO, ...Object.keys(reg.workers || {})].map(esc).join('|')})\\b`;
  if (/\bnext owners?\b\s*[:\-–—]?\s*\(?\s*(?:none|nobody|no one|n\/a|unknown|tbd|\?|[-–—])?[\s.)]*$/i.test(untested)) return false;
  return new RegExp(`\\bnext owners?\\b\\s*[:\\-–—]?\\s*\\(?\\s*${who}`, 'i').test(untested)
    || new RegExp(`(?:\\s[-–—]\\s*|\\()${who}${ENDS}`, 'i').test(untested)
    || new RegExp(`[,;(/]\\s*(?:(?:and|or|then|by|for|next|owner)\\s+)*${who}\\s*\\)`, 'i').test(untested);
}
export function checkReport(text, reg = registry(), { slice = false, root = ROOT } = {}) {
  const c = reg.reportContract; const errors = [];
  for (const h of c.requiredHeadings) if (!new RegExp('^' + esc(h) + '\\s*$', 'm').test(unfenced(text))) errors.push(`missing heading ${h}`);
  for (const l of c.requiredLines) if (!field(text, l)) errors.push(`missing line "${l} <value>"`);
  const status = field(text, 'Status:');
  if (status && !c.statusValues.includes(status.split(/[\s(]/)[0])) errors.push(`Status "${status}" is not one of ${c.statusValues.join(', ')}`);
  const worker = field(text, 'Worker:');
  if (worker && !reg.workers[worker] && !reg.computeBackends?.[worker]) errors.push(`Worker "${worker}" is not in Reference/Agent_Registry.yaml`);
  if (c.needsCodeBlock && !/```[^\n]*\n[\s\S]*?\n```/.test(section(text, '## Checks'))) errors.push('## Checks holds no fenced block of command output');
  const untested = field(text, 'Untested:');
  if (untested && !/^none\b/i.test(untested) && !namesNextOwner(untested, reg)) errors.push('Untested: names no next owner: end the line with " - <who>", or write "(<who>)" or "Next owner: <who>", where <who> is the owner, the user, the integrator, an agent or a worker id (HANDOFF.md, Report format)');
  if (slice) {
    if (!field(text, 'Branch:')) errors.push('missing line "Branch: <the slice branch>"');
    const commit = field(text, 'Commit:');
    if (!commit) errors.push('missing line "Commit: <sha or integrator>"');
    else if (commit !== 'integrator' && !/^[0-9a-f]{7,40}$/.test(commit)) errors.push(`Commit "${commit}" is not a SHA or "integrator"`);
  }
  for (const h of scanText(text, root)) errors.push(`the report holds ${h.kind === 'secret' ? 'a secret-like value' : `private data (${h.kind})`}`);
  return { ok: errors.length === 0, errors, fields: { status, worker, untested, branch: field(text, 'Branch:'), commit: field(text, 'Commit:') } };
}

// ---- doc check: every link, path and command in the doc is real --------------------------------------------------------
// Folders that appear only when something writes to them (team/approvals on the owner's first approval).
const RUNTIME = /^(media-out|Status|team\/(?:logs|events|approvals|handoffs|locks)|node_modules)\//;
const TOP = /^(scripts|Reference|tools|ccx|colab|team|handoffs|tasks|Cockpit|archive|\.claude|\.agents|\.codex|\.obsidian)\//;
const ROOT_FILES = /^(AGENTS|CLAUDE|HANDOFF|TASK|LESSONS|FRICTION|MEMORY|EXTERNAL-TOOLS|GEMINI|README|Start Here)\.md$/;
export function checkDoc(rel, root = ROOT, { commands = [] } = {}) {
  const errors = []; const file = join(root, rel);
  if (!existsSync(file)) return { ok: false, errors: [`${rel} does not exist`], checked: 0 };
  const text = readFileSync(file, 'utf8'); let checked = 0;
  const exists = (p) => existsSync(join(root, p));
  if (!/^# /m.test(text)) errors.push('no top heading');
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    const p = normalize(join(dirname(rel), decodeURIComponent(target))).replace(/\\/g, '/');
    checked++; if (!exists(p)) errors.push(`link ${m[1]} does not resolve`);
  }
  const tokens = new Set();
  for (const m of text.matchAll(/`([^`\n]+)`/g)) for (const t of m[1].split(/\s+/)) tokens.add(t);
  for (const block of text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)) for (const t of block[1].split(/\s+/)) tokens.add(t);
  for (let t of tokens) {
    t = t.replace(/^["'(]+|["'),;:.]+$/g, '').replace(/\\/g, '/').replace(/^\.\//, ''); // "(scripts/x.mjs)." reads as the path
    if (!t || /[<>*$%{}~]/.test(t) || RUNTIME.test(t)) continue;
    if (TOP.test(t) || ROOT_FILES.test(t)) { checked++; if (!exists(t.replace(/\/$/, ''))) errors.push(`path ${t} does not exist in the repo`); }
  }
  if (commands.length) for (const m of text.matchAll(/node scripts\/team-route\.mjs ([a-z][a-z-]*)/g)) { checked++; if (!commands.includes(m[1])) errors.push(`team-route has no command "${m[1]}"`); }
  for (const h of scanText(text, root)) errors.push(`the doc holds ${h.kind === 'secret' ? 'a secret-like value' : `private data (${h.kind})`}`);
  return { ok: errors.length === 0, errors, checked };
}

// ---- change facts ----------------------------------------------------------------------------------------------------------
export const isOwned = (path, owns) => owns.some((o) => path === o || (o.endsWith('/') && path.startsWith(o)));
// A verify command that checks nothing, read as sh runs it: the commands in order with ; && || | & between them, so exit
// ends the list (inside ( ), a pipeline or before &, only that subshell), a command after a failed && never runs, nor
// does the rest of its pipeline, false only sets the status, and ! turns the status of its pipeline round.
// Anything but true, :, echo, printf, false and exit that would run counts as a check, as do the commands of a
// bash -c script, an eval or a "$(...)" it runs. A line sh would not read is refused too.
// ponytail: if, while and case are read as their commands in order (`if false; then npm test; fi` counts as a check),
// and the gate cannot tell whether a real command checks the slice: the reviewer reads the verify list.
const NOOP = /^(?:true|:|echo|printf)$/;
// Behind a status that cannot be worked out (a sum), && and || end the reading: what stands there may or may not run, and an
// exit in it may end the list, so nothing from there on counts as a check.
export const checksNothing = (cmd) => { const r = runList(shellList(String(cmd)), 0); return !r || !r.real; };
const opens = (it) => it === '(' || it === '{';
// The index of the ) or } that closes the group open at k.
const closing = (items, k) => { let d = 0; for (let j = k + 1; j < items.length; j++) { if (opens(items[j])) d++; else if ((items[j] === ')' || items[j] === '}')) { if (!d) return j; d--; } } return items.length; };
// shellList leaves { and } as words of their commands; here they stand alone, as ( and ) do.
const braced = (items) => {
  let open = 0; const split = (it) => {
    if (typeof it === 'string') return [it];
    if (it[0] === '}' && open) { open--; return ['}']; }
    const at = it.findIndex((w) => !RESERVED.has(w) || w === '{'); if (it[at] !== '{') return [it];
    open++; const rest = Object.assign(it.slice(at + 1), { subs: it.subs, either: it.either, stdin: it.stdin });
    return [...(at ? [it.slice(0, at)] : []), '{', ...(rest.length || rest.subs || rest.stdin != null ? split(rest) : [])];
  };
  return items && items.flatMap(split);
};
const turned = (status) => (status === null ? null : status ? 0 : 1);
function runList(list, depth, from = 0) { // from: the status before it, which a bare exit in an eval gives back
  const items = braced(list); if (!items) return null;
  if (!items.length) return { real: false, status: 0 };
  let status = from, before = from, run = true, neg = false;
  // For each open group its pipeline's !, the status before it, where it closes, and whether it is a shell of its own: ( ) is, and so is a { } in a pipeline or before &.
  const groups = [];
  const inner = (script, from = 0) => (depth < 3 ? runList(shellList(script), depth + 1, from) : { real: false, status: null, ended: true }); // deeper is not read: an exit there may end the list
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    if (typeof it === 'string') {
      if (!['(', ')', '{', '}', '|'].includes(it)) neg = false; // a ! holds for its own pipeline
      if (it === '&&' || it === '||') { if (status === null) return { real: false, status, ended: true }; run = (it === '&&') === (status === 0); }
      else if (it === '(' || it === '{') {
        const end = closing(items, k), own = it === '(' || items[k - 1] === '|' || ['|', '&'].includes(items[end + 1]);
        if (run) { if (items[k - 1] === '|') status = before; else before = status; groups.push({ neg, before, end, own }); neg = false; } else k = end;
      } else if (it === ')' || it === '}') { if (groups.length) { ({ neg, before } = groups.pop()); if (neg && items[k + 1] !== '|') status = turned(status); run = true; } }
      else if (it !== '|') run = true;
      continue;
    }
    if (!run) continue;
    if (it.either) return { real: false, status: null, ended: true }; // shells differ in what runs there: nothing from here on counts
    // The status of a pipeline is its last command's; a ! before its first command turns it round.
    const piped = items[k - 1] === '|', pipes = items[k + 1] === '|';
    if (!piped) { before = status; neg = false; for (const w of it) { if (w !== '!') break; neg = !neg; } }
    const set = (x) => { status = neg && !pipes ? turned(x) : x; };
    // What a command substitutes runs first. Whether that changes the status the command itself finds differs between shells.
    let got = 0, was = piped ? before : status; for (const s of it.subs || []) { const r = inner(s, was); if (!r || r.real) return r; got = r.status; if (got !== was) was = null; }
    const at = commandAt(it); if (at >= it.length) { if (!opens(items[k + 1])) set(got); continue; } // x=$(false) gives the status of what it substitutes
    const alone = !piped && !pipes && items[k + 1] !== '&'; // in the list's own shell, so an exit there ends it
    if (it[at].startsWith('((')) { set(null); continue; } // a sum: its status is not worked out, and dash reads two subshells
    const name = it[at].replace(/^.*[\\/]/, '');
    const scripts = SHELL.test(name) || name === 'eval' ? scriptsIn(Object.assign(it.slice(at), { stdin: it.stdin }), ((piped && saidTo(items, k)) || []).slice(0, 1)) : [];
    let code; // the status of a command that checks nothing; undefined: a check
    let ends = name === 'exit' || it.slice(0, at).includes('exec'); // exit, exec true, eval 'exit 0'
    if (scripts.length) for (const s of scripts) { const r = inner(s, name === 'eval' ? was : 0); if (!r || r.real) return r; code = r.status; ends ||= name === 'eval' && r.ended === true; }
    else if (NOOP.test(name) || (name === 'cat' && it.stdin != null && it.slice(at + 1).every((w) => w.startsWith('-')))) code = 0; // cat <<E only repeats its text
    else if (name === 'false') code = 1;
    else if (name === 'exit') code = it.length > at + 1 ? (/^\d{1,9}$/.test(it[at + 1]) ? Number(it[at + 1]) & 255 : null) : was; // a bare exit gives the status before its pipeline
    if (code === undefined) return { real: true };
    if (!ends || !alone) { set(code); continue; } // a pipeline's part is a subshell of its own
    while (groups.length && !groups.at(-1).own) groups.pop();
    if (!groups.length) return { real: false, status: code, ended: true };
    k = groups.at(-1).end - 1; status = code; // on to the end of the shell it ends
  }
  return { real: false, status };
}
export function changedFiles(base, tip, root = ROOT) {
  return gitNames(git(['diff', '--no-renames', '--name-only', '-z', base, tip], root, { buffer: true })).filter(Boolean);
}
export function size(base, tip, root = ROOT) {
  let files = 0, lines = 0;
  for (const l of git(['diff', '--no-renames', '--numstat', base, tip], root).split('\n').filter(Boolean)) {
    const [a, d] = l.split('\t'); files++; lines += (a === '-' ? 0 : Number(a)) + (d === '-' ? 0 : Number(d));
  }
  return { files, lines };
}
const isTest = (p) => /(^|\/)(test[_-][^/]*|[^/]*[_.-]test\.[a-z]+|[^/]*\.test\.[a-z]+|tests?\/)/i.test(p);
const isDoc = (p) => /\.(md|txt)$/i.test(p) || p.startsWith('handoffs/');
export function sensitiveHits(paths, pol) {
  return paths.filter((p) => pol.sensitivePaths.some((s) => (s.endsWith('/') ? p.startsWith(s) || p.includes('/' + s) : p === s || p.startsWith(s) || p.split('/').some((seg) => seg.toLowerCase() === s.toLowerCase() || seg.toLowerCase().startsWith(s.toLowerCase() + '.')))));
}
export function riskTier(paths, pol, taskRisk = 'low') {
  if (taskRisk === 'high' || sensitiveHits(paths, pol).length) return 'high';
  if (paths.every((p) => isDoc(p) || isTest(p))) return taskRisk === 'medium' ? 'medium' : 'low';
  return 'medium';
}
// The self-access rule (AGENTS.md): no maker reviews a change to its own access.
export function selfAccessHit(maker, paths, pol) {
  const own = pol.selfAccess?.[maker] || [];
  return paths.filter((p) => own.some((o) => (o.endsWith('/') ? p.startsWith(o) : p === o)));
}

// ---- running checks in a throwaway worktree ---------------------------------------------------------------------------------
function withWorktree(commit, root, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'team-gate-'));
  const wt = join(dir, 'wt');
  git(['worktree', 'add', '--detach', '--quiet', wt, commit], root);
  try { return fn(wt); } finally { tryGit(['worktree', 'remove', '--force', wt], root); rmSync(dir, { recursive: true, force: true }); }
}
function runCommand(cmd, cwd, timeoutSec) {
  const started = Date.now();
  const r = spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8', timeout: timeoutSec * 1000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, maxBuffer: 32 * 1024 * 1024 });
  const out = ((r.stdout || '') + (r.stderr || '')).split('\n');
  return { cmd, code: r.status ?? (r.signal ? 124 : 1), seconds: Math.round((Date.now() - started) / 100) / 10, tail: out.slice(-25).join('\n').slice(-2000), timedOut: !!r.error && /ETIMEDOUT/.test(String(r.error.code)) };
}
export function runVerify(commands, commit, root = ROOT, { timeoutSec = 600 } = {}) {
  return withWorktree(commit, root, (wt) => commands.map((cmd) => {
    const first = runCommand(cmd, wt, timeoutSec);
    if (first.code === 0) return { ...first, ok: true, flaky: false };
    const second = runCommand(cmd, wt, timeoutSec); // a pass on the rerun is reported as flaky, never quarantined
    return { ...second, ok: false, flaky: second.code === 0, firstCode: first.code };
  }));
}
// New tests from the slice, run against the base code: they must fail there, or they test nothing new.
export function failsOnBase(commands, base, tip, testPaths, root = ROOT, { timeoutSec = 600 } = {}) {
  return withWorktree(base, root, (wt) => {
    for (const p of testPaths) { const target = join(wt, p); mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, git(['show', `${tip}:${p}`], root)); }
    return commands.map((cmd) => { const r = runCommand(cmd, wt, timeoutSec); return { ...r, ok: r.code !== 0 }; });
  });
}
export function mergeConflicts(into, tip, root = ROOT) {
  const r = spawnSync('git', ['merge-tree', '--write-tree', '--name-only', into, tip], { cwd: root, encoding: 'utf8' });
  if (r.status === 0) return { ok: true, files: [] };
  // Output: the tree id, the conflicted files (--name-only), a blank line, then the CONFLICT messages.
  const lines = (r.stdout || '').split('\n'); const blank = lines.indexOf('', 1);
  return { ok: false, files: lines.slice(1, blank < 0 ? undefined : blank).filter(Boolean), detail: lines.filter((l) => l.startsWith('CONFLICT')).slice(0, 5).concat(r.status > 1 ? [(r.stderr || '').slice(0, 200)] : []) };
}

// ---- the review record ----------------------------------------------------------------------------------------------------------
// A review is an event the orchestrator writes after running the reviewer; it points at the saved review text by hash,
// so a builder cannot approve itself by writing "Reviewed-by" into its own report.
export function recordReview({ job, reviewer, verdict, commit, file, findings = [] }, root = ROOT) {
  const reg = registry(root);
  if (!reg.workers[reviewer]) throw new Error(`reviewer ${reviewer} is not in the registry`);
  if (!['APPROVE', 'REQUEST_CHANGES', 'BLOCK'].includes(verdict)) throw new Error('verdict is APPROVE, REQUEST_CHANGES or BLOCK');
  const text = readFileSync(join(root, file), 'utf8');
  const named = (text.match(/\b(APPROVE|REQUEST_CHANGES|BLOCK)\b/g) || []).pop();
  if (named !== verdict) throw new Error(`the review file's last verdict is ${named || 'missing'}, not ${verdict}`);
  return writeEvent({ type: 'review', job, reviewer, maker: reg.workers[reviewer].maker, verdict, commit, file, fileSha256: sha256(text), findings: findings.slice(0, 10) }, root);
}
export function latestReview(job, tip, events, root = ROOT) {
  const mine = events.filter((e) => e.type === 'review' && e.job === job && e.commit && (tip.startsWith(e.commit) || e.commit.startsWith(tip)));
  const r = mine.pop();
  if (!r) return null;
  const path = join(root, r.file);
  const intact = existsSync(path) && sha256(readFileSync(path, 'utf8')) === r.fileSha256;
  return { ...r, intact };
}

// ---- the gate -----------------------------------------------------------------------------------------------------------------------
export function gateSlice(slice, { root = ROOT, into = 'HEAD', run = true } = {}) {
  const reg = registry(root), pol = policy(root);
  const checks = []; const add = (name, ok, detail) => checks.push({ name, ok, detail });
  const tipR = tryGit(['rev-parse', '--verify', `${slice.branch}^{commit}`], root);
  if (!tipR.ok) return { job: slice.id, ok: false, checks: [{ name: 'branch', ok: false, detail: `${slice.branch} does not exist here` }] };
  const tip = tipR.out.trim(); const base = git(['merge-base', into, tip], root).trim();
  const builder = reg.workers[slice.worker]; const changed = changedFiles(base, tip, root);
  add('builder', !!builder, builder ? `${slice.worker} (${builder.maker})` : `${slice.worker} is not in the registry`);
  // A protected path counts as owned only as agySettings opens it (guard.mjs, ownedUnder): an owned parent lifts nothing.
  const prot = protectedPaths(root); const foreign = changed.filter((p) => !ownedUnder(p, slice.owns, prot));
  const mark = (p) => (isOwned(p, slice.owns) ? `${p} (protected: owns must name it or a folder inside the protected one)` : p);
  add('owned paths only', changed.length > 0 && foreign.length === 0, foreign.length ? `outside the owned paths: ${foreign.map(mark).join(', ')}` : `${changed.length} file(s), all owned`);
  const report = tryGit(['show', `${tip}:${slice.report}`], root);
  if (!report.ok) add('report', false, `${slice.report} is not on the slice commit`);
  else {
    const rep = checkReport(report.out, reg, { slice: true, root });
    add('report', rep.ok, rep.ok ? `${slice.report}: Status ${rep.fields.status}` : rep.errors.join('; '));
    if (rep.ok) add('report matches the slice', rep.fields.worker === slice.worker && rep.fields.branch === slice.branch && rep.fields.status === 'done', `worker ${rep.fields.worker}, branch ${rep.fields.branch}, status ${rep.fields.status}`);
  }
  const sz = size(base, tip, root);
  add('size cap', sz.files <= pol.prCaps.maxFiles && sz.lines <= pol.prCaps.maxChangedLines, `${sz.files} files, ${sz.lines} changed lines (caps ${pol.prCaps.maxFiles} and ${pol.prCaps.maxChangedLines})`);
  const privacy = scanDiff(base, tip, root);
  add('no secrets or private data', privacy.length === 0, privacy.length ? privacy.slice(0, 5).join('; ') : 'added lines scanned');
  const tier = riskTier(changed, pol, slice.risk);
  const sensitive = sensitiveHits(changed, pol);
  const code = changed.filter((p) => !isDoc(p) && !isTest(p)); const tests = changed.filter(isTest);
  add('new behaviour has a test', code.length === 0 || tests.length > 0, code.length ? `${code.length} code file(s), ${tests.length} test file(s)` : 'no code changed');
  let verify = [], onBase = [];
  // A slice with nothing to verify never passes: "verify passes" would hold of an empty list, and of "true".
  const listed = Array.isArray(slice.verify) ? slice.verify.filter((c) => String(c).trim()) : [];
  const noops = listed.filter(checksNothing); const cmds = listed.filter((c) => !checksNothing(c));
  add('verify commands', cmds.length > 0 && noops.length === 0, noops.length ? `checks nothing, or sh would not read it: ${noops.map((c) => JSON.stringify(c)).join(', ')}` : cmds.length ? `${cmds.length} command(s)` : 'the slice names no verify command');
  if (run) {
    verify = runVerify(cmds, tip, root);
    for (const v of verify) add(`verify: ${v.cmd}`, v.ok, `exit ${v.code} in ${v.seconds} s${v.flaky ? ' (FLAKY: failed, then passed on rerun)' : ''}`);
    if (tests.length) {
      onBase = failsOnBase(cmds, base, tip, tests, root);
      for (const v of onBase) add(`fails on base: ${v.cmd}`, v.ok, `exit ${v.code} at ${base.slice(0, 8)} with the slice's tests`);
    }
  }
  const rv = latestReview(slice.id, tip, readEvents(root), root);
  if (!rv) add('review', false, `no review of ${tip.slice(0, 8)} recorded`);
  else {
    const self = selfAccessHit(rv.maker, changed, pol);
    add('review', rv.verdict === 'APPROVE' && rv.intact && !!builder && rv.maker !== builder.maker && self.length === 0,
      `${rv.reviewer} (${rv.maker}) ${rv.verdict}${rv.intact ? '' : ', review file changed since it was recorded'}${builder && rv.maker === builder.maker ? ', same maker as the builder' : ''}${self.length ? `, touches the reviewer's own access: ${self.join(', ')}` : ''}`);
  }
  const mc = mergeConflicts(into, tip, root);
  add('merges cleanly', mc.ok, mc.ok ? `into ${into}` : `conflicts: ${(mc.detail || []).join('; ') || mc.files.join(', ')}`);
  const ok = checks.every((c) => c.ok);
  const needsOwner = tier === 'high';
  return { job: slice.id, branch: slice.branch, tip, base, tier, sensitive, needsOwner, ok, checks, verify: verify.map(({ tail, ...v }) => v), size: sz };
}
export function recordGate(result, root = ROOT) {
  return writeEvent({ type: 'gate', job: result.job, branch: result.branch, tip: result.tip, base: result.base, ok: result.ok, tier: result.tier, needsOwner: result.needsOwner, checks: result.checks.map((c) => ({ name: c.name.slice(0, 80), ok: c.ok, detail: String(c.detail).slice(0, 200) })) }, root);
}
// Merge a gated slice into the integration branch (the current checkout). Main is never touched here.
export function mergeSlice(slice, { root = ROOT, author = 'Claude <noreply@anthropic.com>' } = {}) {
  const events = readEvents(root);
  const tip = git(['rev-parse', `${slice.branch}^{commit}`], root).trim();
  const gate = events.filter((e) => e.type === 'gate' && e.job === slice.id).pop();
  if (!gate || !gate.ok || gate.tip !== tip) throw new Error(`no passing gate for ${slice.id} at ${tip.slice(0, 8)}: run the gate first`);
  // An owner approval is a file in team/approvals/ the owner commits (an agent's event or commit never counts).
  if (gate.needsOwner && !ownerApprovals(root).some((a) => a.job === slice.id && a.tip && tip.startsWith(a.tip))) throw new Error(`${slice.id} is high risk: the owner approves it first (team/approvals/${slice.id}.json with its tip)`);
  const current = git(['rev-parse', '--abbrev-ref', 'HEAD'], root).trim();
  if (current === 'main' || current === 'master') throw new Error('the integrator never merges into main');
  const [name, email] = author.match(/^(.*) <(.*)>$/).slice(1);
  const r = spawnSync('git', ['merge', '--no-ff', '--no-edit', '-m', `${slice.id}: merge ${slice.branch} after the team gate (gate ${gate.id})`, tip], { cwd: root, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: email } });
  if (r.status !== 0) { tryGit(['merge', '--abort'], root); throw new Error(`merge failed: ${(r.stderr || r.stdout).slice(0, 300)}`); }
  const merged = git(['rev-parse', 'HEAD'], root).trim();
  writeEvent({ type: 'merged', job: slice.id, branch: slice.branch, tip, mergeCommit: merged, into: current, gate: gate.id }, root);
  return { merged, tip, gate: gate.id };
}
