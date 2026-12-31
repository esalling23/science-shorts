import { afterAll, describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { cachedDownload } from './media-cache';

let requests = 0;
const server = Bun.serve({
  port: 0,
  fetch: () => {
    requests++;
    return new Response('image bytes');
  },
});
afterAll(() => server.stop());

describe('cachedDownload', () => {
  test('downloads a URL once, also when two callers ask at the same time', async () => {
    const url = `http://localhost:${server.port}/${crypto.randomUUID()}.jpg`;
    const [first, second] = await Promise.all([cachedDownload(url), cachedDownload(url)]);
    const third = await cachedDownload(url);

    expect(first).toBe(second);
    expect(third).toBe(first);
    expect(first.endsWith('.jpg')).toBe(true);
    expect(await readFile(first, 'utf8')).toBe('image bytes');
    expect(requests).toBe(1);
  });
});
