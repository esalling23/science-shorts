import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import type { MediaCandidate } from '../../mastra/schemas';
import { BaseMediaProvider, type CacheRules, DEFAULT_ALLOWED_LICENSES, HOUR_MS, MediaKind, type MediaProviderSettings, type MediaRequest, parseLicense, pickMediaFile, SearchCache, stripHtml } from './base';
import { CoverrProvider } from './coverr';
import { buildDataset, INaturalistProvider, LocalDataset } from './inaturalist';
import { NasaProvider } from './nasa';
import { PixabayProvider } from './pixabay';
import { WikimediaProvider } from './wikimedia';

const temporaryDir = () => mkdtemp(path.join(tmpdir(), 'media-'));
const search = { query: 'octopus', limit: 4, orientation: 'portrait', preferVideo: true } as const;

type Reply = { status?: number; headers?: Record<string, string>; body: unknown };

/** Settings with a clock that only moves when the provider waits, and a fake network. */
async function setup(reply: (url: URL, init?: RequestInit) => Reply) {
  const calls: URL[] = [];
  const waits: number[] = [];
  const clock = { now: 1_000_000_000_000 };
  const settings: MediaProviderSettings = {
    cache: new SearchCache(await temporaryDir()),
    cacheTtlMs: 168 * HOUR_MS,
    allowedLicenses: DEFAULT_ALLOWED_LICENSES,
    minShortSide: 720,
    fetch: async (url, init) => {
      calls.push(new URL(url));
      const { status = 200, headers, body } = reply(new URL(url), init);
      return new Response(JSON.stringify(body), { status, headers });
    },
    now: () => clock.now,
    sleep: async (ms) => {
      waits.push(ms);
      clock.now += ms;
    },
  };
  return { settings, calls, waits, clock };
}

function candidate(id: string, overrides: Partial<MediaCandidate> = {}): MediaCandidate {
  return {
    id, provider: 'wikimedia', kind: MediaKind.Image, url: `https://example.org/${id}.jpg`, pageUrl: 'https://example.org', width: 2000, height: 1500,
    description: id, attribution: id, license: 'CC0', licenseId: 'cc0', ...overrides,
  };
}

class TestProvider extends BaseMediaProvider {
  readonly name = 'wikimedia';
  protected readonly kinds: readonly MediaKind[] = [MediaKind.Image];
  constructor(settings: MediaProviderSettings, private readonly items: MediaCandidate[], protected override readonly cacheRules: CacheRules = {}) {
    super(settings);
  }
  protected async fetchMedia({ term }: MediaRequest) {
    await this.getJson(`https://example.org/search?key=secret&q=${term}`);
    return this.items;
  }
}

describe('licenses', () => {
  test.each([
    ['CC BY 4.0', 'cc-by'], ['CC-BY', 'cc-by'], ['cc-by', 'cc-by'], ['CC BY 3.0 igo', 'cc-by'], ['CC0', 'cc0'], ['CC0 1.0', 'cc0'], ['Public domain', 'public-domain'],
    ['CC BY-SA 3.0', 'cc-by-sa'], ['CC-BY-NC', 'cc-by-nc'], ['cc-by-nc-nd', 'cc-by-nc-nd'], ['CC BY-ND 2.0', 'cc-by-nd'],
    ['GFDL', 'unknown'], ['Free for CC BY users', 'unknown'], ['', 'unknown'], [undefined, 'unknown'],
  ] as const)('%p is %s', (text, id) => expect(parseLicense(text)).toBe(id));
});

test('the smallest file that is large enough is chosen', () => {
  const size = (height: number) => ({ width: height * 2, height });
  expect(pickMediaFile([size(2160), size(480), size(1080)])?.height).toBe(1080);
  expect(pickMediaFile([size(480), size(720)])?.height).toBe(720);
  expect(pickMediaFile([])).toBeUndefined();
});

