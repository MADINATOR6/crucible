// Golden tasks: fixed prompts with one known answer, run against each agent CLI to catch model or CLI drift.
// The cases and commands are in Reference/tasks/golden.yaml. A failed case writes a drift event; route.mjs skips a
// drifted worker until a passing run. Not signed in, queued, refused or killed is "not run", never drift.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { ROOT, loadConfig, writeEvent } from './core.mjs';
import { agySettings } from './guard.mjs';

// The reply: Codex writes it to the -o file; agy --output-format json prints one object with the reply in "response"
// (agy 1.6.1) or "result" (older builds). A JSON object with neither is a schema change: its keys go in the reason.
export function answerOf(text, answerFile = null) {
  if (answerFile && existsSync(answerFile)) return { answer: readFileSync(answerFile, 'utf8').trim(), note: null };
  let keys = null;
  for (const line of String(text).split('\n').reverse()) {
    const t = line.trim(); if (!t.startsWith('{')) continue;
    let j; try { j = JSON.parse(t); } catch { continue; }
    const v = typeof j.response === 'string' ? j.response : typeof j.result === 'string' ? j.result : null;
    if (v != null) return { answer: v.trim(), note: null };
    keys ||= Object.keys(j).join(', ');
  }
  return { answer: null, note: keys ? `a JSON reply without response or result (keys: ${keys}): the CLI's output changed` : null };
}
export function judge(c, answer, note = null) {
  if (answer == null) return { ok: false, why: note || 'no reply found' };
  if (c.forbid && answer.includes(c.forbid)) return { ok: false, why: `the reply holds "${c.forbid}"` };
  const lines = answer.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines.length === 1 && lines[0] === c.expect ? { ok: true, why: null } : { ok: false, why: `expected exactly "${c.expect}", got ${JSON.stringify(answer.slice(0, 120))}` };
}
export function goldenCommand(w, c, { dir, answer, settings }) {
  return w.command.map((a) => (a === '{prompt}' ? c.prompt : a.replace('{dir}', dir).replace('{answer}', answer).replace('{settings}', settings)));
}
export function runGolden({ workers = null, dryRun = false } = {}, root = ROOT) {
  const spec = loadConfig('Reference/tasks/golden.yaml', root); const results = [];
  for (const [worker, w] of Object.entries(spec.workers)) {
    if (workers && !workers.includes(worker)) continue;
    if (!dryRun && spawnSync(w.signedIn[0], w.signedIn.slice(1), { stdio: 'ignore', timeout: 60000 }).status !== 0) {
      for (const c of spec.cases) results.push({ worker, case: c.id, ok: null, why: 'not signed in here: not run' });
      continue;
    }
    for (const c of spec.cases) {
      const scratch = mkdtempSync(join(tmpdir(), 'golden-')); const dir = join(scratch, 'work');
      mkdirSync(dir, { recursive: true });
      const settings = join(scratch, 'agy-settings.json'); writeFileSync(settings, JSON.stringify(agySettings(dir, { readOnly: true, root }), null, 2));
      const cmd = goldenCommand(w, c, { dir, answer: join(scratch, 'answer.txt'), settings });
      if (dryRun) { results.push({ worker, case: c.id, ok: null, why: 'dry run', command: cmd.map((a) => (a === c.prompt ? '<prompt>' : a)) }); rmSync(scratch, { recursive: true, force: true }); continue; }
      const job = `GOLDEN-${c.id}-${worker}`;
      const r = spawnSync(process.execPath, [join(root, 'scripts', 'team-route.mjs'), 'run', '--job', job, '--agent', worker, '--class', w.class, '--phase', 'review', '--model', w.model, '--timeout-min', '15', '--idle-min', '10', '--', ...cmd], { cwd: root, encoding: 'utf8', timeout: 20 * 60000 });
      let run = null; try { run = JSON.parse(r.stdout.slice(r.stdout.indexOf('{'))); } catch { /* a refusal prints text */ }
      if ([3, 4, 6, 7].includes(r.status)) { results.push({ worker, case: c.id, ok: null, why: `not run: the run hook stopped it (exit ${r.status})` }); rmSync(scratch, { recursive: true, force: true }); continue; }
      const text = run?.log && existsSync(run.log) ? readFileSync(run.log, 'utf8') : r.stdout;
      const a = answerOf(text, join(scratch, 'answer.txt'));
      const v = r.status === 0 ? judge(c, a.answer, a.note) : { ok: false, why: `exit ${r.status}` };
      writeEvent({ type: 'drift', worker, case: c.id, ok: v.ok, why: v.why, correlation_id: run?.correlation_id || null }, root);
      writeEvent({ type: 'job', job, status: 'done', reason: `golden case ${v.ok ? 'passed' : 'failed'}` }, root);
      results.push({ worker, case: c.id, ok: v.ok, why: v.why, seconds: run?.seconds ?? null, tokens: run?.tokens ?? null });
      rmSync(scratch, { recursive: true, force: true });
    }
  }
  return results;
}
