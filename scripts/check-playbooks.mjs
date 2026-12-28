// Checks the "In short" block at the top of every playbook: each .claude/skills/<id>/SKILL.md must have one, and every
// Reference/*.md that has one is a playbook too.
// The command centre reads these blocks, so a playbook is described in one place only.
//   node scripts/check-playbooks.mjs          exit 1 and a list when a block is missing or broken
//   node scripts/check-playbooks.mjs --json   the parsed blocks, as the command centre gets them
//   node scripts/check-playbooks.mjs --cards  when to pick each one and when not, on one page; with names, their steps too
//   node scripts/check-playbooks.mjs --test   the parser's own tests, no files read
// The block: "## In short", then "- Name:", "- Type:", "- Makes:", "- Pick it when:", "- Not for:", "- Cost:",
// then numbered steps "1. Who: what". Who is You, Claude, Codex, Antigravity, Any AI or Another AI, with
// "(approve)" where work waits for the user's yes and "(credits)" or "(money)" where it can cost something.
// What it can see (by words only: a pass is no proof that the right yes stands there): spending or sending with no yes before it, a step that would get lost, a
// block that is gone although its marker is there, a guide and the index (Reference/Playbooks.md) that do not match.
// In every guide and rule file: a link or heading that is gone, a script that does not exist, an option a .ps1 does not
// have, and a skill whose header is not closed (then no AI finds it).
// What it cannot see: whether a block says what the guide under it says. That needs a reader.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = ['video', 'site', 'app', 'image', 'doc', 'study', 'check'];
const WHO = { You: 'you', Claude: 'claude', Codex: 'codex', Antigravity: 'agy', 'Any AI': 'any', 'Another AI': 'another' };
// Which words in a yes cover which kind of step.
const COVERS = { credits: /credit/i, money: /price|money|cost|pay|spend/i }, PAID = /credit|money|price|paid|units|US\$/i;
const OUT = { publish: /publish|public|post/i, post: /publish|public|post/i, send: /send|sent|goes out/i, email: /send|sent|mail/i, upload: /upload|goes into|send/i, deploy: /publish|public|deploy|online/i, merge: /merge/i, delete: /delet/i };
const MARK = 'The command centre reads this block', has = Object.hasOwn;
const FIELDS = { Name: 'name', Type: 'type', Makes: 'makes', 'Pick it when': 'pick', 'Not for': 'notFor', Cost: 'cost' };

export function parsePlaybook(text, id) {
  const faults = [], out = { id, steps: [] }, s = String(text).replace(/\r\n/g, '\n');
  const block = s.match(/^## In short\n([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1];
  if (!block) return { ...out, faults: ['has no "## In short" block'] };
  for (const [label, key] of Object.entries(FIELDS)) {
    const hit = block.match(new RegExp(`^- ${label}: (.+)$`, 'm'));
    if (hit) out[key] = hit[1].trim(); else faults.push(`"- ${label}:" is missing`);
  }
  if (out.type && !TYPES.includes(out.type)) faults.push(`type "${out.type}" is not one of ${TYPES.join(', ')}`);
  let want = 1;
  for (const line of block.split('\n').filter((l) => /^\s*(?:[-*]\s*)?\d+[.)]/.test(l))) {
    const m = line.match(/^(\d+)\. ([A-Za-z ]+?)(?: \((approve|credits|money)\))?: (.+)$/);
    if (!m || !has(WHO, m[2])) { faults.push(`step not understood: ${line.slice(0, 80)}`); want++; continue; }
    if (+m[1] !== want) faults.push(`step ${m[1]} should be number ${want}`);
    if (m[3] === 'approve' && m[2] !== 'You') faults.push(`step ${m[1]}: only You can approve`);
    want++;
    out.steps.push({ who: WHO[m[2]], text: m[4].trim(), ...(m[3] === 'approve' ? { ask: true } : m[3] ? { spends: m[3] } : {}) });
  }
  if (out.steps.length < 3) faults.push('has fewer than 3 steps');
  const yes = [];
  out.steps.forEach((x, i) => {
    if (x.ask) return yes.push(x.text);
    if (x.spends && !yes.some((t) => COVERS[x.spends].test(t))) faults.push(`step ${i + 1} spends ${x.spends} before a yes that names it`);
    const acts = x.who === 'you' ? [] : x.text.toLowerCase().replaceAll('e-mail', 'email').matchAll(/(?:^|\b(?:and|or|then) |[,.;:] )(publish|post|send|email|upload|deploy|merge|delete)\b/g);
    for (const [, act] of acts) if (!yes.some((t) => OUT[act].test(t))) faults.push(`step ${i + 1} would ${act} without a yes that names it`);
  });
  const paid = PAID.test(out.cost || ''), spends = out.steps.some((x) => x.spends);
  if (out.cost && spends && !paid) faults.push('has a step that spends, and its cost line does not say so');
  if (!spends && /\bcredits\b|real money|US\$/i.test(out.cost || '')) faults.push('its cost line names credits or money, and no step is marked with it');
  return { ...out, faults };
}

