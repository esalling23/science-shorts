import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { collectItems } from '../collect';
import { SeenItems } from '../seen';
import type { DiscoverySource } from '../types';
import { readArxiv, setArxivRequestGapMs } from './arxiv';
import { abstractFromIndex, readOpenalex } from './openalex';
import { readPubmed, setPubmedRequestGapMs } from './pubmed';
import type { ReaderContext } from './types';

const NOW = new Date('2026-12-24T21:00:00Z');
const USER_AGENT = { 'User-Agent': 'test-agent/1.0' };

const arxivXml = await Bun.file(new URL('../__fixtures__/sample.arxiv.xml', import.meta.url)).text();
const pubmedSearch = await Bun.file(new URL('../__fixtures__/sample.pubmed-search.json', import.meta.url)).text();
const pubmedSummary = await Bun.file(new URL('../__fixtures__/sample.pubmed-summary.json', import.meta.url)).text();
const openalexJson = await Bun.file(new URL('../__fixtures__/sample.openalex.json', import.meta.url)).text();

type Call = { url: URL; headers: Record<string, string> };

/** A fake `fetch` that records each call and answers with the first handler whose host and path match. */
function fakeFetch(handlers: { match: string; status?: number; body: string }[]): { fetch: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const fetchFn = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const handler = handlers.find((candidate) => `${url.host}${url.pathname}`.includes(candidate.match));
    if (!handler) return new Response('not found', { status: 404 });
    return new Response(handler.body, { status: handler.status ?? 200 });
  }) as typeof fetch;
  return { fetch: fetchFn, calls };
}

function context(fetchFn: typeof fetch, maxAgeDays = 14): ReaderContext {
  return { fetch: fetchFn, now: NOW, maxAgeDays, userAgent: USER_AGENT };
}

const arxivSource: DiscoverySource = { id: 'arxiv-co', kind: 'arxiv', label: 'arXiv', query: 'cat:astro-ph.CO' };
const pubmedSource: DiscoverySource = { id: 'pubmed-astro', kind: 'pubmed', label: 'PubMed', query: 'astronomy' };
const openalexSource: DiscoverySource = {
  id: 'openalex-astro',
  kind: 'openalex',
  label: 'OpenAlex',
  query: 'primary_topic.subfield.id:3103',
};

beforeEach(() => {
  setArxivRequestGapMs(0);
  setPubmedRequestGapMs(0);
});

describe('readArxiv', () => {
  it('turns the Atom entries into paper items and requests the newest 25 papers', async () => {
    const { fetch: fetchFn, calls } = fakeFetch([{ match: 'export.arxiv.org/api/query', body: arxivXml }]);
    const items = await readArxiv(arxivSource, context(fetchFn));

    expect(calls).toHaveLength(1);
    const params = calls[0].url.searchParams;
    expect(params.get('search_query')).toBe('cat:astro-ph.CO');
    expect(params.get('sortBy')).toBe('submittedDate');
    expect(params.get('sortOrder')).toBe('descending');
    expect(params.get('max_results')).toBe('25');
    expect(calls[0].headers['User-Agent']).toBe('test-agent/1.0');

    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item.kind).toBe('paper');
      expect(item.sourceId).toBe('arxiv-co');
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.summary.length).toBeGreaterThan(0);
      expect(item.id).toMatch(/^[0-9a-f]{16}$/);
      expect(new Date(item.publishedAt).toISOString()).toBe(item.publishedAt);
    }
    expect(items[0].url).toBe('https://arxiv.org/abs/2612.41389');
    expect(items[0].publishedAt).toBe('2026-12-24T18:32:53.000Z');
    expect(items[0].title).toBe('Analytic Full-Shape Primordial Bispectrum from Fermion Loop at Finite Chemical Potential');
  });

  it('throws with the status and url when the service answers with an error', async () => {
    const { fetch: fetchFn } = fakeFetch([{ match: 'export.arxiv.org', status: 503, body: 'down' }]);
    await expect(readArxiv(arxivSource, context(fetchFn))).rejects.toThrow(/^HTTP 503 from https:\/\/export\.arxiv\.org/);
  });

  it('rejects a response that is not an Atom feed', async () => {
    const { fetch: fetchFn } = fakeFetch([{ match: 'export.arxiv.org', body: '<html></html>' }]);
    await expect(readArxiv(arxivSource, context(fetchFn))).rejects.toThrow('not an Atom feed');
  });

  it('waits between two requests', async () => {
    const { fetch: fetchFn } = fakeFetch([{ match: 'export.arxiv.org', body: arxivXml }]);
    setArxivRequestGapMs(60);
    const start = Date.now();
    await readArxiv(arxivSource, context(fetchFn));
    await readArxiv(arxivSource, context(fetchFn));
    expect(Date.now() - start).toBeGreaterThanOrEqual(55);
  });
});

