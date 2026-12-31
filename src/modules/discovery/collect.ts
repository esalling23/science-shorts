import { itemId } from './item-id';
import { readArxiv } from './readers/arxiv';
import { readOpenalex } from './readers/openalex';
import { readPubmed } from './readers/pubmed';
import { readRss } from './readers/rss';
import type { ReaderContext, SourceReader } from './readers/types';
import type { SeenItems } from './seen';
import type { DiscoveryItem, DiscoverySource } from './types';

const MAX_ITEMS = 200;
const MAX_SUMMARY_LENGTH = 600;
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_USER_AGENT = { 'User-Agent': 'science-shorts-research/0.1' };

/** The reader for each source kind. */
export const READERS: Record<DiscoverySource['kind'], SourceReader> = {
  rss: readRss,
  arxiv: readArxiv,
  pubmed: readPubmed,
  openalex: readOpenalex,
};

export { canonicalUrl, itemId } from './item-id';

function cleanSummary(summary: string): string {
  return summary.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_SUMMARY_LENGTH);
}

export type CollectOptions = {
  sources: DiscoverySource[];
  maxAgeDays: number;
  seen: SeenItems;
  fetch?: typeof fetch;
  now?: Date;
  userAgent?: Record<string, string>;
};

export type CollectResult = {
  items: DiscoveryItem[];
  errors: { sourceId: string; message: string }[];
};

/** Reads every source, keeps recent items that earlier runs did not see, and returns them newest first. */
export async function collectItems(options: CollectOptions): Promise<CollectResult> {
  const ctx: ReaderContext = {
    fetch: options.fetch ?? fetch,
    now: options.now ?? new Date(),
    maxAgeDays: options.maxAgeDays,
    userAgent: options.userAgent ?? DEFAULT_USER_AGENT,
  };
  const cutoff = ctx.now.getTime() - options.maxAgeDays * DAY_MS;
  const errors: CollectResult['errors'] = [];
  const unique = new Map<string, DiscoveryItem>();

  // Sources are read one after another because some sources allow only one request at a time.
  for (const source of options.sources) {
    let read: DiscoveryItem[];
    try {
      read = await READERS[source.kind](source, ctx);
    } catch (error) {
      errors.push({ sourceId: source.id, message: error instanceof Error ? error.message : String(error) });
      continue;
    }
    for (const item of read) {
      const time = Date.parse(item.publishedAt);
      if (Number.isNaN(time) || time < cutoff) continue;
      const id = itemId(item.url);
      if (unique.has(id)) continue;
      unique.set(id, {
        ...item,
        id,
        publishedAt: new Date(time).toISOString(),
        summary: cleanSummary(item.summary),
      });
    }
  }

  const known = await options.seen.known([...unique.keys()]);
  const items = [...unique.values()]
    .filter((item) => !known.has(item.id))
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, MAX_ITEMS);
  return { items, errors };
}
