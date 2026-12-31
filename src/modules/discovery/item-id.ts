import { createHash } from 'node:crypto';

/** The link with the host in lower case and without `utm_*` parameters, the fragment and a trailing slash. */
export function canonicalUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return url.trim();
  }
  const params = new URLSearchParams(parsed.search);
  for (const key of [...params.keys()]) {
    if (key.toLowerCase().startsWith('utm_')) params.delete(key);
  }
  const query = params.toString();
  const pathname = parsed.pathname.replace(/\/+$/, '');
  return `${parsed.protocol}//${parsed.host}${pathname}${query ? `?${query}` : ''}`;
}

/** The first 16 hex characters of the SHA-256 of the canonical link. */
export function itemId(url: string): string {
  return createHash('sha256').update(canonicalUrl(url)).digest('hex').slice(0, 16);
}