describe('readPubmed', () => {
  const handlers = [
    { match: 'esearch.fcgi', body: pubmedSearch },
    { match: 'esummary.fcgi', body: pubmedSummary },
  ];

  it('makes a search request and a summary request, and maps the summaries to paper items', async () => {
    const { fetch: fetchFn, calls } = fakeFetch(handlers);
    const items = await readPubmed(pubmedSource, context(fetchFn));

    expect(calls.map((call) => call.url.pathname)).toEqual([
      '/entrez/eutils/esearch.fcgi',
      '/entrez/eutils/esummary.fcgi',
    ]);
    const search = calls[0].url.searchParams;
    expect(search.get('term')).toBe('astronomy');
    expect(search.get('db')).toBe('pubmed');
    expect(search.get('retmode')).toBe('json');
    expect(search.get('retmax')).toBe('25');
    expect(search.get('sort')).toBe('pub_date');
    expect(search.get('datetype')).toBe('pdat');
    expect(search.get('reldate')).toBe('14');
    expect(calls[1].url.searchParams.get('id')).toBe('43240042,43019330,43171515');
    for (const call of calls) {
      expect(call.url.searchParams.get('tool')).toBe('science-shorts-research');
      expect(call.url.searchParams.has('email')).toBe(false);
      expect(call.headers['User-Agent']).toBe('test-agent/1.0');
    }

    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item.kind).toBe('paper');
      expect(item.sourceId).toBe('pubmed-astro');
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.summary.length).toBeGreaterThan(0);
      expect(new Date(item.publishedAt).toISOString()).toBe(item.publishedAt);
    }
    expect(items[0].url).toBe('https://pubmed.ncbi.nlm.nih.gov/43240042/');
    expect(items[0].summary).toBe('Optics letters');
  });

  it('uses the electronic date when the print date is in the future, and moves a future date back to now', async () => {
    const { fetch: fetchFn } = fakeFetch(handlers);
    const items = await readPubmed(pubmedSource, context(fetchFn));
    // The print date of the first record is 2027 Jan 1. Its electronic date is 2026 Dec 14.
    expect(items[0].publishedAt).toBe('2026-12-14T00:00:00.000Z');
    // The third record has the print date 2026 Dec 29 and the electronic date 2026 Dec 11.
    expect(items[2].publishedAt).toBe('2026-12-11T00:00:00.000Z');

    const future = JSON.stringify({
      result: { uids: ['1'], '1': { title: 'Future', pubdate: '2027 Jan', fulljournalname: 'Journal' } },
    });
    const clamped = fakeFetch([
      { match: 'esearch.fcgi', body: JSON.stringify({ esearchresult: { idlist: ['1'] } }) },
      { match: 'esummary.fcgi', body: future },
    ]);
    const [item] = await readPubmed(pubmedSource, context(clamped.fetch));
    expect(item.publishedAt).toBe(NOW.toISOString());
  });

  it('returns an empty list without a summary request when the search finds nothing', async () => {
    const { fetch: fetchFn, calls } = fakeFetch([
      { match: 'esearch.fcgi', body: JSON.stringify({ esearchresult: { count: '0', idlist: [] } }) },
    ]);
    expect(await readPubmed(pubmedSource, context(fetchFn))).toEqual([]);
    expect(calls).toHaveLength(1);
  });

  it('throws with the status and url when a request fails', async () => {
    const { fetch: fetchFn } = fakeFetch([{ match: 'esearch.fcgi', status: 500, body: 'error' }]);
    await expect(readPubmed(pubmedSource, context(fetchFn))).rejects.toThrow(/^HTTP 500 from https:\/\/eutils/);
  });
});

