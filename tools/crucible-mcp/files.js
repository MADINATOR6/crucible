// Read-only file access for crucible-mcp. Every path is resolved with realpath and must stay inside
// the workspace root, so symlinks, "..", drive letters and ADS names cannot escape.
import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { join, relative, sep, isAbsolute } from 'node:path';
import { ToolError } from '../codex-mcp/src/protocol.js';

export const BLOCKED_DIRS = new Set(['.crucible-uploads', 'nursing-a2', 'node_modules', '.git']);
const BLOCKED_FILE = /(^\.env|^\.npmrc$|^\.netrc$|^auth\.json$|^token$|^csrf-token$|\.(pem|key|pfx|p12|kdbx|sqlite|db)$|id_rsa|id_ed25519|credential|secret)/i;
const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
export const MAX_READ = 200_000;

export const validId = (id) => typeof id === 'string' && ID.test(id) && !BLOCKED_DIRS.has(id.toLowerCase());

export function blockedPart(part) {
  return BLOCKED_DIRS.has(part.toLowerCase()) || BLOCKED_FILE.test(part) || part.startsWith('.') || part.includes(':');
}

export function createFiles({ root, memoryDir, allow }) {
  const allowed = (id) => validId(id) && (allow === null || allow.includes(id));

  async function workspaceRoot(id) {
    if (!allowed(id)) throw new ToolError('workspace not available');
    try {
      const real = await realpath(join(root, id));
      if (relative(await realpath(root), real).startsWith('..')) throw new Error('outside');
      if (!(await stat(real)).isDirectory()) throw new Error('not a directory');
      return real;
    } catch { throw new ToolError('workspace not available'); }
  }

  async function resolve(id, rel) {
    const base = await workspaceRoot(id);
    const clean = String(rel ?? '').replaceAll('\\', '/').replace(/^\/+|\/+$/g, '');
    if (isAbsolute(clean) || /^[A-Za-z]:/.test(clean)) throw new ToolError('path must be relative');
    const parts = clean ? clean.split('/') : [];
    if (parts.some((p) => p === '..' || p === '.' || p === '' || blockedPart(p))) throw new ToolError('path not available');
    let real;
    try { real = await realpath(join(base, ...parts)); } catch { throw new ToolError('not found'); }
    const within = relative(base, real);
    if (within.startsWith('..') || isAbsolute(within)) throw new ToolError('path not available');
    if (within.split(sep).some((p) => p && blockedPart(p))) throw new ToolError('path not available');
    return { real, display: parts.join('/') };
  }

  return {
    async listWorkspaces() {
      const names = (await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory() && allowed(d.name)).map((d) => d.name);
      return names.sort();
    },
    async readMemory(id) {
      if (!allowed(id)) throw new ToolError('workspace not available');
      try { return (await readFile(join(memoryDir, `${id}.md`), 'utf8')).slice(0, MAX_READ); } catch { throw new ToolError('no memory for this workspace'); }
    },
    async list(id, rel) {
      const { real } = await resolve(id, rel);
      if (!(await stat(real)).isDirectory()) throw new ToolError('not a directory');
      const entries = (await readdir(real, { withFileTypes: true })).filter((d) => !blockedPart(d.name) && (d.isDirectory() || d.isFile()));
      return entries.slice(0, 500).map((d) => (d.isDirectory() ? `${d.name}/` : d.name)).sort();
    },
    async read(id, rel) {
      const { real } = await resolve(id, rel);
      const s = await stat(real);
      if (!s.isFile()) throw new ToolError('not a file');
      const buf = await readFile(real);
      if (buf.subarray(0, 4096).includes(0)) throw new ToolError('binary file not shown');
      return buf.toString('utf8').slice(0, MAX_READ);
    }
  };
}
