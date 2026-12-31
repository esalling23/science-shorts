import { mediaDataPath } from '../../../config/paths';
import type { MediaCandidate } from '../../../mastra/schemas';
import { BaseMediaProvider, creditLine, MediaKind, MediaProviderName, type MediaProviderSettings, type MediaRequest, type MediaSearchOptions, parseLicense } from '../base';
import { hasNewExport } from './buildDataset';
import { LocalDataset } from './LocalDataset';
import { nameVariants } from './names';
import type { ApiObservation, ApiResponse, ApiTaxon, INaturalistPhoto } from './types';

const API_URL = 'https://api.inaturalist.org/v1';
const PHOTO_URL = 'https://inaturalist-open-data.s3.amazonaws.com/photos';
const LICENSES = {
  cc0: { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  'cc-by': { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
};

// Local parquet dataset for inaturalist
export function inaturalistDataset(): LocalDataset {
  return new LocalDataset(mediaDataPath('inaturalist'));
}

/** Logs a message when newer iNaturalist data exists. It never downloads the data and never throws. */
export async function reportNewINaturalistData(): Promise<void> {
  try {
    const manifest = await inaturalistDataset().manifest();
    if (!manifest) console.info('There is no local iNaturalist data, so the API is used. Run "bun run inat:sync" to build it.');
    else if (await hasNewExport(manifest, AbortSignal.timeout(5000))) console.info('New iNaturalist data is available. Run "bun run inat:sync" to update.');
  } catch (error) {
    console.warn(`Could not check for new iNaturalist data: ${(error as Error).message}`);
  }
}

/** iNaturalist photos of identified organisms. Uses the local data first and the API when the local data has no match. */
export class INaturalistProvider extends BaseMediaProvider {
  readonly name = MediaProviderName.INaturalist;
  protected readonly kinds = [MediaKind.Image] as const;
  protected override readonly minRequestIntervalMs = 1000;
  private readonly dataset: LocalDataset = inaturalistDataset();

  constructor(settings: MediaProviderSettings, ) {
    super(settings);
  }

  protected override searchTerm(options: MediaSearchOptions): string | undefined {
    return options.organism;
  }

  protected async fetchMedia({ term }: MediaRequest): Promise<MediaCandidate[]> {
    const local = await this.findLocally(term);
    return (local.length > 0 ? local : await this.findWithApi(term)).map(toCandidate);
  }

  private async findLocally(organism: string): Promise<INaturalistPhoto[]> {
    try {
      return await this.dataset.findPhotos(organism);
    } catch (error) {
      console.warn(`The local iNaturalist data could not be read, so the API is used: ${(error as Error).message}`);
      return [];
    }
  }

  private async findWithApi(organism: string): Promise<INaturalistPhoto[]> {
    const taxon = await this.findTaxon(organism);
    if (!taxon) return [];
    const params = new URLSearchParams({
      taxon_id: String(taxon.id),
      quality_grade: 'research',
      photo_license: 'cc0,cc-by',
      order_by: 'votes',
      per_page: '50',
    });
    const { results } = await this.getJson<ApiResponse<ApiObservation>>(`${API_URL}/observations?${params}`);
    return results.flatMap((observation) => {
      const species = observation.taxon ?? taxon;
      return observation.photos.flatMap((photo) => {
        const extension = /\.(jpe?g|png)(\?|$)/i.exec(photo.url)?.[1];
        // An observation can contain photos with different licenses, so each photo is checked.
        if (!extension || !photo.original_dimensions || !photo.license_code) return [];
        return [
          {
            photoId: photo.id,
            extension,
            license: photo.license_code,
            ...photo.original_dimensions,
            author: observation.user.name || observation.user.login,
            taxon: { id: species.id, scientificName: species.name, commonName: species.preferred_common_name },
          },
        ];
      });
    });
  }

  /** Accepts only an exact name, because the API matches parts of names in every language ("bat" returns butterflies first). */
  private async findTaxon(organism: string): Promise<ApiTaxon | undefined> {
    const names = nameVariants(organism);
    for (const q of names.slice(0, 2)) {
      const { results } = await this.getJson<ApiResponse<ApiTaxon>>(`${API_URL}/taxa?${new URLSearchParams({ q, per_page: '200' })}`);
      const largestWith = (matches: (taxon: ApiTaxon) => (string | undefined)[]) =>
        results
          .filter((taxon) => matches(taxon).some((name) => name && names.includes(name.toLowerCase())))
          .sort((a, b) => b.rank_level - a.rank_level)[0];
      const taxon = largestWith((t) => [t.name, t.preferred_common_name]) ?? largestWith((t) => [t.matched_term]);
      if (taxon) return taxon;
    }
    return undefined;
  }
}

function toCandidate(photo: INaturalistPhoto): MediaCandidate {
  const { scientificName, commonName } = photo.taxon;
  const title = commonName ? `${commonName} (${scientificName})` : scientificName;
  const licenseId = parseLicense(photo.license);
  const license = licenseId === 'cc0' || licenseId === 'cc-by' ? LICENSES[licenseId] : { name: photo.license, url: undefined };
  return {
    id: `inaturalist-${photo.photoId}`,
    provider: MediaProviderName.INaturalist,
    kind: MediaKind.Image,
    url: `${PHOTO_URL}/${photo.photoId}/original.${photo.extension}`,
    pageUrl: `https://www.inaturalist.org/photos/${photo.photoId}`,
    width: photo.width,
    height: photo.height,
    description: `Photo of ${title}`,
    attribution: creditLine({ title, author: photo.author, license: license.name, licenseUrl: license.url, source: 'iNaturalist' }),
    license: license.name,
    licenseId,
  };
}
