// Offline fixture only. No CCX, Git, subprocesses, network, or user-supplied paths.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { basename, dirname, join, win32 } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

const TASKS = 249, TARGET_BYTES = 1048576;
const TYPES = ['active', 'verifying', 'done', 'abandoned', 'blocked', 'done'];
const cleanPath = x => win32.normalize(x).replace(/[\\/]+$/, '').toUpperCase();  // invented, absolute ASCII paths only
const zipPad = n => String(n).padStart(3, '0');
const paths = Array.from({length:24}, (_, i) => 'S:\\SYNTHETIC\\tree-' + zipPad(i));
function buildFixture() {
  const tasks = Array.from({length:TASKS}, (_, i) => ({
    id:'DEMO-' + zipPad(i), status:TYPES[i % TYPES.length],
    worktree:i % 13 === 0 ? null : (i % 5 ? paths[i % 23] : paths[i % 23].toLowerCase() + '/'),
    owner:i % 4 ? 'simulated-a' : 'simulated-b',
    checkpoints:Array.from({length:4}, (_, j) => ({n:j, note:'invented ' + i + '.' + j + ' '})),
    reviews:i % 2 === 0 ? [{outcome:'example'}] : [],
  }));
  // The distinct top-level layout deliberately isn't a valid CCX state file.
  const shape = {format:'invented-display-probe-v1', taskRows:tasks, worktreeRows:paths};
  const extra = TARGET_BYTES - Buffer.byteLength(JSON.stringify(shape));
  assert(extra >= 0);
  const parts = tasks.flatMap(t => t.checkpoints);
  const q = Math.floor(extra / parts.length), rem = extra % parts.length;
  for (const [j, row] of parts.entries()) row.note += 'abcdefghijklmnopqrstuvwxyz012345'.repeat(Math.ceil((q+1)/32)).slice(0, q + (j < rem ? 1 : 0));
  const txt = JSON.stringify(shape);
  assert.equal(Buffer.byteLength(txt), TARGET_BYTES);
  return txt;
}

function scan(tasks, worktrees) {
  let rowVisits = 0;
  const groups = worktrees.map(w => {
    const k = cleanPath(w);
    return tasks.filter(t => { rowVisits++; return t.worktree && cleanPath(t.worktree) === k; }).map(t => t.id);
  });
  return {rowVisits, groups};
}
function grouped(tasks, worktrees) {
  const index = new Map();
  let rowVisits = 0, lookups = 0;
  for (const t of tasks) {
    rowVisits++;
    if (!t.worktree) continue;
    const k = cleanPath(t.worktree);
    if (!index.has(k)) index.set(k, []);
    index.get(k).push(t.id);
  }
  return {rowVisits, groups:worktrees.map(w => { lookups++; return index.get(cleanPath(w)) ?? []; }), lookups};
}

function median(a) {
  assert(a.length % 2);
  return a.slice().sort((x,y) => x-y)[Math.floor(a.length/2)];
}
function observations(tasks, worktrees, withTiming = true) {
  const a = scan(tasks, worktrees), b = grouped(tasks, worktrees);
  // Compare all candidates and their order, not just candidate counts.
  assert.deepEqual(b.groups, a.groups);
  const result = {worktrees:worktrees.length, nestedRowVisits:a.rowVisits,
    indexedRowVisits:b.rowVisits, lookupCount:b.lookups,
    totalCandidateIds:a.groups.reduce((n,g) => n + g.length,0), identicalOrderedGroups:true};
  if (!withTiming) return result;
  const scanTimes = [], indexTimes = [];
  // Warm up both once; alternate which one runs first; do not include equality checks in timings.
  for (let r = 0; r < 21; r++) {
    for (let j = 0; j < 2; j++) {
      const isIndexed = ((r+j) % 2 === 1);
      const start = performance.now();
      const sample = (isIndexed ? grouped : scan)(tasks, worktrees);
      const elapsed = performance.now()-start;
      assert.equal(sample.groups.length, worktrees.length);
      (isIndexed ? indexTimes : scanTimes).push(elapsed);
    }
  }
  const rounded = v=>Number(median(v).toFixed(3));
  return {...result,nodeMedianMs:{scan:rounded(scanTimes), indexed:rounded(indexTimes), samplesPerMethod:21}};
}

function checkBoundaryCases() {
  const w = ['S:/tmp/alpha', 'S:/tmp/unused'];
  const t = [
    {id:'closed', worktree:'S:\\tmp\\ALPHA\\', status:'done'},
    {id:'unset', worktree:null, status:'active'},
    {id:'open', worktree:'s:/tmp/alpha', status:'active'}];
  for (const fn of [scan,grouped]) {
    assert.deepEqual(fn(t,w).groups, [['closed','open'],[]]);
    assert.deepEqual(fn(t.slice().reverse(),w).groups,[['open','closed'],[]]);
    assert.deepEqual(fn([],w).groups,[[],[]]); assert.deepEqual(fn(t,[]).groups,[]);
  }
}
function run() {
  assert.equal(process.argv.length, 2, 'Run without arguments; this probe never accepts a real state file.');
  checkBoundaryCases();
  const txt = buildFixture();
  const here = dirname(fileURLToPath(import.meta.url));
  // Uniquely-created private directory alongside this script; only our own one file is removed.
  const dir = mkdtempSync(join(here,'.ccx-synthetic-'));
  const file = join(dir,'invented-display.json');
  try {
    writeFileSync(file,txt,{flag:'wx',mode:0o600});
    const rows = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(rows.taskRows.length, TASKS);
    const results = [1,8,24].map(n=>observations(rows.taskRows,rows.worktreeRows.slice(0,n)));
    const last = results[2]; assert.equal(last.nestedRowVisits,TASKS*24);
    assert.equal(last.indexedRowVisits,TASKS); assert.equal(last.lookupCount,24);
    console.log(JSON.stringify({probe:basename(fileURLToPath(import.meta.url)), node:process.version,
      platform:process.platform, arch:process.arch, fixtureBytes:Buffer.byteLength(txt),
      tasks:TASKS, workloads:results,
      scope:'Synthetic Node grouping only; not CCX, PowerShell, a lock test, or an end-to-end speedup.'},null,2));
  } finally {
    try { unlinkSync(file); } catch(e) {if(e.code!=='ENOENT') throw e;}
    rmdirSync(dir);
  }
}
run();
