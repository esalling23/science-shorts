import { afterEach, describe, expect, it } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { canonicalUrl, collectItems, itemId } from './collect';
import { SeenItems } from './seen';
import type { DiscoverySource } from './types';

const NOW = new Date('2026-12-24T21:00:00Z');
const FIXTURE_URL = new URL('./__fixtures__/sample.rss.xml', import.meta.url);

const directories: string[] = [];

async function seenStore(): Promise<SeenItems> {
  const directory = await mkdtemp(path.join(tmpdir(), 'collect-test-'));
  directories.push(directory);
  return new SeenItems(path.join(directory, 'seen.json'));
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

function rssSource(id: string, url = `https://feed.example/${id}.xml`): DiscoverySource {
  return { id, kind: 'rss', label: id, url };
}

function fakeFetch(bodies: Record<string, string | Error>): typeof fetch {
  return (async (input: string | URL | Request) => {
    const body = bodies[String(input)];
    if (body === undefined) return new Response('not found', { status: 404 });
    if (body instanceof Error) throw body;
    return new Response(body, { status: 200, headers: { 'content-type': 'application/rss+xml' } });
  }) as typeof fetch;
}

function rssWith(items: string): string {
  return `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>${items}</channel></rss>`;
}

function rssItem(fields: { title?: string; link: string; description?: string; pubDate?: string }): string {
  return `<item><title>${fields.title ?? 'A title'}</title><link>${fields.link}</link><description>${
    fields.description ?? 'A summary'
  }</description>${fields.pubDate === undefined ? '' : `<pubDate>${fields.pubDate}</pubDate>`}</item>`;
}

describe('canonicalUrl and itemId', () => {
  it('lowercases the host and removes utm parameters, the fragment and a trailing slash', () => {
    expect(canonicalUrl('https://Example.COM/News/Story/?utm_source=x&id=7&utm_medium=y#top')).toBe(
      'https://example.com/News/Story?id=7',
    );
    expect(canonicalUrl('https://example.com/')).toBe('https://example.com');
  });

  it('gives the same id to urls that differ only in tracking parameters or a trailing slash', () => {
    expect(itemId('https://a.example/x/')).toBe(itemId('https://A.example/x?utm_campaign=z'));
    expect(itemId('https://a.example/x')).toMatch(/^[0-9a-f]{16}$/);
    expect(itemId('https://a.example/x')).not.toBe(itemId('https://a.example/y'));
  });
});

describe('collectItems', () => {
  it('parses the fixture into items with absolute dates', async () => {
    const xml = await readFile(FIXTURE_URL, 'utf8');
    const result = await collectItems({
      sources: [rssSource('phys')],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({ 'https://feed.example/phys.xml': xml }),
      now: NOW,
    });

    expect(result.errors).toEqual([]);
    expect(result.items).toHaveLength(4);
    const first = result.items[0];
    expect(first.title).toBe("JWST spots 'The Bazaar,' a group of early galaxies taking shape as a galaxy cluster core");
    expect(first.url).toBe('https://phys.org/news/2026-12-jwst-bazaar-group-early-galaxies.html');
    expect(first.publishedAt).toBe('2026-12-24T20:20:05.000Z');
    expect(first.sourceId).toBe('phys');
    expect(first.kind).toBe('news');
    expect(first.id).toBe(itemId(first.url));
    expect(first.summary.startsWith('Astronomers have found a compact group of five galaxies')).toBe(true);
    const dates = result.items.map((item) => Date.parse(item.publishedAt));
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it('reads an Atom feed', async () => {
    const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry>
      <title type="html">Atom title</title>
      <link rel="alternate" href="https://atom.example/a"/>
      <summary>Atom summary</summary>
      <updated>2026-12-24T10:00:00Z</updated>
    </entry></feed>`;
    const result = await collectItems({
      sources: [rssSource('atom')],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({ 'https://feed.example/atom.xml': atom }),
      now: NOW,
    });
    expect(result.items.map((item) => [item.title, item.url, item.summary, item.publishedAt])).toEqual([
      ['Atom title', 'https://atom.example/a', 'Atom summary', '2026-12-24T10:00:00.000Z'],
    ]);
  });

  it('drops an item without a date and an item with a date that does not parse', async () => {
    const xml = rssWith(
      [
        rssItem({ link: 'https://a.example/good', pubDate: 'Thu, 24 Dec 2026 15:20:05 EST' }),
        rssItem({ link: 'https://a.example/missing' }),
        rssItem({ link: 'https://a.example/bad', pubDate: 'last Tuesday-ish' }),
      ].join(''),
    );
    const result = await collectItems({
      sources: [rssSource('s')],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({ 'https://feed.example/s.xml': xml }),
      now: NOW,
    });
    expect(result.items.map((item) => item.url)).toEqual(['https://a.example/good']);
    expect(result.errors).toEqual([]);
  });

  it('drops items older than maxAgeDays', async () => {
    const xml = rssWith(
      [
        rssItem({ link: 'https://a.example/new', pubDate: 'Thu, 24 Dec 2026 15:20:05 EST' }),
        rssItem({ link: 'https://a.example/old', pubDate: 'Mon, 14 Dec 2026 10:00:00 GMT' }),
      ].join(''),
    );
    const options = {
      sources: [rssSource('s')],
      seen: await seenStore(),
      fetch: fakeFetch({ 'https://feed.example/s.xml': xml }),
      now: NOW,
    };
    const fourteen = await collectItems({ ...options, maxAgeDays: 14 });
    expect(fourteen.items.map((item) => item.url)).toEqual(['https://a.example/new', 'https://a.example/old']);
    const seven = await collectItems({ ...options, maxAgeDays: 7 });
    expect(seven.items.map((item) => item.url)).toEqual(['https://a.example/new']);
  });

  it('the same article with utm parameters and with a trailing slash is one item', async () => {
    const xml = rssWith(
      [
        rssItem({ link: 'https://a.example/story', pubDate: 'Thu, 24 Dec 2026 15:00:00 GMT' }),
        rssItem({
          link: 'https://a.example/story?utm_source=feed&amp;utm_medium=rss',
          pubDate: 'Thu, 24 Dec 2026 15:00:00 GMT',
        }),
        rssItem({ link: 'https://A.example/story/', pubDate: 'Thu, 24 Dec 2026 15:00:00 GMT' }),
      ].join(''),
    );
    const result = await collectItems({
      sources: [rssSource('s')],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({ 'https://feed.example/s.xml': xml }),
      now: NOW,
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].url).toBe('https://a.example/story');
  });

  it('the same article from two sources is returned once', async () => {
    const item = rssItem({ link: 'https://a.example/shared', pubDate: 'Thu, 24 Dec 2026 15:00:00 GMT' });
    const result = await collectItems({
      sources: [rssSource('one'), rssSource('two')],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({
        'https://feed.example/one.xml': rssWith(item),
        'https://feed.example/two.xml': rssWith(item),
      }),
      now: NOW,
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].sourceId).toBe('one');
  });

  it('a source that throws is reported in errors and the other source still returns items', async () => {
    const result = await collectItems({
      sources: [rssSource('broken'), rssSource('working'), { id: 'a', kind: 'arxiv', label: 'a', query: 'cat:x' }],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({
        'https://feed.example/broken.xml': new Error('network down'),
        'https://feed.example/working.xml': rssWith(
          rssItem({ link: 'https://a.example/ok', pubDate: 'Thu, 24 Dec 2026 15:00:00 GMT' }),
        ),
      }),
      now: NOW,
    });
    expect(result.items.map((item) => item.url)).toEqual(['https://a.example/ok']);
    expect(result.errors.map((error) => error.sourceId)).toEqual(['broken', 'a']);
    expect(result.errors[0].message).toBe('network down');
  });

  it('reports a response that is not ok as an error', async () => {
    const result = await collectItems({
      sources: [rssSource('missing')],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({}),
      now: NOW,
    });
    expect(result.items).toEqual([]);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].sourceId).toBe('missing');
    expect(result.errors[0].message).toContain('404');
  });

  it('items in the seen store are not returned', async () => {
    const seen = await seenStore();
    await seen.record([itemId('https://a.example/known')], NOW);
    const xml = rssWith(
      [
        rssItem({ link: 'https://a.example/known', pubDate: 'Thu, 24 Dec 2026 15:00:00 GMT' }),
        rssItem({ link: 'https://a.example/fresh', pubDate: 'Thu, 24 Dec 2026 14:00:00 GMT' }),
      ].join(''),
    );
    const result = await collectItems({
      sources: [rssSource('s')],
      maxAgeDays: 14,
      seen,
      fetch: fakeFetch({ 'https://feed.example/s.xml': xml }),
      now: NOW,
    });
    expect(result.items.map((item) => item.url)).toEqual(['https://a.example/fresh']);
  });

  it('html in a summary is removed and long summaries are cut to 600 characters', async () => {
    const xml = rssWith(
      [
        rssItem({
          link: 'https://a.example/html',
          pubDate: 'Thu, 24 Dec 2026 15:00:00 GMT',
          description: '&lt;p&gt;Hello &lt;b&gt;bold&lt;/b&gt; &lt;a href="https://x.example"&gt;link&lt;/a&gt;&lt;/p&gt;',
        }),
        rssItem({
          link: 'https://a.example/long',
          pubDate: 'Thu, 24 Dec 2026 14:00:00 GMT',
          description: 'x'.repeat(2000),
        }),
      ].join(''),
    );
    const result = await collectItems({
      sources: [rssSource('s')],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({ 'https://feed.example/s.xml': xml }),
      now: NOW,
    });
    expect(result.items[0].summary).toBe('Hello bold link');
    expect(result.items[1].summary).toHaveLength(600);
  });

  it('returns the newest 200 items, newest first', async () => {
    const items = Array.from({ length: 250 }, (_, index) =>
      rssItem({
        link: `https://a.example/${index}`,
        pubDate: new Date(NOW.getTime() - index * 60_000).toUTCString(),
      }),
    ).join('');
    const result = await collectItems({
      sources: [rssSource('s')],
      maxAgeDays: 14,
      seen: await seenStore(),
      fetch: fakeFetch({ 'https://feed.example/s.xml': rssWith(items) }),
      now: NOW,
    });
    expect(result.items).toHaveLength(200);
    expect(result.items[0].url).toBe('https://a.example/0');
    expect(result.items[199].url).toBe('https://a.example/199');
  });

  it('sends the user agent header that the caller provides, and a default otherwise', async () => {
    const seen: Array<HeadersInit | undefined> = [];
    const recording = (async (_input: string | URL | Request, init?: RequestInit) => {
      seen.push(init?.headers);
      return new Response(rssWith(''), { status: 200 });
    }) as typeof fetch;
    const base = { sources: [rssSource('s')], maxAgeDays: 14, fetch: recording, now: NOW };
    await collectItems({ ...base, seen: await seenStore() });
    await collectItems({ ...base, seen: await seenStore(), userAgent: { 'User-Agent': 'custom/1' } });
    expect(seen[0]).toMatchObject({ 'User-Agent': 'science-shorts-research/0.1' });
    expect(seen[1]).toMatchObject({ 'User-Agent': 'custom/1' });
  });
});
