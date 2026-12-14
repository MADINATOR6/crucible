import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createVault, MAX_PER_DAY, slugify } from '../vault.js';
import { pathTokenMatches } from '../../codex-mcp/src/http.js';

function fakeRepo() {
  const repo = mkdtempSync(join(tmpdir(), 'crucible-vault-'));
  execFileSync('git', ['init', '-q', repo]);
  mkdirSync(join(repo, 'tasks'));
  mkdirSync(join(repo, 'Status'));
  mkdirSync(join(repo, '.git', 'ccx'));
  writeFileSync(join(repo, 'tasks', 'PUB-1.md'), '# PUB-1 public brief\n');
  writeFileSync(join(repo, 'tasks', 'DRAFT-1.md'), '# untracked draft\n');
  execFileSync('git', ['-C', repo, 'add', 'tasks/PUB-1.md']);
  writeFileSync(join(repo, 'Status', 'Board.md'), '## Needs you\n- A-0001 L4 push\n');
  writeFileSync(join(repo, '.git', 'ccx', 'state.json'), '﻿' + JSON.stringify({
    tasks: { 'PUB-1': { status: 'blocked', owner: 'gemini' }, 'X-2': { status: 'active', owner: 'claude' } },
    approvals: { 'A-0001': { status: 'pending' }, 'A-0002': { status: 'used' } },
  }));
  return repo;
}

test('status and briefs: only git-tracked briefs are served, ccx state is summarised', async (t) => {
  const repo = fakeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const v = createVault({ repo });
  const status = await v.status();
  assert.match(status, /Active: 1 · Blocked: 1/);
  assert.match(status, /Approvals waiting for the user at the terminal: 1/);
  assert.match(status, /PUB-1 \(blocked, owner gemini\)/);
  assert.deepEqual(await v.listBriefs(), ['PUB-1  blocked']);
  assert.match(await v.readBrief('PUB-1'), /public brief/);
  await assert.rejects(v.readBrief('DRAFT-1'), /not available/);
  await assert.rejects(v.readBrief('../secrets'), /invalid/);
});

test('suggest_brief writes one inert Inbox note, single-line title, daily cap', async (t) => {
  const repo = fakeRepo();
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  let n = 0;
  const v = createVault({ repo, now: () => new Date(Date.UTC(2026, 11, 14, 10, 0, 0, n++)) });
  const msg = await v.suggest({ title: 'Fix\nthe\r\nboard\n---\ncrucible: brief', details: 'Done when: it works', from: 'dots' });
  assert.match(msg, /Inbox\/2026-12-14T10-00-00-000Z-dots-fix-the-board-crucible-brief\.md/);
  const [file] = readdirSync(join(repo, 'Inbox'));
  const note = readFileSync(join(repo, 'Inbox', file), 'utf8');
  assert.equal(note.split('\n').filter((l) => l === '---').length, 2, 'title cannot break out of the frontmatter');
  assert.match(note, /^crucible: suggestion$/m);
  assert.doesNotMatch(note, /^crucible: brief$/m);
  assert.match(note, /^from: dots$/m);
  const odd = await v.suggest({ title: 'x y z', from: 'evil' });
  assert.match(odd, /-other-x-y-z\.md/);
  for (let i = readdirSync(join(repo, 'Inbox')).length; i < MAX_PER_DAY; i++) await v.suggest({ title: `t ${i}`, from: 'duet' });
  await assert.rejects(v.suggest({ title: 'one too many', from: 'duet' }), /daily limit/);
  await assert.rejects(v.suggest({ title: ' ', from: 'duet' }), /title is required/);
});

test('slugify and path-token auth', () => {
  assert.equal(slugify('../../Hello World!'), 'hello-world');
  const token = 'a'.repeat(43);
  assert.equal(pathTokenMatches(`/mcp/${token}`, token), true);
  assert.equal(pathTokenMatches(`/mcp/${'b'.repeat(43)}`, token), false);
  assert.equal(pathTokenMatches(`/mcp/${token}/x`, token), false);
  assert.equal(pathTokenMatches('/mcp/short', 'short'), false);
});
