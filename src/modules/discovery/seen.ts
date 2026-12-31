import path from 'node:path';
import { z } from 'zod';
import { JsonListStore } from '../store';

const SeenEntrySchema = z.object({ id: z.string(), seenAt: z.string() });
type SeenEntry = z.infer<typeof SeenEntrySchema>;

const RETENTION_MS = 60 * 24 * 60 * 60 * 1000;

/** Writes to one file are done one after another within this process. */
const writeQueues = new Map<string, Promise<unknown>>();

/** The ids of items that earlier discovery runs already ranked, so the next run does not rank them again. */
export class SeenItems {
  readonly filePath: string;
  private readonly store: JsonListStore<SeenEntry>;

  constructor(filePath: string) {
    this.filePath = path.resolve(filePath);
    this.store = new JsonListStore(this.filePath, SeenEntrySchema);
  }

  async known(ids: string[]): Promise<Set<string>> {
    const stored = new Set((await this.store.read()).map((entry) => entry.id));
    return new Set(ids.filter((id) => stored.has(id)));
  }

  async count(): Promise<number> {
    return (await this.store.read()).length;
  }

  /** Records the ids and removes entries that were recorded more than 60 days before `now`. */
  record(ids: string[], now: Date = new Date()): Promise<void> {
    const previous = writeQueues.get(this.filePath) ?? Promise.resolve();
    const next = previous.then(async () => {
      const cutoff = now.getTime() - RETENTION_MS;
      const recorded = new Map<string, SeenEntry>();
      for (const entry of await this.store.read()) {
        if (Date.parse(entry.seenAt) >= cutoff) recorded.set(entry.id, entry);
      }
      for (const id of ids) recorded.set(id, { id, seenAt: now.toISOString() });
      await this.store.write([...recorded.values()]);
    });
    writeQueues.set(this.filePath, next.catch(() => undefined));
    return next;
  }
}
