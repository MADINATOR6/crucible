#!/usr/bin/env node
// Read-only Crucible OS MCP server (workspace names, memory, allowlisted files) for ChatGPT dots
// and other remote agents. Reuses the hardened codex-mcp HTTP front, auth and redaction.
//   node server.js --init [--rotate]     create/replace the token file (path printed, token never)
//   node server.js [options]             HTTP on 127.0.0.1:8790/mcp (put a tunnel in front)
// Options: --public-host a,b   --port 8790   --hours 8 (max 24) or --always (no time limit; for the sign-in task)   --allow general,projects (default: all)
//          --crucible <dir> (default C:\Users\Madison\.gemini\antigravity\scratch\crucible-os)
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { aclExposed, currentUserSid, makePrivate, readAclEntries } from '../codex-mcp/src/acl.js';
import { createMcp } from '../codex-mcp/src/protocol.js';
import { createHttp } from '../codex-mcp/src/http.js';
import { redact } from '../codex-mcp/src/redact.js';
import { createFiles, validId } from './files.js';
import { buildTools } from './tools.js';
import { createVault } from './vault.js';

const VERSION = '0.2.0';
const workDir = join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'Crucible', 'crucible-mcp');
const tokenPath = join(workDir, 'token');
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const option = (n, d) => { const i = argv.indexOf(n); return i === -1 ? d : argv[i + 1]; };
const log = (l) => process.stderr.write(`${new Date().toISOString()} ${l}\n`);
const fail = (m) => { console.error(m); process.exit(1); };
const exposed = () => (process.platform !== 'win32' ? (statSync(tokenPath).mode & 0o077) !== 0 : aclExposed(readAclEntries(tokenPath), currentUserSid()));

async function init() {
  await mkdir(workDir, { recursive: true });
  if (existsSync(tokenPath) && !flag('--rotate')) return console.log(`Token already exists: ${tokenPath}\nUse --init --rotate to replace it.`);
  await rm(tokenPath, { force: true });
  await writeFile(tokenPath, `${randomBytes(32).toString('base64url')}\n`, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
  if (process.platform === 'win32') makePrivate(tokenPath, currentUserSid());
  if (exposed()) { await rm(tokenPath, { force: true }); fail('Could not make the token file private; it was deleted.'); }
  console.log(`Token written to ${tokenPath} (not printed).\nCopy it with: Get-Content "${tokenPath}" | Set-Clipboard`);
}

function tokenSource() {
  let cached = ''; let stamp = '';
  return () => {
    try {
      const s = statSync(tokenPath); const next = `${s.mtimeMs}:${s.size}`;
      if (next !== stamp) { cached = readFileSync(tokenPath, 'utf8').trim(); stamp = next; }
      return cached;
    } catch { cached = ''; stamp = ''; return ''; }
  };
}

async function main() {
  if (flag('--init')) return init();
  const hours = Number(option('--hours', 8));
  const port = Number(option('--port', 8790));
  if (!Number.isInteger(hours) || hours < 1 || hours > 24) fail('--hours must be 1-24');
  if (!Number.isInteger(port) || port < 1024 || port > 65535) fail('--port must be 1024-65535');
  const publicHosts = String(option('--public-host', '')).split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
  for (const h of publicHosts) if (!/^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(h)) fail(`--public-host is not a hostname: ${h}`);
  const allowOpt = option('--allow', '');
  const allow = allowOpt ? allowOpt.split(',').map((s) => s.trim()) : null;
  if (allow && !allow.every(validId)) fail('--allow has an invalid workspace id');
  const crucible = option('--crucible', join(homedir(), '.gemini', 'antigravity', 'scratch', 'crucible-os'));
  const root = join(crucible, 'workspaces');
  if (!existsSync(root)) fail(`No workspaces folder at ${root}`);

  const getToken = tokenSource();
  if (getToken().length < 32) fail('No usable token. Run: node server.js --init');
  if (exposed()) fail('The token file is readable by other accounts. Fix it with: node server.js --init --rotate');

  const files = createFiles({ root, memoryDir: join(crucible, 'data', 'memory'), allow });
  const repo = option('--repo', join(homedir(), 'code', 'claude-codex-collab'));
  const vault = existsSync(join(repo, 'scripts', 'ccx.ps1')) ? createVault({ repo }) : null;
  const tools = buildTools({ files, vault, redact: (t) => redact(t, [getToken()]) });
  const mcp = createMcp({ name: 'crucible-mcp', version: VERSION, instructions: vault ? 'The user\'s Crucible AI team (Claude Code, Codex, Gemini). Read status and briefs with crucible_status, list_briefs, read_brief; workspace files with list_workspaces, read_memory, list_files, read_file. suggest_brief is the only write: it leaves a note in the user\'s Obsidian Inbox for them to approve. Nothing runs without the user.' : 'Read-only view of Crucible OS: list_workspaces, read_memory, list_files, read_file. Nothing can be changed.', tools, onError: () => log('tool error') });
  const server = createHttp({ mcp, getToken, publicHosts, toolNames: mcp.toolNames, log, pathToken: flag('--path-token') });
  const stop = (why) => { log(`shutting down: ${why}`); server.close(); setTimeout(() => process.exit(0), 1500).unref(); };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(s, () => stop(s));
  const always = flag('--always');
  if (!always) setTimeout(() => stop(`lifetime of ${hours} h reached`), hours * 3_600_000);
  server.listen(port, '127.0.0.1', () => log(`crucible-mcp ${VERSION} on http://127.0.0.1:${port}/mcp; public hosts: ${publicHosts.join(', ') || 'none'}; workspaces: ${allow ? allow.join(',') : 'all'}; ${always ? 'always on' : `stops in ${hours} h`}`));
}

main().catch((e) => fail(e && e.message ? e.message : 'startup failed'));

