import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { frameSize, type VideoConfig } from '../../../../config/video-config';
import { MediaKind } from '../../../../modules/providers/base';
import { meltAvailable } from '../../../../modules/scenes/render';
import ScenesModule from '../../../../modules/scenes/module';
import type { SceneMedia } from '../../../../modules/scenes/resources';
import { type Scene, SceneSchema } from '../../../../modules/scenes/schema';
import VideoModule from '../../../../modules/video/module';
import { AGENT_FILES_DIR } from '../../../agents/define-agent';
import type { FoundMedia } from '../../../schemas';
import { assetsLibraryDir, downloadCandidate } from './files';

const scenesModule = new ScenesModule();
const videoModule = new VideoModule();
const SHEET_DIR = path.join(AGENT_FILES_DIR, 'scene-sheets');

/** Frames in a scene preview's contact sheet. The check agent prompt describes the grid with these numbers. */
export const SCENE_SHEET_COLUMNS = 3;
export const SCENE_SHEET_ROWS = 2;

export const CheckResultSchema = z.object({ name: z.string(), passed: z.boolean(), problems: z.array(z.string()) });

export const SceneItemSchema = z.object({
  sceneId: z.string(),
  scene: SceneSchema,
  mltPath: z.string().nullable().describe('The full-size Shotcut project of the scene.'),
  previewMltPath: z.string().nullable(),
  previewPath: z.string().nullable().describe('The rendered preview video. Null when melt is missing or the render failed.'),
  sheetPath: z.string().nullable().describe('Frames of the preview in one image, for the check agent and the review page.'),
  checks: z.array(CheckResultSchema),
  agentNotes: z.array(z.string()),
  /** Why the scene could not be built or rendered, when it could not. */
  problem: z.string().optional(),
});

export type SceneItem = z.infer<typeof SceneItemSchema>;

export interface BuildContext {
  config: VideoConfig;
  workDir: string;
  /** Every candidate of the run, by id. */
  media: ReadonlyMap<string, FoundMedia>;
  narration: { audioPath: string; durationSeconds: number };
  /** Where the scene starts in the video, in seconds. */
  startSeconds: number;
}

/** The candidate ids a scene names in its background and layers. */
export function candidateIdsOf(scene: Scene): string[] {
  const ids = [...(scene.background.type === 'media' ? [scene.background.candidateId] : []), ...scene.layers.flatMap((l) => (l.candidateId ? [l.candidateId] : []))];
  return [...new Set(ids)];
}

async function sceneMedia(scene: Scene, context: BuildContext): Promise<SceneMedia[]> {
  const result: SceneMedia[] = [];
  for (const id of candidateIdsOf(scene)) {
    const media = context.media.get(id);
    // An unknown id is left out, so that the checks report it as missing.
    if (!media) continue;
    result.push({
      id,
      path: await downloadCandidate(context.workDir, media),
      kind: media.kind === MediaKind.Video ? 'video' : 'image',
      width: media.width,
      height: media.height,
      licenseId: media.licenseId,
      attribution: media.attribution,
    });
  }
  return result;
}

/**
 * Runs the code checks on a scene, writes its MLT projects in <workDir>/scenes, and renders the preview with melt.
 * A failed build or render is recorded in `problem`, so that the reviewer still sees the scene and its checks.
 */
export async function buildScene(sceneId: string, scene: Scene, context: BuildContext): Promise<SceneItem> {
  const { config, workDir } = context;
  const libraryDir = assetsLibraryDir(config);
  const frame = { ...frameSize(config), fps: config.format.fps };
  const outDir = path.join(workDir, 'scenes');
  const item: SceneItem = { sceneId, scene, mltPath: null, previewMltPath: null, previewPath: null, sheetPath: null, checks: [], agentNotes: [] };
  try {
    await mkdir(outDir, { recursive: true });
    const media = await sceneMedia(scene, context);
    const { maxTextWords, maxMovingLayers, safeZone, textSafeZone } = config.scenes;
    item.checks = await scenesModule.actions.check.execute({ libraryDir, scene, media, frame, limits: { maxTextWords, maxMovingLayers, safeZone, textSafeZone } });
    // The final render speeds the narration up when it is longer than the video, so the preview starts it at the same point.
    const speed = Math.max(1, context.narration.durationSeconds / config.format.durationSeconds);
    const built = await scenesModule.actions.build.execute({
      libraryDir,
      scene,
      sceneId,
      media,
      frame,
      outDir,
      narration: { path: context.narration.audioPath, inSeconds: context.startSeconds * speed },
      previewShortSide: config.scenes.previewShortSide,
    });
    if (!built.mltPath) {
      item.problem = `The scene names ids that do not exist: ${built.missing.join(', ')}`;
      return item;
    }
    item.mltPath = built.mltPath;
    item.previewMltPath = built.previewMltPath;
    const melt = meltAvailable(config.scenes.meltPath);
    if (melt !== true) {
      item.problem = `No preview: ${melt}`;
      return item;
    }
    const { videoPath } = await scenesModule.actions.render.execute({
      mltFile: built.previewMltPath ?? built.mltPath,
      outFile: path.join(outDir, `${sceneId}.preview.mp4`),
      meltPath: config.scenes.meltPath,
    });
    item.previewPath = videoPath;
    item.sheetPath = await contactSheet(videoPath, scene.durationSeconds);
  } catch (error) {
    item.problem = `The scene could not be built: ${(error as Error).message.split('\n')[0]}`;
  }
  return item;
}

/** Writes the preview frames into the agent files folder, where the check agent may open them. */
async function contactSheet(videoPath: string, durationSeconds: number): Promise<string | null> {
  const hash = createHash('sha256').update(videoPath).digest('hex').slice(0, 24);
  const outPath = path.join(SHEET_DIR, `${hash}.jpg`);
  await mkdir(SHEET_DIR, { recursive: true });
  try {
    await videoModule.actions['extract-contact-sheet'].execute({ url: videoPath, outPath, durationSeconds, columns: SCENE_SHEET_COLUMNS, rows: SCENE_SHEET_ROWS });
    return outPath;
  } catch (error) {
    console.warn(`No contact sheet for ${videoPath}: ${(error as Error).message.split('\n')[0]}`);
    return null;
  }
}

/** Where each scene starts in the video, in seconds. */
export function sceneStarts(scenes: readonly Scene[]): number[] {
  let start = 0;
  return scenes.map((s) => {
    const at = start;
    start += s.durationSeconds;
    return at;
  });
}
