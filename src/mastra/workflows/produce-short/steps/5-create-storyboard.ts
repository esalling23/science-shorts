import type { Mastra } from '@mastra/core/mastra';
import { createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { MediaFoundSchema, StoryboardSchema } from '../../../schemas';
import type { MediaFound, Shot, Storyboard } from '../../../schemas';

/** Scales shot durations so that together they last exactly targetSeconds. */
export function fitShotsToDuration(shots: Shot[], targetSeconds: number): Shot[] {
  const total = shots.reduce((sum, s) => sum + s.durationSeconds, 0);
  return shots.map((s) => ({ ...s, durationSeconds: (s.durationSeconds / total) * targetSeconds }));
}

/* ------------------------------------------------------------------ */
/* 5. Storyboard                                                       */
/* ------------------------------------------------------------------ */

/** What a human reviewer sent back when they rejected a storyboard. */
export const StoryboardFeedbackSchema = z.object({
  notes: z.string().optional(),
  shots: StoryboardSchema.shape.shots.optional().describe('Shots the reviewer edited, as a starting point for the next draft.'),
});
type StoryboardFeedback = z.infer<typeof StoryboardFeedbackSchema>;

export const StoryboardedSchema = MediaFoundSchema.extend({
  storyboard: StoryboardSchema,
  // Set while the storyboard waits for another draft or for review of that draft. Approval clears it.
  storyboardFeedback: StoryboardFeedbackSchema.optional(),
});

function revisionPrompt(previous: Storyboard, feedback: StoryboardFeedback): string {
  return `
A human reviewer rejected the previous storyboard. Write a new one that answers every note.
Previous storyboard:
${JSON.stringify(previous, null, 2)}
Reviewer notes: ${feedback.notes ?? '(none)'}${
    feedback.shots
      ? `\nThe reviewer edited the shots as follows. Keep these choices unless the notes ask for something else:\n${JSON.stringify(feedback.shots, null, 2)}`
      : ''
  }`;
}

async function planStoryboard(
  mastra: Mastra,
  input: MediaFound,
  revision?: { previous: Storyboard; feedback: StoryboardFeedback },
): Promise<Storyboard> {
  const { ctx, script, candidates, searchPlan } = input;
  const { config } = ctx;
  const target = config.format.durationSeconds;

  const response = await mastra.getAgentById('storyboard-agent').generate(
    `Plan the shots.
Target duration: ${target} seconds. Shots: between ${config.format.minShots} and ${config.format.maxShots}.
Beats, each with the subjects it must show and how many different candidates of each subject to use:
${JSON.stringify(
      script.beats.map((b, i) => ({
        beatIndex: i,
        ...b,
        subjects: searchPlan.find((p) => p.beatIndex === i)?.subjects.map((s) => ({ subjectKey: s.key, mustShow: s.mustShow, count: s.count })) ?? [],
      })),
      null,
      2
    )}
Candidates per beat (use candidateId exactly as given):
${JSON.stringify(
      candidates.map((c) => ({
        beatIndex: c.beatIndex,
        items: c.items.map((m) => ({ candidateId: m.id, subjectKey: m.subjectKey, kind: m.kind, description: m.description, durationSeconds: m.durationSeconds })),
      })),
      null,
      2
    )}${revision ? revisionPrompt(revision.previous, revision.feedback) : ''}`,
    { structuredOutput: { schema: StoryboardSchema } }
  );

  const known = new Set(candidates.flatMap((c) => c.items.map((m) => m.id)));
  const shots = response.object.shots.filter((s) => known.has(s.candidateId));
  if (shots.length === 0) throw new Error('The storyboard did not use any known media candidate.');

  // The model's durations rarely add up to the target, so they are scaled to fill it exactly.
  return { shots: fitShotsToDuration(shots, target) };
}

export const createStoryboard = createStep({
  id: 'create-storyboard',
  description: 'Chooses one candidate per shot and sets duration, motion and caption.',
  inputSchema: MediaFoundSchema,
  outputSchema: StoryboardedSchema,
  execute: async ({ inputData, mastra }) => ({ ...inputData, storyboard: await planStoryboard(mastra, inputData) }),
});

export const reviseStoryboard = createStep({
  id: 'revise-storyboard',
  description: 'Asks the storyboard agent for a new storyboard when the reviewer rejected the last one.',
  inputSchema: StoryboardedSchema,
  outputSchema: StoryboardedSchema,
  execute: async ({ inputData, mastra }) => {
    const { storyboard, storyboardFeedback } = inputData;
    if (!storyboardFeedback) return inputData;
    // The feedback is kept so that the loop runs the review again and the reviewer sees the notes the new draft answers.
    return { ...inputData, storyboard: await planStoryboard(mastra, inputData, { previous: storyboard, feedback: storyboardFeedback }) };
  },
});
