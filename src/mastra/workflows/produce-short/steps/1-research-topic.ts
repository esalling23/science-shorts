/* ------------------------------------------------------------------ */
/* 1. Research                                                         */
/* ------------------------------------------------------------------ */
import { createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { RunContextSchema, ScriptCycleSchema, ResearchSchema, type RunContext } from '../../../schemas';

export function researchPrompt(ctx: RunContext): string {
  const { config } = ctx;
  const prompt = `Research this topic for a ${config.format.durationSeconds}-second video about ${config.content.niche}.
Topic: ${ctx.topic}
Audience: ${config.content.audience}
Return at least ${config.research.minSources} distinct sources and 3 to 6 verified facts.`;
  if (!ctx.leads?.length) return prompt;
  const leadLines = ctx.leads.map((lead) => `- ${lead.title}: ${lead.url}`).join('\n');
  return `${prompt}\nStart from these sources if they hold up, and find others if they do not:\n${leadLines}`;
}

export const researchTopic = createStep({
  id: 'research-topic',
  description: 'Searches the web for verified, surprising facts and their sources.',
  inputSchema: z.object({ ctx: RunContextSchema }),
  outputSchema: ScriptCycleSchema,
  execute: async ({ inputData, mastra }) => {
    const { ctx } = inputData;
    const { config } = ctx;
    const response = await mastra.getAgentById('research-agent').generate(
      researchPrompt(ctx),
      { structuredOutput: { schema: ResearchSchema } }
    );
    const research = response.object;
    if (research.sources.length < config.research.minSources) {
      throw new Error(`Research found ${research.sources.length} sources; the config requires ${config.research.minSources}.`);
    }
    return { ctx, research, revision: 0 };
  },
});
