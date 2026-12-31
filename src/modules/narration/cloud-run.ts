import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { type AccessTokenSource, CloudRunJob, gcloudAccessToken, newRunPrefix } from '../../services/google-cloud/cloud-run-job';
import { probeDuration, runFfmpeg } from '../video/services/ffmpeg';
import type { NarrationProvider } from './narration';
import type { CloudRunNarrationSettings } from './settings';

export { type AccessTokenSource, gcloudAccessToken } from '../../services/google-cloud/cloud-run-job';

export interface NarrationItem {
  /** 1 to 64 letters, digits, '_' or '-'. The job names the audio file after it. */
  id: string;
  text: string;
  outPath: string;
}

const ITEM_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Generates narration with VoxCPM2 in a Cloud Run GPU job, with a cloned voice whose reference clip never leaves Google Cloud. */
export class CloudRunNarration implements NarrationProvider {
  private readonly job: CloudRunJob;

  constructor(
    private readonly settings: CloudRunNarrationSettings,
    accessToken: AccessTokenSource = gcloudAccessToken,
    fetchImpl: typeof fetch = fetch,
  ) {
    this.job = new CloudRunJob({ ...settings, containerName: 'narrate', label: 'Narration' }, accessToken, fetchImpl);
  }

  async synthesize(text: string, outPath: string): Promise<number> {
    const [duration] = await this.synthesizeMany([{ id: 'narration', text, outPath }]);
    return duration;
  }

  /** Generates every item in one job execution and returns the length of each mp3 file in seconds, in item order. */
  async synthesizeMany(items: NarrationItem[]): Promise<number[]> {
    if (items.length === 0) return [];
    for (const item of items) {
      if (!ITEM_ID.test(item.id)) throw new Error(`Narration item id "${item.id}" must be 1 to 64 letters, digits, '_' or '-'.`);
    }
    if (new Set(items.map((item) => item.id)).size !== items.length) throw new Error('Narration item ids must be unique.');

    const s = this.settings;
    const prefix = newRunPrefix();
    const manifest = {
      voice: { referenceFile: s.voiceFile, transcript: s.voiceTranscript },
      options: { cfgValue: s.cfgValue ?? 2.0, inferenceTimesteps: s.inferenceTimesteps ?? 10 },
      items: items.map(({ id, text }) => ({ id, text })),
    };
    await this.job.upload(`${prefix}/manifest.json`, JSON.stringify(manifest), 'application/json');
    await this.job.run(prefix, Math.min(items.length, s.maxTasks ?? 3));

    const workDir = await mkdtemp(path.join(tmpdir(), 'narration-'));
    try {
      const durations: number[] = [];
      for (const item of items) {
        const wavPath = path.join(workDir, `${item.id}.wav`);
        await writeFile(wavPath, await this.job.download(`${prefix}/out/${item.id}.wav`));
        await runFfmpeg(['-y', '-i', wavPath, '-codec:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', item.outPath]);
        durations.push(await probeDuration(item.outPath));
      }
      return durations;
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  }
}
