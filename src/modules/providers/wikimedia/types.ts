interface MetadataField {
  value: string;
}

export interface WikimediaFile {
  url: string;
  descriptionurl: string;
  width: number;
  height: number;
  mime: string;
  /** Seconds. Only present for video. */
  duration?: number;
  /** A resized copy. Only present for images. */
  thumburl?: string;
  thumbwidth?: number;
  thumbheight?: number;
  /** Converted copies in other sizes. Only present for video. */
  derivatives?: { src: string; type: string; width?: number; height?: number }[];
  extmetadata?: Partial<Record<'LicenseShortName' | 'LicenseUrl' | 'Artist' | 'ImageDescription' | 'Restrictions', MetadataField>>;
}

export interface WikimediaPage {
  pageid: number;
  title: string;
  /** Position in the search results, starting at 1. */
  index: number;
  imageinfo?: WikimediaFile[];
  videoinfo?: WikimediaFile[];
}

export interface WikimediaResponse {
  error?: { code: string; info: string };
  query?: { pages: WikimediaPage[] };
}
