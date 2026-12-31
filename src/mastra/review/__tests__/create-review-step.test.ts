import { describe, expect, test } from 'bun:test';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Mastra } from '@mastra/core/mastra';
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { createReviewStep } from '../create-review-step';

const DraftSchema = z.object({ dir: z.string(), title: z.string(), body: z.string() });

function buildWorkflow(onReject?: (notes: string | undefined) => void, skip?: (draft: z.infer<typeof DraftSchema>) => boolean) {
  const review = createReviewStep({
    id: 'review-draft',
    schema: DraftSchema,
    skip,
    editsSchema: z.object({ title: z.string() }),
    present: (draft) => ({ dir: draft.dir, title: draft.title, markdown: draft.body }),
    currentEdits: (draft) => ({ title: draft.title }),
    applyEdits: (draft, edits) => {
      if (edits.title === '') throw new Error('The title must not be empty.');
      return { ...draft, title: edits.title ?? draft.title };
    },
    onReject: async (_draft, notes) => onReject?.(notes),
  });
  const workflow = createWorkflow({ id: 'review-test', inputSchema: DraftSchema, outputSchema: DraftSchema }).then(review).commit();
  // Resuming loads the snapshot from storage; a Mastra instance without configured storage uses an in-memory store.
  return new Mastra({ workflows: { workflow }, logger: false }).getWorkflow('workflow');
}

async function startRun(workflow: ReturnType<typeof buildWorkflow>) {
  const dir = await mkdtemp(path.join(tmpdir(), 'review-step-'));
  const run = await workflow.createRun();
  const started = await run.start({ inputData: { dir, title: 'Draft title', body: 'Draft body' } });
  return { dir, run, started };
}

describe('createReviewStep', () => {
  test('suspends and writes review notes named after the step', async () => {
    const { dir, started } = await startRun(buildWorkflow());
    expect(started.status).toBe('suspended');
    const notes = await readFile(path.join(dir, 'review-review-draft.md'), 'utf8');
    if (started.status === 'suspended') {
      const payload = started.suspendPayload['review-draft'];
      expect(payload.reviewNotes.join('\n')).toBe(notes);
      expect(Object.keys(payload).slice(0, 3)).toEqual(['title', 'message', 'reviewNotes']);
      expect(payload.editableValues).toEqual({ title: 'Draft title' });
    }
    expect(notes).toContain('# Review: Draft title');
    expect(notes).toContain('Draft body');
    expect(notes).toContain('"title"');
  });

  test('passes the input through without suspending when skip returns true', async () => {
    const { dir, started } = await startRun(buildWorkflow(undefined, (draft) => draft.title === 'Draft title'));
    expect(started.status).toBe('success');
    if (started.status === 'success') expect(started.result.title).toBe('Draft title');
    expect(await readFile(path.join(dir, 'review-review-draft.md'), 'utf8').catch(() => 'missing')).toBe('missing');
  });

  test('passes the input through with edits applied when approved', async () => {
    const { run } = await startRun(buildWorkflow());
    const result = await run.resume({ step: 'review-draft', resumeData: { approved: true, title: 'Edited title' } });
    expect(result.status).toBe('success');
    if (result.status === 'success') expect(result.result.title).toBe('Edited title');
  });

  test('asks for review again with the error when the edits cannot be applied', async () => {
    const { dir, run } = await startRun(buildWorkflow());
    const bad = await run.resume({ step: 'review-draft', resumeData: { approved: true, title: '' } });
    expect(bad.status).toBe('suspended');
    expect(await readFile(path.join(dir, 'review-review-draft.md'), 'utf8')).toContain('The title must not be empty.');
    const good = await run.resume({ step: 'review-draft', resumeData: { approved: true, title: 'Fixed title' } });
    expect(good.status).toBe('success');
    if (good.status === 'success') expect(good.result.title).toBe('Fixed title');
  });

  test('runs onReject and stops the run when rejected', async () => {
    let rejectedWith: string | undefined;
    const { run } = await startRun(buildWorkflow((notes) => { rejectedWith = notes; }));
    const result = await run.resume({ step: 'review-draft', resumeData: { approved: false, notes: 'Too long' } });
    expect(rejectedWith).toBe('Too long');
    expect(result.status).toBe('success');
  });

  test('sends rejection feedback back through a loop, and asks again when the revision throws', async () => {
    const LoopSchema = DraftSchema.extend({ drafts: z.number().int(), feedback: z.string().optional() });
    const review = createReviewStep({
      id: 'review-draft',
      schema: LoopSchema,
      present: (draft) => ({ dir: draft.dir, title: draft.title, markdown: draft.body }),
      applyEdits: (draft) => ({ ...draft, feedback: undefined }),
      reviseOnReject: async (draft, { notes }) => {
        if (!notes) throw new Error('Write notes to reject.');
        return { ...draft, feedback: notes };
      },
    });
    const revise = createStep({
      id: 'revise-draft',
      inputSchema: LoopSchema,
      outputSchema: LoopSchema,
      execute: async ({ inputData }) =>
        inputData.feedback === undefined ? inputData : { ...inputData, body: `Revised for: ${inputData.feedback}`, drafts: inputData.drafts + 1 },
    });
    const cycle = createWorkflow({ id: 'draft-cycle', inputSchema: LoopSchema, outputSchema: LoopSchema }).then(review).then(revise).commit();
    const loop = createWorkflow({ id: 'review-loop-test', inputSchema: LoopSchema, outputSchema: LoopSchema })
      .dountil(cycle, async ({ inputData }) => inputData.feedback === undefined)
      .commit();
    const workflow = new Mastra({ workflows: { loop }, logger: false }).getWorkflow('loop');

    const dir = await mkdtemp(path.join(tmpdir(), 'review-step-'));
    const run = await workflow.createRun();
    const first = await run.start({ inputData: { dir, title: 'Draft title', body: 'Draft body', drafts: 1 } });
    expect(first.status).toBe('suspended');
    if (first.status !== 'suspended') return;

    const noNotes = await run.resume({ step: first.suspended[0], resumeData: { approved: false } });
    expect(noNotes.status).toBe('suspended');
    expect(await readFile(path.join(dir, 'review-review-draft.md'), 'utf8')).toContain('Write notes to reject.');

    const second = await run.resume({ step: first.suspended[0], resumeData: { approved: false, notes: 'Shorter' } });
    expect(second.status).toBe('suspended');
    if (second.status !== 'suspended') return;
    expect(await readFile(path.join(dir, 'review-review-draft.md'), 'utf8')).toContain('Revised for: Shorter');

    const done = await run.resume({ step: second.suspended[0], resumeData: { approved: true } });
    expect(done.status).toBe('success');
    if (done.status === 'success') expect(done.result.drafts).toBe(2);
  });
});
