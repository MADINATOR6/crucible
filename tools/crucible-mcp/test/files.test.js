import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFiles } from '../files.js';
import { buildTools } from '../tools.js';

const dir = mkdtempSync(join(tmpdir(), 'cmcp-'));
const root = join(dir, 'workspaces'); const mem = join(dir, 'memory');
mkdirSync(join(root, 'general', '.crucible-uploads'), { recursive: true });
mkdirSync(join(root, 'general', 'nursing-a2'), { recursive: true });
mkdirSync(join(root, 'general', 'docs'), { recursive: true });
mkdirSync(join(root, 'private'), { recursive: true }); mkdirSync(mem);
writeFileSync(join(root, 'general', 'a.md'), 'hello');
writeFileSync(join(root, 'general', 'docs', 'k.md'), 'api_key = abcdefghijklmnop1234');
writeFileSync(join(root, 'general', '.env'), 'X=1');
writeFileSync(join(root, 'general', 'auth.json'), '{}');
writeFileSync(join(root, 'general', '.crucible-uploads', 'u.png'), 'x');
writeFileSync(join(root, 'general', 'nursing-a2', 'n.md'), 'secret');
writeFileSync(join(root, 'private', 'p.md'), 'nope');
writeFileSync(join(dir, 'outside.md'), 'outside');
writeFileSync(join(root, 'general', 'bin.dat'), Buffer.from([1, 0, 2]));
writeFileSync(join(mem, 'general.md'), 'brain');
try { symlinkSync(join(dir, 'outside.md'), join(root, 'general', 'link.md')); } catch {}
const f = createFiles({ root, memoryDir: mem, allow: ['general'] });
const tools = Object.fromEntries(buildTools({ files: f, redact: (t) => t }).map((t) => [t.name, t]));

test('workspaces respect allowlist', async () => assert.deepEqual(await f.listWorkspaces(), ['general']));
test('memory', async () => assert.equal(await f.readMemory('general'), 'brain'));
test('read ok / list hides blocked', async () => {
  assert.equal(await f.read('general', 'a.md'), 'hello');
  assert.deepEqual(await f.list('general', ''), ['a.md', 'bin.dat', 'docs/', ...(await f.list('general', '')).filter((n) => n === 'link.md')]);
});
test('blocked and escaping paths rejected', async () => {
  for (const p of ['.env', 'auth.json', '.crucible-uploads/u.png', 'nursing-a2/n.md', '../private/p.md', '..\\..\\outside.md', 'C:/Windows/win.ini', '/etc/passwd', 'a.md:stream', 'link.md', 'docs/../.env'])
    await assert.rejects(f.read('general', p), undefined, p);
  await assert.rejects(f.read('private', 'p.md'));
  await assert.rejects(f.readMemory('private'));
  await assert.rejects(f.read('..', 'x'));
  await assert.rejects(f.read('general', 'bin.dat'));
});
test('tool args strict via parse', () => {
  assert.throws(() => tools.read_file.parse({ workspace: 'general' }));
  assert.deepEqual(tools.read_file.parse({ workspace: 'general', path: 'a.md' }), { workspace: 'general', path: 'a.md' });
});
