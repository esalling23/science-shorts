import { XMLParser } from 'fast-xml-parser';
import { itemId } from '../item-id';
import type { DiscoveryItem } from '../types';
import type { SourceReader } from './types';

const REQUEST_TIMEOUT_MS = 20_000;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  // Titles such as "2025" must stay text.
  parseTagValue: false,
  // Feeds write apostrophes and quotes as numeric entities such as &#039;.
  htmlEntities: true,
  isArray: (name) => name === 'item' || name === 'entry' || name === 'link',
});

type XmlNode = Record<string, unknown>;

/** The text of an element, whether the parser returned a string or an object with attributes. */
function textOf(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return textOf(value[0]);
  if (value && typeof value === 'object') return textOf((value as XmlNode)['#text']);
  return '';
}

function linkOf(value: unknown): string {
  const links = Array.isArray(value) ? value : [value];
  const alternate = links.find((link) => {
    if (!link || typeof link !== 'object') return false;
    const rel = (link as XmlNode)['@_rel'];
    return rel === undefined || rel === 'alternate';
  });
  const chosen = alternate ?? links[0];
  if (chosen && typeof chosen === 'object') return String((chosen as XmlNode)['@_href'] ?? textOf(chosen)).trim();
  return textOf(chosen);
}

/** An ISO date and time, or undefined when the text is not a date. */
function isoDate(text: string): string | undefined {
  if (!text) return undefined;
  const time = Date.parse(text);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

function entriesOf(root: XmlNode): { nodes: XmlNode[]; atom: boolean } {
  const rss = root.rss as XmlNode | undefined;
  const channel = rss?.channel as XmlNode | undefined;
  if (channel) return { nodes: (channel.item as XmlNode[] | undefined) ?? [], atom: false };
  const feed = root.feed as XmlNode | undefined;
  if (feed) return { nodes: (feed.entry as XmlNode[] | undefined) ?? [], atom: true };
  throw new Error('response is not an RSS or Atom feed');
}

/** Reads an RSS 2.0 or Atom feed. An item without a link or a title is skipped. A missing or invalid date is left empty for `collectItems` to drop. */
export const readRss: SourceReader = async (source, ctx) => {
  if (source.kind !== 'rss') throw new Error(`rss reader cannot read a ${source.kind} source`);
  const response = await ctx.fetch(source.url, {
    headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml', ...ctx.userAgent },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${source.url}`);

  const { nodes, atom } = entriesOf(parser.parse(await response.text()) as XmlNode);
  const items: DiscoveryItem[] = [];
  for (const node of nodes) {
    const url = linkOf(node.link);
    const title = textOf(node.title);
    if (!url || !title) continue;
    const published = atom
      ? textOf(node.published) || textOf(node.updated)
      : textOf(node.pubDate) || textOf(node['dc:date']);
    const summary = atom
      ? textOf(node.summary) || textOf(node.content)
      : textOf(node.description) || textOf(node['content:encoded']);
    items.push({
      id: itemId(url),
      url,
      title,
      summary,
      publishedAt: isoDate(published) ?? '',
      sourceId: source.id,
      kind: 'news',
    });
  }
  return items;
};
