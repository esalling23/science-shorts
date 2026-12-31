import type { MediaCandidate } from '../../../mastra/schemas';
import type { SearchCache } from './SearchCache';
import type { LicenseId } from './licenses';


export const AspectRatio = {
  L9x16: '9:16',
  P16x9: '16:9',
  Square: '1:1',
} as const;

export const MediaProviderName = {
  INaturalist: 'inaturalist',
  Wikimedia: 'wikimedia',
  Pixabay: 'pixabay',
  Coverr: 'coverr',
  Nasa: 'nasa',
} as const;
export type MediaProviderName = (typeof MediaProviderName)[keyof typeof MediaProviderName];

export enum MediaKind {
  Image = 'image',
  Video = 'video',
}
export enum Orientation {
  Portrait = 'portrait',
  Landscape = 'landscape',
  Square = 'square'
}

export interface MediaSearchOptions {
  query: string;
  /** The animal, plant or other organism that the shot shows. Not set when the shot shows none. */
  organism?: string;
  limit: number;
  orientation: Orientation;
  preferVideo: boolean;
}

export interface MediaProvider {
  readonly name: MediaProviderName;
  search(options: MediaSearchOptions): Promise<MediaCandidate[]>;
}

/** One request to a source: one term and one kind of media. */
export interface MediaRequest {
  term: string;
  kind: MediaKind;
  orientation: Orientation;
}

/** How long saved results may be used. `min` and `max` are the source's own rules and limit the configured value. */
export interface CacheRules {
  minTtlMs?: number;
  /** Set this when download URLs expire. Results older than this are never used, even when the source is down. */
  maxTtlMs?: number;
}

export interface MediaProviderSettings {
  cache: SearchCache;
  cacheTtlMs: number;
  allowedLicenses: readonly LicenseId[];
  /** Media whose shorter edge has fewer pixels than this is left out. */
  minShortSide: number;
  // Tests replace these three.
  fetch?: (url: string, init?: RequestInit) => Promise<Response>;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}
