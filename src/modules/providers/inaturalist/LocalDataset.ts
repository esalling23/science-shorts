import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { type DuckDBConnection, DuckDBInstance } from '@duckdb/node-api';
import { nameVariants } from './names';
import type { DatasetManifest, INaturalistPhoto } from './types';

const MAX_PHOTOS = 60;

export function sqlText(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

/** Reads the Parquet files that `bun run inat:sync` creates. */
export class LocalDataset {
  private connection?: Promise<DuckDBConnection>;

  constructor(readonly dir: string) {}

  /** Returns undefined when the data has not been built. */
  async manifest(): Promise<DatasetManifest | undefined> {
    try {
      return JSON.parse(await readFile(path.join(this.dir, 'manifest.json'), 'utf8')) as DatasetManifest;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw error;
    }
  }

  /** Returns photos of the organism and of everything below it in the tree of life. Empty when the name is unknown. */
  async findPhotos(organism: string): Promise<INaturalistPhoto[]> {
    const manifest = await this.manifest();
    if (!manifest) return [];
    const table = (name: string) => `read_parquet(${sqlText(path.join(this.dir, manifest.directory, `${name}.parquet`))})`;
    const photos = `read_parquet(${sqlText(path.join(this.dir, manifest.directory, 'photos', '*.parquet'))})`;
    const names = nameVariants(organism).map(sqlText).join(', ');

    const [taxon] = await this.query<{ path: string }>(`
      SELECT concat_ws('/', nullif(t.ancestry, ''), t.taxon_id) AS path
      FROM (
        SELECT taxon_id, false AS regional FROM ${table('taxa')} WHERE lower(scientific_name) IN (${names})
        UNION ALL
        SELECT taxon_id, regional FROM ${table('names')} WHERE name IN (${names})
      ) AS matches
      JOIN ${table('taxa')} AS t USING (taxon_id)
      GROUP BY t.taxon_id, t.ancestry, t.rank_level
      ORDER BY min(regional), t.rank_level DESC, t.taxon_id
      LIMIT 1`);
    if (!taxon) return [];

    // The hash gives a mixed but repeatable order, so large groups show more than one species.
    const rows = await this.query<Omit<INaturalistPhoto, 'taxon'> & { taxonId: number; scientificName: string; commonName: string | null }>(`
      SELECT
        p.photo_id AS "photoId", p.extension, p.license, p.width, p.height, o.name AS author,
        p.taxon_id AS "taxonId", p.scientific_name AS "scientificName", p.common_name AS "commonName"
      FROM (
        SELECT p.*, t.scientific_name, t.common_name
        FROM ${photos} AS p
        JOIN ${table('taxa')} AS t USING (taxon_id)
        WHERE concat_ws('/', nullif(t.ancestry, ''), t.taxon_id) = ${sqlText(taxon.path)}
          OR starts_with(t.ancestry || '/', ${sqlText(`${taxon.path}/`)})
        ORDER BY p.position, hash(p.photo_id)
        LIMIT ${MAX_PHOTOS}
      ) AS p
      LEFT JOIN ${table('observers')} AS o USING (observer_id)
      ORDER BY p.position, hash(p.photo_id)`);
    return rows.map(({ taxonId, scientificName, commonName, author, ...photo }) => ({
      ...photo,
      author: author ?? 'Unknown author',
      taxon: { id: taxonId, scientificName, commonName: commonName ?? undefined },
    }));
  }

  private async query<T>(sql: string): Promise<T[]> {
    this.connection ??= DuckDBInstance.create(':memory:').then((instance) => instance.connect());
    const reader = await (await this.connection).runAndReadAll(sql);
    return reader.getRowObjectsJson() as T[];
  }
}
