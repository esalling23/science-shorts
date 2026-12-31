import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import type { Mastra } from '@mastra/core/mastra';
import { registerApiRoute } from '@mastra/core/server';
import type { WorkflowState } from '@mastra/core/workflows';
import { getWorkflowSuspendedSteps } from '@mastra/core/workflows';
import type { ReviewChoices } from './create-review-step';
import { TREE_TOOLBAR, escapeHtml, mediaTypeOf, renderJsonTree, renderMarkdown, renderPage } from './render-data';

/** The review pages are served from the Mastra server at this path, for example http://localhost:4111/reviews. */
export const REVIEWS_PATH = '/reviews';

/** The full link to a run's review page, for messages sent outside the server. */
export function reviewPageUrl(runId: string): string {
  const base = process.env.REVIEW_BASE_URL ?? `http://localhost:${process.env.PORT ?? 4111}`;
  return `${base}${REVIEWS_PATH}/${runId}`;
}

type AnyWorkflow = ReturnType<Mastra['listWorkflows']>[string];

async function findRun(mastra: Mastra, runId: string): Promise<{ workflow: AnyWorkflow; state: WorkflowState } | undefined> {
  for (const workflow of Object.values(mastra.listWorkflows())) {
    const state = await workflow.getWorkflowRunById(runId);
    if (state && !state.isFromInMemory) return { workflow, state };
  }
  return undefined;
}

function parseSnapshot(snapshot: unknown): Record<string, any> {
  if (typeof snapshot === 'string') {
    try {
      return JSON.parse(snapshot);
    } catch {
      return {};
    }
  }
  return (snapshot ?? {}) as Record<string, any>;
}

/** Removes the keys Mastra adds for its own use, such as __workflow_meta. */
function withoutInternalKeys(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !key.startsWith('__')));
}

/* ------------------------------------------------------------------ */
/* Local files the pages may serve                                     */
/* ------------------------------------------------------------------ */

function collectAbsolutePaths(value: unknown, found = new Set<string>()): Set<string> {
  if (typeof value === 'string') {
    if (path.isAbsolute(value) && !value.includes('\n')) found.add(path.resolve(value));
  } else if (value && typeof value === 'object') {
    for (const child of Object.values(value)) collectAbsolutePaths(child, found);
  }
  return found;
}

async function isDirectory(target: string): Promise<boolean> {
  return stat(target).then((s) => s.isDirectory(), () => false);
}

/**
 * Folders named in the run's data, such as ctx.workDir. The project folder and its parents are left out,
 * so that a run cannot open every file of the project or of the machine.
 */
async function runDirectories(state: WorkflowState): Promise<string[]> {
  const cwd = path.resolve(process.cwd());
  const dirs: string[] = [];
  for (const candidate of collectAbsolutePaths(state)) {
    const containsProject = cwd === candidate || cwd.startsWith(candidate + path.sep);
    if (!containsProject && (await isDirectory(candidate))) dirs.push(candidate);
  }
  return dirs;
}

/** A file may be served only if the run's data names it, or names a folder that contains it. */
async function isAllowedFile(state: WorkflowState, requested: string): Promise<boolean> {
  const target = path.resolve(requested);
  if (collectAbsolutePaths(state).has(target)) return true;
  return (await runDirectories(state)).some((dir) => target.startsWith(dir + path.sep));
}

function fileHref(runId: string, filePath: string): string {
  return `${REVIEWS_PATH}/${encodeURIComponent(runId)}/file?path=${encodeURIComponent(filePath)}`;
}

async function listFiles(dir: string, depth = 0): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files: string[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (depth < 1) files.push(...(await listFiles(full, depth + 1)));
    } else {
      files.push(full);
    }
  }
  return files.slice(0, 300);
}

const CONTENT_TYPES: Record<string, string> = {
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.srt': 'text/plain; charset=utf-8',
  '.ass': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.mlt': 'application/xml; charset=utf-8',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
};

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

const statusBadge = (status: string) => `<span class="status status-${escapeHtml(status)}">${escapeHtml(status)}</span>`;
const formatDate = (value: unknown) => (value ? new Date(value as string).toLocaleString() : '');

