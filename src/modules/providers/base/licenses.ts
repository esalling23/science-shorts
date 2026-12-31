/** Licenses that allow edited videos that earn money. Only these can be allowed in the config. */
export const USABLE_LICENSES = ['cc0', 'public-domain', 'cc-by', 'cc-by-sa', 'pixabay', 'coverr', 'nasa'] as const;

export const LICENSE_IDS = [...USABLE_LICENSES, 'cc-by-nd', 'cc-by-nc', 'cc-by-nc-sa', 'cc-by-nc-nd', 'unknown'] as const;

export type UsableLicense = (typeof USABLE_LICENSES)[number];
export type LicenseId = (typeof LICENSE_IDS)[number];

/** CC BY-SA is left out because an adapted work may have to be shared under the same license. */
export const DEFAULT_ALLOWED_LICENSES: UsableLicense[] = ['cc0', 'public-domain', 'cc-by', 'pixabay', 'coverr', 'nasa'];

/**
 * Converts license text such as "CC BY 4.0", "CC-BY-NC" or "Public domain" to a license id.
 * Text that is not fully understood becomes "unknown", which is never allowed.
 */
export function parseLicense(text: string | null | undefined): LicenseId {
  const value = (text ?? '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  if (/^(cc0|cc-0|cc-zero)(-1\.0)?$/.test(value)) return 'cc0';
  if (/^(pd|pdm|public-domain|public-domain-mark)(-1\.0)?$/.test(value)) return 'public-domain';
  const match = /^cc-(by(?:-nc)?(?:-sa|-nd)?)(?:-\d\.\d)?(?:-[a-z]{2,3})?$/.exec(value);
  const id = match ? `cc-${match[1]}` : 'unknown';
  return (LICENSE_IDS as readonly string[]).includes(id) ? (id as LicenseId) : 'unknown';
}

/** Builds a credit line with the parts that CC BY requires: title, author, license and license link. */
export function creditLine(parts: { title: string; author: string; license: string; licenseUrl?: string; source: string }): string {
  const license = parts.licenseUrl ? `${parts.license} (${parts.licenseUrl})` : parts.license;
  return `"${parts.title}" by ${parts.author}, ${license}, via ${parts.source}`;
}
