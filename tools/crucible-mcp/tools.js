import { text } from '../codex-mcp/src/protocol.js';

const RO = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const WS = { type: 'string', description: 'Workspace id from list_workspaces' };
const PATH = { type: 'string', description: 'Relative path inside the workspace' };
const id = (a) => text(a.workspace, 'workspace', { max: 64 });

const SUGGEST = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };
const NONE = { type: 'object', properties: {}, additionalProperties: false };

export function buildTools({ files, redact, vault = null }) {
  const out = async (p) => redact(await p);
  const team = !vault ? [] : [
    { name: 'crucible_status', description: "The user's Crucible team status: active and blocked tasks, approvals waiting, AI usage limits and the Board. Read-only.", inputSchema: NONE, annotations: RO,
      parse: () => ({}), handler: async () => out(vault.status()) },
    { name: 'list_briefs', description: 'Task briefs in the Crucible repo with their ccx status. Read-only.', inputSchema: NONE, annotations: RO,
      parse: () => ({}), handler: async () => out((await vault.listBriefs()).join('\n') || '(none)') },
    { name: 'read_brief', description: 'Read one task brief by id (from list_briefs). Read-only.', inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Brief id, e.g. AGY-PARITY-1' } }, required: ['id'], additionalProperties: false }, annotations: RO,
      parse: (a) => ({ id: text(a.id, 'id', { max: 80 }) }), handler: async ({ id }) => out(vault.readBrief(id)) },
    { name: 'suggest_brief', description: "Suggest work for the user's AI team (Claude Code, Codex, Gemini). Saves a note in the user's Obsidian Inbox for them to review; it never starts anything by itself.", inputSchema: { type: 'object', properties: { title: { type: 'string', description: 'Short task title' }, details: { type: 'string', description: 'Goal, context, done-when (plain text, up to 8000 characters)' }, from: { type: 'string', enum: ['dots', 'duet', 'other'], description: 'Who is suggesting it' } }, required: ['title', 'from'], additionalProperties: false }, annotations: SUGGEST,
      parse: (a) => ({ title: text(a.title, 'title', { max: 120 }), details: text(a.details, 'details', { max: 8000, optional: true }), from: text(a.from, 'from', { max: 10 }) }), handler: async (args) => vault.suggest(args) },
  ];
  return [
    ...team,
    { name: 'list_workspaces', description: 'Names of the Crucible OS workspaces you may read.', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: RO,
      parse: () => ({}), handler: async () => out((await files.listWorkspaces()).join('\n') || '(none)') },
    { name: 'read_memory', description: "One workspace's memory.md (shared project brain).", inputSchema: { type: 'object', properties: { workspace: WS }, required: ['workspace'], additionalProperties: false }, annotations: RO,
      parse: (a) => ({ workspace: id(a) }), handler: async ({ workspace }) => out(await files.readMemory(workspace)) },
    { name: 'list_files', description: 'List files and folders in a workspace folder. Uploads, secrets, hidden files and private projects are never shown.', inputSchema: { type: 'object', properties: { workspace: WS, path: { ...PATH, description: 'Optional folder; default is the workspace root' } }, required: ['workspace'], additionalProperties: false }, annotations: RO,
      parse: (a) => ({ workspace: id(a), path: text(a.path, 'path', { max: 300, optional: true }) }), handler: async ({ workspace, path }) => out((await files.list(workspace, path)).join('\n') || '(empty)') },
    { name: 'read_file', description: 'Read a text file (up to 200,000 characters) from a workspace. Secrets are redacted.', inputSchema: { type: 'object', properties: { workspace: WS, path: PATH }, required: ['workspace', 'path'], additionalProperties: false }, annotations: RO,
      parse: (a) => ({ workspace: id(a), path: text(a.path, 'path', { max: 300 }) }), handler: async ({ workspace, path }) => out(await files.read(workspace, path)) }
  ];
}
