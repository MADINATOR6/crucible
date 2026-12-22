// Finds models the workflow does not know yet, and names the workflow still uses although they are gone.
//
//   node scripts/models.mjs            read the makers' pages and the local programs, compare with ccx/models.json
//   node scripts/models.mjs --accept   the same, then write what was found as the new known list (after you dealt with it)
//   node scripts/models.mjs --test     offline self-check
//
// Exit 0: nothing new. 1: something is new or gone, read the list. 2: a source could not be read, so the answer is incomplete.
// It only reads public pages (no account, no key, nothing about this project is sent) and asks the local agy for its own
// list. It never changes ccx/policy.json: which model gets which job is decided by a test and by the user (AGENTS.md, Effort).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(repo, 'ccx', 'models.json');

// One name per maker's own spelling. Pictures, links and page names on the same pages must not match.
export const NAMES = {
  claude: /(?<![\w./-])claude-(?:opus|sonnet|haiku|fable|mythos)-\d+(?:-\d{1,2})?(?![\w-])/g,
  gpt: /(?<![\w./#-])gpt-\d(?:\.\d+)?(?:-[a-z]+)*(?![\w-]|\.\w)/g,
  gemini: /(?<![\w./#-])gemini-(?:\d(?:\.\d+)?-)?(?!api|docs|cli|enterprise|admin|skills)[a-z]+(?:-(?!models)[a-z]+|-\d+(?:\.\d+)?)*(?![\w-])/g,
};
const PAGES = {
  claude: 'https://platform.claude.com/docs/en/models/overview.md',
  gpt: 'https://learn.chatgpt.com/docs/models.md',
  gemini: 'https://aistudio.google.com/docs/models.md',
};
export const find = (maker, text) => [...new Set(text.match(NAMES[maker]) || [])].sort();
export function compare(known, now) {
  return { added: now.filter(x => !known.includes(x)), gone: known.filter(x => !now.includes(x)) };
}
// The new known list, or null when a source failed: its date says when everything was read (ccx health counts from it).
export function accepted(known, now, failed, date) {
  return failed.length ? null : { ...known, checked: date, lists: { ...known.lists, ...now } };
}
// Every model name in the routing policy, with the list it must stand in.
export function used(policy) {
  const names = new Set(JSON.stringify([policy.models, policy.classes, policy.taskTypes], (k, v) => (k === 'note' ? undefined : v))
    .match(/"(?:(?:claude|gpt)-[a-z0-9.-]*\d[a-z0-9.-]*|gemini-[a-z0-9.-]+)"/g)?.map(s => s.slice(1, -1)));   // claude-subagent is a helper, not a model
  return [...names].sort();
}

async function page(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'model-check' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
function agy() {
  const exe = process.env.CRUCIBLE_AGY_EXE || path.join(os.homedir(), '.local', 'agy', 'bin', process.platform === 'win32' ? 'agy.exe' : 'agy');
  return execFileSync(fs.existsSync(exe) ? exe : 'agy', ['models'], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n').map(l => l.split('\t')[0].trim()).filter(s => /^[a-z0-9.-]+$/.test(s)).sort();
}
function codex() {
  const file = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'models_cache.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')).models.filter(m => m.visibility === 'list').map(m => m.slug).sort();
}

async function main(accept) {
  const known = JSON.parse(fs.readFileSync(FILE, 'utf8')), now = {}, failed = [];
  const get = async (name, f) => {
    try { const list = await f(); if (!list.length) throw new Error('no model names found: the page or program changed'); now[name] = list; }
    catch (e) { failed.push(`${name}: ${String(e.message).split('\n')[0].slice(0, 120)}`); }
  };
  await Promise.all([...Object.keys(PAGES).map(m => get(m, async () => find(m, await page(PAGES[m])))), get('agy', async () => agy()), get('codex', async () => codex())]);
  let news = 0;
  for (const name of Object.keys(now)) {
    const { added, gone } = compare(known.lists[name] || [], now[name]); news += added.length + gone.length;
    console.log(`${name}: ${now[name].length} models${added.length ? `; NEW ${added.join(', ')}` : ''}${gone.length ? `; GONE ${gone.join(', ')}` : ''}`);
  }
  // A name in the policy that its program or maker no longer lists would fail at the next run.
  const policy = JSON.parse(fs.readFileSync(path.join(repo, 'ccx', 'policy.json'), 'utf8').replace(/^\uFEFF/, ''));
  if (now.agy && now.codex && now.claude) {
    const listed = new Set([...now.agy, ...now.codex, ...now.claude]), stale = used(policy).filter(x => !listed.has(x));
    if (stale.length) { news += stale.length; console.log(`policy: names nobody lists any more: ${stale.join(', ')}`); }
  }
  for (const f of failed) console.log(`NOT READ ${f}`);
  const next = accept && accepted(known, now, failed, new Date().toISOString().slice(0, 10));
  if (next) { fs.writeFileSync(FILE, JSON.stringify(next, null, 2) + '\n'); console.log(`known list written, ${next.checked}`); }
  else if (accept) console.log('Nothing written: a source could not be read, and the date must not claim a full check.');
  else if (news) console.log('Read what is new at the maker, test it on a real job, then change the policy and run again with --accept (AGENTS.md, Effort).');
  return failed.length ? 2 : news && !accept ? 1 : 0;
}

function test() {
  let bad = 0; const is = (what, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${ok ? '' : ` got ${JSON.stringify(got)}`}`); };
  is('Claude names, not page names', find('claude', 'use `claude-opus-5-6` or claude-haiku-5-5, see claude-in-amazon-bedrock, anthropic.claude-opus-5-6 and /claude-sonnet-9'), ['claude-haiku-5-5', 'claude-opus-5-6']);
  is('GPT names, not pictures or anchors', find('gpt', 'slug="gpt-6.3-astra" "/images/gpt-6.2-sol-block.webp" #gpt-55-retirement (#app-gpt-61-sol) #gpt-6-old gpt-7, gpt-6-luna.'), ['gpt-6-luna', 'gpt-6.3-astra', 'gpt-7']);
  is('Gemini names, not tools', find('gemini', '`gemini-helium` gemini-4-neon, gemini-3.8-flash-tts gemini-live-1 gemini-api-key gemini-skills #gemini-25-pro gemini-2.5-pro-models https://x/gemini-5'), ['gemini-3.8-flash-tts', 'gemini-4-neon', 'gemini-helium', 'gemini-live-1']);
  is('new and gone', compare(['a', 'b'], ['b', 'c']), { added: ['c'], gone: ['a'] });
  is('no new date when a source failed', accepted({ checked: 'old', lists: { a: ['x'] } }, { a: ['y'] }, ['agy: signed out'], 'new'), null);
  is('accepted list', accepted({ about: 'k', checked: 'old', lists: { a: ['x'], b: ['z'] } }, { a: ['y'] }, [], 'new'), { about: 'k', checked: 'new', lists: { a: ['y'], b: ['z'] } });
  is('policy names without helpers or notes', used({ models: { claude: { lead: 'claude-opus-5-6', agent: 'claude-subagent', note: 'was "claude-opus-5-5"' } }, classes: { normal: { codexModel: 'gpt-6.2-sol', geminiModel: 'gemini-helium-medium' } }, taskTypes: {} }), ['claude-opus-5-6', 'gemini-helium-medium', 'gpt-6.2-sol']);
  const list = JSON.parse(fs.readFileSync(FILE, 'utf8')), all = new Set(Object.values(list.lists).flat());
  is('every policy name is in the known list', used(JSON.parse(fs.readFileSync(path.join(repo, 'ccx', 'policy.json'), 'utf8').replace(/^\uFEFF/, ''))).filter(x => !all.has(x)), []);
  console.log(bad ? `${bad} failed` : 'all passed'); return bad ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = process.argv.includes('--test') ? test() : await main(process.argv.includes('--accept'));
}
