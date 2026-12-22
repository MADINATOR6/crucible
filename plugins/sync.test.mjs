// node --test plugins/sync.test.mjs   Each test builds a small repository of its own in the temp folder.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const script = path.join(import.meta.dirname, 'sync.mjs'), day = 864e5;
const numbers = v => v.split('.').map(Number), later = (a, b) => { const [x, y] = [numbers(a), numbers(b)], i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };
function repo(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-sync-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const at = (...p) => path.join(root, ...p), put = (p, text) => { fs.mkdirSync(path.dirname(at(p)), { recursive: true }); fs.writeFileSync(at(p), text); };
  put('.claude/skills/showpiece/SKILL.md', 'guide'); put('.claude/skills/showpiece/template/kit.js', 'kit'); put('scripts/page-check.mjs', 'checker'); put('plugins/keep.txt', 'not mine');
  fs.copyFileSync(script, at('plugins/sync.mjs'));
  const run = (...args) => { const r = spawnSync(process.execPath, [...args.filter(a => a !== '--check'), at('plugins/sync.mjs'), ...args.filter(a => a === '--check')], { encoding: 'utf8', timeout: 20000 }); return { code: r.status, said: r.stdout + r.stderr }; };
  const manifest = 'plugins/crucible-showpiece/.claude-plugin/plugin.json', copy = 'plugins/crucible-showpiece/skills/showpiece';
  const version = () => JSON.parse(fs.readFileSync(at(manifest), 'utf8')).version;
  const tree = dir => fs.existsSync(at(dir)) ? fs.readdirSync(at(dir), { recursive: true }).sort().map(f => fs.statSync(at(dir, f)).isFile() ? `${f}=${fs.readFileSync(at(dir, f))}` : f).join('|') : '';
  const good = () => { assert.equal(run('--check').code, 0); assert.equal(tree(copy).replaceAll('\\', '/'), 'SKILL.md=guide|scripts|scripts/page-check.mjs=checker|template|template/kit.js=kit'); };
  return { at, put, run, manifest, copy, version, tree, good };
}