// The makers (every type but check) that the project table does not name: nobody would choose them.
export function notInTable(all, index) {
  const table = /^## From a project to its playbooks$([\s\S]*?)(?=^## )/m.exec(index)?.[1] ?? '';
  return all.filter((p) => p.type && p.type !== 'check' && !table.includes(`\`${p.id}\``));
}

// One page to choose from: the choice stays with the reader. With names, those playbooks in full; null when a name is unknown.
export function cards(all, names = []) {
  const want = names.map((n) => n.toLowerCase()), known = (n) => all.some((p) => p.id === n);
  if (!want.every(known)) return null;
  const label = Object.fromEntries(Object.entries(WHO).map(([k, v]) => [v, k]));
  return all.filter((p) => !want.length || want.includes(p.id)).map((p) => [
    `${p.id} (${p.type}): ${p.makes}`, `  Pick it when: ${p.pick}`, `  Not for: ${p.notFor}`,
    ...(want.length ? [`  Cost: ${p.cost}`, ...p.steps.map((s, i) => `  ${i + 1}. ${label[s.who]}${s.ask ? ' (approve)' : s.spends ? ` (${s.spends})` : ''}: ${s.text}`)] : []),
    `  Read: ${p.path || `.claude/skills/${p.id}/SKILL.md`}`].join('\n')).join('\n');
}

