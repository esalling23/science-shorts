import type { MediaCandidate } from '../../../mastra/schemas';
import { contactHeader } from '../../requests';
import { type CacheRules, MediaKind, type MediaProvider, type MediaProviderName, type MediaProviderSettings, type MediaRequest, type MediaSearchOptions } from './types';

export const USER_AGENT = `science-shorts/0.1 (Mastra media search); contact ${process.env.WIKIMEDIA_CONTACT}`;
export const HOUR_MS = 3_600_000;

const MAX_ATTEMPTS = 4;
const MAX_RETRY_WAIT_MS = 60_000;
const REQUEST_TIMEOUT_MS = 30_000;

/** An error that can disappear when the same request is sent again. */
class TemporaryError extends Error {
  constructor(message: string, readonly retryAfterMs?: number) {
    super(message);
  }
}

/**
 * Searches one media source. This class saves and reuses results, checks licenses and size, and sends
 * requests one at a time with retries. A provider only has to turn one request into candidates.
 */
export abstract class BaseMediaProvider implements MediaProvider {
  abstract readonly name: MediaProviderName;
  protected abstract readonly kinds: readonly MediaKind[];
  protected readonly cacheRules: CacheRules = {};
  protected readonly minRequestIntervalMs: number = 0;

  private readonly running = new Map<string, Promise<MediaCandidate[]>>();
  private requestQueue: Promise<unknown> = Promise.resolve();
  private lastRequestAt = Number.NEGATIVE_INFINITY;
  private pausedUntil = Number.NEGATIVE_INFINITY;

  constructor(protected readonly settings: MediaProviderSettings) {}

  /**
   * Asks the source for media. Return every result, including ones with a license that is not allowed.
   * Throw when the source fails, because an empty list is saved as "this source has nothing".
   */
  protected abstract fetchMedia(request: MediaRequest): Promise<MediaCandidate[]>;

  /** The text to search for. Return undefined when this source cannot help with the shot. */
  protected searchTerm(options: MediaSearchOptions): string | undefined {
    return options.query;
  }

  /** Returns a message when a successful response contains an error that can disappear on a retry. */
  protected temporaryErrorIn(_body: unknown): string | undefined {
    // todo: check _body type, message, and return string
    return undefined;
  }

  async search(options: MediaSearchOptions): Promise<MediaCandidate[]> {
    const term = this.searchTerm(options)?.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!term) return [];
    const kinds = [...this.kinds].sort((a, b) => rank(a, options.preferVideo) - rank(b, options.preferVideo));

