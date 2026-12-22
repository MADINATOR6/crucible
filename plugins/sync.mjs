// Keeps plugins/crucible-showpiece an exact copy of the showpiece skill and its checker (SHOWPIECE-8).
// claude.ai reads the plugin from main through .claude-plugin/marketplace.json; the skill is changed in .claude/skills/showpiece only.
//   node plugins/sync.mjs           copies what changed and writes a new version, because an update is only fetched under a new version.
//                                   The version is the UTC time (2026.1222.1530), so two branches never publish different files as one version unseen: Git shows a conflict
//   node plugins/sync.mjs --check   changes nothing; exit 1 when the copy is old (page-check.mjs --test asks this)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.dirname(here);
const plugin = path.join(here, 'crucible-showpiece'), copy = path.join(plugin, 'skills', 'showpiece'), manifest = path.join(plugin, '.claude-plugin', 'plugin.json');
const skill = path.join(repo, '.claude', 'skills', 'showpiece');
const files = dir => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.relative(dir, path.join(f.parentPath, f.name)));

const from = new Map(files(skill).map(f => [f, path.join(skill, f)]));
from.set(path.join('scripts', 'page-check.mjs'), path.join(repo, 'scripts', 'page-check.mjs'));
const same = (a, b) => fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b));
const old = [...from].filter(([f, source]) => !same(source, path.join(copy, f))).map(([f]) => f), gone = files(copy).filter(f => !from.has(f));

if (!old.length && !gone.length) console.log('The plugin copy is up to date.');
else if (process.argv.includes('--check')) { console.error(`The plugin copy is old: ${[...old, ...gone].join(', ')}. Run: node plugins/sync.mjs`); process.exit(1); }
else {
  for (const f of old) { fs.mkdirSync(path.dirname(path.join(copy, f)), { recursive: true }); fs.copyFileSync(from.get(f), path.join(copy, f)); }
  for (const f of gone) fs.rmSync(path.join(copy, f));
  const about = JSON.parse(fs.readFileSync(manifest, 'utf8')), [, year, month, day, hour, minute] = /(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(new Date().toISOString());
  about.version = [year, month + day, hour + minute].map(Number).join('.');
  fs.writeFileSync(manifest, JSON.stringify(about, null, 2) + '\n');
  console.log(`Plugin ${about.version}: ${old.length} copied, ${gone.length} removed.`);
}
