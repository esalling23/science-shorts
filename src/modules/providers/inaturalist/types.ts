/** A species or a larger group of organisms, such as a family. */
export interface Taxon {
  id: number;
  scientificName: string;
  commonName?: string;
}

/** One photo, from the local data or from the API. */
export interface INaturalistPhoto {
  photoId: number;
  extension: string;
  license: string;
  width: number;
  height: number;
  author: string;
  taxon: Taxon;
}

/** Describes the finished local data. Saved as `manifest.json`. */
export interface DatasetManifest {
  /** Folder with the current Parquet files, next to the manifest. */
  directory: string;
  builtAt: string;
  /** ETag header of each source file. A different value means that iNaturalist published new data. */
  etags: Record<string, string>;
  photoCount: number;
}

/** Where the build reads from. Each value is a URL or a file path. */
export interface DatasetSources {
  photos: string;
  observations: string;
  taxa: string;
  observers: string;
  /** A zip archive that contains VernacularNames-english.csv. */
  names: string;
}

export interface ApiTaxon {
  id: number;
  name: string;
  preferred_common_name?: string;
  /** The name that matched the search. It can be in any language. */
  matched_term?: string;
  rank_level: number;
}

export interface ApiObservation {
  user: { login: string; name: string | null };
  taxon: ApiTaxon | null;
  photos: {
    id: number;
    url: string;
    license_code: string | null;
    original_dimensions: { width: number; height: number } | null;
  }[];
}

export interface ApiResponse<T> {
  total_results: number;
  results: T[];
}