    const byKind: MediaCandidate[][] = [];
    const errors: unknown[] = [];
    for (const kind of kinds) {
      try {
        const items = await this.load({ term, kind, orientation: options.orientation });
        const usable = items.filter((item) => this.isUsable(item));
        console.info(`${this.name}: ${kind} search "${term}" returned ${items.length} results, ${usable.length} with an allowed license and size`);
        byKind.push(usable);
      } catch (error) {
        errors.push(error);
      }
    }
    if (byKind.every((items) => items.length === 0) && errors.length > 0) throw errors[0];
    for (const error of errors) console.warn(`${this.name}: part of the search "${term}" failed: ${(error as Error).message}`);
    // Each kind gets an equal share of the limit, so that weak videos do not push out good photos. A share that one kind does not fill goes to the other kinds.
    const share = Math.ceil(options.limit / kinds.length);
    return [...byKind.flatMap((items) => items.slice(0, share)), ...byKind.flatMap((items) => items.slice(share))].slice(0, options.limit);
  }

  private isUsable(item: MediaCandidate): boolean {
    const { allowedLicenses, minShortSide } = this.settings;
    return allowedLicenses.includes(item.licenseId) && Math.min(item.width, item.height) >= minShortSide;
  }

  /** Beats are searched at the same time, so equal requests share one call to the source. */
  private load(request: MediaRequest): Promise<MediaCandidate[]> {
    const key = JSON.stringify([request.term, request.kind, request.orientation]);
    const existing = this.running.get(key);
    if (existing) return existing;
    const started = this.loadFromCacheOrSource(request).finally(() => this.running.delete(key));
    this.running.set(key, started);
    return started;
  }

  private async loadFromCacheOrSource(request: MediaRequest): Promise<MediaCandidate[]> {
    const { cache, cacheTtlMs } = this.settings;
    const { minTtlMs = 0, maxTtlMs = Number.POSITIVE_INFINITY } = this.cacheRules;
    const ttl = Math.min(Math.max(cacheTtlMs, minTtlMs), maxTtlMs);

    const saved = await cache.read(this.name, request);
    if (saved && this.now() - saved.fetchedAt < ttl) return saved.items;

    try {
      const items = await this.fetchMedia(request);
      await cache.write(this.name, request, items, this.now());
      return items;
    } catch (error) {
      // Old results are better than none, unless their download URLs have expired.
      if (!saved || Number.isFinite(maxTtlMs)) throw error;
      console.warn(`${this.name}: could not update "${request.term}", so older saved results are used: ${(error as Error).message}`);
      return saved.items;
    }
  }

  protected async getJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.inTurn(() => this.requestJson<T>(url, headers));
      } catch (error) {
        if (!(error instanceof TemporaryError) || attempt === MAX_ATTEMPTS) throw error;
        const wait = error.retryAfterMs ?? 2000 * 2 ** (attempt - 1);
        // Waiting longer than this would block the workflow, for example on an hourly limit.
        if (wait > MAX_RETRY_WAIT_MS) throw error;
        await this.sleep(wait);
      }
    }
  }

  private async requestJson<T>(url: string, headers: Record<string, string>): Promise<T> {
    const { origin, pathname } = new URL(url);
    // The query string is left out of messages because it can contain an API key.
    const label = `${this.name} request to ${origin}${pathname}`;
    const send = this.settings.fetch ?? fetch;
    let response: Response;
    try {
      response = await send(url, { headers: { ...contactHeader(), ...headers }, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch {
      throw new TemporaryError(`${label} got no response`);
    }
    if (response.status === 429 || response.status >= 500) {
      const seconds = Number(response.headers.get('retry-after') ?? Number.NaN);
      const retryAfterMs = Number.isFinite(seconds) ? seconds * 1000 : undefined;
      // A rate limit applies to the whole source, so the other requests in the queue must wait too.
      if (retryAfterMs !== undefined && retryAfterMs <= MAX_RETRY_WAIT_MS) this.pausedUntil = this.now() + retryAfterMs;
      throw new TemporaryError(`${label} failed with status ${response.status}`, retryAfterMs);
    }
    if (!response.ok) throw new Error(`${label} failed with status ${response.status}`);
    const body = (await response.json()) as T;
    const problem = this.temporaryErrorIn(body);
    if (problem) throw new TemporaryError(`${label} failed: ${problem}`);
    return body;
  }

  /** Runs requests one after another, with at least `minRequestIntervalMs` between their start times, and waits while the source is paused. */
  private inTurn<T>(task: () => Promise<T>): Promise<T> {
    const result = this.requestQueue.then(async () => {
      const wait = Math.max(this.lastRequestAt + this.minRequestIntervalMs, this.pausedUntil) - this.now();
      if (wait > 0) await this.sleep(wait);
      this.lastRequestAt = this.now();
      return task();
    });
    this.requestQueue = result.catch(() => undefined);
    return result;
  }

  private now(): number {
    return (this.settings.now ?? Date.now)();
  }

  private sleep(ms: number): Promise<void> {
    return this.settings.sleep ? this.settings.sleep(ms) : new Promise((resolve) => setTimeout(resolve, ms));
  }
}

function rank(kind: MediaKind, preferVideo: boolean): number {
  return (kind === MediaKind.Video) === preferVideo ? 0 : 1;
}
