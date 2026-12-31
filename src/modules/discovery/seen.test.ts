import { afterEach, describe, expect, it } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { SeenItems } from './seen';

const directories: string[] = [];

async function seenFile(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), 'seen-items-'));
  directories.push(directory);
  return path.join(directory, 'seen.json');
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe('SeenItems', () => {
  it('known returns only recorded ids', async () => {
    const seen = new SeenItems(await seenFile());
    await seen.record(['a', 'b']);
    expect(await seen.known(['a', 'c', 'b', 'd'])).toEqual(new Set(['a', 'b']));
    expect(await seen.count()).toBe(2);
  });

  it('known and count work when the file does not exist', async () => {
    const seen = new SeenItems(await seenFile());
    expect(await seen.known(['a'])).toEqual(new Set());
    expect(await seen.count()).toBe(0);
  });

  it('record removes entries older than 60 days', async () => {
    const filePath = await seenFile();
    const seen = new SeenItems(filePath);
    const day = 24 * 60 * 60 * 1000;
    const start = new Date('2026-01-01T00:00:00.000Z');
    await seen.record(['old'], start);
    await seen.record(['recent'], new Date(start.getTime() + 30 * day));
    await seen.record(['new'], new Date(start.getTime() + 61 * day));
    expect(await seen.known(['old', 'recent', 'new'])).toEqual(new Set(['recent', 'new']));
    const stored = JSON.parse(await readFile(filePath, 'utf8')) as { id: string; seenAt: string }[];
    expect(stored.map((entry) => entry.id).sort()).toEqual(['new', 'recent']);
  });

  it('recording an id again does not store it twice', async () => {
    const seen = new SeenItems(await seenFile());
    await seen.record(['a']);
    await seen.record(['a', 'b']);
    expect(await seen.count()).toBe(2);
  });

  it('two record calls at the same time keep every id', async () => {
    const seen = new SeenItems(await seenFile());
    await Promise.all([seen.record(['a', 'b']), seen.record(['c']), new SeenItems(seen.filePath).record(['d'])]);
    expect(await seen.known(['a', 'b', 'c', 'd'])).toEqual(new Set(['a', 'b', 'c', 'd']));
  });
});