const slug = (t) => t.trim().toLowerCase().replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
// The options a script takes. One without a param block reads its own list: there no option can be shortened.
const options = (ps1) => {
  const block = /\bparam\s*\(([\s\S]*?)\n\)|\bparam\s*\((.*)\)/i.exec(ps1)?.slice(1).join('');
  const names = block ? [...block.matchAll(/(?<!=\s*)\$(\w+)/g)] : [...(/-(?:not)?in @\(('-[a-z][^)]*)\)/i.exec(ps1)?.[1] ?? '').matchAll(/'-(\w+)'/g)];
  const known = [...new Set(names.map((m) => m[1].toLowerCase()))];
  return known.length ? (o) => known.includes(o) || (!!block && known.filter((k) => k.startsWith(o)).length === 1) : () => true;
};

// The same private files as in gemini-video.ps1.
const PRIVATE = /(^|\/)(\.env|id_rsa|\.git(\/|$)|status\/\.runs(\/|$)|lifting-tracker\/(data\/)?private(\/|$))|\.(pem|key|pfx|p12|xlsx|xls|xlsm)$/;

// Reads a file of the repository, '' for a folder, null for what is not there, lies outside or is private.
export function reader(root, secret = []) {
  const top = fs.realpathSync(root), low = secret.map((s) => s.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase());
  return (f) => {
    const wanted = path.resolve(top, f);
    const inside = (full) => { const r = path.relative(top, full).replaceAll('\\', '/').toLowerCase(); return !/^\.\.(\/|$)/.test(r) && !path.isAbsolute(r) && !PRIVATE.test(r) && !low.some((s) => `/${r}/`.includes(`/${s}/`)); };
    if (!inside(wanted) || !fs.existsSync(wanted) || !inside(fs.realpathSync(wanted))) return null;
    return fs.statSync(wanted).isDirectory() ? '' : fs.readFileSync(wanted, 'utf8');
  };
}

// Faults of one guide. read(path from the root) gives a file's text, '' for a folder, null when it is not there.
export function deadParts(file, text, read) {
  const s = text.replace(/\r\n/g, '\n'), here = path.posix.dirname(file), out = [];
  if (file.endsWith('SKILL.md') && !/^---\n[\s\S]*?\n---\n/.test(s)) out.push('line 1: the header between the two --- lines is not closed');
  s.split('\n').forEach((line, i) => {
    const say = (t) => out.push(`line ${i + 1}: ${t}`);
    for (const m of line.replace(/`[^`]*`/g, '').matchAll(/\]\((?:<([^>]+)>|([^)\s]+))\)/g)) {
      const raw = m[1] ?? m[2], hub = /^https:\/\/github\.com\/MADINATOR6\/crucible\/blob\/main\/(.+)$/.exec(raw)?.[1];
      if (!hub && /^[a-z]+:/i.test(raw)) continue;
      const [to, head] = decodeURIComponent(hub ?? raw).split('#'), at = hub ? to : to ? path.posix.join(here, to) : file, got = at === file ? s : read(at);
      if (got === null) say(`the link to ${raw} leads nowhere`);
      else if (head && at.endsWith('.md') && ![...got.matchAll(/^#{1,6} (.+)$/gm)].some((h) => slug(h[1]) === head)) say(`no heading for the link ${raw}`);
    }
    const plain = line.replace(/<[^<>`]*>/g, '*'), found = [...plain.matchAll(/(?<![\w/\\.-])((?:scripts|plugins|ccx)[\\/][\w\\/.-]+\.(?:ps1|mjs|json|py|js))\b/g)];
    const given = (m) => /\s-(?!File\b)[a-z]\w*\s+["']?$/i.test(plain.slice(0, m.index));  // a script handed to an option is no command
    for (const [k, m] of found.entries()) {  // each command by itself: up to the next command, or to its own end
      const tail = plain.slice(m.index + m[1].length, given(m) ? m.index + m[1].length : found.slice(k + 1).find((n) => !given(n))?.index).split('`')[0].replace(/"[^"]*"|'[^']*'/g, '').split(/[|;]|&&/)[0];
      const at = m[1].replaceAll('\\', '/'), got = read(at) ?? read(path.posix.join(here, at));
      if (got === null) { say(`${at} does not exist`); continue; }
      const takes = at.endsWith('.ps1') ? options(got) : () => true;
      for (const o of tail.matchAll(/\s-([a-z]\w*)/gi)) if (!takes(o[1].toLowerCase())) say(`${at} has no option -${o[1]}`);
    }
  });
  return out;
}

function selfTest() {
  const good = '# T\n\n## In short\n\n- Name: A\n- Type: video\n- Makes: B\n- Pick it when: C\n- Not for: D\n- Cost: Credits\n\n1. You (approve): The credits\n2. Codex (credits): Make\n3. Any AI: Check\n\n## Next\n1. Bob: not a step\n';
  const cases = [
    ['a good block', good, []], ['Windows line ends', good.replace(/\n/g, '\r\n'), []], ['a block at the end of the file', good.split('\n## Next')[0], []],
    ['no block', '# T\n\n## Rules\n', ['has no']], ['a missing field', good.replace('- Cost: Credits\n', ''), ['"- Cost:" is missing']],
    ['spending before the yes', good.replace('1. You (approve)', '1. You'), ['spends credits']],
    ['a yes to something else', good.replace('The credits', 'The storyboard'), ['spends credits']], ['credits approved, money spent', good.replace('3. Any AI: Check', '3. Claude (money): Buy a clip'), ['spends money']],
    ['publishing without a yes', good.replace('Check', 'Publish it to everybody'), ['would publish']], ['publishing after a yes', good.replace('The credits', 'The credits, and to publish it').replace('Check', 'Publish it'), []],
    ['a step pushed in', good.replace('3. Any', '  3. Any'), ['not understood', 'fewer than 3']], ['free, and spends', good.replace('Cost: Credits', 'Cost: Free'), ['has a step that spends']], ['credits approved as a quote, money spent', good.replace('The credits', 'The credit quote').replace('3. Any AI: Check', '3. Codex (money): Buy music'), ['spends money']],
    ['two acts, one yes', good.replace('The credits', 'The credits. Send it to me').replace('Check', 'Send it to me and publish it'), ['would publish']], ['no space after the point', good.replace('3. Any', '3.Any'), ['not understood', 'fewer than 3']],
    ['every mark taken away', good.replace(' (approve)', '').replace(' (credits)', ''), ['names credits or money']], ['free here, paid there', good.replace('Cost: Credits', 'Cost: Free on your PC. A cloud render uses paid units'), []],
    ['a word every object has', good.replace('3. Any AI', '3. constructor'), ['not understood', 'fewer than 3']], ['a stranger', good.replace('Any AI', 'Bob'), ['not understood', 'fewer than 3']],
    ['a skipped number', good.replace('3. Any', '4. Any'), ['should be number 3']], ['an AI that approves', good.replace('3. Any AI:', '3. Any AI (approve):'), ['only You']], ['a wrong type', good.replace('Type: video', 'Type: film'), ['not one of']],
  ];
  let bad = 0;
  for (const [what, text, want] of cases) {
    const got = parsePlaybook(text, 't').faults, ok = got.length === want.length && want.every((w, i) => got[i].includes(w));
    if (!ok) { bad++; console.log(`FAIL ${what}: ${JSON.stringify(got)}`); }
  }
  const two = [parsePlaybook(good, 'one'), { ...parsePlaybook(good.replace('- Name: A', '- Name: Z'), 'two'), path: 'Reference/Two.md' }];
  const card = [['every playbook, without steps', cards(two), ['one (video): B', 'Pick it when: C', 'Not for: D', 'Read: .claude/skills/one/SKILL.md', 'Read: Reference/Two.md'], '1. You'],
    ['the named one, with steps', cards(two, ['TWO']), ['two (video)', '1. You (approve): The credits', '2. Codex (credits): Make'], 'one (video)'], ['an unknown name', cards(two, ['one', 'three']) ?? 'refused', ['refused'], 'one (video)']];
  const table = '# Index\n\n## From a project to its playbooks\n\n| Page | `one` | none |\n\n## 1. Pages\n\n`two`\n', left = notInTable([...two, { ...two[0], id: 'judge', type: 'check' }], table).map((p) => p.id).join();
  card.push(['a maker outside the project table', `left: ${left}`, ['left: two'], 'judge']);
  for (const [what, got, has_, not] of card) if (!has_.every((t) => got.includes(t)) || got.includes(not)) { bad++; console.log(`FAIL cards, ${what}: ${got}`); }
  const files = { 'Reference/A b.md': '## One, two\n', 'scripts/x.ps1': 'param(\n  [string]$Source,\n  [switch]$Draft\n)\n', 'scripts/y.mjs': '', 'scripts/two.ps1': 'param(\n  [string]$TaskId,\n  [string]$TaskFile = $null,\n  [string]$Class\n)\n', 'scripts/own.ps1': "if ($name -notin @('-Source', '-Out')) { exit 2 }\n" }, read = (f) => files[f] ?? null;
  const parts = [['good links and commands', 'Reference/T.md', '[a](A%20b.md#one-two) [b](<A b.md>) [c](https://x.org/no.md) `[d](no.md)`\n`scripts\\x.ps1 -Source "-no" -Dr` and `scripts/y.mjs --any`', []],
    ['a dead link', 'Reference/T.md', '[a](No.md)', ['leads nowhere']], ['a dead heading', 'Reference/T.md', '\n[a](A%20b.md#three)', ['line 2: no heading']], ['a dead page on GitHub', 'Reference/T.md', '[a](https://github.com/MADINATOR6/crucible/blob/main/No.md)', ['leads nowhere']],
    ['a script that is gone', 'T.md', '`node scripts/z.mjs`', ['does not exist']], ['a wrong option', 'T.md', '`scripts\\x.ps1 -Quelle a`', ['no option -Quelle']],
    ['a shortened option that fits two', 'T.md', '`scripts/two.ps1 -Task X`', ['no option -Task']], ['a script with its own list', 'T.md', '`scripts/own.ps1 -Source a -Banana v`', ['no option -Banana']],
    ['a script handed to an option', 'T.md', '`scripts/two.ps1 -TaskFile scripts/own.ps1 -TaskId X`', []], ['its option is not the first one\'s', 'T.md', '`scripts/two.ps1 -TaskFile scripts/own.ps1 -Source X`', ['two.ps1 has no option -Source']], ['one letter', 'T.md', '`scripts/own.ps1 -Source a -Z x`', ['no option -Z']],
    ['a second command after the first', 'T.md', '`scripts/two.ps1 -TaskId X; scripts/gone.ps1`', ['gone.ps1 does not exist']], ['an option after a choice', 'T.md', '`scripts/two.ps1 -Class <normal\\|complex> -Bogus x`', ['no option -Bogus']],
    ['an open header', '.claude/skills/a/SKILL.md', '---\nname: a\ndescription: b.---\n\n# A\n', ['not closed']]];
  for (const [what, f, text, want] of parts) { const got = deadParts(f, text, read); if (got.length !== want.length || !want.every((w, i) => got[i].includes(w))) { bad++; console.log(`FAIL ${what}: ${JSON.stringify(got)}`); } }
  card.push(...parts);
  const box = fs.mkdtempSync(path.join(os.tmpdir(), 'guides-')), home = path.join(box, 'repo');
  for (const [f, t] of [['repo/a.md', 'open'], ['repo/secret/b.md', 'closed'], ['repo/deep/Secret/b.md', 'closed'], ['repo/secrets.md', 'open'], ['repo/.env.example', 'closed'], ['repo/lifting-tracker/private/t.md', 'closed'], ['repo/t.xlsx', 'closed'], ['out.md', 'closed']]) { fs.mkdirSync(path.dirname(path.join(box, f)), { recursive: true }); fs.writeFileSync(path.join(box, f), t); }
  const look = reader(home, ['secret/']), seen = ['a.md', 'secrets.md', 'secret/b.md', 'deep/Secret/b.md', 'x/../Secret/b.md', '.env.example', 'lifting-tracker/private/t.md', 't.xlsx', '../out.md', path.join(box, 'out.md')].map((f) => look(f));
  fs.rmSync(box, { recursive: true });
  card.push('reader'); if (JSON.stringify(seen) !== JSON.stringify(['open', 'open', ...Array(8).fill(null)])) { bad++; console.log(`FAIL private or outside files: ${JSON.stringify(seen)}`); }
  console.log(`${cases.length + card.length - bad} of ${cases.length + card.length} parser tests passed`);
  return bad ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--test')) process.exit(selfTest());
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, '.claude', 'skills'), ref = path.join(root, 'Reference');
  const read = reader(root, JSON.parse(fs.readFileSync(path.join(root, 'ccx', 'policy.json'), 'utf8')).privacy.excludePaths);   // every guide is read through it
  const all = fs.readdirSync(dir).map((d) => [d, read(`.claude/skills/${d}/SKILL.md`)]).filter(([, text]) => text).map(([d, text]) => parsePlaybook(text, d));
  for (const f of fs.readdirSync(ref).filter((n) => n.endsWith('.md'))) {
    const text = read(`Reference/${f}`) ?? '';
    if (/^## In short\s*$/m.test(text) || text.includes(MARK)) all.push({ ...parsePlaybook(text, f.slice(0, -3).toLowerCase().replace(/[^a-z0-9]+/g, '-')), path: `Reference/${f}` });
  }
  if (process.argv.includes('--cards')) {
    const names = process.argv.slice(process.argv.indexOf('--cards') + 1), page = cards(all, names);
    console.log(page ?? `Unknown name in: ${names.join(' ')}. Known: ${all.map((p) => p.id).join(', ')}`);
    process.exit(page === null ? 1 : 0);
  }
  if (process.argv.includes('--json')) { console.log(JSON.stringify(all, null, 1)); process.exit(0); }
  // The index names every guide: one that is gone, or one that nobody can find, shows here.
  const index = read('Reference/Playbooks.md') ?? '', at = (p) => p.path || `.claude/skills/${p.id}/SKILL.md`;
  for (const p of all) if (!index.includes(`\`${at(p)}\``)) p.faults.push('has no row in Reference/Playbooks.md');
  for (const p of notInTable(all, index)) p.faults.push('is not in the table "From a project to its playbooks" in Reference/Playbooks.md');
  const lost = [...new Set([...index.matchAll(/`((?:\.claude\/skills|Reference)\/[^`<>]+\.md)`/g)].map((m) => m[1]))].filter((p) => !fs.existsSync(path.join(root, p)));
  for (const p of lost) all.push({ id: p, faults: ['stands in Reference/Playbooks.md, but the file is gone'] });
  const under = (d) => read(d) === null ? [] : fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((f) => f.isDirectory() ? under(`${d}/${f.name}`) : f.name.endsWith('.md') ? [`${d}/${f.name}`] : []);   // a private folder is not even listed
  const guides = [...under('Reference'), ...under('.claude/skills'), 'AGENTS.md', 'CLAUDE.md', 'HANDOFF.md', 'LESSONS.md', 'Start Here.md', 'EXTERNAL-TOOLS.md', 'ccx/TOOL-RULES.md', 'ccx/TEAM-RULES.md'];
  let dead = 0;
  for (const g of guides) for (const f of deadParts(g, read(g) ?? '', read)) { dead++; console.log(`FAIL ${g}, ${f}`); }
  const bad = all.filter((p) => p.faults.length);
  for (const p of bad) for (const f of p.faults) console.log(`FAIL ${p.id}: ${f}`);
  console.log(`${all.length - bad.length} of ${all.length} playbooks have a good summary; ${dead || 'no'} dead links, scripts or options in ${guides.length} guides`);
  process.exit(bad.length || dead ? 1 : 0);
}
