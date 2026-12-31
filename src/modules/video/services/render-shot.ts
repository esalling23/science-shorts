import type { Shot, MediaCandidate } from '../../../mastra/schemas';
import type { FrameSize } from '../../types';
import { runFfmpeg, LOOP_INPUT_FOREVER } from './ffmpeg';
import { MediaKind } from '../../providers/base';

/* ------------------------------------------------------------------ */
/* Rendering shots                                                     */
/* ------------------------------------------------------------------ */
/** How much a zoom shot zooms in or out over its length: 0.15 is 15 percent. */
const ZOOM_AMOUNT = 0.15;
/** A pan shot is zoomed in by this factor for its whole length, so the frame has room to move sideways. */
const PAN_ZOOM = 1.12;
/** A still image is scaled to this multiple of the frame size before zoom and pan, so the movement is smooth and not in whole-pixel steps. */
const STILL_IMAGE_OVERSCALE = 2;
/** Encoder settings for shot clips. The clips are joined and encoded again later, so speed matters more than size. */
const SHOT_ENCODE_ARGS = ['-an', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p'];
function zoompanFilter(motion: Shot['motion'], frames: number, size: FrameSize, fps: number): string {
  const lastFrame = Math.max(frames - 1, 1);
  const center = `x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
  const motions: Record<Shot['motion'], string> = {
    none: `z='1':${center}`,
    'zoom-in': `z='1+${ZOOM_AMOUNT}*on/${lastFrame}':${center}`,
    'zoom-out': `z='${1 + ZOOM_AMOUNT}-${ZOOM_AMOUNT}*on/${lastFrame}':${center}`,
    'pan-left': `z='${PAN_ZOOM}':x='(iw-iw/zoom)*(1-on/${lastFrame})':y='ih/2-(ih/zoom/2)'`,
    'pan-right': `z='${PAN_ZOOM}':x='(iw-iw/zoom)*on/${lastFrame}':y='ih/2-(ih/zoom/2)'`,
  };
  return `zoompan=${motions[motion]}:d=${frames}:s=${size.width}x${size.height}:fps=${fps}`;
}
/** Renders one storyboard shot to a silent H.264 clip with the exact frame size, rate and length. */
export async function renderShot(options: {
  inputPath: string;
  kind: MediaCandidate['kind'];
  shot: Shot;
  size: FrameSize;
  fps: number;
  outPath: string;
}): Promise<void> {
  const { inputPath, kind, shot, size, fps, outPath } = options;
  const { width, height } = size;
  const frames = Math.round(shot.durationSeconds * fps);
  const output = [...SHOT_ENCODE_ARGS, '-r', String(fps), outPath];

  if (kind === MediaKind.Video) {
    await runFfmpeg([
      '-stream_loop', LOOP_INPUT_FOREVER,
      '-i', inputPath,
      '-frames:v', String(frames),
      '-vf', `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=${fps},setsar=1`,
      ...output,
    ]);
    return;
  }

  const overscaledWidth = width * STILL_IMAGE_OVERSCALE;
  const overscaledHeight = height * STILL_IMAGE_OVERSCALE;
  await runFfmpeg([
    '-i', inputPath,
    '-frames:v', String(frames),
    '-vf',
    `scale=${overscaledWidth}:${overscaledHeight}:force_original_aspect_ratio=increase,crop=${overscaledWidth}:${overscaledHeight},${zoompanFilter(shot.motion, frames, size, fps)},setsar=1`,
    ...output,
  ]);
}
