import { z } from 'zod';
import type { DiscoveryItem } from '../../../modules/discovery/types';
import type { BacklogSource } from '../../../modules/store';
import { type RankedItem, type StructuredAgent, dataJson } from './rank';

export type { StructuredAgent };

export const VerificationSchema = z.object({
  confirmed: z.boolean(),
  claim: z.string(),
  sources: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      evidence: z.enum(['peer-reviewed', 'preprint', 'press-release', 'news']),
      publishedAt: z.string().optional(),
    }),
  ),
});

export type VerifiedItem = RankedItem & { claim: string; sources: BacklogSource[] };

function hostOf(url: string): string | undefined {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return undefined;
  }
}

function buildVerifyPrompt(ranked: RankedItem, item: DiscoveryItem): string {
  return [
    'Check the claim for this item.',
    '',
    '<item>',
    dataJson({
      title: item.title,
      summary: item.summary,
      url: item.url,
      publishedAt: item.publishedAt,
      topic: ranked.topic,
      angle: ranked.angle,
    }),
    '</item>',
  ].join('\n');
}

/** Returns the sources of a result that meets the evidence rules, or undefined when it does not. */
function acceptedSources(
  result: z.output<typeof VerificationSchema>,
  item: DiscoveryItem,
): BacklogSource[] | undefined {
  if (!result.confirmed) return undefined;

  const byUrl = new Map<string, z.output<typeof VerificationSchema>['sources'][number]>();
  for (const source of result.sources) if (!byUrl.has(source.url)) byUrl.set(source.url, source);
  const sources = [...byUrl.values()];
  if (sources.length < 2) return undefined;

  const hasPaper = sources.some((source) => source.evidence === 'peer-reviewed');
  const hasPreprint = sources.some((source) => source.evidence === 'preprint');
  // A press release or a news article alone does not show that the paper says what the article says.
  if (!hasPaper && !hasPreprint) return undefined;
  if (!hasPaper) {
    const hosts = new Set(sources.map((source) => hostOf(source.url)).filter((host) => host !== undefined));
    if (hosts.size < 2) return undefined;
  }

  return sources.map((source) => ({
    title: source.title,
    url: source.url,
    kind: source.evidence === 'peer-reviewed' || source.evidence === 'preprint' ? 'paper' : 'news',
    evidence: source.evidence,
    publishedAt: source.publishedAt ?? item.publishedAt,
  }));
}

/** Checks each ranked topic with the verifier agent, and keeps the ones whose sources meet the evidence rules. */
export async function verifyItems(
  ranked: RankedItem[],
  items: DiscoveryItem[],
  agent: StructuredAgent,
  options: { concurrency: number },
): Promise<VerifiedItem[]> {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const results: (VerifiedItem | undefined)[] = new Array(ranked.length).fill(undefined);
  const limit = Math.max(1, Math.floor(options.concurrency));
  let next = 0;

  async function worker(): Promise<void> {
    while (next < ranked.length) {
      const index = next++;
      const entry = ranked[index];
      const item = itemsById.get(entry.itemId);
      if (!item) continue;
      try {
        const response = await agent.generate(buildVerifyPrompt(entry, item), {
          structuredOutput: { schema: VerificationSchema },
        });
        const result = VerificationSchema.parse(response.object);
        const sources = acceptedSources(result, item);
        if (sources) results[index] = { ...entry, claim: result.claim, sources };
      } catch {
        // One failed check drops only that topic, so the other topics of the run are still checked.
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, ranked.length) }, worker));
  return results.filter((result): result is VerifiedItem => result !== undefined);
}
