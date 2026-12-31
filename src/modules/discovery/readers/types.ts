import type { DiscoveryItem, DiscoverySource } from '../types';

export type ReaderContext = {
  fetch: typeof fetch;
  now: Date;
  maxAgeDays: number;
  userAgent: Record<string, string>;
};

/** Reads one source and returns its items. A reader throws when the source cannot be read. */
export type SourceReader = (source: DiscoverySource, ctx: ReaderContext) => Promise<DiscoveryItem[]>;
