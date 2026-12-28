// The Obsidian cockpit: Markdown pages rendered from git, the event store and the usage ledger. A view, never the
// record: edits to Cockpit/ are overwritten on the next render. The owner acts through links (a file the owner commits
// in team/approvals/), never by editing a page. Deterministic: the same repository state renders the same bytes, so a
// cloud render and a PC render of one commit never conflict. No secrets, e-mail addresses or private paths appear.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { ROOT, readEvents, killState, tryGit, repoInfo, hours } from './core.mjs';
export { repoInfo };
import { registry, staleness } from './route.mjs';
import { jobStates, JOB_STATUSES, taskOutcomes } from './ops.mjs';
import { quotas, ledger, meterStatus, forecast, rollups, ownerApprovals, slotState, dispatchState, reconcileDue } from './usage.mjs';
import { current as experience } from './learn.mjs';
import { REAUTH_DOC, AUTH_MAX_AGE_HOURS } from './signin.mjs';

const DIR = 'Cockpit';
const pct = (x) => (x == null ? 'n/a' : `${Math.round(x * 100)}%`);
const bar = (x) => (x == null ? '`··········`' : '`' + '█'.repeat(Math.round(Math.min(1, Math.max(0, x)) * 10)).padEnd(10, '░') + '`');
const cell = (v) => String(v ?? '–').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const table = (head, rows) => (rows.length ? [`| ${head.join(' | ')} |`, `|${head.map(() => ' --- ').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n') : '_none_');
const day = (iso) => (iso ? String(iso).slice(0, 16).replace('T', ' ') + 'Z' : '–');

// A one-click owner action: GitHub's "new file" page, prefilled. Committing it there is the approval; an agent's own
// commit of the same file does not count (ownerApprovals checks the author).
export function approvalLink(repo, name, body) {
  if (!repo.slug) return `create team/approvals/${name}.json containing ${JSON.stringify(body)}`;
  const q = new URLSearchParams({ filename: `team/approvals/${name}.json`, value: JSON.stringify(body, null, 2) + '\n' });
  return `https://github.com/${repo.slug}/new/${encodeURIComponent(repo.branch)}?${q.toString()}`;
}
const asOfOf = (events, rows) => [...events.map((e) => e.at), ...rows.map((r) => r.recorded_at || r.timestamp)].filter(Boolean).sort().pop() || null;

export function cockpitPages(root = ROOT) {
  const events = readEvents(root); const rows = ledger(root); const q = quotas(root); const reg = registry(root);
  const asOf = asOfOf(events, rows); const at = asOf ? new Date(asOf) : new Date(0);
  const jobs = jobStates(events); const kill = killState(root); const repo = repoInfo(root);
  const statuses = Object.keys(q.meters).map((id) => meterStatus(id, rows, q, at));
  const fc = Object.fromEntries(Object.keys(q.meters).map((id) => [id, forecast(id, rows, q, at)]));
  const alerts = events.filter((e) => e.type === 'alert');
  const approvals = ownerApprovals(root);
  const gates = events.filter((e) => e.type === 'gate'); const merged = new Set(events.filter((e) => e.type === 'merged').map((e) => `${e.job}@${e.tip}`));
  const header = (title) => `# ${title}\n\n> Rendered from the repository; edits here are overwritten. Data as of ${day(asOf)}.\n`;
  const pages = {};

  // ---- Inbox: only what needs the owner ----
  const inbox = [];
  for (const g of gates) {
    if (!g.ok || !g.needsOwner || merged.has(`${g.job}@${g.tip}`)) continue;
    if (g !== gates.filter((x) => x.job === g.job).pop()) continue; // the newest gate of the job only
    if (approvals.some((a) => a.job === g.job && a.tip && g.tip.startsWith(a.tip))) continue;
    inbox.push(`- [ ] **Merge ${g.job}** (high risk, gate ${g.id}, tip \`${g.tip.slice(0, 8)}\`): [approve](${approvalLink(repo, g.job, { job: g.job, tip: g.tip, decision: 'approve' })}) · [reject with a reason](${approvalLink(repo, `${g.job}-reject`, { job: g.job, tip: g.tip, decision: 'reject', reason: 'write the reason here' })})`);
  }
  for (const s of statuses) {
    const m = q.meters[s.id]; if (m.derived) continue;
    // A meter nobody reads live (manual_reconcile) says when and how its number was read, and gets no forecast.
    const live = m.sourceOfTruth !== 'manual_reconcile';
    const asRead = live ? '' : ` (the last reading, ${s.estimated || s.source === 'estimate' ? 'an estimate' : 'official'}, at ${day(s.officialAt)}; nobody reads it live)`;
    if (s.tier === 'gate') inbox.push(`- [ ] **${s.id} at ${pct(s.used)}**${asRead} (95% gate: work on it queues): [approve continuing until the reset](${approvalLink(repo, `continue-${s.id}`, { meter: s.id, until: s.resetsAt || new Date(at.getTime() + 86400000).toISOString(), decision: 'approve' })})`);
    else if (s.tier === 'stop') inbox.push(`- [ ] **${s.id} at ${pct(s.used)}**${asRead} (stop: rerouted to ${(m.fallback || []).join(', ') || 'nothing; queued'})${s.resetsAt ? `; resets ${day(s.resetsAt)}` : ''}. No approval overrides a provider's own limit.`);
    else if (s.tier === 'warn') inbox.push(`- [ ] **${s.id} at ${pct(s.used)}**${asRead} (85% warn: routing prefers ${(m.fallback || []).join(', ') || 'a cheaper route'})`);
    const f = fc[s.id];
    if (live && f && f.hoursToGate != null && f.hoursToGate <= 72) inbox.push(`- [ ] **${s.id} forecast past 95% in about ${Math.round(f.hoursToGate)} hours** (${f.basis}; a straight line through today's burn, not a promise)`);
  }
  for (const j of Object.values(jobs).filter((x) => x.status === 'queued' && x.needs === 'full-access')) {
    if (approvals.some((a) => a.job === j.job && a.action === 'full-access')) continue;
    inbox.push(`- [ ] **${j.job} asks for full access** (no sandbox: it may run any command): [approve for this job](${approvalLink(repo, `${j.job}-full-access`, { job: j.job, action: 'full-access', decision: 'approve' })}) · [reject with a reason](${approvalLink(repo, `${j.job}-full-access-reject`, { job: j.job, action: 'full-access', decision: 'reject', reason: 'write the reason here' })})`);
  }
  for (const j of Object.values(jobs).filter((x) => x.status === 'queued' && x.needs === 'colab' && x.spec)) {
    if (approvals.some((a) => a.job === j.job && a.action === 'colab' && a.spec === j.spec)) continue;
    inbox.push(`- [ ] **${j.job} waits for a yes to spend Colab units**: ${j.units ? `[approve at most ${j.units} units](${approvalLink(repo, `${j.job}-colab`, { job: j.job, action: 'colab', decision: 'approve', maxUnits: j.units, spec: j.spec })})` : `it names no number of units; add "units" to the job, then run it again`}`);
  }
  // Re-auth: one line per agent and container whose newest sign-in record says missing, or that its check failed
  // (signin.mjs), with the jobs that wait for it in that container.
  const authLast = new Map();
  for (const e of events.filter((x) => x.type === 'auth')) authLast.set(`${e.worker}@${e.host}`, e); // events come in time order
  for (const e of authLast.values()) {
    if (!['missing', 'error'].includes(e.state) || at.getTime() - Date.parse(e.at) > hours(AUTH_MAX_AGE_HOURS)) continue;
    const waiting = Object.values(jobs).filter((j) => j.status === 'queued' && j.needs === 'reauth' && j.worker === e.worker && j.host === e.host && /^(re-auth needed|sign-in check failed)/.test(String(j.reason || ''))).map((j) => j.job).sort();
    const what = e.state === 'missing' ? `re-auth needed: ${e.worker}` : `sign-in check failed: ${e.worker}`;
    inbox.push(`- [ ] **${what}** (container ${e.host}, since ${day(e.at)}${e.state === 'error' && e.reason ? `: ${cell(e.reason)}` : ''}${waiting.length ? `; waiting: ${waiting.join(', ')}` : ''}): [the steps](../${REAUTH_DOC}#${e.worker}). Until then route skips it in that container.`);
  }
  // The weekly reconcile: a meter nobody reads live needs its official number from the owner (usage.mjs, reconcileDue).
  for (const d of reconcileDue(rows, q, at)) {
    const arg = d.unit === 'fraction' ? '--used <the share used, 0 to 1>' : `--units <${d.unit}>`;
    inbox.push(`- [ ] **Reconcile ${d.meter}** (no official number in ${d.everyDays} days; last: ${d.lastOfficialAt ? day(d.lastOfficialAt) : 'never'}): read it (${cell(d.collector || 'its product page')}) and record it with \`node scripts/team-route.mjs usage reading --meter ${d.meter} ${arg} --source dashboard\`, or tell an agent the number to record.`);
  }
  for (const j of Object.values(jobs).filter((x) => ['dead-letter', 'reopened', 'blocked'].includes(x.status))) inbox.push(`- [ ] **${j.job} is ${j.status}**: ${cell(j.reason || 'see its report')}`);
  if (kill.killed) inbox.unshift(`- [ ] **Kill switch on (${kill.mode})**: ${cell(kill.reason)}. Clear it with \`node scripts/team-route.mjs kill clear\`, or delete team/KILL.`);
  pages['Inbox.md'] = `${header('Inbox')}\nOnly what needs you. Approving opens GitHub with the approval file filled in: press **Commit changes** there. Your commit is the approval; an agent's commit of the same file under its own name does not count (Reference/Cloud device.md, Residual constraints, says why that is a rule, not a proof).\n\n${inbox.join('\n') || '_Nothing needs you._'}\n`;

  // ---- Usage: the fuel gauge ----
  const byProvider = {};
  for (const s of statuses) (byProvider[q.meters[s.id].provider] ||= []).push(s);
  const usage = [header('Usage and cost'), 'One line per billing boundary. Source **api** is read by a poller; **dashboard** and **manual** are typed in from a product page and are never live; **estimate** comes from the dispatcher and stays estimated until a reconciliation; **manual_reconcile** (Dots, Duet, the Gemini Agent) means nobody reads the use live, so the line says unknown and shows the dispatch cap and the jobs handed out in the last 24 hours, and the owner records the official number at least weekly (the Inbox asks). n/a means no reading and no known limit (UNKNOWN), never zero.\n'];
  for (const [prov, list] of Object.entries(byProvider)) {
    usage.push(`## ${prov}\n`);
    usage.push(table(['Meter', 'Gauge', 'Used', 'Logged this window', 'Tier', 'Source', 'Official at', 'Resets', '24h', '72h', '7d'], list.map((s) => {
      const f = fc[s.id] || {}; const t = s.totals;
      const logged = t && t.rows ? `${t.units} ${q.meters[s.id].unit} in ${t.rows} row(s)${t.estimatedRows ? `, ${t.estimatedRows} estimated` : ''}` : '–';
      if (q.meters[s.id].sourceOfTruth === 'manual_reconcile') {
        const d = dispatchState(s.id, rows, q, { at }); const unit = q.meters[s.id].unit;
        const official = s.officialValue == null ? '; no official number yet' : `; last official ${unit === 'fraction' ? pct(s.officialValue) : `${s.officialValue} ${unit}`} at ${day(s.officialValueAt)}`;
        return [s.id, '–', `unknown — capped at ${d.perDay} dispatches/day (${d.day} in the last 24 h)${official}`, logged, s.tier, 'manual_reconcile' + (s.stale ? ' STALE' : ''), day(s.officialValueAt), day(s.resetsAt), '–', '–', '–'];
      }
      return [s.id + (q.meters[s.id].derived ? ' (worst of its parts)' : ''), bar(s.used), pct(s.used) + (s.estimated ? ' est.' : ''), logged, s.tier, (s.source || '–') + (s.stale ? ' STALE' : ''), day(s.officialValueAt), day(s.resetsAt), pct(f.at24h), pct(f.at72h), pct(f.at7d)];
    })) + '\n');
  }
  const recs = rows.filter((r) => r.kind === 'reconciliation');
  const evo = [];
  for (const r of recs) for (const m of r.results || []) for (const [bucket, b] of Object.entries(m.buckets || {})) evo.push([day(r.timestamp), m.meter, bucket, b.runs, b.kiloTokens, b.official, b.estimated ?? 'none yet', b.drift == null ? '–' : pct(b.drift), b.calibrated ? 'first calibration' : b.recalibrated ? 'drift over 10%: corrected, recalibrated' : 'within 10%']);
  usage.push('## Estimated against official\n\nEach row pairs two official readings of one bucket with the runs logged between them. The first pass of a bucket calibrates its estimator; later passes measure drift, and drift over 10% writes correction rows and recalibrates.\n');
  usage.push(table(['Pass', 'Meter', 'Bucket', 'Runs', 'k tokens', 'Official rise', 'Estimated', 'Drift', 'Action'], evo) + '\n');
  const ro = rollups(root, at, taskOutcomes(events));
  usage.push('## Top tasks this week\n\nCost = the largest share of a quota window each run used (official after a reconciliation, else estimated), summed per task, plus US dollars.\n');
  usage.push(table(['Task', 'Cost'], ro.top10.map((t) => [t.task, t.cost])) + '\n');
  usage.push('## Top burners per provider this week\n');
  usage.push(table(['Provider', 'Meter', 'Agent / task', 'Used'], Object.entries(ro.top3PerProvider).flatMap(([p, l]) => l.map((x) => [p, x.meter, x.who, q.meters[x.meter]?.unit === 'fraction' ? pct(x.units) + ' of a window' : `${x.units} ${q.meters[x.meter]?.unit || ''}`]))) + '\n');
  usage.push('## Per agent\n');
  usage.push(table(['Agent', 'Rows', 'Tokens', 'Quota share', 'USD est.', 'USD official'], Object.entries(ro.perAgent).map(([a, e]) => [a, e.rows, e.tokens, e.quotaFraction, e.usdEstimated, e.usdOfficial])) + '\n');
  usage.push('## Per day\n');
  usage.push(table(['Day', 'Rows', 'Tokens', 'Quota share', 'USD est.'], Object.entries(ro.perDay).sort().map(([d, e]) => [d, e.rows, e.tokens, e.quotaFraction, e.usdEstimated])) + '\n');
  usage.push(`Attributed rows (task id and correlation id): ${pct(ro.attributedShare)}. Cost per task: ${ro.costPerTask ?? 'n/a'}; per merged task: ${ro.costPerMergedPr ?? 'n/a'}; per failed task: ${ro.costPerFailedTask ?? 'n/a'}.\n`);
  const st = slotState(rows, q); const dotGates = gates.filter((g) => /^dot\//.test(g.branch || ''));
  usage.push(`## Dots swarm\n\nSlots in use: ${st.active} of ${st.capacity} (6 per Dot, observed config). Slot claims: ${Object.values(st.sessions).reduce((n, x) => n + x.claims, 0)}; slot-hours: ${Math.round(Object.values(st.sessions).reduce((n, x) => n + x.slotHours, 0) * 100) / 100}. Gated Dot branches: ${dotGates.length}, passing: ${dotGates.filter((g) => g.ok).length}. Dots' own daily allowance is read from its product page by hand (manual_reconcile: the jobs handed to Dots are capped and counted), never from the shared Codex meter.\n`);
  usage.push('Ledger queries: `node scripts/team-route.mjs usage query --meter <id>` · `usage rollup` · `usage forecast` · `usage reconcile`.\n');
  pages['Usage.md'] = usage.join('\n');

  // ---- Dashboard ----
  const counts = Object.fromEntries(JOB_STATUSES.map((s) => [s, Object.values(jobs).filter((j) => j.status === s).length]));
  const watcher = events.filter((e) => e.type === 'watcher').pop();
  const gauges = statuses.filter((s) => s.used != null && !q.meters[s.id].derived && q.meters[s.id].sourceOfTruth !== 'manual_reconcile').sort((a, b) => b.used - a.used).slice(0, 8);
  pages['Dashboard.md'] = [header('Dashboard'),
    `**Kill switch:** ${kill.killed ? `ON (${kill.mode}): ${cell(kill.reason)}` : 'off'} · **Needs you:** ${inbox.length} ([[Inbox]]) · **Last watcher run:** ${watcher ? day(watcher.at) : 'never'}\n`,
    '## Jobs\n', table(JOB_STATUSES, [JOB_STATUSES.map((s) => counts[s])]) + '\n',
    '## Fuel gauges (fullest first)\n', table(['Meter', 'Gauge', 'Used', 'Tier', 'Source'], gauges.map((s) => [s.id, bar(s.used), pct(s.used), s.tier, (s.source || '–') + (s.stale ? ' STALE' : '')])) + '\n',
    '## Pages\n', '[[Inbox]] · [[Usage]] · [[Scorecard]] · [[Registry]] · [[Tasks/Kanban|Kanban]] · [[Lessons/Index|Lessons]] · [[Alerts/Log|Alerts]] · [[Reference/Setup|Setup]] · [[Reference/Cloud device|Cloud device]]\n'].join('\n');

  // ---- Registry ----
  const wrows = Object.entries(reg.workers).map(([id, w]) => { const s = staleness(w, at); return [id, w.maker, w.automationLevel || w.automation_level || '–', w.routes?.launch?.status || '–', w.lastVerifiedAt || 'never', s.stale ? `stale: ${s.why}` : 'fresh']; });
  const crows = Object.entries(reg.computeBackends || {}).map(([id, b]) => { const s = staleness(b, at); return [id, b.provider || '–', b.status || b.routes?.launch?.status || '–', b.lastVerifiedAt || 'never', s.stale ? `stale: ${s.why}` : 'fresh']; });
  pages['Registry.md'] = [header('Registry'), 'From Reference/Agent_Registry.yaml. A stale or unverified route counts as untested and routes last.\n', table(['Worker', 'Maker', 'Automation', 'Launch route', 'Verified', 'Freshness'], wrows) + '\n', '## Compute backends\n', table(['Backend', 'Provider', 'Status', 'Verified', 'Freshness'], crows) + '\n'].join('\n');

  // ---- Kanban (the Kanban plugin's format; plain Markdown without it) ----
  const lanes = ['queued', 'running', 'review', 'reopened', 'blocked', 'failed', 'dead-letter', 'done'];
  pages['Tasks/Kanban.md'] = ['---', 'kanban-plugin: basic', '---', '', ...lanes.flatMap((l) => [`## ${l}`, '', ...Object.values(jobs).filter((j) => j.status === l).sort((a, b) => a.job.localeCompare(b.job)).map((j) => `- [${l === 'done' ? 'x' : ' '}] ${j.job}${j.worker ? ` (${j.worker})` : ''}${j.mergeCommit ? ` merged \`${j.mergeCommit.slice(0, 8)}\`` : ''}`), '']), '%% kanban:settings', '```', '{"kanban-plugin":"basic"}', '```', '%%', ''].join('\n');

  // ---- Lessons: verified only ----
  const lessons = experience(root).filter((e) => e.status === 'verified');
  pages['Lessons/Index.md'] = [header('Lessons (verified only)'), table(['Id', 'Type', 'Scope', 'Confidence', 'Lesson', 'Last validated'], lessons.map((e) => [e.id, e.type, e.scope, e.confidence, e.text, day(e.last_validated_at)])), '', 'Candidates and deprecated entries stay out of this page: `node scripts/team-route.mjs learn list`. LESSONS.md stays the hand-kept list.', ''].join('\n');

  // ---- Alerts ----
  pages['Alerts/Log.md'] = [header('Alerts'), table(['When', 'Level', 'Alert', 'Query'], alerts.slice(-200).reverse().map((a) => [day(a.at), a.level, a.text, a.query ? `\`${a.query}\`` : '–'])), ''].join('\n');

  pages['Scorecard.md'] = `${header('Scorecard')}\n![[Reference/Quality_Scorecard]]\n`;
  pages['README.md'] = `# Cockpit\n\nThe human view of the team, rendered by \`node scripts/team-route.mjs cockpit\` (and at the end of every watcher tick) from git, team/events and Reference/Usage_Ledger.jsonl. It is never the source of truth, runs nothing and holds no secrets. Start at [[Dashboard]]; act from [[Inbox]]. Setup, plugins, the 8 GB laptop and the phone: [[Reference/Setup|Setup]].\n`;
  return pages;
}

export function renderCockpit(root = ROOT) {
  const pages = cockpitPages(root); const written = []; let unchanged = 0;
  for (const [rel, text] of Object.entries(pages)) {
    const file = join(root, DIR, rel);
    if (existsSync(file) && readFileSync(file, 'utf8') === text) { unchanged++; continue; }
    mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); written.push(`${DIR}/${rel}`);
  }
  return { written, unchanged };
}
