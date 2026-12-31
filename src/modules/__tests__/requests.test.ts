import { describe, expect, test } from 'bun:test';
import { mediaRequest } from '../requests';

describe('mediaRequest', () => {
  test('runs at most 2 requests at the same time', async () => {
    let running = 0;
    let mostRunning = 0;
    const request = async () => {
      running++;
      mostRunning = Math.max(mostRunning, running);
      await new Promise((resolve) => setTimeout(resolve, 20));
      running--;
    };
    await Promise.all(Array.from({ length: 6 }, () => mediaRequest(request)));
    expect(mostRunning).toBe(2);
  });

  test('throws an error that is not HTTP 429 at once, without a retry', async () => {
    let calls = 0;
    const error = await mediaRequest(async () => {
      calls++;
      throw new Error('Download failed (404)');
    }).catch((e: unknown) => e);
    expect((error as Error).message).toContain('404');
    expect(calls).toBe(1);
  });
});