test('HTML becomes plain text', () => {
  expect(stripHtml('<a href="x">Science &amp; Analysis</a>\n&#39;Lab&#39;')).toBe("Science & Analysis 'Lab'");
});

describe('base provider', () => {
  test('removes media with a wrong license or a small size before it applies the limit', async () => {
    const { settings } = await setup(() => ({ body: {} }));
    const items = [candidate('nc', { licenseId: 'cc-by-nc' }), candidate('unknown', { licenseId: 'unknown' }), candidate('small', { height: 700 }), candidate('a'), candidate('b')];
    const found = await new TestProvider(settings, items).search({ ...search, limit: 1 });
    expect(found.map((item) => item.id)).toEqual(['a']);
  });

  test('splits the limit between videos and photos, and gives an unused share to the other kind', async () => {
    class TwoKinds extends BaseMediaProvider {
      readonly name = 'wikimedia';
      protected readonly kinds: readonly MediaKind[] = [MediaKind.Image, MediaKind.Video];
      constructor(settings: MediaProviderSettings, private readonly videos: number, private readonly photos: number) {
        super(settings);
      }
      protected async fetchMedia({ kind }: MediaRequest) {
        const count = kind === MediaKind.Video ? this.videos : this.photos;
        return Array.from({ length: count }, (_, i) => candidate(`${kind}-${i}`, { kind }));
      }
    }
    const ids = async (videos: number, photos: number) => {
      const { settings } = await setup(() => ({ body: {} }));
      return (await new TwoKinds(settings, videos, photos).search(search)).map((item) => item.id);
    };
    expect(await ids(10, 10)).toEqual(['video-0', 'video-1', 'image-0', 'image-1']);
    expect(await ids(1, 10)).toEqual(['video-0', 'image-0', 'image-1', 'image-2']);
    expect(await ids(10, 0)).toEqual(['video-0', 'video-1', 'video-2', 'video-3']);
  });

  test('uses saved results until they are too old, then asks the source again', async () => {
    const { settings, calls, clock } = await setup(() => ({ body: {} }));
    await new TestProvider(settings, [candidate('old')]).search(search);
    const later = new TestProvider(settings, [candidate('new')]);
    clock.now += 167 * HOUR_MS;
    expect((await later.search({ ...search, query: '  OCTOPUS ' }))[0]?.id).toBe('old');
    expect(calls).toHaveLength(1);
    clock.now += 2 * HOUR_MS;
    expect((await later.search(search))[0]?.id).toBe('new');
    expect(calls).toHaveLength(2);
  });

  test('a change of the allowed licenses applies to saved results', async () => {
    const { settings } = await setup(() => ({ body: {} }));
    const items = [candidate('sa', { licenseId: 'cc-by-sa' })];
    expect(await new TestProvider(settings, items).search(search)).toHaveLength(0);
    expect(await new TestProvider({ ...settings, allowedLicenses: ['cc-by-sa'] }, []).search(search)).toHaveLength(1);
  });

  test('the cache rules of a source limit the configured time', async () => {
    const { settings, calls, clock } = await setup(() => ({ body: {} }));
    const rules = { minTtlMs: 24 * HOUR_MS, maxTtlMs: 24 * HOUR_MS };
    const short = new TestProvider({ ...settings, cacheTtlMs: HOUR_MS }, [candidate('a')], rules);
    await short.search(search);
    clock.now += 23 * HOUR_MS;
    await short.search(search);
    expect(calls).toHaveLength(1);
    clock.now += 2 * HOUR_MS;
    await new TestProvider(settings, [candidate('a')], rules).search(search);
    expect(calls).toHaveLength(2);
  });

  test('old results are used when the source is down, but not when their URLs have expired', async () => {
    let status = 200;
    const { settings, clock } = await setup(() => ({ status, body: {} }));
    await new TestProvider(settings, [candidate('a')]).search(search);
    status = 500;
    clock.now += 200 * HOUR_MS;
    expect(await new TestProvider(settings, []).search(search)).toHaveLength(1);
    await expect(new TestProvider(settings, [], { maxTtlMs: 24 * HOUR_MS }).search(search)).rejects.toThrow('status 500');
  });

  test('retries temporary errors, waits as long as the source asks, and never shows the API key', async () => {
    const replies: Reply[] = [{ status: 429, headers: { 'retry-after': '7' }, body: {} }, { status: 503, body: {} }, { body: {} }];
    const first = await setup(() => replies.shift()!);
    expect(await new TestProvider(first.settings, [candidate('a')]).search(search)).toHaveLength(1);
    expect(first.waits).toEqual([7000, 4000]);

    const second = await setup(() => ({ status: 400, body: {} }));
    const error = await new TestProvider(second.settings, []).search(search).catch((e: Error) => e);
    expect((error as Error).message).toBe('wikimedia request to https://example.org/search failed with status 400');
    expect(second.calls).toHaveLength(1);
  });

  test('a rate limit also delays the other requests in the queue', async () => {
    const sentAt: number[] = [];
    const { settings, clock } = await setup(() => {
      sentAt.push(clock.now);
      return sentAt.length === 1 ? { status: 429, headers: { 'retry-after': '45' }, body: {} } : { body: {} };
    });
    // Only the queue moves this clock, so a request that does not wait is visible.
    const start = clock.now;
    const provider = new TestProvider({ ...settings, sleep: async (ms) => { const end = clock.now + ms; await new Promise((resolve) => setTimeout(resolve, 5)); clock.now = Math.max(clock.now, end); } }, [candidate('a')]);
    const found = await Promise.all([provider.search(search), provider.search({ ...search, query: 'squid' })]);
    expect(found.map((items) => items.length)).toEqual([1, 1]);
    expect(sentAt).toHaveLength(3);
    expect(Math.min(...sentAt.slice(1)) - start).toBeGreaterThanOrEqual(45_000);
  });

  test('equal searches at the same time send one request', async () => {
    const { settings, calls } = await setup(() => ({ body: {} }));
    const provider = new TestProvider(settings, [candidate('a')]);
    await Promise.all([provider.search(search), provider.search(search)]);
    expect(calls).toHaveLength(1);
  });
});