test('builds the copy, and a second run changes nothing', t => {
  const r = repo(t); assert.equal(r.run('--check').code, 1); assert.equal(r.tree('plugins/crucible-showpiece'), '', '--check writes nothing');
  assert.equal(r.run().code, 0); r.good(); const v = r.version(); r.run(); assert.equal(r.version(), v); assert.match(v, /^\d{4}\.[1-9]\d{2,3}\.(0|[1-9]\d*)$/);
});
test('an old, a changed, an extra, a missing and a renamed file are found and repaired under a higher version', t => {
  const r = repo(t); r.run();
  for (const spoil of [() => r.put(`${r.copy}/SKILL.md`, 'other'), () => r.put(`${r.copy}/extra.md`, 'x'), () => fs.rmSync(r.at(r.copy, 'template/kit.js')), () => fs.renameSync(r.at(r.copy, 'SKILL.md'), r.at(r.copy, 'skill.md')), () => fs.rmSync(r.at(r.copy), { recursive: true })]) {
    const v = r.version(); spoil(); assert.equal(r.run('--check').code, 1, String(spoil)); assert.equal(r.run().code, 0); r.good(); assert.ok(later(r.version(), v), `${v} -> ${r.version()}`);
  }
  assert.equal(fs.readFileSync(r.at('plugins/keep.txt'), 'utf8'), 'not mine');
});
test('a missing, broken or conflicted manifest is never up to date, and the new version is above both sides', t => {
  const r = repo(t); r.run(); const text = fs.readFileSync(r.at(r.manifest), 'utf8'), line = `  "version": "${r.version()}",\n`;
  const [mine, theirs] = ['2999.105.7', '2999.1231.3'], clash = text.replace(line, `<<<<<<< HEAD\n${line.replace(r.version(), theirs)}=======\n${line.replace(r.version(), mine)}>>>>>>> other\n`);
  for (const bad of ['', '{', text.replace('"author"', '"bin"'), clash]) { r.put(r.manifest, bad); assert.equal(r.run('--check').code, 1); assert.equal(r.run('--check').code, 1); assert.equal(r.run().code, 0); r.good(); }
  assert.equal(r.version(), '2999.1231.4');
  fs.rmSync(r.at(r.manifest)); assert.equal(r.run('--check').code, 1); r.run(); r.good();
});
test('a build that stops half way is seen and done again', t => {
  const r = repo(t); r.run(); const v = r.version(); r.put('.claude/skills/showpiece/SKILL.md', 'guide 2');
  for (const call of ['rmSync', 'copyFileSync', 'writeFileSync']) {
    r.put('stop.cjs', `const fs = require('fs'); let n = 0; const real = fs.${call}; fs.${call} = (...a) => { if (n++ || '${call}' !== 'copyFileSync') throw new Error('power cut'); return real(...a); }; require('module').syncBuiltinESMExports();`);
    assert.match(r.run('--require', r.at('stop.cjs')).said, /power cut/, call); assert.equal(r.run('--check').code, 1, call);
  }
  assert.equal(r.run().code, 0); assert.equal(r.run('--check').code, 0); assert.ok(later(r.version(), v)); assert.equal(fs.readFileSync(r.at(r.copy, 'SKILL.md'), 'utf8'), 'guide 2');
});
test('the version rises in the same moment, with a clock that is behind, and over midnight and the new year', t => {
  const r = repo(t); let v = '0.0.0', n = 0;
  const [eve, morning] = [Date.UTC(2026, 11, 31) + day - 1, Date.UTC(2027, 0, 1)];
  for (const now of [eve - day, eve - day, eve - 5 * day, eve, morning, morning, Date.UTC(2027, 9, 9)]) {
    r.put('clock.cjs', `const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...a.length ? a : [${now}]); } };`); r.put('.claude/skills/showpiece/SKILL.md', `guide ${n++}`);
    assert.equal(r.run('--require', r.at('clock.cjs')).code, 0); assert.ok(later(r.version(), v), `${v} -> ${r.version()}`); v = r.version(); assert.match(v, /^\d+\.\d+\.(0|[1-9]\d*)$/);
  }
  assert.equal(v, '2027.1009.0');
});
test('without the skill, its kit or the checker nothing is changed', t => {
  const r = repo(t); r.run(); const before = r.tree('plugins');
  for (const gone of ['.claude/skills/showpiece/SKILL.md', '.claude/skills/showpiece/template', 'scripts/page-check.mjs', '.claude/skills/showpiece']) {
    fs.renameSync(r.at(gone), r.at('aside')); for (const a of [[], ['--check']]) { const { code, said } = r.run(...a); assert.equal(code, 1); assert.match(said, /Nothing was changed: .* is missing/); }
    fs.renameSync(r.at('aside'), r.at(gone)); assert.equal(r.tree('plugins'), before);
  }
});
test('a link or junction anywhere on the way stops it before it touches what lies behind', t => {
  for (const place of ['plugins/crucible-showpiece', 'plugins/crucible-showpiece/skills', 'plugins/crucible-showpiece/skills/showpiece', 'plugins/crucible-showpiece/skills/showpiece/template', 'plugins/crucible-showpiece/.claude-plugin', '.claude/skills/showpiece/template', '.claude/skills']) {
    const r = repo(t); r.run(); r.put('.claude/skills/showpiece/SKILL.md', 'guide 2');
    fs.renameSync(r.at(place), r.at('elsewhere')); fs.writeFileSync(r.at('elsewhere/precious.txt'), 'mine'); fs.symlinkSync(r.at('elsewhere'), r.at(place), 'junction'); const before = r.tree('elsewhere');
    const { code, said } = r.run(); assert.equal(code, 1, place); assert.match(said, /Nothing was changed: .* is a link/, place); assert.equal(r.tree('elsewhere'), before, place);
  }
});
