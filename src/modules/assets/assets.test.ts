import { describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BUNDLED_EMOJI, BUNDLED_FONTS, notoFileName } from './bundled';
import { AssetLibrary, type SaveAsset } from './library';
import { BUBBLE_KINDS, CLIPART_KINDS, drawBubble, drawClipart } from './shapes';
import { syncBundledAssets } from './sync';

const tempDir = () => mkdtemp(path.join(tmpdir(), 'assets-test-'));

const clipart = (description: string, tags: string[]): SaveAsset => ({
  kind: 'clipart',
  content: '<svg xmlns="http://www.w3.org/2000/svg"/>',
  description,
  tags,
  licenseId: 'own',
  attribution: '',
  source: 'generated',
});

describe('AssetLibrary', () => {
  test('saves content and files, and gives unique ids', async () => {
    const dir = await tempDir();
    const library = new AssetLibrary(dir);
    const source = path.join(dir, 'in.png');
    await writeFile(source, 'png');
    const saved = await library.save([
      clipart('Red Arrow', ['Arrow', 'arrow', ' red ']),
      clipart('Red Arrow', ['arrow']),
      { ...clipart('slug', ['slug']), kind: 'sticker', content: undefined, sourcePath: source, licenseId: 'cc-by', attribution: 'A. Person' },
    ]);
    expect(saved.map((a) => a.id)).toEqual(['clipart-red-arrow', 'clipart-red-arrow-2', 'sticker-slug']);
    expect(saved[0]?.tags).toEqual(['arrow', 'red']);
    expect(saved[2]?.file).toBe(path.join('sticker', 'sticker-slug.png'));
    expect(await readFile(saved[2]?.path ?? '', 'utf8')).toBe('png');
    expect((await library.get('clipart-red-arrow'))?.description).toBe('Red Arrow');
    expect(await library.get('missing')).toBeUndefined();
  });

  test('refuses an asset without a file or content', async () => {
    const library = new AssetLibrary(await tempDir());
    await expect(library.save([{ ...clipart('x', []), content: undefined }])).rejects.toThrow('needs a sourcePath or content');
  });

  test('finds by kind, tags and words, with the most matching tags first', async () => {
    const library = new AssetLibrary(await tempDir());
    await library.save([clipart('blue star', ['star', 'blue']), clipart('yellow star', ['star', 'yellow', 'shiny']), clipart('arrow', ['arrow'])]);
    expect((await library.find({ tags: ['star', 'shiny'] })).map((a) => a.description)).toEqual(['yellow star', 'blue star']);
    expect((await library.find({ tags: ['star', 'shiny'], matchAll: true })).map((a) => a.description)).toEqual(['yellow star']);
    expect((await library.find({ text: 'BLUE' })).map((a) => a.description)).toEqual(['blue star']);
    expect(await library.find({ kinds: ['emoji'] })).toEqual([]);
    expect((await library.find({ limit: 1 })).map((a) => a.description)).toEqual(['arrow']);
  });

  test('updates tags and approval', async () => {
    const library = new AssetLibrary(await tempDir());
    const [asset] = await library.save([clipart('star', ['star'])]);
    const [changed] = await library.update([{ id: asset?.id ?? '', tags: ['Gold'], approvedBy: 'human' }]);
    expect(changed?.tags).toEqual(['gold']);
    expect((await library.get(asset?.id ?? ''))?.approvedBy).toBe('human');
  });
});

describe('shapes', () => {
  test('every bubble kind is an SVG of the asked size with a text box inside it', () => {
    for (const kind of BUBBLE_KINDS) {
      const shape = drawBubble({ kind, width: 600, height: 400 });
      expect(shape.svg).toContain('<svg ');
      expect(shape.svg).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(shape.width).toBe(600);
      const box = shape.textBox;
      expect(box).toBeDefined();
      if (!box) continue;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w).toBeLessThanOrEqual(1);
      expect(box.y + box.h).toBeLessThanOrEqual(1);
    }
  });

  test('every clipart kind is an SVG', () => {
    for (const kind of CLIPART_KINDS) expect(drawClipart({ kind }).svg).toContain('</svg>');
  });
});

describe('bundled assets', () => {
  test('notoFileName removes the emoji variation selector', () => {
    expect(notoFileName('🧪')).toBe('emoji_u1f9ea.svg');
    expect(notoFileName('❤️')).toBe('emoji_u2764.svg');
  });

  test('fonts come only from the Open Font License folder', () => {
    for (const font of BUNDLED_FONTS) expect(font.repoPath.startsWith('ofl/')).toBe(true);
  });

  test('sync downloads only what is missing and installs the fonts', async () => {
    const dir = await tempDir();
    const fontDir = path.join(dir, 'installed-fonts');
    const library = new AssetLibrary(path.join(dir, 'library'));
    const urls: string[] = [];
    const fetchFile = async (url: string) => {
      urls.push(url);
      return new TextEncoder().encode(url);
    };
    const added = await syncBundledAssets({ library, fontInstallDir: fontDir, fetchFile });
    expect(added).toBe(BUNDLED_FONTS.length + BUNDLED_EMOJI.length);
    expect(urls.every((u) => u.startsWith('https://raw.githubusercontent.com/'))).toBe(true);
    expect((await readdir(fontDir)).length).toBe(BUNDLED_FONTS.length);
    expect(await syncBundledAssets({ library, fetchFile })).toBe(0);
    expect(urls.length).toBe(added);
  });
});
