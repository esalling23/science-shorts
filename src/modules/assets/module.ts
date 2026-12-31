import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Action, ActionKind, Module } from '@eeeron/core';
import { z } from 'zod';
import { AssetLibrary, FindAssetsSchema, SaveAssetSchema } from './library';
import { BubbleSpecSchema, ClipartSpecSchema, drawBubble, drawClipart, type Shape } from './shapes';

const libraryDir = z.string().min(1).describe('Folder of the asset library. It contains index.json and one folder per kind.');
const outFile = z.string().min(1).describe('Path of the SVG file to write.');

async function writeShape(file: string, shape: Shape) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, shape.svg);
  return { path: path.resolve(file), width: shape.width, height: shape.height, textBox: shape.textBox };
}

export default class AssetsModule extends Module {
  readonly id = 'assets';
  readonly name = 'Assets';
  readonly version = '1.0.0';
  readonly description =
    'A library of reusable scene assets: stickers, clipart, emoji, bubbles, backgrounds and fonts, each with tags and a license. It also draws speech bubbles and simple clipart as SVG.';

  readonly actions = {
    find: new Action({
      title: 'Find assets',
      kind: ActionKind.Read,
      description: 'Returns saved assets of the kinds that have the tags and the words, best matches first. Each result has its id, file path, size, tags and license.',
      input: FindAssetsSchema.extend({ libraryDir }),
      run: ({ libraryDir, ...query }) => new AssetLibrary(libraryDir).find(query),
    }),

    get: new Action({
      title: 'Get an asset',
      kind: ActionKind.Read,
      description: 'Returns one saved asset by id, or null when the library does not have it.',
      input: z.object({ libraryDir, id: z.string().min(1) }),
      run: async ({ libraryDir, id }) => (await new AssetLibrary(libraryDir).get(id)) ?? null,
    }),

    'list-fonts': new Action({
      title: 'List fonts',
      kind: ActionKind.Read,
      description: 'Returns every font in the library with its asset id, family name and role: display, body, hand or comic.',
      input: z.object({ libraryDir }),
      run: async ({ libraryDir }) =>
        (await new AssetLibrary(libraryDir).find({ kinds: ['font'], limit: 200 })).map((a) => ({ id: a.id, family: a.font?.family, role: a.font?.role, tags: a.tags })),
    }),

    save: new Action({
      title: 'Save assets',
      kind: ActionKind.Write,
      description: 'Copies each file (or writes its text content) into the library, adds it to index.json with its tags and license, and returns the saved assets.',
      input: z.object({ libraryDir, assets: z.array(SaveAssetSchema).min(1) }),
      run: ({ libraryDir, assets }) => new AssetLibrary(libraryDir).save(assets),
    }),

    'draw-bubble': new Action({
      title: 'Draw a bubble',
      kind: ActionKind.Write,
      description:
        'Draws a speech, thought, shout or caption-box bubble as an SVG file, without text. Returns the file path, its size, and textBox: where the text fits, as fractions of the image.',
      input: BubbleSpecSchema.extend({ outFile }),
      run: ({ outFile, ...spec }) => writeShape(outFile, drawBubble(spec)),
    }),

    'draw-clipart': new Action({
      title: 'Draw clipart',
      kind: ActionKind.Write,
      description: 'Draws an arrow, a hand-drawn circle, an underline, a sparkle, a star or a burst as an SVG file, and returns the file path and its size.',
      input: ClipartSpecSchema.extend({ outFile }),
      run: ({ outFile, ...spec }) => writeShape(outFile, drawClipart(spec)),
    }),
  };
}
