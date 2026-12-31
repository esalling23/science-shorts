import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { MusicLibrary } from './library';
import { ElevenLabsMusic, normalizeTags } from './music';

/** Writes a short silent mp3 with ffmpeg and returns its bytes. */
async function silentMp3(dir: string, seconds = 2): Promise<Buffer> {
  const file = path.join(dir, 'silence.mp3');
  const result = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(seconds), file]);
  if (result.status !== 0) throw new Error(result.stderr.toString());
  return readFile(file);
}

describe('normalizeTags', () => {
  test('lowercases, trims and removes duplicates and blanks', () => {
    expect(normalizeTags([' Ambient', 'ambient', '', 'Slow '])).toEqual(['ambient', 'slow']);
  });
});

describe('ElevenLabsMusic', () => {
  test('sends one instrumental request per brief and numbers samples after firstIndex', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'music-'));
    const audio = await silentMp3(dir);
    const bodies: Record<string, unknown>[] = [];
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return new Response(new Uint8Array(audio), { headers: { 'song-id': `song-${bodies.length}` } });
    }) as unknown as typeof fetch;

    const samples = await new ElevenLabsMusic('key', fakeFetch).generateSamples(
      [
        { prompt: 'calm piano', tags: ['Calm', 'piano'] },
        { prompt: 'fast drums', tags: ['fast'] },
      ],
      { lengthMs: 5000, modelId: 'music_v2_5', outDir: dir, firstIndex: 3 },
    );

    expect(bodies).toEqual([
      { prompt: 'calm piano', music_length_ms: 5000, model_id: 'music_v2_5', force_instrumental: true },
      { prompt: 'fast drums', music_length_ms: 5000, model_id: 'music_v2_5', force_instrumental: true },
    ]);
    expect(samples.map((s) => [s.id, s.songId, s.tags])).toEqual([
      ['sample-04', 'song-1', ['calm', 'piano']],
      ['sample-05', 'song-2', ['fast']],
    ]);
    expect(samples[0].durationSeconds).toBeCloseTo(2, 0);
  });

  test('throws with the response text when the request fails', async () => {
    const fakeFetch = (async () => new Response('bad prompt', { status: 422 })) as unknown as typeof fetch;
    const music = new ElevenLabsMusic('key', fakeFetch);
    await expect(music.generate({ prompt: 'x', lengthMs: 3000, modelId: 'music_v2_5', outPath: '/nowhere.mp3' })).rejects.toThrow('422 bad prompt');
  });
});

describe('MusicLibrary', () => {
  test('saves copies with tags to the index and finds them by tag', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'music-library-'));
    const source = path.join(dir, 'sample.mp3');
    await writeFile(source, 'audio');
    const library = new MusicLibrary(path.join(dir, 'library'));
    const base = { sourcePath: source, prompt: 'p', modelId: 'music_v2_5', durationSeconds: 20 };

    const saved = await library.save([
      { ...base, title: 'Calm Piano', tags: ['Calm', 'piano'] },
      { ...base, title: 'Calm Piano', tags: ['calm', 'strings'] },
      { ...base, title: 'Fast drums', tags: ['fast'] },
    ]);

    expect(saved.map((t) => t.id)).toEqual(['calm-piano', 'calm-piano-2', 'fast-drums']);
    expect(await readFile(saved[0].path, 'utf8')).toBe('audio');
    const index = JSON.parse(await readFile(path.join(dir, 'library', 'index.json'), 'utf8'));
    expect(index[0]).toMatchObject({ id: 'calm-piano', file: 'tracks/calm-piano.mp3', tags: ['calm', 'piano'] });

    expect((await library.find(['piano', 'calm'])).map((t) => t.id)).toEqual(['calm-piano', 'calm-piano-2']);
    expect((await library.find(['piano', 'calm'], true)).map((t) => t.id)).toEqual(['calm-piano']);
    expect((await library.find()).map((t) => t.id)).toEqual(['fast-drums', 'calm-piano-2', 'calm-piano']);
    expect((await library.get('fast-drums'))?.title).toBe('Fast drums');
  });
});

describe('MusicModule generate-samples', () => {
  test('with provider cloud-run and no cloudRun settings, it fails and names music.cloudRun', async () => {
    const { default: MusicModule } = await import('./module');
    const input = { briefs: [{ prompt: 'p', tags: [] }], lengthMs: 20000, modelId: 'music_v2_5', outDir: '/nowhere', provider: 'cloud-run' as const };
    // The action throws before it returns a promise, so the call is wrapped to turn the throw into a rejection.
    const call = async () => new MusicModule().actions['generate-samples'].execute(input, { approval: { approvedBy: 'test' } });
    await expect(call()).rejects.toThrow('music.cloudRun');
  });
});
