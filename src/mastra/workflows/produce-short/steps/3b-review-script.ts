/* ------------------------------------------------------------------ */
/* 3b. Human script review, after the agent review approves           */
/* ------------------------------------------------------------------ */
import { createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { wordBudget } from '../../../../config/video-config';
import { createReviewStep } from '../../../review/create-review-step';
import { ScriptCycleSchema, ScriptSchema } from '../../../schemas';
import { countWords, narrationText, scriptDraftCycle } from './2-3-write-script';

type ScriptCycle = z.infer<typeof ScriptCycleSchema>;

function requireScript(data: ScriptCycle) {
  if (!data.script) throw new Error('The script review received no script.');
  return data.script;
}

function toReviewMarkdown(data: ScriptCycle): string {
  const script = requireScript(data);
  const { review, ctx } = data;
  const words = countWords(narrationText(script));
  const budget = wordBudget(ctx.config);
  const agent = review
    ? [
        `## Agent review: score ${review.score}, ${review.approved ? 'approved' : 'not approved'}`,
        ...(review.approved ? [] : [`The agent did not approve after ${data.revision + 1} drafts, so the script comes to you anyway.`]),
        '',
        `- Blocking issues: ${review.blockingIssues.join('; ') || 'none'}`,
        `- Suggestions: ${review.suggestions.join('; ') || 'none'}`,
      ]
    : ['## Agent review', 'None.'];
  return [
    `# Script: ${script.title}`,
    '',
    `- Topic: ${ctx.topic}`,
    `- Narration words: ${words} of a budget of ${budget}${words > budget ? ' (over budget)' : ''}`,
    `- Hook: ${script.hook}`,
    '',
    ...agent,
    '',
    '## Beats',
    ...script.beats.flatMap((beat, i) => [`### Beat ${i + 1}`, `- Narration: ${beat.narration}`, `- Visual: ${beat.visual}`, '']),
    '## Description',
    script.description,
    '',
    `Hashtags: ${script.hashtags.join(' ') || '(none)'}`,
    '',
    '## Editing',
    'Edit `script` in the edit box. Here you can add, remove and reorder beats, because no media has been found yet.',
    'Approve to continue with the edited script. The agent does not review it again.',
    '',
    '## Asking for another draft',
    'Resume with `"approved": false` and `"notes"`. The scriptwriter writes a new draft from your notes, the agent reviews it, and this review runs again.',
    'If you also send an edited `script`, the scriptwriter starts from your edited script.',
  ].join('\n');
}

export const scriptReview = createReviewStep({
  id: 'script-review',
  description: 'Sends the script to a human reviewer and waits for approval before media is searched.',
  schema: ScriptCycleSchema,
  editsSchema: z.object({ script: ScriptSchema.describe('Replaces the script.') }),
  present: (data) => ({
    dir: data.ctx.workDir,
    title: `Script: ${requireScript(data).title}`,
    markdown: toReviewMarkdown(data),
    details: { topic: data.ctx.topic, script: data.script, agentReview: data.review ?? null, revision: data.revision },
  }),
  currentEdits: (data) => ({ script: requireScript(data) }),
  applyEdits: (data, edits) => ({ ...data, script: edits.script ?? requireScript(data), humanFeedback: undefined }),
  reviseOnReject: (data, { notes, edits }) => {
    if (!notes?.trim() && !edits.script) throw new Error('Write notes or edit the script, so the scriptwriter knows what to change.');
    return {
      ...data,
      script: edits.script ?? requireScript(data),
      // The agent's review was for the old draft, so only the human notes are sent to the scriptwriter.
      review: undefined,
      humanFeedback: notes?.trim() || 'The reviewer edited the script. Keep their edits and check that the script still follows the rules.',
    };
  },
});

/** Drafts and agent reviews until the agent approves or the revisions run out, then one human review. Repeat it until humanFeedback is empty. */
export const scriptReviewCycle = createWorkflow({
  id: 'script-review-cycle',
  inputSchema: ScriptCycleSchema,
  outputSchema: ScriptCycleSchema,
})
  .dountil(
    scriptDraftCycle,
    async ({ inputData }) => inputData.review?.approved === true || inputData.revision >= inputData.ctx.config.script.maxRevisions,
  )
  .then(scriptReview)
  .commit();
