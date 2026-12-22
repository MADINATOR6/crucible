// Checks the "In short" block at the top of every playbook: each .claude/skills/<id>/SKILL.md must have one, and every
// Reference/*.md that has one is a playbook too.
// The command centre reads these blocks, so a playbook is described in one place only.
//   node scripts/check-playbooks.mjs          exit 1 and a list when a block is missing or broken
//   node scripts/check-playbooks.mjs --json   the parsed blocks, as the command centre gets them
//   node scripts/check-playbooks.mjs --test   the parser's own tests, no files read
// The block: "## In short", then "- Name:", "- Type:", "- Makes:", "- Pick it when:", "- Not for:", "- Cost:",
// then numbered steps "1. Who: what". Who is You, Claude, Codex, Antigravity, Any AI or Another AI, with
// "(approve)" where work waits for the user's yes and "(credits)" or "(money)" where it can cost something.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = ['video', 'site', 'app', 'image', 'doc', 'study', 'check'];
const WHO = { You: 'you', Claude: 'claude', Codex: 'codex', Antigravity: 'agy', 'Any AI': 'any', 'Another AI': 'another' };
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
  for (const line of block.split('\n').filter((l) => /^\d+\. /.test(l))) {
    const m = line.match(/^(\d+)\. ([A-Za-z ]+?)(?: \((approve|credits|money)\))?: (.+)$/);
    if (!m || !WHO[m[2]]) { faults.push(`step not understood: ${line.slice(0, 80)}`); want++; continue; }
    if (+m[1] !== want) faults.push(`step ${m[1]} should be number ${want}`);
    if (m[3] === 'approve' && m[2] !== 'You') faults.push(`step ${m[1]}: only You can approve`);
    want++;
    out.steps.push({ who: WHO[m[2]], text: m[4].trim(), ...(m[3] === 'approve' ? { ask: true } : m[3] ? { spends: m[3] } : {}) });
  }
  if (out.steps.length < 3) faults.push('has fewer than 3 steps');
  const first = out.steps.findIndex((x) => x.spends), yes = out.steps.findIndex((x) => x.ask);
  if (first >= 0 && (yes < 0 || yes > first)) faults.push('spends something before the user has said yes');
  return { ...out, faults };
}

function selfTest() {
  const good = '# T\n\n## In short\n\n- Name: A\n- Type: video\n- Makes: B\n- Pick it when: C\n- Not for: D\n- Cost: Free\n\n1. You (approve): Yes\n2. Codex (credits): Make\n3. Any AI: Check\n\n## Next\n1. Bob: not a step\n';
  const cases = [
    ['a good block', good, []], ['Windows line ends', good.replace(/\n/g, '\r\n'), []], ['a block at the end of the file', good.split('\n## Next')[0], []],
    ['no block', '# T\n\n## Rules\n', ['has no']], ['a missing field', good.replace('- Cost: Free\n', ''), ['"- Cost:" is missing']],
    ['spending before the yes', good.replace('1. You (approve)', '1. You'), ['spends something']], ['a stranger', good.replace('Any AI', 'Bob'), ['not understood', 'fewer than 3']],
    ['a skipped number', good.replace('3. Any', '4. Any'), ['should be number 3']], ['an AI that approves', good.replace('3. Any AI:', '3. Any AI (approve):'), ['only You']], ['a wrong type', good.replace('Type: video', 'Type: film'), ['not one of']],
  ];
  let bad = 0;
  for (const [what, text, want] of cases) {
    const got = parsePlaybook(text, 't').faults, ok = got.length === want.length && want.every((w, i) => got[i].includes(w));
    if (!ok) { bad++; console.log(`FAIL ${what}: ${JSON.stringify(got)}`); }
  }
  console.log(`${cases.length - bad} of ${cases.length} parser tests passed`);
  return bad ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--test')) process.exit(selfTest());
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, '.claude', 'skills'), ref = path.join(root, 'Reference');
  const all = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'SKILL.md'))).map((d) => parsePlaybook(fs.readFileSync(path.join(dir, d, 'SKILL.md'), 'utf8'), d));
  for (const f of fs.readdirSync(ref).filter((n) => n.endsWith('.md'))) {
    const text = fs.readFileSync(path.join(ref, f), 'utf8');
    if (/^## In short\s*$/m.test(text)) all.push({ ...parsePlaybook(text, f.slice(0, -3).toLowerCase().replace(/[^a-z0-9]+/g, '-')), path: `Reference/${f}` });
  }
  if (process.argv.includes('--json')) { console.log(JSON.stringify(all, null, 1)); process.exit(0); }
  const bad = all.filter((p) => p.faults.length);
  for (const p of bad) for (const f of p.faults) console.log(`FAIL ${p.id}: ${f}`);
  console.log(`${all.length - bad.length} of ${all.length} playbooks have a good summary`);
  process.exit(bad.length ? 1 : 0);
}
