import type { MediaCandidate } from '../../../mastra/schemas';
import { BaseMediaProvider, HOUR_MS, MediaKind, MediaProviderName, type MediaProviderSettings, type MediaRequest } from '../base';
import type { CoverrResponse } from './types';

const API_URL = 'https://api.coverr.co/videos';

/** Coverr stock videos. Needs COVERR_API_KEY. */
export class CoverrProvider extends BaseMediaProvider {
  readonly name = MediaProviderName.Coverr;
  protected readonly kinds = [MediaKind.Video];
  // Download URLs are valid for at least 24 hours, so saved URLs always have at least 12 hours left.
  protected override readonly cacheRules = { maxTtlMs: 12 * HOUR_MS };

  constructor(settings: MediaProviderSettings, private readonly apiKey: string) {
    super(settings);
  }

  protected async fetchMedia({ term }: MediaRequest): Promise<MediaCandidate[]> {
    const params = new URLSearchParams({ query: term, page_size: '50', urls: 'true' });
    // Premium videos have a watermark, and AI-generated videos can show things that are not real.
    params.append('filter', 'is_premium:false');
    params.append('filter', '-is_ai_generated:true');
    const data = await this.getJson<CoverrResponse>(`${API_URL}?${params}`, { 'x-api-key': this.apiKey });
    return data.hits.flatMap((hit) => {
      if (!hit.urls?.mp4) return [];
      return [
        {
          id: `coverr-${hit.id}`,
          provider: this.name,
          kind: MediaKind.Video,
          url: hit.urls.mp4,
          // Coverr asks for one credit per published video, so every clip has the same credit and link.
          pageUrl: 'https://coverr.co',
          width: hit.max_width,
          height: hit.max_height,
          durationSeconds: Number(hit.duration) || undefined,
          description: [hit.title, hit.description].filter(Boolean).join('. '),
          attribution: 'Videos by Coverr',
          license: 'Coverr License',
          licenseId: 'coverr' as const,
        },
      ];
    });
  }
}
