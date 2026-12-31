import { describe, expect, test } from 'bun:test';
import { CloudRunJob, newRunPrefix } from './cloud-run-job';
import { fakeCloud } from './fake-cloud';

const target = {
  project: 'proj',
  region: 'us-central1',
  job: 'music',
  jobsBucket: 'music-jobs-proj',
  containerName: 'music',
  label: 'Music',
  pollIntervalMs: 1,
};

describe('CloudRunJob', () => {
  test('run sends the prefix override and the task count, then polls until done', async () => {
    const cloud = fakeCloud({}, { name: 'exec-1', taskCount: 2, succeededCount: 2 });
    const execution = await new CloudRunJob(target, async () => 'token', cloud.fetchImpl).run('runs/x', 2);

    expect(execution).toEqual({ name: 'exec-1', taskCount: 2, succeededCount: 2 });
    expect(cloud.calls[0].url).toBe('https://run.googleapis.com/v2/projects/proj/locations/us-central1/jobs/music:run');
    expect(JSON.parse(cloud.calls[0].body ?? '')).toEqual({
      overrides: { containerOverrides: [{ name: 'music', env: [{ name: 'RUN_PREFIX', value: 'runs/x' }] }], taskCount: 2 },
    });
    expect(cloud.calls.filter((c) => c.url.includes('/operations/'))).toHaveLength(2);
    for (const call of cloud.calls) {
      expect(call.headers.get('Authorization')).toBe('Bearer token');
      expect(call.headers.get('x-goog-user-project')).toBe('proj');
    }
  });

  test('run throws with the label, the execution name and the log URL when a task fails', async () => {
    const cloud = fakeCloud({}, { name: 'exec-2', taskCount: 2, succeededCount: 1, failedCount: 1, logUri: 'https://logs' });
    await expect(new CloudRunJob(target, async () => 'token', cloud.fetchImpl).run('runs/x', 2)).rejects.toThrow(
      'Music job execution exec-2 did not succeed: 1 of 2 tasks succeeded. Logs: https://logs',
    );
  });

  test('upload and download use the jobs bucket', async () => {
    const cloud = fakeCloud({ a: Buffer.from('audio') }, {});
    const job = new CloudRunJob(target, async () => 'token', cloud.fetchImpl);
    await job.upload('runs/x/manifest.json', '{}', 'application/json');
    expect((await job.download('runs/x/out/a.flac')).toString()).toBe('audio');
    expect(cloud.calls[0].url).toBe('https://storage.googleapis.com/upload/storage/v1/b/music-jobs-proj/o?uploadType=media&name=runs%2Fx%2Fmanifest.json');
    expect(cloud.calls[1].url).toBe('https://storage.googleapis.com/storage/v1/b/music-jobs-proj/o/runs%2Fx%2Fout%2Fa.flac?alt=media');
  });

  test('newRunPrefix uses the date and a uuid', () => {
    expect(newRunPrefix(new Date('2026-12-24T10:00:00Z'))).toMatch(/^runs\/2026-12-24-[0-9a-f-]{36}$/);
  });
});
