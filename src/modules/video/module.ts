import { Action, Module } from '@eeeron/core';
import { z } from 'zod';
import { MediaCandidateSchema, ShotSchema } from '../../mastra/schemas';
import { MediaKind } from '../providers/base';
import { composeFinal } from './services/compose-final';
import { download, probeDuration } from './services/ffmpeg';
import { extractContactSheet, extractPreview } from './services/previews';
import { renderShot } from './services/render-shot';

const FrameSizeSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export default class VideoModule extends Module {
  readonly id = 'video';
  readonly name = 'Video';
  readonly version = '1.0.0';
  readonly description =
    'Edits videos with ffmpeg: downloads media, renders storyboard shots, joins them with narration, music and captions, and makes preview images.';

  readonly actions = {
    'probe-duration': new Action({
      title: 'Probe duration',
      kind: 'read',
      description: 'Returns the length in seconds of a local file or a URL, or NaN when the file has no length.',
      input: z.object({ filePathOrUrl: z.string().min(1) }),
      run: ({ filePathOrUrl }) => probeDuration(filePathOrUrl),
    }),
    download: new Action({
      title: 'Download',
      kind: 'write',
      description: 'Downloads a URL to a local file.',
      input: z.object({ url: z.url(), outPath: z.string().min(1) }),
      run: ({ url, outPath }) => download(url, outPath),
    }),
    'render-shot': new Action({
      title: 'Render shot',
      kind: 'write',
      description: 'Renders one storyboard shot to a silent H.264 clip with the exact frame size, frame rate and length.',
      input: z.object({
        inputPath: z.string().min(1).describe('Local path of the downloaded image or video.'),
        kind: MediaCandidateSchema.shape.kind,
        shot: ShotSchema,
        size: FrameSizeSchema,
        fps: z.number().positive(),
        outPath: z.string().min(1),
      }),
      run: (options) => renderShot(options),
    }),
    'compose-final': new Action({
      title: 'Compose final video',
      kind: 'write',
      description:
        'Joins the shot clips and adds narration (sped up when it is too long), optional music and captions. Returns the path of the final video.',
      input: z.object({
        workDir: z.string().min(1).describe('Folder that every other path is relative to.'),
        shotFiles: z.array(z.string()).min(1),
        narrationFile: z.string().min(1),
        narrationSpeed: z.number().positive(),
        captionsFile: z.string().optional(),
        musicPath: z.string().optional(),
        musicVolume: z.number().min(0),
        durationSeconds: z.number().positive(),
        outFile: z.string().min(1),
      }),
      run: (options) => composeFinal(options),
    }),
    'extract-preview': new Action({
      title: 'Extract preview',
      kind: 'write',
      description: 'Writes a small JPEG of an image, or of one frame of a video.',
      input: z.object({
        url: z.string().min(1),
        kind: z.enum(MediaKind),
        outPath: z.string().min(1),
        maxSide: z.number().int().positive().optional().describe('Longest side of the preview in pixels.'),
      }),
      run: ({ url, kind, outPath, maxSide }) => extractPreview(url, kind, outPath, maxSide),
    }),
    'extract-contact-sheet': new Action({
      title: 'Extract contact sheet',
      kind: 'write',
      description:
        'Writes one JPEG with frames taken at evenly spaced times of a video, in a grid that reads left to right, then top to bottom.',
      input: z.object({
        url: z.string().min(1),
        outPath: z.string().min(1),
        durationSeconds: z.number().optional().describe('Leave out, or pass 0, to read the length with ffprobe.'),
        columns: z.number().int().positive().optional(),
        rows: z.number().int().positive().optional(),
        cellWidth: z.number().int().positive().optional(),
      }),
      run: ({ url, outPath, ...options }) => extractContactSheet(url, outPath, options),
    }),
  };
}
