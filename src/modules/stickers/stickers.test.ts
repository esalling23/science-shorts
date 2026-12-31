import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AppleVisionEngine } from './engine';
import StickersModule from './module';

const tempDir = () => mkdtemp(path.join(tmpdir(), 'stickers-test-'));
const hasSwift = process.platform === 'darwin' && spawnSync('which', ['swiftc']).status === 0;

describe('AppleVisionEngine', () => {
  test.skipIf(!hasSwift)(
    'cuts a red square out of a white image and reports where it was',
    async () => {
      const dir = await tempDir();
      const input = path.join(dir, 'square.png');
      const made = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=white:s=640x480', '-vf', 'drawbox=x=220:y=140:w=200:h=200:color=red@1:t=fill', '-frames:v', '1', input]);
      expect(made.status).toBe(0);
      const result = await new AppleVisionEngine().cutOut(input, path.join(dir, 'out', 'square.png'));
      expect(result.instances).toBe(1);
      expect(result.width).toBe(200);
      expect(result.height).toBe(200);
      expect(result.box.x).toBeCloseTo(220 / 640, 2);
      expect(result.box.y).toBeCloseTo(140 / 480, 2);
    },
    120_000,
  );

  test.skipIf(!hasSwift)('fails with the reason when the input is not an image', async () => {
    const dir = await tempDir();
    await writeFile(path.join(dir, 'not.png'), 'text');
    await expect(new AppleVisionEngine().cutOut(path.join(dir, 'not.png'), path.join(dir, 'o.png'))).rejects.toThrow('cannot read');
  }, 120_000);
});

describe('StickersModule', () => {
  test('saves a cutout with the photo license and finds only approved stickers', async () => {
    const dir = await tempDir();
    const cutout = path.join(dir, 'cut.png');
    await writeFile(cutout, 'png');
    const { actions } = new StickersModule();
    const base = { cutoutPath: cutout, tags: ['slug'], licenseId: 'cc-by' as const, attribution: 'A. Person', catalogKey: 'wikimedia:1' };
    const saved = await actions.save.execute({
      libraryDir: dir,
      stickers: [
        { ...base, description: 'banana slug', approvedBy: 'human' },
        { ...base, description: 'unchecked slug', catalogKey: 'wikimedia:2' },
      ],
    });
    expect(saved[0]).toMatchObject({ kind: 'sticker', licenseId: 'cc-by', attribution: 'A. Person', source: 'provider' });
    expect((await actions.find.execute({ libraryDir: dir, tags: ['slug'] })).map((a) => a.description)).toEqual(['banana slug']);
    expect((await actions.find.execute({ libraryDir: dir, approvedOnly: false, catalogKey: 'wikimedia:2' })).map((a) => a.description)).toEqual(['unchecked slug']);
  });
});
