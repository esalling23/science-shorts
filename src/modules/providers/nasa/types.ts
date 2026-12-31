export interface NasaLink {
  href: string;
  rel: string;
  render?: string;
  width?: number;
  height?: number;
}

export interface NasaItem {
  /** URL of a JSON list of the item's files. */
  href: string;
  data: {
    nasa_id: string;
    title: string;
    description?: string;
    center?: string;
    photographer?: string;
    secondary_creator?: string;
  }[];
  links?: NasaLink[];
}

export interface NasaSearchResponse {
  collection: { items: NasaItem[] };
}

/** Technical details of one file. The real file has many more fields. */
export interface NasaMetadata {
  'Composite:ImageSize'?: string;
  /** Either "10.01 s" or "0:01:26". */
  'QuickTime:Duration'?: string;
}
