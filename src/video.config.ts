import { defineVideoConfig } from './config/video-config';

/**
 * Project-wide defaults. A single run can override any field through the
 * `config` input of the `produce-short` workflow.
 */
export const videoConfig = defineVideoConfig({
  content: {
    niche: 'science and biology facts',
  },
  format: {
    durationSeconds: 20,
    aspectRatio: '9:16',
  },
  youtube: {
    privacyStatus: 'private',
  },
  discovery: {
    sources: [
      { id: 'phys-org', label: 'Phys.org', kind: 'rss', url: 'https://phys.org/rss-feed/' },
      { id: 'nasa-news', label: 'NASA news', kind: 'rss', url: 'https://www.nasa.gov/feed/' },
      { id: 'arxiv-astro-ph-co', label: 'arXiv astrophysics (cosmology)', kind: 'arxiv', query: 'cat:astro-ph.CO' },
      { id: 'arxiv-q-bio-pe', label: 'arXiv quantitative biology (populations and evolution)', kind: 'arxiv', query: 'cat:q-bio.PE' },
      { id: 'arxiv-physics-pop-ph', label: 'arXiv popular physics', kind: 'arxiv', query: 'cat:physics.pop-ph' },
      { id: 'openalex-astronomy', label: 'OpenAlex astronomy and astrophysics', kind: 'openalex', query: 'primary_topic.subfield.id:3103' },
    ],
  },
});
