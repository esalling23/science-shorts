import type { MediaCandidate } from '../../../mastra/schemas';
import { BaseMediaProvider, MediaKind, MediaProviderName, type MediaRequest, pickMediaFile, stripHtml } from '../base';
import type { NasaItem, NasaMetadata, NasaSearchResponse } from './types';

const API_URL = 'https://images-api.nasa.gov/search';
// Each video needs two more requests, so only the best matches are read.
const MAX_VIDEOS = 8;
const THIRD_PARTY = /©|\(c\)|copyright|courtesy|all rights reserved|getty|shutterstock|istock/i;

/** NASA Image and Video Library. Most NASA media has no copyright in the United States. */
export class NasaProvider extends BaseMediaProvider {
  readonly name = MediaProviderName.Nasa;
  protected readonly kinds = Object.values(MediaKind);

  protected async fetchMedia({ term, kind }: MediaRequest): Promise<MediaCandidate[]> {
    const params = new URLSearchParams({ q: term, media_type: kind, page_size: '50' });
    const { collection } = await this.getJson<NasaSearchResponse>(`${API_URL}?${params}`);
    if (kind === MediaKind.Image) return collection.items.flatMap(toImage);
    const videos = await Promise.all(collection.items.slice(0, MAX_VIDEOS).map((item) => this.toVideo(item)));
    return videos.flat();
  }

  private async toVideo(item: NasaItem): Promise<MediaCandidate[]> {
    const listUrl = toHttps(item.href);
    const files = await this.getJson<string[]>(listUrl);
    // "~large" is a compressed 1080p copy. The original can be larger than one gigabyte.
    const file = files.find((url) => url.endsWith('~large.mp4')) ?? files.find((url) => url.endsWith('~medium.mp4'));
    const details = await this.getJson<NasaMetadata>(listUrl.replace(/collection\.json$/, 'metadata.json'));
    const [width, height] = (details['Composite:ImageSize'] ?? '').split(/[x ]/).map(Number);
    if (!file || !width || !height) return [];
    const scale = Math.min(1, (file.endsWith('~large.mp4') ? 1080 : 720) / Math.min(width, height));
    return [
      {
        ...describe(item),
        kind: MediaKind.Video,
        url: toHttps(file),
        width: Math.round(width * scale),
        height: Math.round(height * scale),
        durationSeconds: parseDuration(details['QuickTime:Duration']),
      },
    ];
  }
}

function toImage(item: NasaItem): MediaCandidate[] {
  const files = (item.links ?? []).flatMap(({ href, width, height }) =>
    width && height && /\.(jpe?g|png)$/i.test(href) ? [{ url: toHttps(href), width, height }] : [],
  );
  const file = pickMediaFile(files);
  return file ? [{ ...describe(item), kind: MediaKind.Image, ...file }] : [];
}

function describe(item: NasaItem) {
  const { nasa_id, title, description, center, photographer, secondary_creator } = item.data[0]!;
  const hasOtherOwner = THIRD_PARTY.test([title, description, photographer, secondary_creator].join(' '));
  const author = photographer ?? secondary_creator;
  return {
    id: `nasa-${nasa_id.replace(/[^\w-]+/g, '_')}`,
    provider: MediaProviderName.Nasa,
    pageUrl: `https://images.nasa.gov/details/${encodeURIComponent(nasa_id)}`,
    description: `${title}. ${stripHtml(description)}`.slice(0, 300),
    attribution: `"${title}", credit: NASA${center ? `/${center}` : ''}${author ? `/${author}` : ''}`,
    license: hasOtherOwner ? 'May belong to someone other than NASA' : 'NASA media, generally not copyrighted in the United States',
    licenseId: hasOtherOwner ? ('unknown' as const) : ('nasa' as const),
  };
}

/** NASA returns http URLs that can contain spaces. */
function toHttps(url: string): string {
  return new URL(url.replace(/^http:/, 'https:')).href;
}

function parseDuration(text: string | undefined): number | undefined {
  if (!text) return undefined;
  const seconds = text.replace(/ s$/, '').split(':').reduce((total, part) => total * 60 + Number(part), 0);
  return Number.isFinite(seconds) ? seconds : undefined;
}
