import { describe, expect, test } from 'bun:test';
import { defineVideoConfig, frameSize, mergeVideoConfig, wordBudget } from './video-config';

describe('video config', () => {
  test('an empty input returns every default', () => {
    const config = defineVideoConfig({});
    expect(config.format.durationSeconds).toBe(20);
    expect(config.content.niche).toBe('science and biology facts');
    expect(config.youtube.privacyStatus).toBe('private');
  });

  test('a partial section keeps the other defaults of that section', () => {
    const config = defineVideoConfig({ format: { durationSeconds: 30 } });
    expect(config.format.durationSeconds).toBe(30);
    expect(config.format.fps).toBe(30);
  });

  test('run overrides merge over a base config one section at a time', () => {
    const base = defineVideoConfig({ format: { durationSeconds: 25, fps: 24 } });
    const merged = mergeVideoConfig(base, { format: { durationSeconds: 15 } });
    expect(merged.format.durationSeconds).toBe(15);
    expect(merged.format.fps).toBe(24);
  });

  test('invalid values are rejected', () => {
    expect(() => defineVideoConfig({ format: { durationSeconds: 1 } })).toThrow();
  });

  test('frame size follows the aspect ratio', () => {
    expect(frameSize(defineVideoConfig({}))).toEqual({ width: 1080, height: 1920 });
    expect(frameSize(defineVideoConfig({ format: { aspectRatio: '16:9' } }))).toEqual({ width: 1920, height: 1080 });
  });

  test('word budget is duration times words per second', () => {
    expect(wordBudget(defineVideoConfig({}))).toBe(50);
  });

  test('music.provider cloud-run without music.cloudRun fails when the config is parsed', () => {
    expect(() => defineVideoConfig({ music: { provider: 'cloud-run' } })).toThrow(/music\.cloudRun/);
  });

  test('music.provider defaults to elevenlabs, and cloud-run settings parse', () => {
    expect(defineVideoConfig({}).music.provider).toBe('elevenlabs');
    const cloudRun = { project: 'proj', region: 'us-central1', job: 'music', jobsBucket: 'music-jobs-proj' };
    const config = defineVideoConfig({ music: { provider: 'cloud-run', cloudRun } });
    expect(config.music.provider).toBe('cloud-run');
    expect(config.music.cloudRun).toEqual(cloudRun);
  });

  test('discovery has the planned defaults', () => {
    const { discovery } = defineVideoConfig({});
    expect(discovery).toEqual({
      enabled: true,
      cron: '0 8 * * *',
      timezone: 'America/New_York',
      maxAgeDays: 14,
      shortlist: 8,
      maxNewTopics: 5,
      minVisualCandidates: 3,
      sources: [],
      seenPath: 'data/discovery-seen.json',
    });
  });

  test('a partial discovery override keeps the other discovery fields', () => {
    const base = defineVideoConfig({});
    const merged = mergeVideoConfig(base, { discovery: { shortlist: 3 } });
    expect(merged.discovery.shortlist).toBe(3);
    expect(merged.discovery.maxNewTopics).toBe(5);
    expect(merged.discovery.cron).toBe('0 8 * * *');
    expect(merged.discovery.seenPath).toBe('data/discovery-seen.json');
  });

  test('two discovery sources with the same id are rejected', () => {
    const sources = [
      { id: 'a', label: 'A', kind: 'rss' as const, url: 'https://example.com/a.xml' },
      { id: 'a', label: 'B', kind: 'arxiv' as const, query: 'cat:q-bio' },
    ];
    expect(() => defineVideoConfig({ discovery: { sources } })).toThrow();
  });

  test('discovery sources of each kind parse, and an rss source without a url is rejected', () => {
    const sources = [
      { id: 'r', label: 'R', kind: 'rss' as const, url: 'https://example.com/r.xml' },
      { id: 'x', label: 'X', kind: 'arxiv' as const, query: 'cat:q-bio' },
      { id: 'p', label: 'P', kind: 'pubmed' as const, query: 'biology' },
      { id: 'o', label: 'O', kind: 'openalex' as const, query: 'biology' },
    ];
    expect(defineVideoConfig({ discovery: { sources } }).discovery.sources).toHaveLength(4);
    const noUrl = { discovery: { sources: [{ id: 'r', label: 'R', kind: 'rss' }] } };
    expect(() => defineVideoConfig(noUrl as never)).toThrow();
  });
});
