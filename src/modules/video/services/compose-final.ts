import { writeFile } from 'fs/promises';
import path from 'path';
import { runFfmpeg, LOOP_INPUT_FOREVER } from './ffmpeg';

/* ------------------------------------------------------------------ */
/* Final video                                                         */
/* ------------------------------------------------------------------ */
/** Encoder settings for the published video. CRF 20 is visually lossless for most footage at a reasonable size. */
const FINAL_VIDEO_ENCODE_ARGS = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p'];
const FINAL_AUDIO_ENCODE_ARGS = ['-c:a', 'aac', '-b:a', '192k'];
/** Decimal places of the narration speed factor given to the atempo filter. */
const NARRATION_SPEED_DECIMALS = 3;
/**
 * Joins the shot clips, adds narration (sped up when it is too long), optional music and captions.
 * All paths are relative to `workDir`, because the subtitles filter cannot parse some absolute paths.
 */
export async function composeFinal(options: {
  workDir: string;
  shotFiles: string[];
  narrationFile: string;
  narrationSpeed: number;
  captionsFile?: string;
  musicPath?: string;
  musicVolume: number;
  durationSeconds: number;
  outFile: string;
}): Promise<string> {
  const { workDir, shotFiles, narrationFile, narrationSpeed, captionsFile, musicPath, musicVolume, durationSeconds, outFile } = options;

  await writeFile(path.join(workDir, 'shots.txt'), shotFiles.map((f) => `file '${f}'`).join('\n'));
  await runFfmpeg(['-f', 'concat', '-safe', '0', '-i', 'shots.txt', '-c', 'copy', 'joined.mp4'], workDir);

  const inputs = ['-i', 'joined.mp4', '-i', narrationFile];
  if (musicPath) inputs.push('-stream_loop', LOOP_INPUT_FOREVER, '-i', path.resolve(musicPath));

  const filters: string[] = [`[1:a]atempo=${narrationSpeed.toFixed(NARRATION_SPEED_DECIMALS)},apad[voice]`];
  if (musicPath) {
    filters.push(`[2:a]volume=${musicVolume}[music]`, `[voice][music]amix=inputs=2:duration=first:normalize=0[aout]`);
  } else {
    filters.push('[voice]anull[aout]');
  }
  filters.push(captionsFile ? `[0:v]subtitles=${captionsFile}[vout]` : '[0:v]null[vout]');

  await runFfmpeg(
    [
      ...inputs,
      '-filter_complex', filters.join(';'),
      '-map', '[vout]',
      '-map', '[aout]',
      '-t', String(durationSeconds),
      ...FINAL_VIDEO_ENCODE_ARGS,
      ...FINAL_AUDIO_ENCODE_ARGS,
      '-movflags', '+faststart',
      outFile,
    ],
    workDir
  );
  return path.join(workDir, outFile);
}
