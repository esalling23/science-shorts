import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, readdir, rename, rm, statfs, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { type DuckDBConnection, DuckDBInstance } from '@duckdb/node-api';
import { USER_AGENT } from '../base/BaseMediaProvider';
import { LocalDataset, sqlText } from './LocalDataset';
import type { DatasetManifest, DatasetSources } from './types';
import { contactHeader } from '../../requests';

const BUCKET = 'https://inaturalist-open-data.s3.amazonaws.com';
const NAMES_FILE = 'VernacularNames-english.csv';
const GIGABYTE = 1e9;
// Photos are matched and sorted in this many portions, so that each portion fits in memory.
const PORTIONS = 32;

export const DATASET_SOURCES: DatasetSources = {
  photos: `${BUCKET}/photos.csv.gz`,
  observations: `${BUCKET}/observations.csv.gz`,
  taxa: `${BUCKET}/taxa.csv.gz`,
  observers: `${BUCKET}/observers.csv.gz`,
  names: 'https://www.inaturalist.org/taxa/inaturalist-taxonomy.dwca.zip',
};

const COLUMNS = {
  photos: {
    photo_uuid: 'VARCHAR', photo_id: 'INTEGER', observation_uuid: 'UUID', observer_id: 'INTEGER', extension: 'VARCHAR',
    license: 'VARCHAR', width: 'INTEGER', height: 'INTEGER', position: 'INTEGER',
  },
  observations: {
    observation_uuid: 'UUID', observer_id: 'INTEGER', latitude: 'VARCHAR', longitude: 'VARCHAR', positional_accuracy: 'VARCHAR',
    taxon_id: 'INTEGER', quality_grade: 'VARCHAR', observed_on: 'VARCHAR', anomaly_score: 'VARCHAR',
  },
  taxa: { taxon_id: 'INTEGER', ancestry: 'VARCHAR', rank_level: 'DOUBLE', rank: 'VARCHAR', name: 'VARCHAR', active: 'BOOLEAN' },
  observers: { observer_id: 'INTEGER', login: 'VARCHAR', name: 'VARCHAR' },
};

export interface BuildOptions {
  dir: string;
  sources?: DatasetSources;
  /** Builds even when iNaturalist has not published new data. */
  force?: boolean;
  minFreeBytes?: number;
  log?: (message: string) => void;
}

async function readEtags(sources: DatasetSources, signal?: AbortSignal): Promise<Record<string, string>> {
  const entries = Object.entries(sources).filter(([name, url]) => name !== 'names' && url.startsWith('http'));
  return Object.fromEntries(
    await Promise.all(
      entries.map(async ([name, url]) => {
        const response = await fetch(url, { method: 'HEAD', headers: { ...contactHeader() }, signal });
        const etag = response.headers.get('etag');
        if (!response.ok || !etag) throw new Error(`Could not check ${url}: status ${response.status}`);
        return [name, etag] as const;
      }),
    ),
  );
}

function sameEtags(a: Record<string, string>, b: Record<string, string>): boolean {
  return Object.keys(b).every((name) => a[name] === b[name]);
}

/** Returns true when iNaturalist has published data that is newer than the local data. */
export async function hasNewExport(manifest: DatasetManifest, signal?: AbortSignal): Promise<boolean> {
  return !sameEtags(manifest.etags, await readEtags(DATASET_SOURCES, signal));
}

/**
 * Builds the local photo data. It reads about 35 GB from AWS, but saves only the rows that the app can use.
 * The old data stays in use until the new data is complete. Returns undefined when there is nothing new.
 */
