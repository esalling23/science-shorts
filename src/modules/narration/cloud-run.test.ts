import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CloudRunNarration } from './cloud-run';
import type { CloudRunNarrationSettings } from './settings';

const settings: CloudRunNarrationSettings = {
  project: 'proj',
  region: 'us-central1',
  job: 'narration',
  jobsBucket: 'narration-jobs-proj',
  voiceFile: 'voice.wav',
  voiceTranscript: 'Hello, this is my voice.',
  maxTasks: 2,
  pollIntervalMs: 1,
};

async function silentWav(dir: string, seconds: number): Promise<Buffer> {
  const file = path.join(dir, `silence-${seconds}.wav`);
  const result = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(seconds), file]);
  if (result.status !== 0) throw new Error(result.stderr.toString());
  return readFile(file);
}

interface Call {
  method: string;
  url: string;
  headers: Headers;
  body?: string;
}

/** A fake Google Cloud: it stores uploads and answers the job run with an operation that finishes on the second poll. */
function fakeCloud(outputs: Record<string, Buffer>, execution: Record<string, unknown>) {
  const calls: Call[] = [];
  let polls = 0;
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    const call = { method: init.method ?? 'GET', url, headers: new Headers(init.headers), body: init.body as string | undefined };
    calls.push(call);
    if (url.startsWith('https://storage.googleapis.com/upload/')) return Response.json({});
    if (url.endsWith(':run')) return Response.json({ name: 'projects/proj/locations/us-central1/operations/op-1' });
    if (url.includes('/operations/')) {
      polls += 1;
      return Response.json(polls < 2 ? { name: 'op-1' } : { name: 'op-1', done: true, response: execution });
    }
    const object = decodeURIComponent(new URL(url).pathname.split('/o/')[1] ?? '');
    const id = path.basename(object, '.wav');
    if (outputs[id]) return new Response(new Uint8Array(outputs[id]));
    return new Response('not found', { status: 404 });
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}

describe('CloudRunNarration', () => {
  test('uploads a manifest, runs one execution, and converts each output to mp3', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'cloud-run-'));
    const cloud = fakeCloud(
      { intro: await silentWav(dir, 1), outro: await silentWav(dir, 2), extra: await silentWav(dir, 1) },
      { name: 'exec-1', taskCount: 2, succeededCount: 2 },
    );
    const narration = new CloudRunNarration(settings, async () => 'token-1', cloud.fetchImpl);

    const durations = await narration.synthesizeMany([
      { id: 'intro', text: 'First line.', outPath: path.join(dir, 'intro.mp3') },
      { id: 'outro', text: 'Second line.', outPath: path.join(dir, 'outro.mp3') },
      { id: 'extra', text: 'Third line.', outPath: path.join(dir, 'extra.mp3') },
    ]);

    expect(durations.map((d) => Math.round(d))).toEqual([1, 2, 1]);
    for (const call of cloud.calls) {
      expect(call.headers.get('Authorization')).toBe('Bearer token-1');
      expect(call.headers.get('x-goog-user-project')).toBe('proj');
    }

    const upload = cloud.calls[0];
    const manifestName = new URL(upload.url).searchParams.get('name') ?? '';
    expect(manifestName).toMatch(/^runs\/\d{4}-\d{2}-\d{2}-[0-9a-f-]{36}\/manifest\.json$/);
    expect(JSON.parse(upload.body ?? '')).toEqual({
      voice: { referenceFile: 'voice.wav', transcript: 'Hello, this is my voice.' },
      options: { cfgValue: 2, inferenceTimesteps: 10 },
      items: [
        { id: 'intro', text: 'First line.' },
        { id: 'outro', text: 'Second line.' },
        { id: 'extra', text: 'Third line.' },
      ],
    });

    const run = cloud.calls[1];
    expect(run.url).toBe('https://run.googleapis.com/v2/projects/proj/locations/us-central1/jobs/narration:run');
    // Three items with at most two tasks start two tasks.
    expect(JSON.parse(run.body ?? '')).toEqual({
      overrides: {
        containerOverrides: [{ name: 'narrate', env: [{ name: 'RUN_PREFIX', value: path.dirname(manifestName) }] }],
        taskCount: 2,
      },
    });
    expect(cloud.calls.filter((c) => c.url.includes('/operations/'))).toHaveLength(2);
  });

  test('reports an execution in which a task failed', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'cloud-run-'));
    const cloud = fakeCloud({}, { name: 'exec-2', taskCount: 1, succeededCount: 0, failedCount: 1, logUri: 'https://logs' });
    const narration = new CloudRunNarration(settings, async () => 'token', cloud.fetchImpl);

    await expect(narration.synthesize('Hello.', path.join(dir, 'narration.mp3'))).rejects.toThrow(
      'Narration job execution exec-2 did not succeed: 0 of 1 tasks succeeded. Logs: https://logs',
    );
  });

  test('refuses item ids that are not safe file names, before any request', async () => {
    const cloud = fakeCloud({}, {});
    const narration = new CloudRunNarration(settings, async () => 'token', cloud.fetchImpl);

    await expect(narration.synthesizeMany([{ id: '../voice', text: 'x', outPath: '/tmp/x.mp3' }])).rejects.toThrow('must be 1 to 64');
    expect(cloud.calls).toHaveLength(0);
  });
});
