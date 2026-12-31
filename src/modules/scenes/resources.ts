import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import type { AssetLibrary, ResolvedAsset } from '../assets/library';
import { drawBubble } from '../assets/shapes';
import type { Scene } from './schema';

export interface FrameSpec {
  width: number;
  height: number;
  fps: number;
}

export const SceneMediaSchema = z.object({
  id: z.string().describe('The candidate id that layers and backgrounds use.'),
  path: z.string().min(1).describe('The local file.'),
  kind: z.enum(['image', 'video']),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  licenseId: z.string(),
  attribution: z.string().default(''),
});

export type SceneMedia = z.input<typeof SceneMediaSchema>;

export interface ImageFile {
  path: string;
  width: number;
  height: number;
}

export interface BubbleFile extends ImageFile {
  /** Where the text fits, as fractions of the bubble image. */
  textBox: { x: number; y: number; w: number; h: number };
}

/** Everything a scene refers to, resolved to local files with sizes. */
export interface SceneResources {
  frame: FrameSpec;
  assets: Map<string, ResolvedAsset & { width: number; height: number }>;
  media: Map<string, SceneMedia>;
  bubbles: Map<string, BubbleFile>;
  fonts: Map<string, string>;
  defaultFontFamily: string;
  /** Asset and candidate ids that the scene names but that do not exist. */
  missing: string[];
}

/** The height of a drawn bubble, as a fraction of its width. */
const BUBBLE_ASPECT = 0.62;

/**
 * Looks up every asset and candidate that the scene names, reads image sizes the library does not store,
 * and draws each bubble as an SVG file in bubbleDir.
 */
export async function resolveSceneResources(options: {
  scene: Scene;
  library: AssetLibrary;
  media: SceneMedia[];
  frame: FrameSpec;
  bubbleDir: string;
}): Promise<SceneResources> {
  const { scene, library, frame, bubbleDir } = options;
  const all = await library.list();
  const byId = new Map(all.map((a) => [a.id, a]));
  const media = new Map(options.media.map((m) => [m.id, m]));
  const missing: string[] = [];
  const assets: SceneResources['assets'] = new Map();
  const fonts = new Map(all.filter((a) => a.kind === 'font' && a.font).map((a) => [a.id, a.font?.family ?? '']));
  const defaultFontFamily = all.find((a) => a.font?.role === 'display')?.font?.family ?? 'Sans';

  const wanted = new Set<string>();
  if (scene.background.type === 'asset') wanted.add(scene.background.assetId);
  for (const layer of scene.layers) if (layer.assetId) wanted.add(layer.assetId);
  for (const id of wanted) {
    const asset = byId.get(id);
    if (!asset) {
      missing.push(id);
      continue;
    }
    const size = asset.width && asset.height ? { width: asset.width, height: asset.height } : await imageSize(asset.path);
    assets.set(id, { ...asset, ...size });
  }
  if (scene.background.type === 'media' && !media.has(scene.background.candidateId)) missing.push(scene.background.candidateId);
  for (const layer of scene.layers) {
    if (layer.candidateId && !media.has(layer.candidateId)) missing.push(layer.candidateId);
    if (layer.fontId && !fonts.has(layer.fontId)) missing.push(layer.fontId);
  }

  const bubbles = new Map<string, BubbleFile>();
  for (const layer of scene.layers.filter((l) => l.type === 'bubble')) {
    const width = Math.round(layer.width * frame.width);
    const shape = drawBubble({ kind: layer.bubble?.kind ?? 'speech', tail: layer.bubble?.tail ?? 'bottom-left', width, height: Math.round(width * BUBBLE_ASPECT) });
    const file = path.join(bubbleDir, `${layer.id}.svg`);
    await mkdir(bubbleDir, { recursive: true });
    await writeFile(file, shape.svg);
    bubbles.set(layer.id, { path: path.resolve(file), width: shape.width, height: shape.height, textBox: shape.textBox ?? { x: 0.1, y: 0.1, w: 0.8, h: 0.8 } });
  }

  return { frame, assets, media, bubbles, fonts, defaultFontFamily, missing: [...new Set(missing)] };
}

/** Reads the size of a PNG, JPEG or SVG file. Returns a square when the size cannot be read. */
export async function imageSize(file: string): Promise<{ width: number; height: number }> {
  const data = await readFile(file);
  if (data.subarray(1, 4).toString('latin1') === 'PNG') return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  if (data[0] === 0xff && data[1] === 0xd8) {
    for (let i = 2; i < data.length - 9; ) {
      const marker = data[i + 1] ?? 0;
      const length = data.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return { height: data.readUInt16BE(i + 5), width: data.readUInt16BE(i + 7) };
      i += 2 + length;
    }
  }
  const text = data.subarray(0, 2000).toString('utf8');
  const viewBox = text.match(/viewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/);
  if (viewBox) return { width: Math.round(Number(viewBox[1])), height: Math.round(Number(viewBox[2])) };
  const w = text.match(/<svg[^>]*\swidth="([\d.]+)/);
  const h = text.match(/<svg[^>]*\sheight="([\d.]+)/);
  if (w && h) return { width: Math.round(Number(w[1])), height: Math.round(Number(h[1])) };
  return { width: 512, height: 512 };
}
