import type { DiscoverySource } from './types';

/**
 * What the first-party terms of a source say about commercial use.
 * `not-confirmed` means that no terms page was read that states the answer, and it is treated as not allowed.
 */
export type TermsVerdict = 'allowed' | 'allowed-with-limits' | 'not-allowed' | 'not-confirmed';

/** One source whose terms were read. `context/knowledge/topics/source-licences.md` explains the same entries to the agents. */
export type SourceTerms = {
  id: string;
  /** The reader kind that the entry applies to. */
  kind: DiscoverySource['kind'];
  /** For `rss` sources: the feed host, or a parent domain of it. Other kinds apply to every source of the kind. */
  host?: string;
  verdict: TermsVerdict;
  /** The first-party page that was read. */
  termsUrl: string;
  /** What that page says that supports the verdict. */
  evidence: string;
  /** What a topic built from this source must do, such as credit the source. */
  conditions?: string;
  /** The date on which the page was read, as YYYY-MM-DD. */
  checkedOn: string;
};

/** Every source that discovery may read must have an entry here with the verdict `allowed` or `allowed-with-limits`. */
export const SOURCE_TERMS: readonly SourceTerms[] = [
  {
    id: 'arxiv',
    kind: 'arxiv',
    verdict: 'allowed',
    termsUrl: 'https://info.arxiv.org/help/api/tou.html',
    evidence:
      'You are free to use descriptive metadata about arXiv e-prints under the terms of the Creative Commons Universal (CC0 1.0) Public Domain Declaration.',
    conditions: 'Use the descriptive metadata only. Do not store or serve the PDFs or the source files.',
    checkedOn: '2026-12-25',
  },
  {
    id: 'openalex',
    kind: 'openalex',
    verdict: 'allowed',
    termsUrl: 'https://help.openalex.org/access/pricing/',
    evidence: 'Reusing the data, commercial use included. Data from the website, the API and the quarterly snapshot is the same CC0 data, whichever way you got it.',
    checkedOn: '2026-12-25',
  },
  {
    id: 'pubmed',
    kind: 'pubmed',
    verdict: 'not-confirmed',
    termsUrl: 'https://www.ncbi.nlm.nih.gov/home/about/policies/',
    evidence:
      'NLM does not claim the copyright on the abstracts in PubMed; however, journal publishers or authors may. The page does not state terms for commercial use of the data.',
    checkedOn: '2026-12-24',
  },
  {
    id: 'phys-org',
    kind: 'rss',
    host: 'phys.org',
    verdict: 'allowed',
    termsUrl: 'https://phys.org/feeds/',
    evidence: 'The feeds are free for both personal and commercial use on an as-is basis.',
    conditions: 'Credit Phys.org, and do not remove the credit. Do not alter headlines or links.',
    checkedOn: '2026-12-24',
  },
  {
    id: 'nasa',
    kind: 'rss',
    host: 'nasa.gov',
    verdict: 'allowed',
    termsUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    evidence:
      'NASA material generally is not subject to copyright in the United States. NASA should be acknowledged as the source of the material, and third-party material on NASA pages can be copyrighted.',
    conditions: 'Name NASA as the source. Do not imply that NASA endorses the video. Check the owner of each image.',
    checkedOn: '2026-12-25',
  },
  {
    id: 'eurekalert',
    kind: 'rss',
    host: 'eurekalert.org',
    verdict: 'not-allowed',
    termsUrl: 'https://www.eurekalert.org/terms',
    evidence:
      'The Terms of Service forbid downloading, reproducing or redistributing site content except for personal, non-commercial use, without written permission.',
    checkedOn: '2026-12-24',
  },
  {
    id: 'quanta',
    kind: 'rss',
    host: 'quantamagazine.org',
    verdict: 'not-allowed',
    termsUrl: 'https://www.quantamagazine.org/terms-conditions/',
    evidence: 'The terms allow personal, non-commercial use only, and forbid any systematic or automated data collection activities.',
    checkedOn: '2026-12-24',
  },
];

/** The host of a feed address in lower case, or an empty string when the address is not valid. */
function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

/** The entry that applies to a source, or undefined when no terms were read for it. */
export function termsFor(source: DiscoverySource, register: readonly SourceTerms[] = SOURCE_TERMS): SourceTerms | undefined {
  if (source.kind !== 'rss') return register.find((entry) => entry.kind === source.kind);
  const host = hostOf(source.url);
  return register.find((entry) => entry.kind === 'rss' && entry.host !== undefined && (host === entry.host || host.endsWith(`.${entry.host}`)));
}
