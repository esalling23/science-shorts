import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod';

const run = promisify(execFile);

export const CutoutResultSchema = z.object({
  path: z.string().describe('The PNG file with transparency, cropped to the subject.'),
  width: z.number().int(),
  height: z.number().int(),
  instances: z.number().int().describe('How many separate subjects the engine found.'),
  kept: z.array(z.number().int()).describe('Which subjects are in the PNG. Without keepAll, only the largest one.'),
  box: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }).describe('Where the cutout was in the source image, as fractions, with y from the top.'),
  sourceWidth: z.number().int(),
  sourceHeight: z.number().int(),
});

export type CutoutResult = z.infer<typeof CutoutResultSchema>;

export interface CutoutOptions {
  /** Keep every subject the engine finds. Otherwise only the largest subject is kept. */
  keepAll?: boolean;
}

/** One way to cut a subject out of an image. Each engine is one class, as the media providers are. */
export interface StickerEngine {
  readonly name: string;
  /** Returns the reason the engine cannot run on this machine, or true. */
  available(): true | string;
  cutOut(inputPath: string, outputPath: string, options?: CutoutOptions): Promise<CutoutResult>;
}

/**
 * Apple Vision's foreground mask (macOS 14 and later), through a small Swift program in this folder.
 * The program is compiled with swiftc on first use and cached by the hash of its source.
 */
export class AppleVisionEngine implements StickerEngine {
  readonly name = 'apple-vision';

  constructor(
    private readonly sourcePath = path.join(import.meta.dir, 'cutout.swift'),
    private readonly cacheDir = path.join(tmpdir(), 'science-shorts-cutout'),
  ) {}

  available(): true | string {
    if (process.platform !== 'darwin') return 'Apple Vision runs only on macOS.';
    return true;
  }

  async cutOut(inputPath: string, outputPath: string, options: CutoutOptions = {}): Promise<CutoutResult> {
    const reason = this.available();
    if (reason !== true) throw new Error(reason);
    const binary = await this.binary();
    await mkdir(path.dirname(outputPath), { recursive: true });
    const args = [path.resolve(inputPath), path.resolve(outputPath), ...(options.keepAll ? ['--all'] : [])];
    try {
      const { stdout } = await run(binary, args, { maxBuffer: 1024 * 1024 });
      return CutoutResultSchema.parse({ ...JSON.parse(stdout), path: path.resolve(outputPath) });
    } catch (error) {
      const stderr = (error as { stderr?: string }).stderr?.trim();
      throw new Error(`Cutout of ${inputPath} failed: ${stderr || (error as Error).message}`);
    }
  }

  private async binary(): Promise<string> {
    const source = await readFile(this.sourcePath);
    const hash = createHash('sha256').update(source).digest('hex').slice(0, 12);
    const binary = path.join(this.cacheDir, `cutout-${hash}`);
    if (existsSync(binary)) return binary;
    await mkdir(this.cacheDir, { recursive: true });
    await run('swiftc', ['-O', this.sourcePath, '-o', binary], { maxBuffer: 4 * 1024 * 1024 });
    return binary;
  }
}

export function createStickerEngine(name: 'apple-vision'): StickerEngine {
  switch (name) {
    case 'apple-vision':
      return new AppleVisionEngine();
  }
}
