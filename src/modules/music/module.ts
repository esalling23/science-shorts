import { Action, ActionKind, Module } from '@eeeron/core';
import { z } from 'zod';
import { MusicLibrary, SaveTrackSchema } from './library';
import { CloudRunMusic } from './cloud-run';
import { ElevenLabsMusic } from './music';
import { CloudRunMusicSettingsSchema } from './settings';

const libraryDir = z.string().min(1).describe('Folder of the music library. It contains index.json and tracks/.');

export default class MusicModule extends Module {
  readonly id = 'music';
  readonly name = 'Music';
  readonly version = '1.1.0';
  readonly description =
    'Generates instrumental background music with ElevenLabs (needs ELEVENLABS_API_KEY) or with ACE-Step 1.5 in a Cloud Run GPU job (needs gcloud application default credentials), and keeps a library of saved tracks with tags. Both providers are billed.';

  readonly actions = {
    'generate-samples': new Action({
      title: 'Generate music samples',
      kind: ActionKind.Write,
      description: 'Generates one instrumental mp3 sample per brief into the folder, and returns each sample with its path, length and tags.',
      input: z.object({
        briefs: z
          .array(z.object({ prompt: z.string().min(1), tags: z.array(z.string()) }))
          .min(1)
          .describe('One sample is generated for each brief.'),
        lengthMs: z.number().int().min(3000).max(600000),
        modelId: z.string().min(1).describe('ElevenLabs music model id, such as "music_v2_5". The cloud-run provider ignores it.'),
        outDir: z.string().min(1),
        firstIndex: z.number().int().min(0).default(0).describe('Sample ids are numbered from firstIndex + 1, so that later rounds do not replace earlier files.'),
        provider: z.enum(['elevenlabs', 'cloud-run']).default('elevenlabs'),
        cloudRun: CloudRunMusicSettingsSchema.optional().describe("Required when provider is 'cloud-run'."),
      }),
      approval: { reason: 'ElevenLabs bills each generated track by its length, and the Cloud Run provider bills GPU time.' },
      run: ({ briefs, lengthMs, modelId, outDir, firstIndex, provider, cloudRun }) => {
        if (provider === 'cloud-run') {
          if (!cloudRun) throw new Error("music.cloudRun is not set. The 'cloud-run' provider needs it.");
          return new CloudRunMusic(cloudRun).generateSamples(briefs, { lengthMs, modelId, outDir, firstIndex });
        }
        const key = process.env.ELEVENLABS_API_KEY;
        if (!key) throw new Error('ELEVENLABS_API_KEY is not set. Music generation needs it.');
        return new ElevenLabsMusic(key).generateSamples(briefs, { lengthMs, modelId, outDir, firstIndex });
      },
    }),

    'save-tracks': new Action({
      title: 'Save tracks to the library',
      kind: ActionKind.Write,
      description: 'Copies each mp3 file into the library, adds it to index.json with its tags, and returns the saved tracks.',
      input: z.object({ libraryDir, tracks: z.array(SaveTrackSchema).min(1) }),
      run: ({ libraryDir, tracks }) => new MusicLibrary(libraryDir).save(tracks),
    }),

    'find-tracks': new Action({
      title: 'Find saved tracks',
      kind: ActionKind.Read,
      description: 'Returns saved tracks that have the tags, best matches first. Without tags it returns every track, newest first.',
      input: z.object({
        libraryDir,
        tags: z.array(z.string()).default([]),
        matchAll: z.boolean().default(false).describe('When true, a track must have every tag. Otherwise one tag is enough.'),
      }),
      run: ({ libraryDir, tags, matchAll }) => new MusicLibrary(libraryDir).find(tags, matchAll),
    }),
  };
}
