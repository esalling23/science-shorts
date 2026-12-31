import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type AccessTokenSource, CloudRunJob, gcloudAccessToken, newRunPrefix } from '../../services/google-cloud/cloud-run-job';
import { probeDuration, runFfmpeg } from '../video/services/ffmpeg';
import { type MusicBrief, type MusicProvider, type MusicSample, normalizeTags, type SampleOptions, sampleId } from './music';
import type { CloudRunMusicSettings } from './settings';

export const ACE_STEP_MODEL_ID = 'ace-step-1.5-turbo';
export const MAX_CAPTION_LENGTH = 512;

// ACE-Step generates from 10 to 600 seconds of music.
const MIN_SECONDS = 10;
const MAX_SECONDS = 600;

/** ACE-Step refuses captions over 512 characters, so a longer prompt is cut at the last whole word that fits. */
export function fitCaption(prompt: string): string {
  if (prompt.length <= MAX_CAPTION_LENGTH) return prompt;
  const cut = prompt.slice(0, MAX_CAPTION_LENGTH + 1);
  const space = cut.lastIndexOf(' ');
  return (space > 0 ? cut.slice(0, space) : cut.slice(0, MAX_CAPTION_LENGTH)).trim();
}

/** Generates instrumental music with ACE-Step 1.5 in a Cloud Run GPU job. One round of samples is one job execution. */
export class CloudRunMusic implements MusicProvider {
  private readonly job: CloudRunJob;

  constructor(
    private readonly settings: CloudRunMusicSettings,
    accessToken: AccessTokenSource = gcloudAccessToken,
    fetchImpl: typeof fetch = fetch,
    private readonly randomSeed: () => number = () => Math.floor(Math.random() * 2 ** 31),
  ) {
    this.job = new CloudRunJob({ ...settings, containerName: 'music', label: 'Music' }, accessToken, fetchImpl);
  }

  /** `options.modelId` names an ElevenLabs model, so it is ignored here, and every sample records the ACE-Step model instead. */
  async generateSamples(briefs: MusicBrief[], options: SampleOptions): Promise<MusicSample[]> {
    if (briefs.length === 0) return [];
    const s = this.settings;
    const durationSeconds = Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Math.round(options.lengthMs / 1000)));
    const items = briefs.map((brief, i) => ({ id: sampleId(options.firstIndex ?? 0, i), caption: fitCaption(brief.prompt), seed: this.randomSeed() }));

    const prefix = newRunPrefix();
    const manifest = { options: { durationSeconds, inferenceSteps: s.inferenceSteps ?? 8, shift: s.shift ?? 3.0 }, items };
    await this.job.upload(`${prefix}/manifest.json`, JSON.stringify(manifest), 'application/json');
    await this.job.run(prefix, Math.min(items.length, s.maxTasks ?? 3));

    await mkdir(options.outDir, { recursive: true });
    const workDir = await mkdtemp(path.join(tmpdir(), 'music-'));
    try {
      const samples: MusicSample[] = [];
      for (const [i, item] of items.entries()) {
        const flacPath = path.join(workDir, `${item.id}.flac`);
        const outPath = path.join(options.outDir, `${item.id}.mp3`);
        await writeFile(flacPath, await this.job.download(`${prefix}/out/${item.id}.flac`));
        await runFfmpeg(['-y', '-i', flacPath, '-codec:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', outPath]);
        samples.push({
          id: item.id,
          path: outPath,
          prompt: briefs[i].prompt,
          tags: normalizeTags(briefs[i].tags),
          modelId: ACE_STEP_MODEL_ID,
          durationSeconds: await probeDuration(outPath),
          seed: item.seed,
        });
      }
      return samples;
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  }
}
