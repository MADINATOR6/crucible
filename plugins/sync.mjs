// Builds plugins/crucible-showpiece as an exact copy of the showpiece skill and its checker (SHOWPIECE-8).
// claude.ai reads the plugin from main through .claude-plugin/marketplace.json; change the skill in .claude/skills/showpiece only.
//   node plugins/sync.mjs           builds the copy anew under a higher version, because an update is only fetched under a new version
//   node plugins/sync.mjs --check   changes nothing; exit 1 when the copy or its manifest is old or broken (page-check.mjs --test asks this)
// After a Git conflict in plugin.json run it without --check: choosing one side would publish new files under a version that is already out.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.dirname(here);
const plugin = path.join(here, 'crucible-showpiece'), copy = path.join(plugin, 'skills', 'showpiece'), manifest = path.join(plugin, '.claude-plugin', 'plugin.json');
const manifestOf = version => JSON.stringify({
  name: 'crucible-showpiece', version,
  description: 'Pages that impress: the method learned from 27 model pages, a kit of ready parts and a page checker. Built by plugins/sync.mjs from .claude/skills/showpiece in MADINATOR6/crucible; change it there.',
  author: { name: 'MADINATOR6', url: 'https://github.com/MADINATOR6/crucible' },
}, null, 2) + '\n';
const stop = why => { console.error(why); process.exit(1); };
const noLinks = list => { const link = list.find(p => fs.lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink()); if (link) stop(`Nothing was changed: ${path.relative(repo, link)} is a link.`); };   // sees a Windows junction too
const files = dir => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => !f.isDirectory()).map(f => path.join(f.parentPath, f.name));

// Everything is read and checked before anything is written.
const skill = path.join(repo, '.claude', 'skills', 'showpiece'), checker = path.join(repo, 'scripts', 'page-check.mjs');
const bundled = path.join('scripts', 'page-check.mjs');
noLinks([path.join(repo, '.claude'), path.dirname(skill), skill, path.join(skill, 'template'), path.dirname(checker), checker, plugin, path.dirname(manifest), manifest, path.dirname(copy), copy]);   // before anything behind them is listed
for (const need of [path.join(skill, 'SKILL.md'), path.join(skill, 'template', 'kit.js'), checker]) if (!fs.statSync(need, { throwIfNoEntry: false })?.isFile() || !fs.readFileSync(need, 'utf8').trim()) stop(`Nothing was changed: ${path.relative(repo, need)} is missing or empty.`);
if (!/^---\r?\nname: showpiece\r?\n/.test(fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8'))) stop('Nothing was changed: SKILL.md does not begin with its name, so Claude could not load it.');
if (fs.existsSync(path.join(skill, bundled))) stop(`Nothing was changed: ${path.relative(repo, path.join(skill, bundled))} would be lost, because the checker takes its place in the copy.`);
const from = new Map(files(skill).map(f => [path.relative(skill, f), f])).set(bundled, checker), there = fs.existsSync(copy) ? files(copy) : [];
noLinks([...there, ...from.values()]);
const clash = [...from.values()].find(f => /^(<{7,}|>{7,}) /m.test(fs.readFileSync(f, 'utf8')));
if (clash) stop(`Nothing was changed: ${path.relative(repo, clash)} still holds a Git conflict.`);

const said = fs.existsSync(manifest) ? fs.readFileSync(manifest, 'utf8') : '';
const versions = [...said.matchAll(/"version": "(\d+)\.(\d+)\.(\d+)"/g)].map(v => v.slice(1).map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]), last = versions.at(-1) ?? [0, 0, 0];
const has = there.map(f => path.relative(copy, f));
const wrong = [...[...from].filter(([f, source]) => !has.includes(f) || !fs.readFileSync(source).equals(fs.readFileSync(path.join(copy, f)))).map(([f]) => f), ...has.filter(f => !from.has(f))];
if (said !== manifestOf(last.join('.'))) wrong.push('plugin.json');

if (!wrong.length) console.log(`The plugin copy is up to date: ${last.join('.')}.`);
else if (process.argv.includes('--check')) stop(`The plugin copy is old or broken: ${wrong.join(', ')}. Run: node plugins/sync.mjs`);
else {
  const now = new Date(), day = [now.getUTCFullYear(), (now.getUTCMonth() + 1) * 100 + now.getUTCDate(), now % 864e5];   // the last part is the millisecond of the UTC day
  const later = day[0] - last[0] || day[1] - last[1] || day[2] - last[2], version = (later > 0 ? day : [last[0], last[1], last[2] + 1]).join('.');
  // The new version is written first: stop anywhere after it and the files do not match yet, so the next run sees it and builds again.
  // It is written beside its place and then moved in one step, so a build cut off while writing cannot lose the last version.
  const fresh = path.join(here, '.plugin.json.new');
  fs.mkdirSync(path.dirname(manifest), { recursive: true }); fs.rmSync(fresh, { force: true }); fs.writeFileSync(fresh, manifestOf(version)); fs.renameSync(fresh, manifest);
  fs.rmSync(copy, { recursive: true, force: true });
  for (const [f, source] of from) { fs.mkdirSync(path.dirname(path.join(copy, f)), { recursive: true }); fs.copyFileSync(source, path.join(copy, f)); }
  console.log(`Plugin ${version}: ${from.size} files (changed: ${wrong.join(', ')}).`);
}
