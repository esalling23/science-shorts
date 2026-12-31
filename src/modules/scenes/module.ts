import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Action, ActionKind, Module } from '@eeeron/core';
import { z } from 'zod';
import { ASSET_LICENSE_IDS, AssetLibrary } from '../assets/library';
import { CheckLimitsSchema, checkScene } from './checks';
import { writeSceneMlt } from './mlt';
import { meltAvailable, renderMlt } from './render';
import { resolveSceneResources, SceneMediaSchema } from './resources';
import { SceneSchema } from './schema';

const DEFAULT_MELT = '/Applications/Shotcut.app/Contents/MacOS/melt';

const libraryDir = z.string().min(1).describe('Folder of the asset library.');
const FrameSchema = z.object({
  width: z.number().int().positive().default(1080),
  height: z.number().int().positive().default(1920),
  fps: z.number().int().positive().default(30),
});
const media = z.array(SceneMediaSchema).default([]).describe("The run's media that the scene names by candidateId, with local paths and sizes.");

export default class ScenesModule extends Module {
  readonly id = 'scenes';
  readonly name = 'Scenes';
  readonly version = '1.0.0';
  readonly description =
    'Builds an animated scene of stickers, text, emoji, clipart and bubbles over a background as an MLT project that Shotcut opens, checks it, and renders it with melt.';

  readonly actions = {
    build: new Action({
      title: 'Build a scene',
      kind: ActionKind.Write,
      description:
        'Writes the scene as <outDir>/<sceneId>.mlt, with one track per layer, and draws its bubbles in <outDir>/bubbles/<sceneId>. With previewShortSide, also writes <outDir>/<sceneId>.preview.mlt at that smaller size, which renders much faster. Returns the MLT paths, or the asset and candidate ids that do not exist. Paths in the files are relative, so the folder can be moved as a whole.',
      input: z.object({
        libraryDir,
        scene: SceneSchema,
        sceneId: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
        media,
        frame: FrameSchema.prefault({}),
        outDir: z.string().min(1),
        narration: z.object({ path: z.string().min(1), inSeconds: z.number().min(0) }).optional().describe('The narration audio and where this scene starts in it.'),
        previewShortSide: z.number().int().min(64).optional().describe('Pixels on the shorter edge of the preview project.'),
      }),
      run: async ({ libraryDir, scene, sceneId, media, frame, outDir, narration, previewShortSide }) => {
        const resources = await resolveSceneResources({ scene, library: new AssetLibrary(libraryDir), media, frame, bubbleDir: path.join(outDir, 'bubbles', sceneId) });
        if (resources.missing.length) return { mltPath: null, previewMltPath: null, missing: resources.missing };
        const mltPath = path.join(outDir, `${sceneId}.mlt`);
        await writeFile(mltPath, writeSceneMlt({ scene, sceneId, resources, outDir, narration }));
        let previewMltPath: string | null = null;
        if (previewShortSide) {
          previewMltPath = path.join(outDir, `${sceneId}.preview.mlt`);
          const previewResources = { ...resources, frame: scaledFrame(frame, previewShortSide) };
          await writeFile(previewMltPath, writeSceneMlt({ scene, sceneId, resources: previewResources, outDir, narration }));
        }
        return { mltPath, previewMltPath, missing: [] };
      },
    }),

    check: new Action({
      title: 'Check a scene',
      kind: ActionKind.Read,
      description:
        'Runs the code checks on a scene: assets exist, layer times, text length, fonts, licenses and sticker approval, the safe zone, and how many layers move at the same time. Returns one result per check with a sentence per problem.',
      input: z.object({
        libraryDir,
        scene: SceneSchema,
        media,
        frame: FrameSchema.prefault({}),
        limits: CheckLimitsSchema.partial({ allowedLicenses: true }).prefault({}),
      }),
      run: async ({ libraryDir, scene, media, frame, limits }) => {
        // The checks need bubble sizes, so bubbles are drawn into a temporary folder that is removed afterwards.
        const bubbleDir = await mkdtemp(path.join(tmpdir(), 'scene-check-'));
        try {
          const resources = await resolveSceneResources({ scene, library: new AssetLibrary(libraryDir), media, frame, bubbleDir });
          return checkScene(scene, resources, { ...limits, allowedLicenses: limits.allowedLicenses ?? [...ASSET_LICENSE_IDS] });
        } finally {
          await rm(bubbleDir, { recursive: true, force: true });
        }
      },
    }),

    render: new Action({
      title: 'Render a scene',
      kind: ActionKind.Write,
      description:
        'Renders an MLT file at its own size to an H.264 mp4 with melt. Render the .preview.mlt file that build writes for a fast preview. Returns the absolute path of the video.',
      input: z.object({
        mltFile: z.string().min(1),
        outFile: z.string().min(1),
        meltPath: z.string().default(DEFAULT_MELT),
      }),
      available: () => meltAvailable(DEFAULT_MELT),
      run: async ({ mltFile, outFile, meltPath }) => ({ videoPath: await renderMlt({ meltPath, mltFile, outFile }) }),
    }),
  };
}

/** The frame with this many pixels on its shorter edge. Sizes are even, because libx264 needs even sizes. */
export function scaledFrame(frame: { width: number; height: number; fps: number }, shortSide: number) {
  const scale = shortSide / Math.min(frame.width, frame.height);
  const even = (n: number) => Math.max(2, Math.round((n * scale) / 2) * 2);
  return { width: even(frame.width), height: even(frame.height), fps: frame.fps };
}
