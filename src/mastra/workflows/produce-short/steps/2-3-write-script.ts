/* ------------------------------------------------------------------ */
/* 2 + 3. Script writing and script review, repeated until approved    */
/* ------------------------------------------------------------------ */
import { createStep, createWorkflow } from '@mastra/core/workflows';
import { wordBudget } from '../../../../config/video-config';
import { ScriptCycleSchema, ScriptSchema, ScriptReviewSchema, type Script } from '../../../schemas';

export function narrationText(script: Script): string {
  return script.beats.map((b) => b.narration.trim()).join(' ');
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

const writeScript = createStep({
  id: 'write-script',
  description: 'Writes the narration script, or revises it using the previous review.',
  inputSchema: ScriptCycleSchema,
  outputSchema: ScriptCycleSchema,
  execute: async ({ inputData, mastra }) => {
    const { ctx, research, script, review, humanFeedback, revision } = inputData;
    const { config } = ctx;
    const budget = wordBudget(config);
    const agentNote = review
      ? `\nReviewer feedback:\nBlocking: ${review.blockingIssues.join('; ') || 'none'}\nSuggestions: ${review.suggestions.join('; ') || 'none'}\nFix every blocking issue.`
      : '';
    const humanNote = humanFeedback
      ? `\nNotes from the human reviewer. Follow them first; they win over any other feedback:\n${humanFeedback}`
      : '';
    const revisionNote = script && (review || humanFeedback)
      ? `\nThis is revision ${revision + 1}. Previous script:\n${JSON.stringify(script)}${humanNote}${agentNote}`
      : '';
    const response = await mastra.getAgentById('scriptwriter-agent').generate(
      `Write a ${config.format.durationSeconds}-second narration script.
Niche: ${config.content.niche}. Audience: ${config.content.audience}. Tone: ${config.content.tone}. Language: ${config.content.language}.
Word budget: at most ${budget} spoken words in total across all beats.
Beats: between ${config.format.minShots} and ${config.format.maxShots}.
Research:
${JSON.stringify(research, null, 2)}${revisionNote}`,
      { structuredOutput: { schema: ScriptSchema } }
    );
    return { ctx, research, script: response.object, review: undefined, humanFeedback: undefined, revision: script ? revision + 1 : revision };
  },
});

const reviewScript = createStep({
  id: 'review-script',
  description: 'Checks accuracy against the research, word budget, hook and clarity.',
  inputSchema: ScriptCycleSchema,
  outputSchema: ScriptCycleSchema,
  execute: async ({ inputData, mastra }) => {
    const { ctx, research, script } = inputData;
    if (!script) throw new Error('review-script received no script.');
    const { config } = ctx;
    const budget = wordBudget(config);
    const words = countWords(narrationText(script));

    const response = await mastra.getAgentById('script-reviewer-agent').generate(
      `Review this script.
Word budget: ${budget}. Counted narration words: ${words}.
Minimum score to approve: ${config.script.minReviewScore}.
Research the script must be based on:
${JSON.stringify(research, null, 2)}
Script:
${JSON.stringify(script, null, 2)}`,
      { structuredOutput: { schema: ScriptReviewSchema } }
    );
    const review = response.object;

    // The word count is checked in code too, because the model's count is not reliable.
    if (words > budget) {
      review.blockingIssues.push(`Narration has ${words} words; the budget is ${budget}.`);
    }
    review.approved = review.blockingIssues.length === 0 && review.score >= config.script.minReviewScore;
    return { ...inputData, review };
  },
});

export const scriptDraftCycle = createWorkflow({
  id: 'script-draft-cycle',
  inputSchema: ScriptCycleSchema,
  outputSchema: ScriptCycleSchema,
})
  .then(writeScript)
  .then(reviewScript)
  .commit();
