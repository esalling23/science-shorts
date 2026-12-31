import { XMLParser } from 'fast-xml-parser';
import { itemId } from '../item-id';
import type { DiscoveryItem } from '../types';
import type { SourceReader } from './types';

const REQUEST_TIMEOUT_MS = 20_000;
const MAX_RESULTS = 25;
const ARXIV_URL = 'https://export.arxiv.org/api/query';

// arXiv allows one request every three seconds. Tests set this to 0 so that they stay fast.
let requestGapMs = 3000;
let nextRequestAt = 0;

export function setArxivRequestGapMs(milliseconds: number): void {
  requestGapMs = milliseconds;
  nextRequestAt = 0;
}

/** Waits until at least `requestGapMs` has passed since the previous arXiv request started. */
async function waitForTurn(): Promise<void> {
  const startAt = Math.max(Date.now(), nextRequestAt);
  nextRequestAt = startAt + requestGapMs;
  const delay = startAt - Date.now();
  if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  // Titles such as "2025" must stay text.
  parseTagValue: false,
  htmlEntities: true,
  isArray: (name) => name === 'entry' || name === 'link',
});

type XmlNode = Record<string, unknown>;

function textOf(value: unknown): string {
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim();
  if (Array.isArray(value)) return textOf(value[0]);
  if (value && typeof value === 'object') return textOf((value as XmlNode)['#text']);
  return '';
}

/** The abstract page without the version suffix, so that a new version of a paper keeps the same id. */
function pageUrl(node: XmlNode): string {
  const links = Array.isArray(node.link) ? (node.link as XmlNode[]) : [];
  const alternate = links.find((link) => link['@_rel'] === 'alternate');
  const href = typeof alternate?.['@_href'] === 'string' ? alternate['@_href'] : textOf(node.id);
  return href.replace(/v\d+$/, '').replace(/^http:\/\//, 'https://');
}

/** Reads the newest papers of one arXiv search, for example `cat:astro-ph.CO`. */
export const readArxiv: SourceReader = async (source, ctx) => {
  if (source.kind !== 'arxiv') throw new Error(`arxiv reader cannot read a ${source.kind} source`);
  const searchQuery = encodeURIComponent(source.query).replace(/%3A/gi, ':');
  const url = `${ARXIV_URL}?search_query=${searchQuery}&sortBy=submittedDate&sortOrder=descending&max_results=${MAX_RESULTS}`;

  await waitForTurn();
  const response = await ctx.fetch(url, {
    headers: { Accept: 'application/atom+xml, application/xml', ...ctx.userAgent },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);

  const feed = (parser.parse(await response.text()) as XmlNode).feed as XmlNode | undefined;
  if (!feed) throw new Error('response is not an Atom feed');

  const items: DiscoveryItem[] = [];
  for (const node of (feed.entry as XmlNode[] | undefined) ?? []) {
    const itemUrl = pageUrl(node);
    const title = textOf(node.title);
    if (!itemUrl || !title) continue;
    const published = Date.parse(textOf(node.published));
    items.push({
      id: itemId(itemUrl),
      url: itemUrl,
      title,
      summary: textOf(node.summary),
      publishedAt: Number.isNaN(published) ? '' : new Date(published).toISOString(),
      sourceId: source.id,
      kind: 'paper',
    });
  }
  return items;
};
