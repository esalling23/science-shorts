import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { type MediaCandidate, MediaCandidateSchema } from '../../../mastra/schemas';
import type { MediaProviderName, MediaRequest } from './types';

// Increase this when a change to a provider makes saved results wrong.
const CACHE_VERSION = 1;

const CacheEntrySchema = z.object({
  fetchedAt: z.number(),
  request: z.object({ term: z.string(), kind: z.string(), orientation: z.string() }),
  items: z.array(MediaCandidateSchema),
});
export type CacheEntry = z.infer<typeof CacheEntrySchema>;

/** Saves search results as one JSON file per request, in one folder per provider. */
export class SearchCache {
  constructor(private readonly dir: string) {}

  async read(provider: MediaProviderName, request: MediaRequest): Promise<CacheEntry | undefined> {
    try {
      return CacheEntrySchema.parse(JSON.parse(await readFile(this.filePath(provider, request), 'utf8')));
    } catch {
      // A missing or unreadable file means that the search must run again.
      return undefined;
    }
  }

  async write(provider: MediaProviderName, request: MediaRequest, items: MediaCandidate[], fetchedAt: number): Promise<void> {
    const target = this.filePath(provider, request);
    await mkdir(path.dirname(target), { recursive: true });
    // The rename prevents another process from reading a half-written file.
    const temporary = `${target}.${crypto.randomUUID()}.tmp`;
    await writeFile(temporary, `${JSON.stringify({ fetchedAt, request, items } satisfies CacheEntry, null, 2)}\n`);
    await rename(temporary, target);
  }

  private filePath(provider: MediaProviderName, { term, kind, orientation }: MediaRequest): string {
    const key = createHash('sha256').update(JSON.stringify([CACHE_VERSION, term, kind, orientation])).digest('hex').slice(0, 32);
    return path.join(this.dir, provider, `${key}.json`);
  }
}
