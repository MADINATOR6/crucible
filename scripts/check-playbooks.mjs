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
// What it can see: spending or sending with no yes before it that names the same thing, a step that would get lost, a
// block that is gone although its marker is there, a guide and the index (Reference/Playbooks.md) that do not match.
// What it cannot see: whether a block says what the guide under it says. That needs a reader.
import fs from 'node:fs';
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
  console.log(`${cases.length + card.length - bad} of ${cases.length + card.length} parser tests passed`);
  return bad ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--test')) process.exit(selfTest());
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, '.claude', 'skills'), ref = path.join(root, 'Reference');
  const all = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'SKILL.md'))).map((d) => parsePlaybook(fs.readFileSync(path.join(dir, d, 'SKILL.md'), 'utf8'), d));
  for (const f of fs.readdirSync(ref).filter((n) => n.endsWith('.md'))) {
    const text = fs.readFileSync(path.join(ref, f), 'utf8');
    if (/^## In short\s*$/m.test(text) || text.includes(MARK)) all.push({ ...parsePlaybook(text, f.slice(0, -3).toLowerCase().replace(/[^a-z0-9]+/g, '-')), path: `Reference/${f}` });
  }
  if (process.argv.includes('--cards')) {
    const names = process.argv.slice(process.argv.indexOf('--cards') + 1), page = cards(all, names);
    console.log(page ?? `Unknown name in: ${names.join(' ')}. Known: ${all.map((p) => p.id).join(', ')}`);
    process.exit(page === null ? 1 : 0);
  }
  if (process.argv.includes('--json')) { console.log(JSON.stringify(all, null, 1)); process.exit(0); }
  // The index names every guide: one that is gone, or one that nobody can find, shows here.
  const index = fs.readFileSync(path.join(ref, 'Playbooks.md'), 'utf8'), at = (p) => p.path || `.claude/skills/${p.id}/SKILL.md`;
  for (const p of all) if (!index.includes(`\`${at(p)}\``)) p.faults.push('has no row in Reference/Playbooks.md');
  for (const p of notInTable(all, index)) p.faults.push('is not in the table "From a project to its playbooks" in Reference/Playbooks.md');
  const lost = [...new Set([...index.matchAll(/`((?:\.claude\/skills|Reference)\/[^`<>]+\.md)`/g)].map((m) => m[1]))].filter((p) => !fs.existsSync(path.join(root, p)));
  for (const p of lost) all.push({ id: p, faults: ['stands in Reference/Playbooks.md, but the file is gone'] });
  const bad = all.filter((p) => p.faults.length);
  for (const p of bad) for (const f of p.faults) console.log(`FAIL ${p.id}: ${f}`);
  console.log(`${all.length - bad.length} of ${all.length} playbooks have a good summary`);
  process.exit(bad.length ? 1 : 0);
}