describe('readOpenalex', () => {
  it('requests a dated filter without the search parameter and maps the works to paper items', async () => {
    const { fetch: fetchFn, calls } = fakeFetch([{ match: 'api.openalex.org/works', body: openalexJson }]);
    const items = await readOpenalex(openalexSource, context(fetchFn));

    expect(calls).toHaveLength(1);
    const params = calls[0].url.searchParams;
    expect(params.has('search')).toBe(false);
    expect(params.get('filter')).toBe(
      'primary_topic.subfield.id:3103,from_publication_date:2026-12-10,to_publication_date:2026-12-24,has_abstract:true',
    );
    expect(params.get('per-page')).toBe('25');
    expect(params.get('sort')).toBe('publication_date:desc');
    expect(calls[0].headers['User-Agent']).toBe('test-agent/1.0');

    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item.kind).toBe('paper');
      expect(item.sourceId).toBe('openalex-astro');
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.summary.length).toBeGreaterThan(0);
      expect(new Date(item.publishedAt).toISOString()).toBe(item.publishedAt);
    }
    expect(items[0].url).toBe('https://doi.org/10.1051/0004-6361/202659382');
    expect(items[0].publishedAt).toBe('2026-12-24T00:00:00.000Z');
    expect(items[0].summary.startsWith('The Sandage-Loeb (SL) test probes cosmic expansion')).toBe(true);
  });

  it('rebuilds an abstract from an inverted index', () => {
    const index = { stars: [1], Bright: [0], are: [2], 'not': [3], cold: [4, 5] };
    expect(abstractFromIndex(index)).toBe('Bright stars are not cold cold');
    expect(abstractFromIndex(undefined)).toBe('');
    expect(abstractFromIndex(null)).toBe('');
  });

  it('uses the title as summary when there is no abstract, the id when there is no doi, and skips a work without a title', async () => {
    const body = JSON.stringify({
      results: [
        { id: 'https://openalex.org/W1', doi: null, title: 'No abstract', publication_date: '2026-12-20' },
        { id: 'https://openalex.org/W2', doi: 'https://doi.org/10.1/x', title: null, display_name: null },
        { id: 'https://openalex.org/W3', title: 'Bad date', publication_date: 'soon' },
      ],
    });
    const { fetch: fetchFn } = fakeFetch([{ match: 'api.openalex.org', body }]);
    const items = await readOpenalex(openalexSource, context(fetchFn));
    expect(items.map((item) => item.url)).toEqual(['https://openalex.org/W1', 'https://openalex.org/W3']);
    expect(items[0].summary).toBe('No abstract');
    expect(items[1].publishedAt).toBe('');
  });

  it('throws an error that says the service is rate limited on HTTP 429', async () => {
    const { fetch: fetchFn } = fakeFetch([{ match: 'api.openalex.org', status: 429, body: '{"error":"slow down"}' }]);
    await expect(readOpenalex(openalexSource, context(fetchFn))).rejects.toThrow(/rate limited/);
  });

  it('throws with the status and url on another error', async () => {
    const { fetch: fetchFn } = fakeFetch([{ match: 'api.openalex.org', status: 500, body: 'error' }]);
    await expect(readOpenalex(openalexSource, context(fetchFn))).rejects.toThrow(/^HTTP 500 from https:\/\/api\.openalex\.org/);
  });
});

describe('collectItems with the paper readers', () => {
  const directories: string[] = [];
  afterEach(async () => {
    await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
  });

  it('reads an arxiv, a pubmed and an openalex source, and reports a rate limited source without stopping', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'readers-test-'));
    directories.push(directory);
    const seen = new SeenItems(path.join(directory, 'seen.json'));
    const { fetch: fetchFn } = fakeFetch([
      { match: 'export.arxiv.org', body: arxivXml },
      { match: 'esearch.fcgi', body: pubmedSearch },
      { match: 'esummary.fcgi', body: pubmedSummary },
      { match: 'api.openalex.org', body: openalexJson },
    ]);
    const limited = fakeFetch([{ match: 'api.openalex.org', status: 429, body: '{}' }]);
    const sources: DiscoverySource[] = [arxivSource, pubmedSource, openalexSource];

    const result = await collectItems({ sources, maxAgeDays: 14, seen, fetch: fetchFn, now: NOW, userAgent: USER_AGENT });
    expect(result.errors).toEqual([]);
    expect(result.items).toHaveLength(9);
    expect(new Set(result.items.map((item) => item.sourceId))).toEqual(
      new Set(['arxiv-co', 'pubmed-astro', 'openalex-astro']),
    );
    expect(result.items.every((item) => item.kind === 'paper')).toBe(true);

    const partial = await collectItems({
      sources: [openalexSource, arxivSource],
      maxAgeDays: 14,
      seen,
      fetch: ((input: string | URL | Request, init?: RequestInit) =>
        String(input).includes('openalex')
          ? limited.fetch(input, init)
          : fetchFn(input, init)) as typeof fetch,
      now: NOW,
      userAgent: USER_AGENT,
    });
    expect(partial.errors).toHaveLength(1);
    expect(partial.errors[0].sourceId).toBe('openalex-astro');
    expect(partial.errors[0].message).toMatch(/rate limited/);
    expect(partial.items).toHaveLength(3);
  });
});
