import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { TopicBacklog, type TopicInput } from '../store';

let dir: string;
let file: string;
let backlog: TopicBacklog;

const idea = (topic: string, extra: Partial<TopicInput> = {}): TopicInput => ({
  topic,
  angle: `${topic} angle`,
  reason: 'test',
  priority: 5,
  ...extra,
});

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'backlog-test-'));
  file = path.join(dir, 'backlog.json');
  backlog = new TopicBacklog(file);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('topic backlog', () => {
  test('add keeps both entries when two calls run at the same time', async () => {
    await Promise.all([backlog.add([idea('A')]), backlog.add([idea('B')])]);
    const topics = (await backlog.list()).map((e) => e.topic).sort();
    expect(topics).toEqual(['A', 'B']);
  });

  test('mark and add running together lose no change', async () => {
    await backlog.add([idea('A')]);
    await Promise.all([backlog.mark('A', 'used'), backlog.add([idea('B')])]);
    const entries = await backlog.list();
    expect(entries).toHaveLength(2);
    expect(entries.find((e) => e.topic === 'A')?.status).toBe('used');
    expect(entries.find((e) => e.topic === 'B')?.status).toBe('pending');
  });

  test('a failed call does not block the next call', async () => {
    await writeFile(file, 'not json');
    await expect(backlog.add([idea('A')])).rejects.toThrow();
    await writeFile(file, '[]');
    await backlog.add([idea('B')]);
    expect((await backlog.list()).map((e) => e.topic)).toEqual(['B']);
  });

  test('an old file without the new fields still parses', async () => {
    const old = [
      { topic: 'Old topic', angle: 'a', reason: 'r', priority: 4, addedAt: '2026-01-01T00:00:00.000Z', status: 'pending' },
    ];
    await writeFile(file, JSON.stringify(old));
    const entries = await backlog.list();
    expect(entries).toHaveLength(1);
    expect(entries[0]?.topic).toBe('Old topic');
    expect(entries[0]?.sources).toBeUndefined();
  });

  test('an idea whose source url is already in the backlog is dropped', async () => {
    const source = {
      title: 'First',
      url: 'https://a.example/x',
      kind: 'news' as const,
      evidence: 'news' as const,
      publishedAt: '2026-12-01',
    };
    await backlog.add([idea('First topic', { sources: [source] })]);
    const added = await backlog.add([idea('Second topic', { sources: [{ ...source, title: 'Again' }] })]);
    expect(added).toEqual([]);
    expect(await backlog.list()).toHaveLength(1);
  });

  test('an idea with a known topic is still dropped', async () => {
    await backlog.add([idea('Tardigrades')]);
    expect(await backlog.add([idea('tardigrades')])).toEqual([]);
  });

  test('extra fields are saved', async () => {
    await backlog.add([
      idea('With extras', {
        origin: 'discovery',
        sources: [
          {
            title: 'Paper',
            url: 'https://b.example/y',
            kind: 'paper',
            evidence: 'peer-reviewed',
            publishedAt: '2026-12-02',
          },
        ],
        visualProbe: { candidates: 7, queries: ['octopus heart'] },
      }),
    ]);
    const [saved] = JSON.parse(await readFile(file, 'utf8'));
    expect(saved.origin).toBe('discovery');
    expect(saved.sources[0].url).toBe('https://b.example/y');
    expect(saved.visualProbe).toEqual({ candidates: 7, queries: ['octopus heart'] });
  });
});
