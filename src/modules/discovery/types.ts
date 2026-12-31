import { z } from 'zod';

/** One article or paper that a source returned. */
export const DiscoveryItemSchema = z.object({
  id: z.string(),
  url: z.string(),
  title: z.string(),
  summary: z.string(),
  // ISO 8601 date and time.
  publishedAt: z.string(),
  sourceId: z.string(),
  kind: z.enum(['news', 'paper']),
});

export type DiscoveryItem = z.output<typeof DiscoveryItemSchema>;

const sourceBase = {
  id: z.string().min(1),
  label: z.string(),
};

/** A place that discovery reads. The `kind` field selects the reader and the field that the reader needs. */
export const DiscoverySourceSchema = z.discriminatedUnion('kind', [
  z.object({ ...sourceBase, kind: z.literal('rss'), url: z.string() }),
  z.object({ ...sourceBase, kind: z.literal('arxiv'), query: z.string() }),
  z.object({ ...sourceBase, kind: z.literal('pubmed'), query: z.string() }),
  z.object({ ...sourceBase, kind: z.literal('openalex'), query: z.string() }),
]);

export type DiscoverySource = z.output<typeof DiscoverySourceSchema>;