async function renderRunList(mastra: Mastra): Promise<string> {
  const rows: { suspended: boolean; html: string; updatedAt: number }[] = [];
  for (const workflow of Object.values(mastra.listWorkflows())) {
    const { runs } = await workflow.listWorkflowRuns({ perPage: 50, page: 0, summary: true });
    for (const run of runs) {
      const snapshot = parseSnapshot(run.snapshot);
      if (snapshot.parentWorkflow) continue;
      const status = String(snapshot.status ?? 'unknown');
      let waitingFor = '';
      if (status === 'suspended') {
        const state = await workflow.getWorkflowRunById(run.runId);
        const steps = state ? getWorkflowSuspendedSteps(state) : [];
        waitingFor = steps.map((s) => escapeHtml(String(s.suspendPayload?.title ?? s.path.join(' > ')))).join('<br>');
      }
      rows.push({
        suspended: status === 'suspended',
        updatedAt: new Date(run.updatedAt).getTime(),
        html: `<tr><td><a href="${REVIEWS_PATH}/${encodeURIComponent(run.runId)}">${escapeHtml(run.runId)}</a></td><td>${escapeHtml(run.workflowName)}</td><td>${statusBadge(status)}</td><td>${waitingFor}</td><td class="muted">${formatDate(run.createdAt)}</td><td class="muted">${formatDate(run.updatedAt)}</td></tr>`,
      });
    }
  }
  rows.sort((a, b) => Number(b.suspended) - Number(a.suspended) || b.updatedAt - a.updatedAt);
  const table = rows.length
    ? `<table><thead><tr><th>Run</th><th>Workflow</th><th>Status</th><th>Waiting for</th><th>Started</th><th>Updated</th></tr></thead><tbody>${rows.map((r) => r.html).join('')}</tbody></table>`
    : '<p class="muted">No runs yet.</p>';
  return renderPage('Runs', `<h1>Runs</h1><p class="muted">Runs that wait for review are listed first. The 50 most recent runs of each workflow are shown.</p>${table}`);
}

/** Form field names of the choices widget. Ids are encoded because they become part of the field name. */
const choiceField = (kind: 'reject' | 'reason' | 'actual' | 'kind', id: string) => `choice-${kind}:${encodeURIComponent(id)}`;
const groupField = (kind: 'reject' | 'reason' | 'kind', key: string) => `group-${kind}:${encodeURIComponent(key)}`;

function kindSelect(choices: ReviewChoices, name: string, emptyLabel: string): string {
  if (!choices.kinds?.length) return '';
  const options = choices.kinds.map((k) => `<option value="${escapeHtml(k.value)}">${escapeHtml(k.label)}</option>`).join('');
  return `<select name="${escapeHtml(name)}"><option value="">${escapeHtml(emptyLabel)}</option>${options}</select>`;
}

const markField = (field: string, id: string) => `mark:${encodeURIComponent(field)}:${encodeURIComponent(id)}`;

type ChoiceItem = ReviewChoices['groups'][number]['items'][number];

function renderItemMedia(runId: string, item: ChoiceItem): string {
  const local = (filePath: string) => escapeHtml(fileHref(runId, filePath));
  const imageClass = item.transparent ? ' class="checker"' : '';
  if (item.videoPath) {
    const poster = item.previewPath ? ` poster="${local(item.previewPath)}"` : '';
    return `<video src="${local(item.videoPath)}"${poster} preload="none" controls></video>`;
  }
  const video = item.videoUrl ? `<video src="${escapeHtml(item.videoUrl)}" preload="none" muted controls></video>` : '';
  if (item.previewPath) {
    const preview = local(item.previewPath);
    return `<a href="${preview}" target="_blank" rel="noreferrer"><img${imageClass} src="${preview}" alt="" loading="lazy"></a>${video ? `<details><summary>Play video</summary>${video}</details>` : ''}`;
  }
  return item.imageUrl ? `<img${imageClass} src="${escapeHtml(item.imageUrl)}" alt="" loading="lazy">` : video;
}

