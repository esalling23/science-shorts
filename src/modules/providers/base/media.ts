interface MediaFile {
  width: number;
  height: number;
}

/** Picks the smallest file whose shorter edge is at least `target` pixels, or the largest file if none is. */
export function pickMediaFile<T extends MediaFile>(files: T[], target = 1080): T | undefined {
  const shortSide = (file: T) => Math.min(file.width, file.height);
  const bySize = [...files].sort((a, b) => shortSide(a) - shortSide(b));
  const large = bySize.find((file) => shortSide(file) >= target);
  const biggest = bySize.at(-1);
  return large ?? bySize.find((file) => shortSide(file) === shortSide(biggest!));
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Removes HTML tags and converts common HTML codes such as "&amp;" to text. */
export function stripHtml(value: string | undefined): string {
  return (value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d{1,6});/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, name: string) => ENTITIES[name]!)
    .replace(/\s+/g, ' ')
    .trim();
}
