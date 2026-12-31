import { existsSync } from 'fs';
import { probeDuration, remoteInput, KEEP_ASPECT_RATIO_EVEN, runFfmpeg, PREVIEW_JPEG_QUALITY } from './ffmpeg';
import { USER_AGENT, MediaKind } from '../../providers/base';
import { mediaRequest } from '../../requests';
import { cachedDownload, isRemoteUrl } from './media-cache';

/* ------------------------------------------------------------------ */
/* Previews for review                                                 */
/* ------------------------------------------------------------------ */
const CONTACT_SHEET_DEFAULT_COLUMNS = 2;
const CONTACT_SHEET_DEFAULT_ROWS = 2;
/** Two columns of this width make a 768 pixel wide sheet, the same width as a single preview. */
const CONTACT_SHEET_DEFAULT_CELL_WIDTH = 384;
/** Seek times are rounded to centiseconds, which is finer than one frame at any common frame rate. */
const SEEK_TIME_DECIMALS = 2;
/** The longest side of a single preview in pixels. */
const PREVIEW_DEFAULT_MAX_SIDE = 768;
/** A video's single preview frame is taken at this time, because the first frame is often black or a fade-in. */
const PREVIEW_FRAME_TIME_SECONDS = '1';
/**
 * Writes one JPEG with frames taken at evenly spaced times of a video, in a grid that reads left to right, then top to bottom.
 * Each frame is read with its own HTTP seek, so the whole video is not downloaded.
 */
export async function extractContactSheet(
  url: string,
  outPath: string,
  options: { durationSeconds?: number; columns?: number; rows?: number; cellWidth?: number; } = {}
): Promise<void> {
  const { columns = CONTACT_SHEET_DEFAULT_COLUMNS, rows = CONTACT_SHEET_DEFAULT_ROWS, cellWidth = CONTACT_SHEET_DEFAULT_CELL_WIDTH } = options;
  const duration = options.durationSeconds && options.durationSeconds > 0 ? options.durationSeconds : await probeDuration(url, ['-user_agent', USER_AGENT]);
  if (!Number.isFinite(duration) || duration <= 0) throw new Error(`The video has no known duration: ${url}`);

  const frameCount = columns * rows;
  const frameIndexes = Array.from({ length: frameCount }, (_, i) => i);
  // Each frame is taken from the middle of its own equal part of the video, so the last frame is never past the end.
  const seekTime = (index: number) => ((duration * (index + 0.5)) / frameCount).toFixed(SEEK_TIME_DECIMALS);
  const inputs = frameIndexes.flatMap((i) => ['-ss', seekTime(i), ...remoteInput(url)]);

  // xstack places each cell at an offset written as a sum of cell sizes, such as "w0+w0" for the third column.
  const offset = (sizeName: 'w0' | 'h0', cellsBefore: number) => (cellsBefore === 0 ? '0' : Array(cellsBefore).fill(sizeName).join('+'));
  const layout = frameIndexes.map((i) => `${offset('w0', i % columns)}_${offset('h0', Math.floor(i / columns))}`).join('|');
  const cells = frameIndexes.map((i) => `[${i}:v]scale=${cellWidth}:${KEEP_ASPECT_RATIO_EVEN},setsar=1[cell${i}]`).join(';');
  const stack = `${frameIndexes.map((i) => `[cell${i}]`).join('')}xstack=inputs=${frameCount}:layout=${layout}`;
  await mediaRequest(() => runFfmpeg([...inputs, '-filter_complex', `${cells};${stack}`, '-frames:v', '1', '-q:v', PREVIEW_JPEG_QUALITY, outPath]));
}
/**
 * Writes a small JPEG of an image, or of one frame of a video, for a reviewer to look at.
 * ffmpeg reads only the part of a remote video that it needs for the frame.
 */
export async function extractPreview(url: string, kind: MediaKind, outPath: string, maxSide = PREVIEW_DEFAULT_MAX_SIDE): Promise<void> {
  const scale = `scale='if(gt(iw,ih),min(${maxSide},iw),${KEEP_ASPECT_RATIO_EVEN})':'if(gt(iw,ih),${KEEP_ASPECT_RATIO_EVEN},min(${maxSide},ih))'`;
  const output = ['-frames:v', '1', '-vf', scale, '-q:v', PREVIEW_JPEG_QUALITY, outPath];
  if (kind !== MediaKind.Video) {
    // The whole image is needed anyway, and the cached copy is used again when render-video picks this image.
    const inputPath = isRemoteUrl(url) ? await cachedDownload(url) : url;
    await runFfmpeg(['-i', inputPath, ...output]);
    return;
  }
  // A clip shorter than the preview time has no frame there: ffmpeg then fails or writes no file, so the first frame is used.
  const wroteFrame = await mediaRequest(() => runFfmpeg(['-ss', PREVIEW_FRAME_TIME_SECONDS, ...remoteInput(url), ...output])).then(
    () => existsSync(outPath),
    () => false
  );
  if (!wroteFrame) await mediaRequest(() => runFfmpeg([...remoteInput(url), ...output]));
}