export function renderChoices(runId: string, choices: ReviewChoices): string {
  const groups = choices.groups.map((group) => {
    const cards = group.items.map((item) => {
      const audio = item.audioPath ? `<audio src="${escapeHtml(fileHref(runId, item.audioPath))}" preload="none" controls></audio>` : '';
      const files = (item.files ?? []).map((f) => `<a href="${escapeHtml(fileHref(runId, f.path))}&raw=1" download>${escapeHtml(f.label)}</a>`).join(' · ');
      const marks = (choices.marks ?? [])
        .filter((m) => item.marks && m.field in item.marks)
        .map((m) => `<label><input type="checkbox" name="${escapeHtml(markField(m.field, item.id))}" value="1"${item.marks![m.field] ? ' checked' : ''}> ${escapeHtml(m.label)}</label>`)
        .join('');
      const actual = choices.actualLabel
        ? `<input name="${escapeHtml(choiceField('actual', item.id))}" placeholder="${escapeHtml(choices.actualLabel)}">`
        : '';
      return `<div class="choice">${renderItemMedia(runId, item)}${audio}
        <div><strong>${escapeHtml(item.title)}</strong>${item.href ? ` <a href="${escapeHtml(item.href)}" target="_blank" rel="noreferrer">source</a>` : ''}</div>
        ${item.note ? `<div class="muted note">${escapeHtml(item.note)}</div>` : ''}
        ${files ? `<div>${files}</div>` : ''}${marks}
        <label><input type="checkbox" name="${escapeHtml(choiceField('reject', item.id))}" value="1"> Reject</label>
        ${kindSelect(choices, choiceField('kind', item.id), 'Type of rejection')}
        <input name="${escapeHtml(choiceField('reason', item.id))}" placeholder="Reason">${actual}
      </div>`;
    });
    return `<fieldset><legend>${escapeHtml(group.title)}</legend>
      ${group.note ? `<p class="error">${escapeHtml(group.note)}</p>` : ''}
      <p><label><input type="checkbox" name="${escapeHtml(groupField('reject', group.key))}" value="1"> Reject every item in this group</label>
      ${kindSelect(choices, groupField('kind', group.key), 'Type for the whole group')}
      <input name="${escapeHtml(groupField('reason', group.key))}" placeholder="Reason for the whole group"></p>
      <div class="choices">${cards.join('') || '<p class="muted">No items.</p>'}</div></fieldset>`;
  });
  return `<style>
    .choices{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
    .choice{border:1px solid #ddd;border-radius:6px;padding:8px;display:flex;flex-direction:column;gap:4px}
    .choice audio{width:100%}
    .choice img,.choice video{width:100%;max-height:260px;object-fit:contain;background:#111}
    .choice video[poster]{max-height:480px}
    .choice img.checker{background:repeating-conic-gradient(#bbb 0 25%,#fff 0 50%) 0 0/16px 16px}
    .choice .note{white-space:pre-line}
    fieldset{margin:12px 0}
  </style>
  <p class="muted">Check Reject on each item you do not want, and give a reason. A reason or type for a group is used for every item in the group that has none of its own.</p>
  ${groups.join('')}`;
}

