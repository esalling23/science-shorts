import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fakeCloud } from '../../services/google-cloud/fake-cloud';
import { CloudRunMusic, fitCaption } from './cloud-run';
import type { CloudRunMusicSettings } from './settings';

const settings: CloudRunMusicSettings = { project: 'proj', region: 'us-central1', job: 'music', jobsBucket: 'music-jobs-proj', pollIntervalMs: 1 };

async function silentFlac(dir: string, seconds: number): Promise<Buffer> {
  const file = path.join(dir, `silence-${seconds}.flac`);
  const result = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(seconds), file]);
  if (result.status !== 0) throw new Error(result.stderr.toString());
  return readFile(file);
}

const briefs = [
  { prompt: 'calm piano', tags: ['Calm', 'piano'] },
  { prompt: 'fast drums', tags: ['fast'] },
  { prompt: 'soft strings', tags: ['strings'] },
];

function seeds(...values: number[]) {
  return () => values.shift() ?? 0;
}

function manifestOf(calls: { url: string; body?: string }[]) {
  return JSON.parse(calls.find((c) => c.url.includes('manifest.json'))?.body ?? '');
}

describe('CloudRunMusic', () => {
  test('generates one round in one execution and numbers samples after firstIndex', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'cloud-music-'));
    const flac = await silentFlac(dir, 2);
    const cloud = fakeCloud({ 'sample-03': flac, 'sample-04': flac, 'sample-05': flac }, { name: 'exec-1', taskCount: 3, succeededCount: 3 });
    const music = new CloudRunMusic(settings, async () => 'token', cloud.fetchImpl, seeds(11, 22, 33));

    const samples = await music.generateSamples(briefs, { lengthMs: 30000, modelId: 'ignored', outDir: dir, firstIndex: 2 });

    expect(manifestOf(cloud.calls)).toEqual({
      options: { durationSeconds: 30, inferenceSteps: 8, shift: 3 },
      items: [
        { id: 'sample-03', caption: 'calm piano', seed: 11 },
        { id: 'sample-04', caption: 'fast drums', seed: 22 },
        { id: 'sample-05', caption: 'soft strings', seed: 33 },
      ],
    });
    const run = cloud.calls.find((c) => c.url.endsWith(':run'));
    expect(JSON.parse(run?.body ?? '').overrides.taskCount).toBe(3);
    expect(JSON.parse(run?.body ?? '').overrides.containerOverrides[0].name).toBe('music');
    const downloads = cloud.calls.filter((c) => c.url.includes('alt=media')).map((c) => decodeURIComponent(new URL(c.url).pathname));
    expect(downloads.every((d) => /\/out\/sample-0[345]\.flac$/.test(d))).toBe(true);

    expect(samples.map((s) => [s.id, s.seed, s.modelId, s.tags, path.basename(s.path)])).toEqual([
      ['sample-03', 11, 'ace-step-1.5-turbo', ['calm', 'piano'], 'sample-03.mp3'],
      ['sample-04', 22, 'ace-step-1.5-turbo', ['fast'], 'sample-04.mp3'],
      ['sample-05', 33, 'ace-step-1.5-turbo', ['strings'], 'sample-05.mp3'],
    ]);
    expect(samples[0].durationSeconds).toBeCloseTo(2, 0);
  });

  test('clamps the duration into 10 to 600 seconds', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'cloud-music-'));
    const flac = await silentFlac(dir, 1);
    for (const [lengthMs, expected] of [
      [3000, 10],
      [900000, 600],
    ]) {
      const cloud = fakeCloud({ 'sample-01': flac }, { name: 'e', taskCount: 1, succeededCount: 1 });
      await new CloudRunMusic(settings, async () => 't', cloud.fetchImpl).generateSamples([briefs[0]], { lengthMs, modelId: 'x', outDir: dir });
      expect(manifestOf(cloud.calls).options.durationSeconds).toBe(expected);
    }
  });

  test('uses at most maxTasks tasks', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'cloud-music-'));
    const flac = await silentFlac(dir, 1);
    const cloud = fakeCloud({ 'sample-01': flac, 'sample-02': flac, 'sample-03': flac }, { name: 'e', taskCount: 2, succeededCount: 2 });
    await new CloudRunMusic({ ...settings, maxTasks: 2 }, async () => 't', cloud.fetchImpl).generateSamples(briefs, { lengthMs: 20000, modelId: 'x', outDir: dir });
    expect(JSON.parse(cloud.calls.find((c) => c.url.endsWith(':run'))?.body ?? '').overrides.taskCount).toBe(2);
  });

  test('throws with the log URL when a task fails, and returns no samples', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'cloud-music-'));
    const cloud = fakeCloud({}, { name: 'exec-9', taskCount: 1, succeededCount: 0, failedCount: 1, logUri: 'https://logs' });
    await expect(
      new CloudRunMusic(settings, async () => 't', cloud.fetchImpl).generateSamples([briefs[0]], { lengthMs: 20000, modelId: 'x', outDir: dir }),
    ).rejects.toThrow('Music job execution exec-9 did not succeed: 0 of 1 tasks succeeded. Logs: https://logs');
    expect(cloud.calls.some((c) => c.url.includes('alt=media'))).toBe(false);
  });
});

describe('fitCaption', () => {
  test('cuts a long prompt at a word boundary', () => {
    const long = Array.from({ length: 120 }, (_, i) => `word${i}`).join(' ');
    const fitted = fitCaption(long);
    expect(long.length).toBeGreaterThan(512);
    expect(fitted.length).toBeLessThanOrEqual(512);
    expect(long.startsWith(`${fitted} `)).toBe(true);
  });

  test('returns a short prompt unchanged', () => {
    const short = 'a'.repeat(100);
    expect(fitCaption(short)).toBe(short);
  });
});
