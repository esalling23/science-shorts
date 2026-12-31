import { itemId } from '../item-id';
import type { DiscoveryItem } from '../types';
import type { SourceReader } from './types';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_RESULTS = 25;
const EUTILS_URL = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const TOOL_NAME = 'science-shorts-research';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// PubMed allows 3 requests per second without a key. Tests set this to 0 so that they stay fast.
let requestGapMs = 400;
let nextRequestAt = 0;

export function setPubmedRequestGapMs(milliseconds: number): void {
  requestGapMs = milliseconds;
  nextRequestAt = 0;
}

async function waitForTurn(): Promise<void> {
  const startAt = Math.max(Date.now(), nextRequestAt);
  nextRequestAt = startAt + requestGapMs;
  const delay = startAt - Date.now();
  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
}

async function getJson(fetchFn: typeof fetch, url: string, headers: Record<string, string>): Promise<unknown> {
  await waitForTurn();
  const response = await fetchFn(url, {
    headers: { Accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
  return response.json();
}

type Summary = { title?: unknown; pubdate?: unknown; epubdate?: unknown; source?: unknown; fulljournalname?: unknown };

/** An ISO date from text such as "2026 Dec 14" or "2027 Jan". A month without a day means day 1. */
function parseDate(text: unknown): number | undefined {
  if (typeof text !== 'string') return undefined;
  const match = /^(\d{4})\s+([A-Za-z]{3})[a-z]*(?:\s+(\d{1,2}))?/.exec(text.trim());
  if (!match) return undefined;
  const month = MONTHS.indexOf(match[2].toLowerCase());
  if (month < 0) return undefined;
  return Date.UTC(Number(match[1]), month, match[3] ? Number(match[3]) : 1);
}

/**
 * Reads the newest articles of one PubMed search term, for example `astronomy`.
 * The electronic date is used before the print date, because the print date of a journal issue can be months ahead.
 */
export const readPubmed: SourceReader = async (source, ctx) => {
  if (source.kind !== 'pubmed') throw new Error(`pubmed reader cannot read a ${source.kind} source`);
  const days = Math.max(1, Math.ceil(ctx.maxAgeDays));
  const searchUrl =
    `${EUTILS_URL}/esearch.fcgi?db=pubmed&term=${encodeURIComponent(source.query)}&retmode=json` +
    `&retmax=${MAX_RESULTS}&sort=pub_date&datetype=pdat&reldate=${days}&tool=${TOOL_NAME}`;
  const search = (await getJson(ctx.fetch, searchUrl, ctx.userAgent)) as {
    esearchresult?: { idlist?: unknown };
  };
  const idlist = search.esearchresult?.idlist;
  if (!Array.isArray(idlist)) throw new Error(`unexpected PubMed search response from ${searchUrl}`);
  const ids = idlist.map(String);
  if (ids.length === 0) return [];

  const summaryUrl = `${EUTILS_URL}/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json&tool=${TOOL_NAME}`;
  const summary = (await getJson(ctx.fetch, summaryUrl, ctx.userAgent)) as { result?: Record<string, Summary> };
  const records = summary.result;
  if (!records) throw new Error(`unexpected PubMed summary response from ${summaryUrl}`);

  const items: DiscoveryItem[] = [];
  for (const id of ids) {
    const record = records[id];
    const title = typeof record?.title === 'string' ? record.title.trim() : '';
    if (!title) continue;
    const url = `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
    const time = parseDate(record.epubdate) ?? parseDate(record.pubdate);
    const journal = record.fulljournalname || record.source;
    items.push({
      id: itemId(url),
      url,
      title,
      summary: typeof journal === 'string' ? journal.trim() : '',
      // A date after now would sort above every real item, so it is moved back to now.
      publishedAt: time === undefined ? '' : new Date(Math.min(time, ctx.now.getTime())).toISOString(),
      sourceId: source.id,
      kind: 'paper',
    });
  }
  return items;
};
