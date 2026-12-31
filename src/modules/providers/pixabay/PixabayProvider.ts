import type { MediaCandidate } from '../../../mastra/schemas';
import { BaseMediaProvider, HOUR_MS, MediaKind, MediaProviderName, type MediaProviderSettings, type MediaRequest, Orientation, pickMediaFile } from '../base';
import type { PixabayImage, PixabayResponse, PixabayVideo } from './types';

const API_URL = 'https://pixabay.com/api/';
const MAX_QUERY_LENGTH = 100;
const ORIENTATIONS: Record<Orientation, string> = { 
  [Orientation.Portrait]: 'vertical', 
  [Orientation.Landscape]: 'horizontal', 
  [Orientation.Square]: 'all' 
};

/** Pixabay stock videos and photos. Needs PIXABAY_API_KEY. */
export class PixabayProvider extends BaseMediaProvider {
  readonly name = MediaProviderName.Pixabay;
  protected readonly kinds = Object.values(MediaKind);
  // Pixabay requires results to be saved for 24 hours, and its image URLs expire after 24 hours.
  protected override readonly cacheRules = { minTtlMs: 24 * HOUR_MS, maxTtlMs: 24 * HOUR_MS };
  // The limit is 100 requests per 60 seconds.
  protected override readonly minRequestIntervalMs = 700;

  constructor(settings: MediaProviderSettings, private readonly apiKey: string) {
    super(settings);
  }

  protected async fetchMedia({ term, kind, orientation }: MediaRequest): Promise<MediaCandidate[]> {
    const params = new URLSearchParams({ key: this.apiKey, q: term.slice(0, MAX_QUERY_LENGTH), safesearch: 'true', per_page: '50' });
    if (kind === MediaKind.Video) {
      params.set('video_type', 'film');
      const data = await this.getJson<PixabayResponse<PixabayVideo>>(`${API_URL}videos/?${params}`);
      return data.hits.flatMap(toVideo);
    }
    params.set('image_type', 'photo');
    params.set('orientation', ORIENTATIONS[orientation]);
    const data = await this.getJson<PixabayResponse<PixabayImage>>(`${API_URL}?${params}`);
    return data.hits.map(toImage);
  }
}

function toVideo(hit: PixabayVideo): MediaCandidate[] {
  const file = pickMediaFile(Object.values(hit.videos).filter((rendition) => rendition.url));
  if (!file) return [];
  return [{ ...describe(hit, MediaKind.Video), kind: MediaKind.Video, url: file.url, width: file.width, height: file.height, durationSeconds: hit.duration }];
}

function toImage(hit: PixabayImage): MediaCandidate {
  const maxEdge = hit.fullHDURL ? 1920 : 1280;
  const scale = Math.min(1, maxEdge / Math.max(hit.imageWidth, hit.imageHeight));
  return {
    ...describe(hit, 'photo'),
    kind: MediaKind.Image,
    url: hit.fullHDURL ?? hit.largeImageURL,
    width: Math.round(hit.imageWidth * scale),
    height: Math.round(hit.imageHeight * scale),
  };
}

function describe(hit: PixabayImage | PixabayVideo, type: MediaKind.Video | 'photo') {
  return {
    id: `pixabay-${type}-${hit.id}`,
    provider: MediaProviderName.Pixabay,
    pageUrl: hit.pageURL,
    description: hit.tags,
    attribution: `${type === MediaKind.Video ? MediaKind.Video : 'Photo'} by ${hit.user} via Pixabay`,
    license: 'Pixabay Content License',
    licenseId: 'pixabay' as const,
  };
}
