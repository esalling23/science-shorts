import { itemId } from '../item-id';
import type { DiscoveryItem } from '../types';
import type { SourceReader } from './types';

const REQUEST_TIMEOUT_MS = 20_000;
const PER_PAGE = 25;
const DAY_MS = 24 * 60 * 60 * 1000;
const WORKS_URL = 'https://api.openalex.org/works';

type Work = {
  id?: unknown;
  doi?: unknown;
  title?: unknown;
  display_name?: unknown;
  publication_date?: unknown;
  abstract_inverted_index?: unknown;
};

function day(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/** Rebuilds the abstract from OpenAlex's index of word to positions. Returns an empty string when there is no index. */
export function abstractFromIndex(index: unknown): string {
  if (!index || typeof index !== 'object') return '';
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index as Record<string, unknown>)) {
    if (!Array.isArray(positions)) continue;
    for (const position of positions) {
      if (Number.isInteger(position) && position >= 0) words[position] = word;
    }
  }
  return words.filter((word) => word !== undefined).join(' ');
}

/**
 * Reads the newest works that match one OpenAlex filter, for example `primary_topic.subfield.id:3103`.
 * The `search` parameter is not used because OpenAlex answers it with HTTP 429 for callers without a key.
 */
export const readOpenalex: SourceReader = async (source, ctx) => {
  if (source.kind !== 'openalex') throw new Error(`openalex reader cannot read a ${source.kind} source`);
  const from = day(ctx.now.getTime() - ctx.maxAgeDays * DAY_MS);
  // Without an end date, newest-first results start with works that have a future issue date.
  const to = day(ctx.now.getTime());
  const filter = `${source.query},from_publication_date:${from},to_publication_date:${to},has_abstract:true`;
  const url =
    `${WORKS_URL}?filter=${encodeURIComponent(filter).replace(/%3A/gi, ':').replace(/%2C/gi, ',')}` +
    `&per-page=${PER_PAGE}&sort=publication_date:desc`;

  const response = await ctx.fetch(url, {
    headers: { Accept: 'application/json', ...ctx.userAgent },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (response.status === 429) throw new Error(`OpenAlex is rate limited (HTTP 429 from ${url})`);
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);

  const body = (await response.json()) as { results?: Work[] };
  if (!Array.isArray(body.results)) throw new Error(`unexpected OpenAlex response from ${url}`);

  const items: DiscoveryItem[] = [];
  for (const work of body.results) {
    const title = [work.title, work.display_name].find((value) => typeof value === 'string' && value.trim());
    const link = [work.doi, work.id].find((value) => typeof value === 'string' && value.trim());
    if (typeof title !== 'string' || typeof link !== 'string') continue;
    const published = typeof work.publication_date === 'string' ? Date.parse(work.publication_date) : Number.NaN;
    items.push({
      id: itemId(link),
      url: link,
      title: title.trim(),
      summary: abstractFromIndex(work.abstract_inverted_index) || title.trim(),
      publishedAt: Number.isNaN(published) ? '' : new Date(published).toISOString(),
      sourceId: source.id,
      kind: 'paper',
    });
  }
  return items;
};
