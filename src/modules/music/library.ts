import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { JsonListStore } from '../store';
import { normalizeTags } from './music';

export const MusicTrackSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** Path of the mp3 file, relative to the library folder, so that the folder can be moved. */
  file: z.string(),
  tags: z.array(z.string()),
  prompt: z.string(),
  modelId: z.string(),
  durationSeconds: z.number(),
  songId: z.string().optional(),
  topic: z.string().optional(),
  runId: z.string().optional(),
  savedAt: z.string(),
});

export type MusicTrack = z.infer<typeof MusicTrackSchema>;

/** A saved track with the absolute path of its file. */
export type ResolvedMusicTrack = MusicTrack & { path: string };

export const SaveTrackSchema = MusicTrackSchema.omit({ id: true, file: true, savedAt: true }).extend({
  sourcePath: z.string().min(1).describe('The mp3 file to copy into the library.'),
});

export type SaveTrack = z.infer<typeof SaveTrackSchema>;

/**
 * Saved music tracks: the mp3 files in `<dir>/tracks/`, and `<dir>/index.json`, which lists every track with its tags.
 * The index is one JSON file, so only one process should save tracks at a time.
 */
export class MusicLibrary {
  private readonly store: JsonListStore<MusicTrack>;

  constructor(private readonly dir: string) {
    this.store = new JsonListStore(path.join(dir, 'index.json'), MusicTrackSchema);
  }

  async list(): Promise<ResolvedMusicTrack[]> {
    return (await this.store.read()).map((t) => this.resolve(t));
  }

  async get(id: string): Promise<ResolvedMusicTrack | undefined> {
    return (await this.list()).find((t) => t.id === id);
  }

  /**
   * Returns the tracks that have the tags: every tag when `matchAll` is true, otherwise at least one tag.
   * Without tags it returns every track. Tracks with more matching tags come first, then newer tracks.
   */
  async find(tags: string[] = [], matchAll = false): Promise<ResolvedMusicTrack[]> {
    const wanted = normalizeTags(tags);
    const tracks = await this.list();
    if (!wanted.length) return tracks.reverse();
    return tracks
      .map((track, order) => ({ track, order, hits: wanted.filter((t) => track.tags.includes(t)).length }))
      .filter(({ hits }) => (matchAll ? hits === wanted.length : hits > 0))
      .sort((a, b) => b.hits - a.hits || b.order - a.order)
      .map(({ track }) => track);
  }

  /** Copies each file into the library and adds it to the index. Returns the new tracks. */
  async save(items: SaveTrack[]): Promise<ResolvedMusicTrack[]> {
    const tracks = await this.store.read();
    const known = new Set(tracks.map((t) => t.id));
    await mkdir(path.join(this.dir, 'tracks'), { recursive: true });
    const savedAt = new Date().toISOString();
    const added: MusicTrack[] = [];
    for (const { sourcePath, ...item } of items) {
      const id = uniqueId(slugify(item.title), known);
      known.add(id);
      const file = path.join('tracks', `${id}${path.extname(sourcePath) || '.mp3'}`);
      await copyFile(sourcePath, path.join(this.dir, file));
      added.push({ ...item, id, file, tags: normalizeTags(item.tags), savedAt });
    }
    await this.store.write([...tracks, ...added]);
    return added.map((t) => this.resolve(t));
  }

  private resolve(track: MusicTrack): ResolvedMusicTrack {
    return { ...track, path: path.resolve(this.dir, track.file) };
  }
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'track';
}

function uniqueId(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}