function renderResumeForm(runId: string, step: ReturnType<typeof getWorkflowSuspendedSteps>[number]): string {
  const payload = (step.suspendPayload ?? {}) as Record<string, any>;
  const action = `${REVIEWS_PATH}/${encodeURIComponent(runId)}/resume`;
  const stepField = `<input type="hidden" name="step" value="${escapeHtml(JSON.stringify(step.path))}">`;
  if (!('reviewNotes' in payload)) {
    return `<form method="post" action="${action}">${stepField}
      <p><label>Resume data (JSON)<br><textarea name="fields" rows="6">{}</textarea></label></p>
      <button name="decision" value="raw">Resume</button></form>`;
  }
  const choices = payload.choices as ReviewChoices | undefined;
  // The choices widget sends its own fields, so they are not offered in the edit box.
  const choiceFields = new Set([choices?.field, choices?.groupField, ...(choices?.marks ?? []).map((m) => m.field)].filter(Boolean));
  const editable: string[] = (Array.isArray(payload.editableFields) ? payload.editableFields : []).filter((f: string) => !choiceFields.has(f));
  const current = JSON.stringify(payload.editableValues ?? {}, null, 2);
  const editsHint = editable.length
    ? `Fields you can change: ${editable.map((f) => `<code>${escapeHtml(f)}</code>`).join(', ')}. Only the fields you change are sent. Approve passes them to the next step. Reject sends them to the agent with your notes.`
    : 'This step has no editable fields.';
  const rows = Math.min(40, Math.max(4, current.split('\n').length));
  const editBox =
    choices && editable.length === 0
      ? ''
      : `<p><label>Edit (JSON object). <span class="muted">${editsHint}</span><br><textarea name="fields" rows="${rows}" spellcheck="false">${escapeHtml(current)}</textarea></label></p>`;
  return `<form method="post" action="${action}">${stepField}
    ${choices ? renderChoices(runId, choices) : ''}
    <p><label>Notes<br><textarea name="notes" rows="4" placeholder="Required when you reject: what should change?"></textarea></label></p>
    ${editBox}
    <button name="decision" value="approve">Approve</button><button name="decision" value="reject">Reject</button>
  </form>`;
}

async function renderRunPage(runId: string, state: WorkflowState, query: { resumed?: string; error?: string }): Promise<string> {
  const href = (value: string) => fileHref(runId, value);
  const parts: string[] = [
    `<nav><a href="${REVIEWS_PATH}">All runs</a></nav>`,
    `<h1>${escapeHtml(state.workflowName)}</h1>`,
    `<p class="muted">Run ${escapeHtml(runId)} · ${statusBadge(state.status)} · started ${formatDate(state.createdAt)} · updated ${formatDate(state.updatedAt)}</p>`,
  ];
  if (query.resumed) {
    parts.push(`<p class="notice">Sent your decision for ${escapeHtml(query.resumed)}. The run continues in the background. Reload this page to see its new state.</p>`);
  }
  if (query.error) parts.push(`<p class="error">${escapeHtml(query.error)}</p>`);

  for (const step of getWorkflowSuspendedSteps(state)) {
    const payload = (step.suspendPayload ?? {}) as Record<string, any>;
    const notes = Array.isArray(payload.reviewNotes) ? payload.reviewNotes.join('\n') : typeof payload.reviewNotes === 'string' ? payload.reviewNotes : undefined;
    const { reviewNotes: _notes, ...rest } = withoutInternalKeys(payload) as Record<string, unknown>;
    parts.push(`<section>
      <p class="muted">Waiting at ${escapeHtml(step.path.join(' > '))}</p>
      ${notes ? renderMarkdown(notes) : `<h2>${escapeHtml(String(payload.title ?? step.stepId))}</h2>`}
      <h3>Your decision</h3>${payload.message ? `<p class="muted">${escapeHtml(String(payload.message))}</p>` : ''}
      ${renderResumeForm(runId, step)}
    </section>`);
    parts.push(`<section><h3>Data sent with the review</h3>${TREE_TOOLBAR}${renderJsonTree(rest, { fileHref: href, openDepth: 1 })}</section>`);
  }

  if (state.status !== 'suspended') {
    const outcome = state.error ?? state.result;
    if (outcome) parts.push(`<section><h3>${state.error ? 'Error' : 'Result'}</h3>${TREE_TOOLBAR}${renderJsonTree(outcome, { fileHref: href, openDepth: 1 })}</section>`);
  }

  const dirs = await runDirectories(state);
  if (dirs.length) {
    const lists = await Promise.all(
      dirs.map(async (dir) => {
        const files = await listFiles(dir);
        const items = files.map((f) => {
          const type = mediaTypeOf(f);
          return `<li><a href="${escapeHtml(href(f))}">${escapeHtml(path.relative(dir, f))}</a>${type ? ` <span class="muted">${type}</span>` : ''}</li>`;
        });
        return `<p class="muted">${escapeHtml(dir)}</p><ul>${items.join('') || '<li class="muted">empty</li>'}</ul>`;
      }),
    );
    parts.push(`<section><details><summary><strong>Run files</strong></summary>${lists.join('')}</details></section>`);
  }

  parts.push(`<section><h3>Step data</h3>${TREE_TOOLBAR}${renderJsonTree(state.steps ?? {}, { fileHref: href, openDepth: 1 })}</section>`);
  return renderPage(`Run ${runId}`, parts.join('\n'));
}

