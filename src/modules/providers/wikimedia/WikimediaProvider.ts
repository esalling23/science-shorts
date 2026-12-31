import type { MediaCandidate } from '../../../mastra/schemas';
import { contactHeader } from '../../requests';
import { BaseMediaProvider, creditLine, MediaKind, MediaProviderName, type MediaRequest, parseLicense, pickMediaFile, stripHtml } from '../base';
import type { WikimediaFile, WikimediaPage, WikimediaResponse } from './types';

const API_URL = 'https://commons.wikimedia.org/w/api.php';
const RESULTS_PER_SEARCH = '50';

/** Wikimedia Commons photos and videos. Each file has its own license. */
export class WikimediaProvider extends BaseMediaProvider {
  readonly name = MediaProviderName.Wikimedia;
  protected readonly kinds = Object.values(MediaKind);
  protected override readonly minRequestIntervalMs = 500;

  protected async fetchMedia({ term, kind }: MediaRequest): Promise<MediaCandidate[]> {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      generator: 'search',
      gsrsearch: `${term} filetype:${kind === MediaKind.Video ? MediaKind.Video : 'bitmap'}`,
      gsrnamespace: '6',
      gsrlimit: RESULTS_PER_SEARCH,
      ...(kind === MediaKind.Video
        ? { prop: 'videoinfo', viprop: 'url|size|mime|derivatives|extmetadata' }
        : { prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1920' }),
    });
    const data = await this.getJson<WikimediaResponse>(`${API_URL}?${params}`, contactHeader());
    if (data.error) throw new Error(`wikimedia search failed: ${data.error.info}`);
    const pages = [...(data.query?.pages ?? [])].sort((a, b) => a.index - b.index);
    return pages.flatMap((page) => {
      const candidate = kind === MediaKind.Video ? toVideo(page) : toImage(page);
      return candidate ? [candidate] : [];
    });
  }

  /** Wikimedia reports an overloaded search with status 200 and an error in the body. */
  protected override temporaryErrorIn(body: unknown): string | undefined {
    const error = (body as WikimediaResponse).error;
    return error && /too-busy|ratelimited|maxlag|readonly/.test(error.code) ? error.info : undefined;
  }
}

function toImage(page: WikimediaPage): MediaCandidate | undefined {
  const file = page.imageinfo?.[0];
  if (!file || !/^image\/(jpeg|png|webp)$/.test(file.mime)) return undefined;
  return {
    ...describe(page, file),
    kind: MediaKind.Image,
    url: file.thumburl ?? file.url,
    // For a small original, Wikimedia returns the original file but reports the requested size.
    width: Math.min(file.width, file.thumbwidth ?? file.width),
    height: Math.min(file.height, file.thumbheight ?? file.height),
  };
}

function toVideo(page: WikimediaPage): MediaCandidate | undefined {
  const file = page.videoinfo?.[0];
  if (!file?.mime.match(/^(video\/|application\/ogg)/) || !file.width || !file.height) return undefined;
  const converted = (file.derivatives ?? []).flatMap(({ src, width, height }) => (width && height ? [{ url: src, width, height }] : []));
  const chosen = pickMediaFile([...converted, { url: file.url, width: file.width, height: file.height }])!;
  return { ...describe(page, file), kind: MediaKind.Video, ...chosen, durationSeconds: file.duration };
}

function describe(page: WikimediaPage, file: WikimediaFile) {
  const meta = file.extmetadata ?? {};
  const title = page.title.replace(/^File:/, '').replace(/\.\w+$/, '');
  const license = stripHtml(meta.LicenseShortName?.value) || 'Unknown license';
  return {
    id: `wikimedia-${page.pageid}`,
    provider: MediaProviderName.Wikimedia,
    pageUrl: file.descriptionurl,
    description: stripHtml(meta.ImageDescription?.value).slice(0, 300) || title,
    attribution: creditLine({
      title,
      author: stripHtml(meta.Artist?.value) || 'Unknown author',
      license,
      licenseUrl: meta.LicenseUrl?.value,
      source: 'Wikimedia Commons',
    }),
    license,
    // "Restrictions" lists limits outside copyright, such as trademarks or the rights of a person in the picture.
    licenseId: meta.Restrictions?.value ? ('unknown' as const) : parseLicense(license),
  };
}
