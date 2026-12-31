export interface CoverrVideo {
  id: string;
  title: string;
  description: string | null;
  tags: string[];
  is_vertical: boolean;
  /** Seconds. The API sends a decimal string, such as "11.875000", and sometimes a number. */
  duration: number | string;
  max_width: number;
  max_height: number;
  /** Only present when the request contains `urls=true`. */
  urls?: { mp4: string; mp4_preview: string; mp4_download: string };
}

export interface CoverrResponse {
  /** Starts at 0. */
  page: number;
  pages: number;
  page_size: number;
  total: number;
  hits: CoverrVideo[];
}