describe('wikimedia', () => {
  const meta = (license: string, extra = {}) => ({ LicenseShortName: { value: license }, LicenseUrl: { value: 'https://license' }, Artist: { value: '<a href="x">Ana</a>' }, ...extra });
  const video = (pageid: number, index: number, license: string, extra = {}) => ({
    pageid, index, title: `File:Clip ${pageid}.webm`,
    videoinfo: [{
      url: 'https://upload/original.webm', descriptionurl: `https://commons/${pageid}`, width: 3840, height: 2160, mime: 'video/webm', duration: 12,
      derivatives: [{ src: 'https://upload/480.webm', type: 'video/webm', width: 854, height: 480 }, { src: 'https://upload/1080.webm', type: 'video/webm', width: 1920, height: 1080 }],
      extmetadata: meta(license, extra),
    }],
  });

  test('keeps the search order, picks the 1080p copy and checks each license', async () => {
    const pages = [video(1, 3, 'CC BY 4.0'), video(2, 1, 'CC0'), video(3, 2, 'CC BY-SA 4.0'), video(4, 4, 'CC0', { Restrictions: { value: 'trademarked' } })];
    const { settings } = await setup((url) => ({ body: url.searchParams.get('prop') === 'videoinfo' ? { query: { pages } } : {} }));
    const found = await new WikimediaProvider(settings).search(search);
    expect(found.map((item) => item.id)).toEqual(['wikimedia-2', 'wikimedia-1']);
    expect(found[1]).toMatchObject({ url: 'https://upload/1080.webm', width: 1920, height: 1080, durationSeconds: 12, attribution: '"Clip 1" by Ana, CC BY 4.0 (https://license), via Wikimedia Commons' });
  });

  test('sends the configured contact in the User-Agent', async () => {
    const previous = process.env.WIKIMEDIA_CONTACT;
    const agents: (string | null)[] = [];
    const { settings } = await setup((_, init) => {
      agents.push(new Headers(init?.headers).get('user-agent'));
      return { body: {} };
    });
    try {
      process.env.WIKIMEDIA_CONTACT = 'https://example.org/contact';
      await new WikimediaProvider(settings).search(search);
    } finally {
      if (previous === undefined) delete process.env.WIKIMEDIA_CONTACT;
      else process.env.WIKIMEDIA_CONTACT = previous;
    }
    expect(agents).toEqual(Array(2).fill('science-shorts/0.1 (https://example.org/contact)'));
  });

  test('retries the "too busy" error that arrives with status 200 and does not save it', async () => {
    let busy = true;
    const { settings, calls } = await setup(() => ({ body: busy ? { error: { code: 'cirrussearch-too-busy-error', info: 'Search is currently too busy.' } } : { query: { pages: [video(1, 1, 'CC0')] } } }));
    const provider = new WikimediaProvider(settings);
    await expect(provider.search(search)).rejects.toThrow('too busy');
    expect(calls).toHaveLength(8);
    busy = false;
    expect(await provider.search({ ...search, limit: 1 })).toHaveLength(1);
  });
});

