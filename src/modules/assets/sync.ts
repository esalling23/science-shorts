import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BUNDLED_EMOJI, BUNDLED_FONTS, notoFileName } from './bundled';
import type { AssetLibrary, SaveAsset } from './library';

const FONTS_RAW = 'https://raw.githubusercontent.com/google/fonts/main/';
const NOTO_RAW = 'https://raw.githubusercontent.com/googlefonts/noto-emoji/main/2D/svg/';

export interface SyncOptions {
  library: AssetLibrary;
  /** Fonts are also copied here so that melt and Shotcut can find them by family name. Undefined skips the copy. */
  fontInstallDir?: string;
  fetchFile?: (url: string) => Promise<Uint8Array>;
  log?: (message: string) => void;
}

/** Downloads the bundled fonts and emoji that the library does not have yet. Safe to repeat. Returns the number of assets added. */
export async function syncBundledAssets({ library, fontInstallDir, fetchFile = download, log = () => {} }: SyncOptions): Promise<number> {
  const known = new Set((await library.list()).map((a) => a.id));
  const tmp = await mkdtemp(path.join(tmpdir(), 'assets-sync-'));
  const items: SaveAsset[] = [];
  try {
    for (const font of BUNDLED_FONTS) {
      if (known.has(font.id)) continue;
      const file = path.join(tmp, path.basename(font.repoPath));
      await writeFile(file, await fetchFile(FONTS_RAW + font.repoPath));
      items.push({
        id: font.id,
        kind: 'font',
        sourcePath: file,
        tags: [font.role, ...font.tags],
        description: `${font.family} font (${font.role})`,
        licenseId: 'ofl-1.1',
        attribution: '',
        pageUrl: `https://fonts.google.com/specimen/${font.family.replace(/ /g, '+')}`,
        source: 'bundled',
        font: { family: font.family, role: font.role },
      });
      log(`font ${font.family}`);
    }
    for (const emoji of BUNDLED_EMOJI) {
      const id = `emoji-${emoji.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
      if (known.has(id)) continue;
      const name = notoFileName(emoji.char);
      const file = path.join(tmp, name);
      await writeFile(file, await fetchFile(NOTO_RAW + name));
      items.push({
        id,
        kind: 'emoji',
        sourcePath: file,
        tags: ['emoji', ...emoji.tags],
        description: `${emoji.char} ${emoji.name} emoji`,
        width: 128,
        height: 128,
        licenseId: 'apache-2.0',
        attribution: '',
        pageUrl: 'https://github.com/googlefonts/noto-emoji',
        source: 'bundled',
      });
      log(`emoji ${emoji.name}`);
    }
    const saved = items.length ? await library.save(items) : [];
    if (fontInstallDir) {
      await mkdir(fontInstallDir, { recursive: true });
      for (const font of (await library.list()).filter((a) => a.kind === 'font')) {
        await copyFile(font.path, path.join(fontInstallDir, path.basename(font.path)));
      }
    }
    return saved.length;
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

async function download(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} returned ${response.status}.`);
  return new Uint8Array(await response.arrayBuffer());
}