export async function buildDataset(options: BuildOptions): Promise<DatasetManifest | undefined> {
  const { dir, sources = DATASET_SOURCES, force = false, minFreeBytes = 20 * GIGABYTE, log = () => {} } = options;
  await mkdir(dir, { recursive: true });

  const etags = await readEtags(sources);
  const current = await new LocalDataset(dir).manifest();
  if (current && !force && sameEtags(current.etags, etags)) return undefined;

  const { bavail, bsize } = await statfs(dir);
  if (bavail * bsize < minFreeBytes) {
    throw new Error(`The build needs ${minFreeBytes / GIGABYTE} GB of free disk space, but only ${Math.floor((bavail * bsize) / GIGABYTE)} GB is free.`);
  }

  const directory = `build-${Date.now()}`;
  const buildDir = path.join(dir, directory);
  const temporaryDir = path.join(buildDir, 'temporary');
  const downloadDir = path.join(dir, 'downloads');
  await mkdir(temporaryDir, { recursive: true });
  await mkdir(downloadDir, { recursive: true });
  try {
    const photoCount = await writeTables({ buildDir, temporaryDir, downloadDir, sources, etags, log });
    if (photoCount === 0) throw new Error('The build found no usable photos, so the old data was kept.');
    // iNaturalist replaces its files one by one, so a build can read a mix of two exports.
    if (!sameEtags(etags, await readEtags(sources))) throw new Error('iNaturalist published new data during the build. Run the build again.');
    await rm(temporaryDir, { recursive: true });

    const manifest: DatasetManifest = { directory, builtAt: new Date().toISOString(), etags, photoCount };
    await writeFile(path.join(dir, 'manifest.json.tmp'), `${JSON.stringify(manifest, null, 2)}\n`);
    await rename(path.join(dir, 'manifest.json.tmp'), path.join(dir, 'manifest.json'));
    await rm(downloadDir, { recursive: true });
    for (const name of await readdir(dir)) {
      if (name.startsWith('build-') && name !== directory) await rm(path.join(dir, name), { recursive: true });
    }
    return manifest;
  } catch (error) {
    await rm(buildDir, { recursive: true, force: true });
    throw error;
  }
}

interface WriteOptions {
  buildDir: string;
  temporaryDir: string;
  downloadDir: string;
  sources: DatasetSources;
  etags: Record<string, string>;
  log: (message: string) => void;
}

async function writeTables({ buildDir, temporaryDir, downloadDir, sources, etags, log }: WriteOptions): Promise<number> {
  const instance = await DuckDBInstance.create(':memory:', { memory_limit: '6GB', temp_directory: path.join(temporaryDir, 'duckdb') });
  const connection = await instance.connect();
  const csv = (name: keyof typeof COLUMNS) => {
    const columns = Object.entries(COLUMNS[name]).map(([column, type]) => `${column}: '${type}'`).join(', ');
    return `read_csv(${sqlText(sources[name])}, delim = '\t', quote = '', escape = '', header = true, auto_detect = false, columns = {${columns}})`;
  };
  const photoFiles = sqlText(path.join(buildDir, 'photos', '*.parquet'));
  const final = (name: string) => sqlText(path.join(buildDir, `${name}.parquet`));
  const save = (target: string, sql: string) => connection.run(`COPY (${sql}) TO ${target} (FORMAT parquet, COMPRESSION zstd)`);
  /** Saves the filtered rows of a large source file. A later build uses the saved rows if the source has not changed. */
  const download = async (name: 'photos' | 'observations', sql: string): Promise<string> => {
    const version = createHash('sha256').update(JSON.stringify([sources[name], etags[name], sql])).digest('hex').slice(0, 16);
    const target = path.join(downloadDir, `${name}-${version}.parquet`);
    if (etags[name] && existsSync(target)) {
      log(`    Using the ${name} that an earlier build downloaded`);
      return target;
    }
    await save(sqlText(`${target}.tmp`), sql);
    await rename(`${target}.tmp`, target);
    return target;
  };

  try {
    await connection.run('SET preserve_insertion_order = false');

    log('1/5 English names and species');
    const namesPath = await extractNames(sources.names, temporaryDir);
    await save(
      final('names'),
      `SELECT DISTINCT id::INTEGER AS taxon_id, lower(trim("vernacularName")) AS name, coalesce(locality, '') <> '' AS regional
       FROM read_csv(${sqlText(namesPath)}, header = true, all_varchar = true)
       WHERE "vernacularName" IS NOT NULL
       ORDER BY name`,
    );
    await save(
      final('taxa'),
      `SELECT t.taxon_id, coalesce(t.ancestry, '') AS ancestry, t.rank_level, t.name AS scientific_name, n.common_name
       FROM ${csv('taxa')} AS t
       LEFT JOIN (
         SELECT id::INTEGER AS taxon_id, arg_min("vernacularName", (coalesce(locality, '') <> '', created)) AS common_name
         FROM read_csv(${sqlText(namesPath)}, header = true, all_varchar = true)
         GROUP BY id
       ) AS n USING (taxon_id)
       WHERE t.active
       ORDER BY t.taxon_id`,
    );

    log('2/5 Photos (21 GB download)');
    // The extension keeps its upper or lower case, because file names on AWS are case-sensitive.
    const photos = await download(
      'photos',
      `SELECT photo_id, observation_uuid, observer_id, extension, license, width, height, coalesce(position, 0) AS position
       FROM ${csv('photos')}
       WHERE license IN ('CC0', 'CC-BY') AND lower(extension) IN ('jpg', 'jpeg', 'png') AND least(width, height) >= 720`,
    );

    log('3/5 Observations (14 GB download)');
    const observations = await download(
      'observations',
      `SELECT observation_uuid, taxon_id FROM ${csv('observations')} WHERE quality_grade = 'research' AND taxon_id IS NOT NULL`,
    );

    log('4/5 Joining photos with species');
    await joinPhotos(connection, { photos, observations, temporaryDir, outputDir: path.join(buildDir, 'photos') });

    log('5/5 Photographers');
    await save(
      final('observers'),
      `SELECT observer_id, coalesce(nullif(name, ''), login) AS name
       FROM ${csv('observers')}
       WHERE observer_id IN (SELECT observer_id FROM read_parquet(${photoFiles}))
       ORDER BY observer_id`,
    );

    const reader = await connection.runAndReadAll(`SELECT count(*)::INTEGER FROM read_parquet(${photoFiles})`);
    return Number(reader.getRows()[0]![0]);
  } finally {
    connection.closeSync();
    instance.closeSync();
  }
}