test('pixabay picks a video size and reports the real size of scaled photos', async () => {
  const file = (url: string, width: number, height: number) => ({ url, width, height });
  const { settings, calls } = await setup((url) => ({
    body: {
      hits: url.pathname.includes('videos')
        ? [{ id: 1, pageURL: 'https://pixabay.com/videos/id-1/', tags: 'octopus, sea', user: 'Ana', duration: 9, videos: { large: file('', 0, 0), medium: file('https://cdn/m.mp4', 1920, 1080), small: file('https://cdn/s.mp4', 1280, 720), tiny: file('https://cdn/t.mp4', 960, 540) } }]
        : [{ id: 2, pageURL: 'https://pixabay.com/photos/id-2/', tags: 'octopus', user: 'Ben', largeImageURL: 'https://pixabay.com/get/l.jpg', imageWidth: 4000, imageHeight: 3000 }],
    },
  }));
  const found = await new PixabayProvider(settings, 'key').search(search);
  expect(found[0]).toMatchObject({ id: 'pixabay-video-1', kind: MediaKind.Video, url: 'https://cdn/m.mp4', licenseId: 'pixabay' });
  expect(found[1]).toMatchObject({ id: 'pixabay-photo-2', kind: MediaKind.Image, width: 1280, height: 960 });
  expect(calls[1]?.searchParams.get('orientation')).toBe('vertical');
});

test('coverr sends the key in a header and gives every clip the same credit', async () => {
  let key: string | null = null;
  const hit = (id: string, duration: number | string = 8) => ({ id, title: 'Octopus', description: 'In a reef', tags: [], is_vertical: false, duration, max_width: 1920, max_height: 1080, urls: { mp4: `https://storage/${id}`, mp4_preview: '', mp4_download: '' } });
  const { settings, calls } = await setup((_, init) => {
    key = new Headers(init?.headers).get('x-api-key');
    // The real API sends the duration as a decimal string.
    return { body: { hits: [hit('a'), hit('b', '11.875000')] } };
  });
  const found = await new CoverrProvider(settings, 'key').search(search);
  expect(found.map((item) => item.durationSeconds)).toEqual([8, 11.875]);
  expect(key!).toBe('key');
  expect(calls[0]?.searchParams.getAll('filter')).toEqual(['is_premium:false', '-is_ai_generated:true']);
  expect(new Set(found.map((item) => `${item.attribution} (${item.pageUrl})`)).size).toBe(1);
});

