import { spawn } from 'node:child_process';
import { copyFile } from 'node:fs/promises';
import { USER_AGENT } from '../../providers/base';
import { mediaRequest } from '../../requests';
import { cachedDownload, isRemoteUrl } from './media-cache';


/* ------------------------------------------------------------------ */
/* Running ffmpeg and ffprobe                                          */
/* ------------------------------------------------------------------ */

/** Only the end of ffmpeg's error output goes into the thrown error, because the start repeats the build settings. */
const ERROR_OUTPUT_TAIL_CHARACTERS = 2000;

/** Arguments for every ffmpeg call: overwrite the output file without asking, and print only errors. */
const FFMPEG_DEFAULT_ARGS = ['-y', '-v', 'error'];
const FFPROBE_DEFAULT_ARGS = ['-v', 'error'];

/** With -stream_loop, this value repeats the input until the output has enough frames. */
export const LOOP_INPUT_FOREVER = '-1';

/** In a scale filter, this size keeps the aspect ratio and rounds to an even number, which H.264 requires. */
export const KEEP_ASPECT_RATIO_EVEN = '-2';

/** JPEG quality for previews on ffmpeg's scale from 2 (best) to 31 (worst). */
export const PREVIEW_JPEG_QUALITY = '4';

/** The first line that names the failure, such as an HTTP error, so a one-line log message still says why ffmpeg failed. */
function firstErrorLine(stderr: string): string {
  const lines = stderr.split('\n').map((line) => line.trim()).filter(Boolean);
  return lines.find((line) => /error|failed|invalid|denied|not found/i.test(line)) ?? lines[0] ?? '';
}

function run(command: string, args: string[], cwd?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(`${command} exited with code ${code}: ${firstErrorLine(stderr)}\n${stderr.slice(-ERROR_OUTPUT_TAIL_CHARACTERS)}`));
    });
  });
}

export function runFfmpeg(args: string[], cwd?: string): Promise<string> {
  return run('ffmpeg', [...FFMPEG_DEFAULT_ARGS, ...args], cwd);
}

function runFfprobe(args: string[]): Promise<string> {
  return run('ffprobe', [...FFPROBE_DEFAULT_ARGS, ...args]);
}

/** Arguments that make ffmpeg read a remote file with the same user agent as the media searches. */
export function remoteInput(url: string): string[] {
  return ['-user_agent', USER_AGENT, '-i', url];
}

/** Returns the length of a local file or a URL in seconds, or NaN when the file has no length. */
export async function probeDuration(filePathOrUrl: string, extraArgs: string[] = []): Promise<number> {
  const probe = () => runFfprobe([...extraArgs, '-show_entries', 'format=duration', '-of', 'csv=p=0', filePathOrUrl]);
  const out = isRemoteUrl(filePathOrUrl) ? await mediaRequest(probe) : await probe();
  return Number.parseFloat(out.trim());
}

/** Copies the file at `url` to `outPath`. The file is downloaded only when the media cache does not have it yet. */
export async function download(url: string, outPath: string): Promise<void> {
  await copyFile(await cachedDownload(url), outPath);
}


