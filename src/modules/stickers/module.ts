import { Action, ActionKind, Module } from '@eeeron/core';
import { z } from 'zod';
import { ASSET_LICENSE_IDS, AssetLibrary } from '../assets/library';
import { createStickerEngine } from './engine';

const libraryDir = z.string().min(1).describe('Folder of the asset library.');

const SaveStickerSchema = z.object({
  cutoutPath: z.string().min(1).describe('The PNG that cut-out wrote.'),
  description: z.string().min(1).describe('What the sticker shows, for example "banana slug on a mushroom".'),
  tags: z.array(z.string()).min(1),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  licenseId: z.enum(ASSET_LICENSE_IDS).describe('The license of the photo it was cut out of.'),
  attribution: z.string().describe('The credit line of the photo it was cut out of.'),
  pageUrl: z.string().optional(),
  catalogKey: z.string().optional().describe('The media catalog key of the photo, "<provider>:<id>".'),
  approvedBy: z.literal('human').optional().describe('Set only when a person approved the cutout.'),
  runId: z.string().optional(),
});

export default class StickersModule extends Module {
  readonly id = 'stickers';
  readonly name = 'Stickers';
  readonly version = '1.0.0';
  readonly description =
    'Cuts the subject out of a photo as a PNG with a transparent background, and saves and finds stickers in the asset library with the license and credit of the photo.';

  readonly actions = {
    'cut-out': new Action({
      title: 'Cut out a sticker',
      kind: ActionKind.Write,
      description:
        'Cuts the subject out of a local photo and writes a PNG with transparency, cropped to the subject. Returns the PNG path, its size, where the subject was in the photo, and how many subjects the engine found. Without keepAll, only the largest subject is kept.',
      input: z.object({
        inputPath: z.string().min(1),
        outputPath: z.string().min(1).describe('Path of the PNG to write.'),
        keepAll: z.boolean().default(false),
        engine: z.enum(['apple-vision']).default('apple-vision'),
      }),
      available: () => createStickerEngine('apple-vision').available(),
      run: ({ inputPath, outputPath, keepAll, engine }) => createStickerEngine(engine).cutOut(inputPath, outputPath, { keepAll }),
    }),

    save: new Action({
      title: 'Save stickers',
      kind: ActionKind.Write,
      description: 'Copies each cutout PNG into the asset library as a sticker, with the license, credit and catalog key of its photo. Returns the saved assets.',
      input: z.object({ libraryDir, stickers: z.array(SaveStickerSchema).min(1) }),
      run: ({ libraryDir, stickers }) =>
        new AssetLibrary(libraryDir).save(stickers.map(({ cutoutPath, ...s }) => ({ ...s, kind: 'sticker' as const, sourcePath: cutoutPath, source: 'provider' as const }))),
    }),

    find: new Action({
      title: 'Find stickers',
      kind: ActionKind.Read,
      description: 'Returns saved stickers with the tags and words, best matches first. With approvedOnly, only stickers that a person approved.',
      input: z.object({
        libraryDir,
        tags: z.array(z.string()).default([]),
        text: z.string().default(''),
        catalogKey: z.string().optional().describe('Only stickers cut out of this photo.'),
        approvedOnly: z.boolean().default(true),
        limit: z.number().int().min(1).max(200).default(50),
      }),
      run: async ({ libraryDir, tags, text, catalogKey, approvedOnly, limit }) =>
        (await new AssetLibrary(libraryDir).find({ kinds: ['sticker'], tags, text, limit: 200 }))
          .filter((a) => !approvedOnly || a.approvedBy === 'human')
          .filter((a) => !catalogKey || a.catalogKey === catalogKey)
          .slice(0, limit),
    }),
  };
}