/**
 * Adds the species to each photo and sorts the photos by species. Both steps run on one portion of the rows at a time,
 * because all rows together need more memory than the limit.
 */
export async function joinPhotos(
  connection: DuckDBConnection,
  files: { photos: string; observations: string; temporaryDir: string; outputDir: string },
): Promise<void> {
  const joinedDir = path.join(files.temporaryDir, 'joined');
  await mkdir(joinedDir, { recursive: true });
  await mkdir(files.outputDir, { recursive: true });
  const portion = (dir: string, index: number) => sqlText(path.join(dir, `${String(index).padStart(2, '0')}.parquet`));

  for (let index = 0; index < PORTIONS; index += 1) {
    const rows = (file: string) => `(SELECT * FROM read_parquet(${sqlText(file)}) WHERE hash(observation_uuid) % ${PORTIONS} = ${index})`;
    await connection.run(
      `COPY (
         SELECT o.taxon_id, p.photo_id, p.observer_id, p.extension, p.license, p.width, p.height, p.position
         FROM ${rows(files.photos)} AS p JOIN ${rows(files.observations)} AS o USING (observation_uuid)
       ) TO ${portion(joinedDir, index)} (FORMAT parquet)`,
    );
  }
  for (let index = 0; index < PORTIONS; index += 1) {
    await connection.run(
      `COPY (
         SELECT * FROM read_parquet(${sqlText(path.join(joinedDir, '*.parquet'))}) WHERE taxon_id % ${PORTIONS} = ${index} ORDER BY taxon_id
       ) TO ${portion(files.outputDir, index)} (FORMAT parquet, COMPRESSION zstd)`,
    );
  }
}

async function extractNames(source: string, temporaryDir: string): Promise<string> {
  let archive = source;
  if (source.startsWith('http')) {
    archive = path.join(temporaryDir, 'taxonomy.zip');
    const response = await fetch(source, { headers: { ...contactHeader() } });
    if (!response.ok || !response.body) throw new Error(`Could not download ${source}: status ${response.status}`);
    await pipeline(response.body as unknown as AsyncIterable<Uint8Array>, createWriteStream(archive));
  }
  const target = path.join(temporaryDir, 'names.csv');
  const unzip = spawn('unzip', ['-p', archive, NAMES_FILE], { stdio: ['ignore', 'pipe', 'inherit'] });
  const finished = new Promise<void>((resolve, reject) => {
    unzip.on('error', reject);
    unzip.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`unzip stopped with code ${code}`))));
  });
  await Promise.all([pipeline(unzip.stdout, createWriteStream(target)), finished]);
  return target;
}
