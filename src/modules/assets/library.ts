import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { LICENSE_IDS } from '../providers/base/licenses';
import { JsonListStore } from '../store';

export const ASSET_KINDS = ['sticker', 'clipart', 'emoji', 'bubble', 'background', 'font'] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

/** Licenses of bundled and generated assets, in addition to the media licenses of the providers. */
export const ASSET_LICENSE_IDS = [...LICENSE_IDS, 'apache-2.0', 'ofl-1.1', 'own'] as const;

export const AssetSourceSchema = z.enum(['provider', 'generated', 'bundled', 'human']);

export const AssetSchema = z.object({
  id: z.string(),
  kind: z.enum(ASSET_KINDS),
  /** Path of the file, relative to the library folder, so that the folder can be moved. */
  file: z.string(),
  tags: z.array(z.string()),
  description: z.string(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  licenseId: z.enum(ASSET_LICENSE_IDS),
  attribution: z.string().describe('The credit line. Empty when the license does not need one.'),
  pageUrl: z.string().optional(),
  source: AssetSourceSchema,
  /** For a sticker: the media catalog key of the candidate it was cut out of. */
  catalogKey: z.string().optional(),
  generation: z.object({ model: z.string(), prompt: z.string() }).optional(),
  /** For a font: the family name that renderers use, and the role of the font. */
  font: z.object({ family: z.string(), role: z.enum(['display', 'body', 'hand', 'comic']) }).optional(),
  approvedBy: z.literal('human').optional(),
  runId: z.string().optional(),
  savedAt: z.string(),
});

export type Asset = z.infer<typeof AssetSchema>;

/** A saved asset with the absolute path of its file. */
export type ResolvedAsset = Asset & { path: string };

export const SaveAssetSchema = AssetSchema.omit({ id: true, file: true, savedAt: true }).extend({
  id: z.string().optional().describe('Wanted id. A number is added when the id is taken. Made from the description when empty.'),
  sourcePath: z.string().min(1).optional().describe('The file to copy into the library.'),
  content: z.string().optional().describe('The file content as text, for example an SVG, used when there is no sourcePath.'),
  extension: z.string().optional().describe('File extension with the dot, used with content. Default ".svg".'),
});

export type SaveAsset = z.infer<typeof SaveAssetSchema>;

export const FindAssetsSchema = z.object({
  kinds: z.array(z.enum(ASSET_KINDS)).default([]).describe('Only these kinds. Empty means every kind.'),
  tags: z.array(z.string()).default([]),
  text: z.string().default('').describe('Words that must appear in the description or the tags.'),
  matchAll: z.boolean().default(false).describe('When true, an asset must have every tag. Otherwise one tag is enough.'),
  limit: z.number().int().min(1).max(200).default(50),
});

export type FindAssets = z.input<typeof FindAssetsSchema>;

/**
 * Reusable scene assets: the files in `<dir>/<kind>/`, and `<dir>/index.json`, which lists every asset with its tags and license.
 * The index is one JSON file, so only one process should save assets at a time.
 */
export class AssetLibrary {
  private readonly store: JsonListStore<Asset>;

  constructor(readonly dir: string) {
    this.store = new JsonListStore(path.join(dir, 'index.json'), AssetSchema);
  }

  async list(): Promise<ResolvedAsset[]> {
    return (await this.store.read()).map((a) => this.resolve(a));
  }

  async get(id: string): Promise<ResolvedAsset | undefined> {
    return (await this.list()).find((a) => a.id === id);
  }

  /** Returns the assets that match, with the most matching tags first, then the newest. */
  async find(query: FindAssets = {}): Promise<ResolvedAsset[]> {
    const { kinds, tags, text, matchAll, limit } = FindAssetsSchema.parse(query);
    const wanted = normalizeTags(tags);
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    return (await this.list())
      .map((asset, order) => ({ asset, order, hits: wanted.filter((t) => asset.tags.includes(t)).length }))
      .filter(({ asset }) => !kinds.length || kinds.includes(asset.kind))
      .filter(({ hits }) => !wanted.length || (matchAll ? hits === wanted.length : hits > 0))
      .filter(({ asset }) => {
        const haystack = `${asset.description} ${asset.tags.join(' ')}`.toLowerCase();
        return words.every((w) => haystack.includes(w));
      })
      .sort((a, b) => b.hits - a.hits || b.order - a.order)
      .slice(0, limit)
      .map(({ asset }) => asset);
  }

  /** Copies or writes each file into the library and adds it to the index. Returns the new assets. */
  async save(items: SaveAsset[]): Promise<ResolvedAsset[]> {
    const assets = await this.store.read();
    const known = new Set(assets.map((a) => a.id));
    const savedAt = new Date().toISOString();
    const added: Asset[] = [];
    for (const { sourcePath, content, extension, id: wantedId, ...item } of items) {
      if (!sourcePath && content === undefined) throw new Error(`Asset "${item.description}" needs a sourcePath or content.`);
      const id = uniqueId(slugify(wantedId || `${item.kind}-${item.description}`), known);
      known.add(id);
      const ext = sourcePath ? path.extname(sourcePath) : extension || '.svg';
      const file = path.join(item.kind, `${id}${ext}`);
      await mkdir(path.join(this.dir, item.kind), { recursive: true });
      if (sourcePath) await copyFile(sourcePath, path.join(this.dir, file));
      else await writeFile(path.join(this.dir, file), content ?? '');
      added.push({ ...item, id, file, tags: normalizeTags(item.tags), savedAt });
    }
    await this.store.write([...assets, ...added]);
    return added.map((a) => this.resolve(a));
  }

  /** Changes fields of saved assets, for example to add tags or a human approval. Returns the changed assets. */
  async update(changes: { id: string; tags?: string[]; description?: string; approvedBy?: 'human' }[]): Promise<ResolvedAsset[]> {
    const byId = new Map(changes.map((c) => [c.id, c]));
    const assets = (await this.store.read()).map((a) => {
      const change = byId.get(a.id);
      if (!change) return a;
      const { id: _id, ...fields } = change;
      return { ...a, ...fields, tags: fields.tags ? normalizeTags(fields.tags) : a.tags };
    });
    await this.store.write(assets);
    return assets.filter((a) => byId.has(a.id)).map((a) => this.resolve(a));
  }

  private resolve(asset: Asset): ResolvedAsset {
    return { ...asset, path: path.resolve(this.dir, asset.file) };
  }
}

export function normalizeTags(tags: readonly string[]): string[] {
  return [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'asset';
}

function uniqueId(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}
