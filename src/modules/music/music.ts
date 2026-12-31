import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { probeDuration } from '../video/services/ffmpeg';

/** What one sample is generated from. The tags describe the sample and are stored with it when it is saved. */
export interface MusicBrief {
  prompt: string;
  tags: string[];
}

export interface MusicSample {
  id: string;
  path: string;
  prompt: string;
  tags: string[];
  modelId: string;
  durationSeconds: number;
  /** The id ElevenLabs gives the song, when the response includes it. Later requests can refer to the song by this id. */
  songId?: string;
  /** The seed of a self-hosted model. The same seed, prompt and settings generate the same sample again. */
  seed?: number;
}

export interface SampleOptions {
  lengthMs: number;
  modelId: string;
  outDir: string;
  firstIndex?: number;
}

/** Generates one sample for each brief. */
export interface MusicProvider {
  generateSamples(briefs: MusicBrief[], options: SampleOptions): Promise<MusicSample[]>;
}

/** Sample ids start after `firstIndex`, so that samples of a later round do not replace earlier files. */
export function sampleId(firstIndex: number, i: number): string {
  return `sample-${String(firstIndex + i + 1).padStart(2, '0')}`;
}

export interface GenerateOptions {
  prompt: string;
  lengthMs: number;
  modelId: string;
  outPath: string;
}

export class ElevenLabsMusic implements MusicProvider {
  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  /** Writes one instrumental track to `outPath` as mp3 and returns its length and song id. */
  async generate({ prompt, lengthMs, modelId, outPath }: GenerateOptions): Promise<{ durationSeconds: number; songId?: string }> {
    const response = await this.fetchImpl('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
      method: 'POST',
      headers: { 'xi-api-key': this.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, music_length_ms: lengthMs, model_id: modelId, force_instrumental: true }),
    });
    if (!response.ok) throw new Error(`ElevenLabs music request failed: ${response.status} ${await response.text()}`);
    await mkdir(path.dirname(outPath), { recursive: true });
    await writeFile(outPath, Buffer.from(await response.arrayBuffer()));
    return { durationSeconds: await probeDuration(outPath), songId: response.headers.get('song-id') ?? undefined };
  }

  /**
   * Generates one sample per brief into `outDir`, one request at a time, because ElevenLabs limits how many requests run at the same time.
   */
  async generateSamples(briefs: MusicBrief[], options: SampleOptions): Promise<MusicSample[]> {
    const samples: MusicSample[] = [];
    for (const [i, brief] of briefs.entries()) {
      const id = sampleId(options.firstIndex ?? 0, i);
      const outPath = path.join(options.outDir, `${id}.mp3`);
      const result = await this.generate({ prompt: brief.prompt, lengthMs: options.lengthMs, modelId: options.modelId, outPath });
      samples.push({ id, path: outPath, prompt: brief.prompt, tags: normalizeTags(brief.tags), modelId: options.modelId, ...result });
    }
    return samples;
  }
}

/** Lowercase, trimmed and without duplicates, so that tag searches match regardless of how a tag was typed. */
export function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
}
