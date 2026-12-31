import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Registry, runChecks } from '@eeeron/core';
import { videoConfig } from '../../video.config';
import DiscoveryModule from './module';
import { assertSourcesAllowed, sourcesHaveCommercialTerms, termsRegisterIsComplete } from './source-checks';
import { SOURCE_TERMS, type SourceTerms, termsFor } from './source-terms';
import type { DiscoverySource } from './types';

const rss = (id: string, url: string): DiscoverySource => ({ id, kind: 'rss', label: id, url });
const codes = (sources: DiscoverySource[]) => runChecks([sourcesHaveCommercialTerms()], sources).issues.map((issue) => issue.code);

describe('discovery source terms', () => {
  test('every source in the project config has confirmed commercial terms', () => {
    const report = runChecks([sourcesHaveCommercialTerms()], videoConfig.discovery.sources);
    expect(report.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
  });

  test('the register has a terms page, supporting text and a date for each entry', () => {
    expect(runChecks([termsRegisterIsComplete], SOURCE_TERMS).issues).toEqual([]);
  });

  test('the register reports an entry with a missing page, text or date', () => {
    const broken: SourceTerms = { id: 'broken', kind: 'arxiv', verdict: 'allowed', termsUrl: 'http://x.test', evidence: ' ', checkedOn: 'yesterday' };
    expect(runChecks([termsRegisterIsComplete], [broken]).issues.map((issue) => issue.code)).toEqual(['TERMS_URL_INVALID', 'TERMS_EVIDENCE_MISSING', 'TERMS_DATE_INVALID']);
  });

  test('every terms page of the register is cited on the source licences page', () => {
    const page = readFileSync(new URL('../../../context/knowledge/topics/source-licences.md', import.meta.url), 'utf8');
    const missing = SOURCE_TERMS.map((entry) => entry.termsUrl).filter((url) => !page.includes(url));
    expect(missing).toEqual([]);
  });

  test('a source of an allowed kind passes', () => {
    expect(codes([{ id: 'a', kind: 'arxiv', label: 'a', query: 'cat:astro-ph.CO' }, { id: 'o', kind: 'openalex', label: 'o', query: 'x' }])).toEqual([]);
  });

  test('PubMed is refused because its commercial terms are not confirmed', () => {
    expect(codes([{ id: 'p', kind: 'pubmed', label: 'p', query: 'astronomy' }])).toEqual(['SOURCE_TERMS_NOT_CONFIRMED']);
  });

  test('a feed from a host with no entry is refused', () => {
    expect(codes([rss('x', 'https://example.org/feed')])).toEqual(['SOURCE_HAS_NO_TERMS_ENTRY']);
  });

  test('a feed from a host that the terms forbid is refused', () => {
    expect(codes([rss('e', 'https://www.eurekalert.org/rss.xml')])).toEqual(['SOURCE_NOT_ALLOWED']);
  });

  test('a subdomain matches its parent domain, and a host that only ends with the same letters does not', () => {
    expect(termsFor(rss('n', 'https://www.nasa.gov/feed/'))?.id).toBe('nasa');
    expect(termsFor(rss('n', 'https://science.nasa.gov/feed/'))?.id).toBe('nasa');
    expect(termsFor(rss('n', 'https://notnasa.gov/feed/'))).toBeUndefined();
    expect(termsFor(rss('n', 'not a url'))).toBeUndefined();
  });

  test('a source with limits is a warning, not an error', () => {
    const register: SourceTerms[] = [{ id: 'limited', kind: 'rss', host: 'limited.test', verdict: 'allowed-with-limits', termsUrl: 'https://limited.test/terms', evidence: 'Headlines only.', checkedOn: '2026-12-25' }];
    const report = runChecks([sourcesHaveCommercialTerms(register)], [rss('l', 'https://limited.test/feed')]);
    expect(report.ok).toBe(true);
    expect(report.issues.map((issue) => issue.code)).toEqual(['SOURCE_HAS_CONDITIONS']);
    expect(() => assertSourcesAllowed([rss('l', 'https://limited.test/feed')], register)).not.toThrow();
  });

  test('the collect action refuses a source that is not allowed, and reads nothing', async () => {
    let fetched = false;
    const original = globalThis.fetch;
    globalThis.fetch = (async () => {
      fetched = true;
      return new Response('', { status: 200 });
    }) as unknown as typeof fetch;
    try {
      const outcome = await new Registry([DiscoveryModule]).runAction('discovery', 'collect', {
        sources: [{ id: 'p', kind: 'pubmed', label: 'p', query: 'astronomy' }],
        maxAgeDays: 7,
        seenPath: '/tmp/never-written-seen.json',
      });
      expect(outcome.ok).toBe(false);
      if (!outcome.ok) expect(outcome.error.code).toBe('SOURCE_TERMS_FAILED');
      expect(fetched).toBe(false);
    } finally {
      globalThis.fetch = original;
    }
  });
});
