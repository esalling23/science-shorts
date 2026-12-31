export interface PixabayImage {
  id: number;
  pageURL: string;
  /** Comma-separated words. Pixabay has no title or description. */
  tags: string;
  user: string;
  /** At most 1280 pixels on the longer edge. */
  largeImageURL: string;
  /** At most 1920 pixels on the longer edge. Only present for accounts with full API access. */
  fullHDURL?: string;
  imageWidth: number;
  imageHeight: number;
}

export interface PixabayRendition {
  /** Empty when this size does not exist. */
  url: string;
  width: number;
  height: number;
}

export interface PixabayVideo {
  id: number;
  pageURL: string;
  tags: string;
  user: string;
  /** Seconds. */
  duration: number;
  videos: Record<'large' | 'medium' | 'small' | 'tiny', PixabayRendition>;
}

export interface PixabayResponse<T> {
  total: number;
  totalHits: number;
  hits: T[];
}
