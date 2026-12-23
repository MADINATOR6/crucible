// What did we already do about a subject? Looks through the task files, reports, guides, lessons, friction log and memory.
//   node scripts/find-work.mjs                 every task, grouped by subject
//   node scripts/find-work.mjs codex sandbox   everything that holds all these words, best match first
//   node scripts/find-work.mjs --test          its own tests, no files read
// It reads the files each time, so there is no list to keep up to date. File names stay as they are, because ccx and
// other notes point at them. A task file says what was asked, not whether it was finished: ask `ccx status` or git log.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// First match wins, so an exception stands above the family it leaves.
const GROUPS = [
  ['Lifting tracker', /^(LT-|LIFT-|SAVE-FEEDBACK)/],
  ['Pages, demos and small apps', /^(SHOWPIECE-|SS-|IG-|END-)/],
  ['Video, voice, pictures and 3D', /^(GEMINI-VIDEO|FOOTAGE-|MPT-|BLENDER-|VOICE-|FREEFALL-|SKYDIVE-|HF-|FS-|RES-|SKILLS-REVIEW|native-video)/],
  ['Gemini and Antigravity', /^(GEMINI-|AGY-|TRIAL-AGY)/],
  ['Workflow upgrades', /^(UPGRADE-|FABLE-UP)/],
  ['Control plane (ccx), Codex and launcher', /^(CCX-|CRU-|CODEX-|CMCP-|ARCHIVE-|CLEANUP-|DOCTOR-|DISPATCH-|FAST-VERIFY|HARDEN-|TRIAGE-|WORKTREE-|TIDY-)/],
  ['Team rules, guides and Obsidian', /^(AGENT-AUTHOR|CANDOUR-|GUIDE-|LESSONS-|OBS-|OBSIDIAN-|RULES-|TAKEOVER-|WP-)/],
  ['Other tools and research', /^(AI-PRO|INCOME-|EXT-TOOLS|external-tools|REA-|wf-test)/],
];
const OTHER = 'No group yet (add its prefix in scripts/find-work.mjs)';
const COMPANION = /-(plan|review\d*|results|fix|verify\d*|r\d)$/i;

export const groupOf = (id) => GROUPS.find(([, rule]) => rule.test(id))?.[0] ?? OTHER;