async function renderFile(runId: string, filePath: string, raw: boolean): Promise<Response> {
  const extension = path.extname(filePath).toLowerCase();
  const content = await readFile(filePath);
  const back = `<nav><a href="${REVIEWS_PATH}/${encodeURIComponent(runId)}">Back to run</a> · <a href="${escapeHtml(fileHref(runId, filePath))}&raw=1">Raw file</a></nav><p class="muted">${escapeHtml(filePath)}</p>`;
  if (!raw && extension === '.md') {
    return new Response(renderPage(path.basename(filePath), `${back}<section>${renderMarkdown(content.toString('utf8'))}</section>`), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
  if (!raw && extension === '.json') {
    let data: unknown;
    try {
      data = JSON.parse(content.toString('utf8'));
    } catch {
      return new Response(content, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    const tree = renderJsonTree(data, { fileHref: (value) => fileHref(runId, value), openDepth: 1 });
    return new Response(renderPage(path.basename(filePath), `${back}<section>${TREE_TOOLBAR}${tree}</section>`), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
  return new Response(content, { headers: { 'Content-Type': CONTENT_TYPES[extension] ?? 'application/octet-stream' } });
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

/** Turns the checked items of the choices widget into a list of { id, reason, actual?, kind? }, and the checked groups into a list of { key, reason, kind? }. */
function readChoices(body: Record<string, unknown>, choices: ReviewChoices) {
  const text = (name: string) => String(body[name] ?? '').trim();
  const rejections: { id: string; reason: string; actual?: string; kind?: string }[] = [];
  const groups: { key: string; reason: string; kind?: string }[] = [];
  const missingReason: string[] = [];
  const missingKind: string[] = [];
  const needsKind = Boolean(choices.kinds?.length);
  for (const group of choices.groups) {
    const wholeGroup = Boolean(body[groupField('reject', group.key)]);
    const groupReason = text(groupField('reason', group.key));
    const groupKind = text(groupField('kind', group.key));
    if (wholeGroup && choices.groupField) {
      // A group without items has no item reasons to fall back on, so it needs its own reason.
      if (!groupReason && group.items.length === 0) missingReason.push(group.title);
      groups.push({ key: group.key, reason: groupReason || 'Every item in this group was rejected.', ...(groupKind ? { kind: groupKind } : {}) });
    }
    for (const item of group.items) {
      if (!wholeGroup && !body[choiceField('reject', item.id)]) continue;
      const reason = text(choiceField('reason', item.id)) || groupReason;
      const actual = text(choiceField('actual', item.id));
      const kind = text(choiceField('kind', item.id)) || groupKind;
      if (!reason) missingReason.push(item.title);
      if (needsKind && !kind) missingKind.push(item.title);
      rejections.push({ id: item.id, reason, ...(actual ? { actual } : {}), ...(kind ? { kind } : {}) });
    }
  }
  if (missingReason.length) throw new Error(`Give a reason for every rejected item. Missing: ${missingReason.join(', ')}`);
  if (missingKind.length) throw new Error(`Choose a type of rejection for every rejected item. Missing: ${missingKind.join(', ')}`);
  return { rejections, groups };
}

/** Returns, for each mark field, the items whose checkbox differs from its starting state. Unchanged fields are left out. */
function readMarks(body: Record<string, unknown>, choices: ReviewChoices): Record<string, { id: string; marked: boolean }[]> {
  const changes: Record<string, { id: string; marked: boolean }[]> = {};
  for (const { field } of choices.marks ?? []) {
    for (const item of choices.groups.flatMap((g) => g.items)) {
      if (!item.marks || !(field in item.marks)) continue;
      const marked = Boolean(body[markField(field, item.id)]);
      if (marked !== item.marks[field]) (changes[field] ??= []).push({ id: item.id, marked });
    }
  }
  return changes;
}

/**
 * Builds the resume data from the form. Edit fields that still equal their current value are left out.
 * The rejections from the choices widget are sent in the choices' field, and only when there is at least one.
 */
export function buildResumeData(
  body: Record<string, unknown>,
  payload: { editableValues?: Record<string, unknown>; choices?: ReviewChoices } = {},
): Record<string, unknown> {
  const currentValues = payload.editableValues ?? {};
  const fieldsText = String(body.fields ?? '').trim() || '{}';
  let fields: unknown;
  try {
    fields = JSON.parse(fieldsText);
  } catch {
    throw new Error('The JSON field is not valid JSON.');
  }
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new Error('The JSON field must be a JSON object.');
  if (body.decision === 'raw') return fields as Record<string, unknown>;
  const changed = Object.fromEntries(
    Object.entries(fields).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(currentValues[key])),
  );
  if (payload.choices) {
    const { rejections, groups } = readChoices(body, payload.choices);
    if (rejections.length) changed[payload.choices.field] = rejections;
    if (groups.length && payload.choices.groupField) changed[payload.choices.groupField] = groups;
    Object.assign(changed, readMarks(body, payload.choices));
  }
  const notes = String(body.notes ?? '').trim();
  return { ...changed, approved: body.decision === 'approve', ...(notes ? { notes } : {}) };
}

export const reviewRoutes = [
  registerApiRoute(REVIEWS_PATH, {
    method: 'GET',
    handler: async (c) => c.html(await renderRunList(c.get('mastra'))),
  }),

  registerApiRoute(`${REVIEWS_PATH}/:runId`, {
    method: 'GET',
    handler: async (c) => {
      const runId = c.req.param('runId');
      const found = await findRun(c.get('mastra'), runId);
      if (!found) return c.html(renderPage('Run not found', `<nav><a href="${REVIEWS_PATH}">All runs</a></nav><p>No run has the id ${escapeHtml(runId)}.</p>`), 404);
      return c.html(await renderRunPage(runId, found.state, { resumed: c.req.query('resumed'), error: c.req.query('error') }));
    },
  }),

  registerApiRoute(`${REVIEWS_PATH}/:runId/file`, {
    method: 'GET',
    handler: async (c) => {
      const runId = c.req.param('runId');
      const requested = c.req.query('path') ?? '';
      const found = await findRun(c.get('mastra'), runId);
      if (!found || !path.isAbsolute(requested) || !(await isAllowedFile(found.state, requested))) {
        return c.text('This file is not part of the run.', 404);
      }
      return renderFile(runId, path.resolve(requested), c.req.query('raw') === '1').catch(() => c.text('The file could not be read.', 404));
    },
  }),

  registerApiRoute(`${REVIEWS_PATH}/:runId/resume`, {
    method: 'POST',
    handler: async (c) => {
      const runId = c.req.param('runId');
      const page = `${REVIEWS_PATH}/${encodeURIComponent(runId)}`;
      const found = await findRun(c.get('mastra'), runId);
      if (!found) return c.text('Run not found.', 404);
      const body = await c.req.parseBody();
      try {
        const step = JSON.parse(String(body.step)) as string[];
        const suspended = getWorkflowSuspendedSteps(found.state).find((s) => JSON.stringify(s.path) === JSON.stringify(step));
        if (!suspended) throw new Error('This step is no longer waiting for review. Reload the page.');
        const resumeData = buildResumeData(body, suspended.suspendPayload ?? {});
        const run = await found.workflow.createRun({ runId });
        // The rest of the run can take minutes, for example rendering, so the page does not wait for it.
        await run.resumeAsync({ step, resumeData });
        return c.redirect(`${page}?resumed=${encodeURIComponent(step.join(' > '))}`, 303);
      } catch (error) {
        return c.redirect(`${page}?error=${encodeURIComponent(error instanceof Error ? error.message : String(error))}`, 303);
      }
    },
  }),
];
