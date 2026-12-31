import { z } from 'zod';
import type { DiscoveryItem } from '../../../modules/discovery/types';

/** The part of a Mastra agent that these functions call. Tests pass a fake that has the same method. */
export type StructuredAgent = {
  // The result is typed `any` because a Mastra agent returns the object that the passed schema describes.
  generate(prompt: string, options: { structuredOutput: { schema: z.ZodType } }): Promise<{ object: any }>;
};

export const RankedItemSchema = z.object({
  itemId: z.string(),
  topic: z.string(),
  angle: z.string(),
  reason: z.string(),
  surprise: z.number().int().min(1).max(10),
  seedMatched: z.boolean(),
  subjects: z
    .array(
      z.object({
        queries: z.array(z.string()).min(1).max(3),
        organism: z.string().optional(),
      }),
    )
    .describe('Things that footage or photos must show.'),
});

export type RankedItem = z.output<typeof RankedItemSchema>;

const RankResultSchema = z.object({ topics: z.array(RankedItemSchema) });

/**
 * Writes a value as JSON with "<" escaped, so that text from a feed cannot contain a closing tag
 * and end its data block early.
 */
export function dataJson(value: unknown): string {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

export function buildRankPrompt(
  items: DiscoveryItem[],
  input: { seeds: string[]; covered: string[]; pending: string[]; shortlist: number },
): string {
  const itemLines = items.map((item) =>
    dataJson({ id: item.id, title: item.title, summary: item.summary, url: item.url, publishedAt: item.publishedAt }),
  );
  const coveredLines = [...input.covered, ...input.pending].map((topic) => dataJson(topic));
  return [
    `Return at most ${input.shortlist} topics, best first.`,
    '',
    '<items>',
    ...itemLines,
    '</items>',
    '',
    '<seeds>',
    ...input.seeds.map((seed) => dataJson(seed)),
    '</seeds>',
    '',
    '<covered>',
    ...coveredLines,
    '</covered>',
  ].join('\n');
}

/** Asks the scout agent to choose the best topics from the collected items. */
export async function rankItems(
  items: DiscoveryItem[],
  input: { seeds: string[]; covered: string[]; pending: string[]; shortlist: number },
  agent: StructuredAgent,
): Promise<RankedItem[]> {
  if (items.length === 0) return [];
  const response = await agent.generate(buildRankPrompt(items, input), {
    structuredOutput: { schema: RankResultSchema },
  });
  const { topics } = RankResultSchema.parse(response.object);

  const known = new Set(items.map((item) => item.id));
  const used = new Set<string>();
  const ranked: RankedItem[] = [];
  for (const topic of topics) {
    // The scout can return an id that it made up, or the same id twice. Neither can be traced to a collected item.
    if (!known.has(topic.itemId) || used.has(topic.itemId)) continue;
    used.add(topic.itemId);
    ranked.push(topic);
  }
  return ranked.slice(0, input.shortlist);
}