test('nasa uses the 1080p copy and removes media that may belong to others', async () => {
  const item = (id: string, description: string) => ({ href: `http://images-assets.nasa.gov/video/${id}/collection.json`, data: [{ nasa_id: id, title: id, description, center: 'GSFC' }] });
  const { settings } = await setup((url) => {
    if (url.pathname.endsWith('collection.json')) return { body: ['orig', 'large', 'medium'].map((size) => `http://images-assets.nasa.gov/video/My Clip/My Clip~${size}.mp4`) };
    if (url.pathname.endsWith('metadata.json')) return { body: { 'Composite:ImageSize': '3840x2160', 'QuickTime:Duration': '0:01:26' } };
    return { body: { collection: { items: url.searchParams.get('media_type') === MediaKind.Video ? [item('My Clip', 'A volcano.'), item('Other', 'Image courtesy of Someone.')] : [] } } };
  });
  const found = await new NasaProvider(settings).search(search);
  expect(found).toHaveLength(1);
  expect(found[0]).toMatchObject({ id: 'nasa-My_Clip', url: 'https://images-assets.nasa.gov/video/My%20Clip/My%20Clip~large.mp4', width: 1920, height: 1080, durationSeconds: 86 });
});

describe('inaturalist', () => {
  const organismSearch = { ...search, organism: 'bat' };

  test('sends no request for a shot without an organism', async () => {
    const { settings, calls } = await setup(() => ({ body: {} }));
    expect(await new INaturalistProvider(settings, new LocalDataset(await temporaryDir())).search(search)).toEqual([]);
    expect(calls).toHaveLength(0);
  });

  test('the API fallback accepts only exact names and checks the license of each photo', async () => {
    const photo = (id: number, license_code: string | null) => ({ id, license_code, url: `https://s3/photos/${id}/square.jpeg`, original_dimensions: { width: 2048, height: 1536 } });
    const bats = { id: 40268, name: 'Chiroptera', preferred_common_name: 'Bats', rank_level: 40 };
    const { settings, calls } = await setup((url) => {
      if (url.pathname.endsWith('/observations')) return { body: { results: [{ user: { login: 'ana', name: null }, taxon: bats, photos: [photo(1, 'cc-by-nc'), photo(2, 'cc-by'), photo(3, null)] }] } };
      const butterflies = { id: 47224, name: 'Papilionoidea', preferred_common_name: 'Butterflies', matched_term: 'bataflae', rank_level: 33 };
      return { body: { results: url.searchParams.get('q') === 'bats' ? [butterflies, bats] : [butterflies] } };
    });
    const found = await new INaturalistProvider(settings, new LocalDataset(await temporaryDir())).search(organismSearch);
    expect(calls.at(-1)?.searchParams.get('taxon_id')).toBe('40268');
    expect(found.map((item) => item.url)).toEqual(['https://inaturalist-open-data.s3.amazonaws.com/photos/2/original.jpeg']);
    expect(found[0]?.attribution).toBe('"Bats (Chiroptera)" by ana, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), via iNaturalist');
  });

  test('builds the local data from the export files and searches it by name', async () => {
    const dir = await temporaryDir();
    const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    const tsv = async (name: string, rows: (string | number)[][]) => {
      await writeFile(path.join(dir, `${name}.csv.gz`), gzipSync(`${rows.map((row) => row.join('\t')).join('\n')}\n`));
      return path.join(dir, `${name}.csv.gz`);
    };
    await writeFile(path.join(dir, 'VernacularNames-english.csv'), [
      'id,vernacularName,language,locality,countryCode,source,lexicon,contributor,created',
      '30,Octopuses,en,"","",,English,A,2011-01-01', '31,Giant Pacific Octopus,en,"","",,English,A,2008-01-01',
      '31,"GPO, the",en,"","",,English,A,2019-01-01', '40,Octopus,en,Malta,MT,,English,A,2018-01-01',
    ].join('\n'));
    expect(spawnSync('zip', ['-q', 'names.zip', 'VernacularNames-english.csv'], { cwd: dir }).status).toBe(0);
    const photo = (id: number, license: string, width = 2048, extension = 'JPG') => [uuid(900 + id), id, uuid(id), 7, extension, license, width, 1536, 0];
    const observation = (id: number, taxon: number, grade = 'research') => [uuid(id), 7, '1.5', '', '', taxon, grade, '2020-01-01', ''];
    const sources = {
      names: path.join(dir, 'names.zip'),
      taxa: await tsv('taxa', [['taxon_id', 'ancestry', 'rank_level', 'rank', 'name', 'active'], [1, '', 70, 'kingdom', 'Animalia', 'true'], [30, '1', 40, 'order', 'Octopoda', 'true'], [31, '1/30', 10, 'species', 'Enteroctopus "dofleini"', 'true'], [40, '1', 10, 'species', 'Other', 'true'], [300, '1', 10, 'species', 'Unrelated', 'true']]),
      observers: await tsv('observers', [['observer_id', 'login', 'name'], [7, 'ana', "Ana O'Neil"], [8, 'unused', '']]),
      photos: await tsv('photos', [['photo_uuid', 'photo_id', 'observation_uuid', 'observer_id', 'extension', 'license', 'width', 'height', 'position'], photo(1, 'CC-BY'), photo(2, 'CC-BY-NC'), photo(3, 'CC0'), photo(4, 'CC0'), photo(5, 'CC0', 500), photo(6, 'CC0', 2048, 'gif'), photo(7, 'CC0')]),
      observations: await tsv('observations', [['observation_uuid', 'observer_id', 'latitude', 'longitude', 'positional_accuracy', 'taxon_id', 'quality_grade', 'observed_on', 'anomaly_score'], observation(1, 31), observation(2, 31), observation(3, 31, 'casual'), observation(4, 40), observation(5, 31), observation(6, 31), observation(7, 300)]),
    };
    const target = path.join(dir, 'data');
    await mkdir(target);
    const manifest = await buildDataset({ dir: target, sources, force: true, minFreeBytes: 0 });
    expect(manifest?.photoCount).toBe(3);
    // Without new data and without `force`, nothing is built.
    expect(await buildDataset({ dir: target, sources, minFreeBytes: 0 })).toBeUndefined();

    const dataset = new LocalDataset(target);
    expect(await dataset.findPhotos('giant pacific octopus')).toEqual([
      { photoId: 1, extension: 'JPG', license: 'CC-BY', width: 2048, height: 1536, author: "Ana O'Neil", taxon: { id: 31, scientificName: 'Enteroctopus "dofleini"', commonName: 'Giant Pacific Octopus' } },
    ]);
    // "Octopus" is a regional name of taxon 40, so the plural name of the whole order is the better match.
    expect((await dataset.findPhotos('octopus')).map((p) => p.photoId)).toEqual([1]);
    expect(await dataset.findPhotos("it's unknown")).toEqual([]);

    // A build that finds nothing must keep the old data and remove its own files.
    await expect(buildDataset({ dir: target, sources: { ...sources, photos: await tsv('photos', [['header']]) }, force: true, minFreeBytes: 0 })).rejects.toThrow();
    expect((await readdir(target)).sort()).toEqual([manifest!.directory, 'downloads', 'manifest.json']);
    expect(await dataset.findPhotos('giant pacific octopus')).toHaveLength(1);

    const { settings, calls } = await setup(() => ({ body: {} }));
    const found = await new INaturalistProvider(settings, dataset).search({ ...search, organism: 'Giant Pacific Octopus' });
    // The photo file on AWS uses the extension exactly as the export writes it.
    expect(found[0]?.url).toBe('https://inaturalist-open-data.s3.amazonaws.com/photos/1/original.JPG');
    expect(calls).toHaveLength(0);
  }, 30_000);
});
