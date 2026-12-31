import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Shot } from '../../mastra/schemas';
import { probeDuration } from '../video/services/ffmpeg';
import { renderShot } from '../video/services/render-shot';
import { buildCaptions } from '../captions/build-captions';
import { composeFinal } from '../video/services/compose-final';
import { TopicBacklog } from '../store';
import { MediaKind } from '../providers/base';

const shots: Shot[] = [
  { beatIndex: 0, candidateId: 'a', durationSeconds: 1.5, motion: 'zoom-in', caption: 'Octopuses have 3 hearts' },
  { beatIndex: 1, candidateId: 'b', durationSeconds: 1.5, motion: 'none', caption: 'Blue blood' },
];

describe('captions', () => {
  test('caption events follow the shot durations', () => {
    const ass = buildCaptions(shots, { width: 1080, height: 1920 }, 72);
    expect(ass).toContain('Dialogue: 0,0:00:00.00,0:00:01.50,Caption,,0,0,0,,Octopuses have 3 hearts');
    expect(ass).toContain('Dialogue: 0,0:00:01.50,0:00:03.00,Caption,,0,0,0,,Blue blood');
  });
});

describe('topic backlog', () => {
  test('adds only new topics and returns the highest pending priority', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'backlog-'));
    const backlog = new TopicBacklog(path.join(dir, 'backlog.json'));
    await backlog.add([
      { topic: 'Tardigrades', angle: 'survive space', reason: 'starter', priority: 5 },
      { topic: 'Octopus hearts', angle: 'three hearts', reason: 'starter', priority: 8 },
    ]);
    const added = await backlog.add([{ topic: 'tardigrades', angle: 'again', reason: 'dup', priority: 9 }]);
    expect(added).toHaveLength(0);
    expect((await backlog.next())?.topic).toBe('Octopus hearts');
    await backlog.mark('Octopus hearts', 'used');
    expect((await backlog.next())?.topic).toBe('Tardigrades');
  });
});

describe('ffmpeg render', () => {
  test('renders an image shot and a video shot and composes them with narration and captions', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'render-'));
    const ff = (args: string[]) => {
      const result = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { cwd: dir });
      if (result.status !== 0) throw new Error(result.stderr.toString());
    };
    ff(['-f', 'lavfi', '-i', 'testsrc2=size=1280x720', '-frames:v', '1', 'image.png']);
    ff(['-f', 'lavfi', '-i', 'testsrc=size=1920x1080:rate=25', '-t', '1', 'clip.mp4']);
    ff(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=3.3', 'voice.mp3']);

    const size = { width: 540, height: 960 };
    await renderShot({ inputPath: path.join(dir, 'image.png'), kind: MediaKind.Image, shot: shots[0]!, size, fps: 30, outPath: path.join(dir, 'shot-00.mp4') });
    await renderShot({ inputPath: path.join(dir, 'clip.mp4'), kind: MediaKind.Video, shot: shots[1]!, size, fps: 30, outPath: path.join(dir, 'shot-01.mp4') });
    await Bun.write(path.join(dir, 'captions.ass'), buildCaptions(shots, size, 48));

    const out = await composeFinal({
      workDir: dir,
      shotFiles: ['shot-00.mp4', 'shot-01.mp4'],
      narrationFile: 'voice.mp3',
      narrationSpeed: 1.1,
      captionsFile: 'captions.ass',
      musicVolume: 0.1,
      durationSeconds: 3,
      outFile: 'final.mp4',
    });
    const duration = await probeDuration(out);
    expect(duration).toBeGreaterThan(2.9);
    expect(duration).toBeLessThan(3.2);
  }, 60_000);
});