export function titleOf(text) {
  const body = String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^```[\s\S]*?^```/gm, '');
  const lines = body.split('\n').map((l) => l.trim()).filter((l) => l && !/^Status:/i.test(l));
  const at = lines.findIndex((l) => /^# /.test(l)), head = at < 0 ? '' : lines[at].slice(2).trim();
  const goal = lines.findIndex((l) => /^## Goal$/i.test(l));
  const title = head && !/^Task:?$/i.test(head) ? head : lines[(goal < 0 ? at : goal) + 1] ?? '';
  return title.replace(/^#+ /, '').slice(0, 110);
}

// A plan or a review stands beside the task it belongs to, when that task has a file; a second review beside the same task.
export function parentOf(id, ids) {
  let top = null;
  for (let up = id; COMPANION.test(up);) { up = up.replace(COMPANION, ''); if (ids.has(up)) top = up; }
  return top;
}

// The word on its own counts most, and up to three letters must stand on their own: "rea" is a tool, and a part of "read".
export function search(docs, words) {
  const want = words.map((w) => w.toLowerCase()), own = want.map((w) => new RegExp(`(?<![a-z0-9])${w.replace(/[^a-z0-9]/g, '\\$&')}(?![a-z0-9])`, 'g'));
  return docs.map((d) => {
    const head = `${d.path} ${d.title}`.toLowerCase(), all = `${head}\n${d.text.toLowerCase()}`;
    if (!want.every((w, i) => (w.length > 3 ? all.includes(w) : all.match(own[i])))) return null;
    return { ...d, score: want.reduce((n, w, i) => n + (head.match(own[i]) ? 40 : 0) + (head.includes(w) ? 2 : 0) + 3 * Math.min(all.match(own[i])?.length ?? 0, 9), 0) };
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.path.localeCompare(b.path));
}

function read(root) {
  const docs = [], rows = [];
  const add = (dir, kind, name = (f) => f) => {
    const full = path.join(root, dir);
    for (const f of fs.existsSync(full) ? fs.readdirSync(full).sort() : []) {
      const file = path.join(full, name(f));
      if (!file.endsWith('.md') || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) continue;
      const text = fs.readFileSync(file, 'utf8');
      docs.push({ kind, path: path.relative(root, file).replaceAll('\\', '/'), title: titleOf(text), text });
    }
  };
  add('Reference', 'guide'); add('.claude/skills', 'guide', (f) => `${f}/SKILL.md`); add('tasks', 'task'); add('handoffs', 'report');
  for (const [file, kind, row] of [['LESSONS.md', 'lesson', /^- \d{4}-/], ['FRICTION.md', 'friction', /^\| ?\d{4}-/], ['MEMORY.md', 'memory', /^(?!#).*\S/], ['MEMORY-ARCHIVE.md', 'memory', /^(?!#).*\S/]]) {
    const full = path.join(root, file);
    if (fs.existsSync(full)) fs.readFileSync(full, 'utf8').split(/\r?\n/).forEach((text, i) => row.test(text) && rows.push({ kind, path: `${file}:${i + 1}`, title: '', text }));
  }
  return { docs, rows };
}

const idOf = (d) => path.posix.basename(d.path, '.md');

function overview(docs) {
  const tasks = docs.filter((d) => d.kind === 'task'), ids = new Set(tasks.map(idOf)), beside = {};
  for (const id of ids) { const up = parentOf(id, ids); if (up) (beside[up] ??= []).push(id.slice(up.length + 1)); }
  const out = [`${tasks.length} task files. Search them: node scripts/find-work.mjs <word> [word]`];
  for (const group of [...GROUPS.map(([name]) => name), OTHER]) {
    const mine = tasks.filter((d) => groupOf(idOf(d)) === group);
    if (!mine.length) continue;
    out.push('', `## ${group} (${mine.length})`);
    for (const d of mine) if (!parentOf(idOf(d), ids)) out.push(`- ${idOf(d)}: ${d.title}${beside[idOf(d)] ? ` [also: ${beside[idOf(d)].join(', ')}]` : ''}`);
  }
  return out.join('\n');
}

// The start of the line when the word stands there, else the part around the word.
export function excerpt(line, word, size = 200) {
  const text = line.trim().replace(/^[-|] ?/, ''), at = text.toLowerCase().indexOf(word.toLowerCase());
  return at < size - 20 ? text.slice(0, size) : `... ${text.slice(at - 60, at + size - 60)}`;
}

function report({ docs, rows }, words, most = 12) {
  const hits = search(docs, words), lines = search(rows, words), out = [];
  for (const d of hits.slice(0, most)) out.push(`${d.kind.padEnd(7)} ${d.path}  ${d.title}`);
  if (hits.length > most) out.push(`... and ${hits.length - most} more files: add a word to narrow it down`);
  for (const kind of ['lesson', 'friction', 'memory']) {
    const mine = lines.filter((r) => r.kind === kind);
    for (const r of mine.slice(0, 4)) out.push(`${kind.padEnd(7)} ${r.path}  ${excerpt(r.text, words[0])}`);
    if (mine.length > 4) out.push(`... and ${mine.length - 4} more ${kind} lines`);
  }
  return out.length ? out.join('\n') : `Nothing holds all of: ${words.join(', ')}. Try one word, or another word for it.`;
}

function selfTest() {
  const ids = new Set(['A-1', 'A-1-plan', 'A-1-REVIEW-R2', 'A-1-REVIEW', 'B-2-review', 'CCX-5a']);
  const doc = (p, title, text) => ({ kind: 'task', path: p, title, text });
  const docs = [doc('tasks/X.md', 'Other', 'codex once'), doc('tasks/Y.md', 'Codex sandbox', 'sandbox'), doc('tasks/Z.md', 'Sandbox', 'nothing')];
  const cases = [
    ['exception above its family', groupOf('GEMINI-VIDEO-1'), GROUPS[2][0]], ['family', groupOf('GEMINI-TOOLS'), GROUPS[3][0]], ['unknown id', groupOf('NEW-1'), OTHER],
    ['title under frontmatter', titleOf('---\nid: x\n---\n\n# Real title\ntext'), 'Real title'], ['Windows line ends', titleOf('---\r\nid: x\r\n---\r\n# Real\r\n'), 'Real'],
    ['the title "Task" says nothing', titleOf('# Task\n\nBuild the thing'), 'Build the thing'], ['its goal says more than its first section', titleOf('# Task\n## Mode\nCodex\n## Goal\nBuild it'), 'Build it'], ['a comment is no title', titleOf('<!-- how to use\nthis file -->\n# Real'), 'Real'], ['a comment in code is no title', titleOf('```\n# npm run\n```\n# Real'), 'Real'], ['a status line is no title', titleOf('Status: READY\nThe plan'), 'The plan'], ['no heading', titleOf('Review this\nmore'), 'Review this'], ['empty file', titleOf(''), ''],
    ['plan beside its task', parentOf('A-1-plan', ids), 'A-1'], ['second review round stands beside the task, not beside the first', parentOf('A-1-REVIEW-R2', ids), 'A-1'], ['review without a task file', parentOf('B-2-review', ids), null], ['a letter is no companion', parentOf('CCX-5a', ids), null],
    ['all words needed, title first', search(docs, ['CODEX', 'sandbox']).map((d) => d.path).join(), 'tasks/Y.md'], ['best match first', search(docs, ['codex']).map((d) => d.path).join(), 'tasks/Y.md,tasks/X.md'],
    ['a short word stands on its own', search([doc('tasks/A.md', 'Read and ready', 'read reader area'), doc('tasks/B.md', 'Tool', 'rea')], ['rea']).map((d) => d.path).join(), 'tasks/B.md'], ['a longer word also finds its longer forms, after itself', search([doc('tasks/A.md', 'Lessons', ''), doc('tasks/B.md', 'x', 'lesson')], ['lesson']).map((d) => d.path).join(), 'tasks/B.md,tasks/A.md'],
    ['signs are plain text', search([doc('tasks/A.md', 'c++ (x)', '')], ['c++', '(x)']).length, 1], ['the found word is in sight', excerpt(`- ${'a '.repeat(200)}needle`, 'needle').includes('needle'), true],
  ];
  const bad = cases.filter(([, got, want]) => got !== want);
  for (const [name, got, want] of bad) console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  console.log(`${cases.length - bad.length} of ${cases.length} find-work tests pass`);
  return bad.length ? 1 : 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const words = process.argv.slice(2).map((w) => w.trim().replaceAll('\\', '/')).filter(Boolean);
  if (words.includes('--test')) process.exit(selfTest());
  if (words.some((w) => /^(-h|--help|\/\?)$/.test(w))) { console.log('node scripts/find-work.mjs               every task, grouped by subject\nnode scripts/find-work.mjs <word> [word] everything that holds all these words\nnode scripts/find-work.mjs --test        its own tests'); process.exit(0); }
  const found = read(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  console.log(words.length ? report(found, words) : overview(found.docs));
}
