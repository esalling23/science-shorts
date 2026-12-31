import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';

export const TopicIdeaSchema = z.object({
  topic: z.string(),
  angle: z.string(),
  reason: z.string().describe('Which audience signal supports this topic.'),
  priority: z.number().min(1).max(10),
});

// Defined here and not imported from the mastra schemas, because those schemas import the config, and the config may import this file.
export const BacklogSourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  kind: z.enum(['news', 'paper']),
  evidence: z.enum(['peer-reviewed', 'preprint', 'press-release', 'news']),
  publishedAt: z.string(),
});

export const VisualProbeSchema = z.object({
  candidates: z.number().int().min(0),
  queries: z.array(z.string()),
});

export const BacklogEntrySchema = TopicIdeaSchema.extend({
  addedAt: z.string(),
  status: z.enum(['pending', 'used', 'rejected']),
  origin: z.enum(['audience', 'discovery', 'starter']).optional(),
  sources: z.array(BacklogSourceSchema).optional(),
  visualProbe: VisualProbeSchema.optional(),
});

export const PublishedEntrySchema = z.object({
  topic: z.string(),
  title: z.string(),
  videoId: z.string(),
  url: z.string(),
  publishedAt: z.string(),
});

export type TopicIdea = z.infer<typeof TopicIdeaSchema>;
export type BacklogSource = z.infer<typeof BacklogSourceSchema>;
export type VisualProbe = z.infer<typeof VisualProbeSchema>;
export type TopicInput = TopicIdea & {
  origin?: 'audience' | 'discovery' | 'starter';
  sources?: BacklogSource[];
  visualProbe?: VisualProbe;
};
export type BacklogEntry = z.infer<typeof BacklogEntrySchema>;
export type PublishedEntry = z.infer<typeof PublishedEntrySchema>;

/** A JSON array stored in one file. Good enough for one producer; replace with a database when it grows. */
export class JsonListStore<T> {
  constructor(
    private readonly filePath: string,
    private readonly schema: z.ZodType<T>,
  ) {}

  async read(): Promise<T[]> {
    try {
      return z.array(this.schema).parse(JSON.parse(await readFile(this.filePath, 'utf8')));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
  }

  async write(items: T[]): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, `${JSON.stringify(items, null, 2)}\n`);
  }
}

// One queue per file, so two callers that read and then write the same file cannot overwrite each other's change.
const backlogQueues = new Map<string, Promise<unknown>>();

export class TopicBacklog {
  private readonly store: JsonListStore<BacklogEntry>;
  private readonly filePath: string;

  constructor(filePath: string) {
    this.filePath = path.resolve(filePath);
    this.store = new JsonListStore(this.filePath, BacklogEntrySchema);
  }

  private enqueue<T>(work: () => Promise<T>): Promise<T> {
    const previous = backlogQueues.get(this.filePath) ?? Promise.resolve();
    const next = previous.then(work);
    // A rejected call must not stop the calls queued after it.
    backlogQueues.set(this.filePath, next.catch(() => undefined));
    return next;
  }

  list(): Promise<BacklogEntry[]> {
    return this.store.read();
  }

  /** Adds ideas whose topic and source urls are not already in the backlog. Returns the ideas that were added. */
  add(ideas: TopicInput[]): Promise<TopicInput[]> {
    return this.enqueue(async () => {
      const entries = await this.store.read();
      const knownTopics = new Set(entries.map((e) => e.topic.toLowerCase()));
      const knownUrls = new Set(entries.flatMap((e) => (e.sources ?? []).map((s) => s.url)));
      const fresh = ideas.filter(
        (idea) => !knownTopics.has(idea.topic.toLowerCase()) && !(idea.sources ?? []).some((s) => knownUrls.has(s.url)),
      );
      const now = new Date().toISOString();
      await this.store.write([...entries, ...fresh.map((idea) => ({ ...idea, addedAt: now, status: 'pending' as const }))]);
      return fresh;
    });
  }

  /** Returns the pending idea with the highest priority, or undefined when none is pending. */
  async next(): Promise<BacklogEntry | undefined> {
    const entries = await this.store.read();
    return entries.filter((e) => e.status === 'pending').sort((a, b) => b.priority - a.priority)[0];
  }

  mark(topic: string, status: BacklogEntry['status']): Promise<void> {
    return this.enqueue(async () => {
      const entries = await this.store.read();
      await this.store.write(entries.map((e) => (e.topic === topic ? { ...e, status } : e)));
    });
  }
}

export class PublishedLog {
  private readonly store: JsonListStore<PublishedEntry>;

  constructor(filePath: string) {
    this.store = new JsonListStore(path.resolve(filePath), PublishedEntrySchema);
  }

  list(): Promise<PublishedEntry[]> {
    return this.store.read();
  }

  async add(entry: PublishedEntry): Promise<void> {
    await this.store.write([...(await this.store.read()), entry]);
  }
}
