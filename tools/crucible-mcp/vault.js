// Crucible repo / Obsidian vault access for crucible-mcp: status and briefs (read-only, git-tracked
// briefs only, which are already public on GitHub) and one write: a suggestion note in Inbox/,
// which a person must turn into a brief. Nothing here launches, approves or edits ccx state.
import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ToolError } from '../codex-mcp/src/protocol.js';

const BRIEF_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
export const SOURCES = ['dots', 'duet', 'other'];
export const MAX_DETAILS = 8000;
export const MAX_PER_DAY = 30;

const oneLine = (s, max) => String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export function slugify(title) {
  return oneLine(title, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'suggestion';
}

function gitTrackedBriefs(repo) {
  return new Promise((resolve) => {
    execFile('git', ['-C', repo, 'ls-files', '--', 'tasks/*.md'], { windowsHide: true, timeout: 15_000 }, (err, out) => {
      resolve(err ? [] : String(out).split(/\r?\n/).filter(Boolean).map((f) => f.slice('tasks/'.length, -3)).filter((id) => BRIEF_ID.test(id)));
    });
  });
}

export function createVault({ repo, now = () => new Date() }) {
  async function ccxState() {
    try { return JSON.parse((await readFile(join(repo, '.git', 'ccx', 'state.json'), 'utf8')).replace(/^﻿/, '')); } catch { return null; }
  }

  return {
    async status() {
      const st = await ccxState();
      const tasks = Object.entries(st?.tasks || {});
      const by = (s) => tasks.filter(([, t]) => t?.status === s);
      const line = ([id, t]) => `- ${id} (${t.status}, owner ${t.owner || 'auto'})`;
      const pending = Object.values(st?.approvals || {}).filter((a) => a?.status === 'pending');
      const limits = Object.entries(st?.providerLimits || {}).map(([p, l]) => `- ${p}: ${l?.until ? `limited until ${l.until}` : 'limited'}`);
      let board = '';
      try { board = (await readFile(join(repo, 'Status', 'Board.md'), 'utf8')).slice(0, 12_000); } catch { board = '(Status/Board.md not generated yet)'; }
      return [
        '# Crucible status (read-only; ccx is the only authority for acceptance and approvals)',
        `Active: ${by('active').length} · Blocked: ${by('blocked').length} · Planned: ${by('planned').length} · Done: ${by('done').length}`,
        `Approvals waiting for the user at the terminal: ${pending.length}`,
        '', '## Active and blocked', ...[...by('active'), ...by('blocked')].map(line),
        '', '## AI usage limits recorded by ccx', ...(limits.length ? limits : ['- none recorded']),
        '', '## Board', board,
      ].join('\n');
    },

    async listBriefs() {
      const st = await ccxState();
      const ids = await gitTrackedBriefs(repo);
      return ids.map((id) => `${id}  ${st?.tasks?.[id]?.status || 'no ccx record'}`);
    },

    async readBrief(id) {
      if (!BRIEF_ID.test(String(id || ''))) throw new ToolError('invalid brief id');
      if (!(await gitTrackedBriefs(repo)).includes(id)) throw new ToolError('brief not available');
      return (await readFile(join(repo, 'tasks', `${id}.md`), 'utf8')).slice(0, 100_000);
    },

    async suggest({ title, details, from }) {
      const cleanTitle = oneLine(title, 120);
      if (cleanTitle.length < 3) throw new ToolError('title is required');
      const source = SOURCES.includes(from) ? from : 'other';
      const body = String(details ?? '').slice(0, MAX_DETAILS);
      const dir = join(repo, 'Inbox');
      await mkdir(dir, { recursive: true });
      const t = now();
      const day = t.toISOString().slice(0, 10);
      const today = (await readdir(dir)).filter((f) => f.startsWith(day));
      if (today.length >= MAX_PER_DAY) throw new ToolError(`daily limit of ${MAX_PER_DAY} suggestions reached`);
      const stamp = t.toISOString().replace(/[:.]/g, '-');
      const name = `${stamp}-${source}-${slugify(cleanTitle)}.md`;
      const note = [
        '---',
        'crucible: suggestion',
        `from: ${source}`,
        `title: ${JSON.stringify(cleanTitle)}`,
        `received: ${t.toISOString()}`,
        'status: needs-review',
        '---',
        '',
        `# ${cleanTitle}`,
        '',
        '> Suggested by an outside agent. Nothing runs until you turn it into a brief.',
        '',
        body,
        '',
      ].join('\n');
      await writeFile(join(dir, name), note, { encoding: 'utf8', flag: 'wx' });
      return `Saved for the user's review as Inbox/${name}. It will not run until they approve it.`;
    },
  };
}
