import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

/** Runs melt and returns the end of its log. Stdin is closed, because melt waits for keyboard commands while stdin is open. */
function runMelt(meltPath: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(meltPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let log = '';
    child.stderr.on('data', (chunk: Buffer) => {
      log = (log + chunk.toString()).slice(-4000);
    });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(log.replace(/Current Frame:[^\n]*/g, '').trim().split('\n').slice(-8).join('\n')))));
  });
}

export interface RenderOptions {
  meltPath: string;
  mltFile: string;
  outFile: string;
}

export function meltAvailable(meltPath: string): true | string {
  return existsSync(meltPath) ? true : `melt was not found at ${meltPath}. Install Shotcut or set scenes.meltPath.`;
}

/**
 * Renders an MLT file at its own profile size to an H.264 mp4 with melt. Returns the absolute path of the video.
 * For a small preview, write the scene with a small frame instead: melt's consumer width and height cut off the image edges.
 */
export async function renderMlt({ meltPath, mltFile, outFile }: RenderOptions): Promise<string> {
  const reason = meltAvailable(meltPath);
  if (reason !== true) throw new Error(reason);
  await mkdir(path.dirname(outFile), { recursive: true });
  const args = [path.resolve(mltFile), '-consumer', `avformat:${path.resolve(outFile)}`, 'vcodec=libx264', 'preset=veryfast', 'crf=20', 'pix_fmt=yuv420p', 'real_time=-1', 'terminate_on_pause=1', 'progressive=1'];
  // Without an audio track, melt waits for audio forever after the last frame, so the video is written without audio.
  const hasAudio = (await readFile(mltFile, 'utf8')).includes('<property name="shotcut:audio">1</property>');
  args.push(...(hasAudio ? ['acodec=aac', 'ab=160k'] : ['an=1']));
  try {
    await runMelt(meltPath, args);
  } catch (error) {
    throw new Error(`melt failed for ${mltFile}: ${(error as Error).message}`);
  }
  if (!existsSync(outFile)) throw new Error(`melt finished but did not write ${outFile}.`);
  return path.resolve(outFile);
}
