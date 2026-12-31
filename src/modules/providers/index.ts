import type { VideoConfig } from '../../config/video-config';
import { mediaDataPath } from '../../config/paths';
import { HOUR_MS, type MediaProvider, type MediaProviderName, type MediaProviderSettings, SearchCache } from './base';
import { CoverrProvider } from './coverr';
import { INaturalistProvider, inaturalistDataset } from './inaturalist';
import { NasaProvider } from './nasa';
import { PixabayProvider } from './pixabay';
import { WikimediaProvider } from './wikimedia';

export type { MediaProvider, MediaSearchOptions, Orientation } from './base';

type ProviderResponse = MediaProvider | null
type CreateProvider = (settings: MediaProviderSettings) => ProviderResponse;

const PROVIDERS: Record<MediaProviderName, CreateProvider> = {
  inaturalist: (settings) => new INaturalistProvider(settings),
  wikimedia: (settings) => new WikimediaProvider(settings),
  nasa: (settings) => new NasaProvider(settings),
  pixabay: (settings) => withKey('PIXABAY_API_KEY', (key) => new PixabayProvider(settings, key)),
  coverr: (settings) => withKey('COVERR_API_KEY', (key) => new CoverrProvider(settings, key)),
};

// Pass a required api key to a provider
function withKey(variable: string, create: (key: string) => MediaProvider): ProviderResponse {
  const key = process.env[variable];
  if (key) return create(key);
  console.warn(`${variable} is not set, so that media provider is skipped.`);
  return null;
}

/** Creates the configured providers. A provider without its API key is skipped */
export function createMediaProviders(config: VideoConfig['media']): MediaProvider[] {
  const settings: MediaProviderSettings = {
    cache: new SearchCache(mediaDataPath('media-cache')),
    cacheTtlMs: config.cacheTtlHours * HOUR_MS,
    allowedLicenses: config.allowedLicenses,
    minShortSide: config.minShortSide,
  };
  return config.providers.flatMap((name) => PROVIDERS[name](settings) ?? []);
}
