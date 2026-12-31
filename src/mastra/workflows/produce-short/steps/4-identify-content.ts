/* ------------------------------------------------------------------ */
/* 4. Content identification                                           */
/* ------------------------------------------------------------------ */
import { createStep } from '@mastra/core/workflows';
import { MediaFoundSchema, ScriptCycleSchema } from '../../../schemas';
import { createMediaSearcher, planSearch, searchBeat } from '../media/search';

export { orientationOf } from '../media/search';

export const findMedia = createStep({
  id: 'find-media',
  description: 'Plans the subjects of each beat and exact searches for them, then searches the media catalog and the configured media providers.',
  inputSchema: ScriptCycleSchema,
  outputSchema: MediaFoundSchema,
  execute: async ({ inputData, mastra }) => {
    const { ctx, research, script, review } = inputData;
    if (!script) throw new Error('find-media received no script.');

    const searchPlan = await planSearch(
      mastra,
      script,
      script.beats.map((_, beatIndex) => ({ beatIndex })),
    );
    const searcher = createMediaSearcher(ctx.config);
    const candidates = await Promise.all(
      searchPlan.map(async (plan) => ({ beatIndex: plan.beatIndex, items: await searchBeat(searcher, plan) })),
    );
    // Beats without candidates are searched again by the media review, so they are not an error here.
    return { ctx, research, script, scriptReview: review, searchPlan, candidates, rejectedMedia: [] };
  },
});
