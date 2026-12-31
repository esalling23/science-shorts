/* ------------------------------------------------------------------ */
/* 7. Video generation and editing                                     */
/* ------------------------------------------------------------------ */
import { createStep } from '@mastra/core/workflows';
import { writeFile } from 'fs/promises';
import path from 'path';
import { frameSize } from '../../../../config/video-config';
import CaptionsModule from '../../../../modules/captions/module';
import VideoModule from '../../../../modules/video/module';
import { RenderSchema } from '../../../schemas';
import { ScoredSchema } from './6b-generate-music';
import { MediaKind } from '../../../../modules/providers/base';

const videoModule = new VideoModule();
const captionsModule = new CaptionsModule();

export const RenderedSchema = ScoredSchema.extend({ render: RenderSchema });
export const renderVideo = createStep({
  id: 'render-video',
  description: 'Downloads the chosen media and edits it into the final video with ffmpeg.',
  inputSchema: ScoredSchema,
  outputSchema: RenderedSchema,
  execute: async ({ inputData }) => {
    const { ctx, candidates, storyboard, narration, music } = inputData;
    const { config, workDir } = ctx;
    const size = frameSize(config);
    const byId = new Map(candidates.flatMap((c) => c.items).map((m) => [m.id, m]));

    const shotFiles: string[] = [];
    for (const [index, shot] of storyboard.shots.entries()) {
      const media = byId.get(shot.candidateId)!;
      const extension = media.kind === MediaKind.Video ? 'mp4' : (new URL(media.url).pathname.split('.').pop() ?? 'jpg');
      const sourcePath = path.join(workDir, 'media', `${media.id}.${extension}`);
      await videoModule.actions.download.execute({ url: media.url, outPath: sourcePath });
      const shotFile = `shot-${String(index).padStart(2, '0')}.mp4`;
      await videoModule.actions['render-shot'].execute({ inputPath: sourcePath, kind: media.kind, shot, size, fps: config.format.fps, outPath: path.join(workDir, shotFile) });
      shotFiles.push(shotFile);
    }

    let captionsFile: string | undefined;
    if (config.render.burnCaptions) {
      captionsFile = 'captions.ass';
      const captions = await captionsModule.actions.build.execute({ shots: storyboard.shots, size, fontSize: config.render.captionFontSize });
      await writeFile(path.join(workDir, captionsFile), captions);
    }

    const target = config.format.durationSeconds;
    const neededSpeed = narration.durationSeconds / target;
    if (neededSpeed > config.narration.maxSpeedUp) {
      throw new Error(
        `Narration is ${narration.durationSeconds.toFixed(1)}s; the video is ${target}s. ` +
        `That needs a ${neededSpeed.toFixed(2)}x speed-up, above maxSpeedUp ${config.narration.maxSpeedUp}. Shorten the script or lower wordsPerSecond.`
      );
    }

    const videoPath = await videoModule.actions['compose-final'].execute({
      workDir,
      shotFiles,
      narrationFile: path.basename(narration.audioPath),
      narrationSpeed: Math.max(1, neededSpeed),
      captionsFile,
      musicPath: music.selection?.path,
      musicVolume: config.render.musicVolume,
      durationSeconds: target,
      outFile: 'final.mp4',
    });
    return { ...inputData, render: { videoPath, durationSeconds: target } };
  },
});
