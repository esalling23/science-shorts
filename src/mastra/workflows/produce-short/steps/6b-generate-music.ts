/* ------------------------------------------------------------------ */
/* 6b. Music                                                           */
/* ------------------------------------------------------------------ */
import { createStep } from '@mastra/core/workflows';
import path from 'path';
import type { z } from 'zod';
import type { VideoConfig } from '../../../../config/video-config';
import { mediaDataPath } from '../../../../config/paths';
import MusicModule from '../../../../modules/music/module';
import { MusicFeedbackSchema, MusicSchema } from '../../../schemas';
import type { MusicFeedback, MusicSample } from '../../../schemas';
import { NarratedSchema } from './6-generate-narration';

export const musicModule = new MusicModule();

export const ScoredSchema = NarratedSchema.extend({
  music: MusicSchema,
  musicFeedback: MusicFeedbackSchema.optional(),
});

type Narrated = z.infer<typeof NarratedSchema>;
type Scored = z.infer<typeof ScoredSchema>;

export function musicLibraryDir(config: VideoConfig): string {
  return config.music.libraryDir ? path.resolve(config.music.libraryDir) : mediaDataPath('music');
}

/** One brief per sample. Each prompt also names the topic, tone and length, and the reviewer's notes when there are any. */
export function sampleBriefs(pkg: Narrated, feedback?: MusicFeedback, samples: MusicSample[] = []) {
  const { config, topic } = pkg.ctx;
  const byId = new Map(samples.map((s) => [s.id, s]));
  const notes = [
    feedback?.notes ? `Reviewer notes on the earlier samples: ${feedback.notes}` : '',
    ...(feedback?.rejected ?? []).map((r) => `Avoid this earlier style (${byId.get(r.id)?.tags.join(', ') ?? r.id}): ${r.reason}`),
  ].filter(Boolean);
  return Array.from({ length: config.music.samples }, (_, i) => {
    const brief = config.music.briefs[i % config.music.briefs.length];
    // The notes come before the fixed description, because the cloud-run provider cuts the end of a prompt longer than 512 characters.
    const prompt = [
      `${brief.prompt}.`,
      ...notes,
      `Instrumental background music for a ${config.format.durationSeconds}-second science short video about "${topic}".`,
      `Mood: ${config.content.tone}. No vocals. It must stay in the background under a voice-over.`,
    ].join(' ');
    return { prompt, tags: brief.tags };
  });
}

/** Generates one round of samples. Each sample is billed, and a person approved the storyboard or asked for this round in the music review. */
export async function generateRound(pkg: Narrated, approvedBy: string, feedback?: MusicFeedback, previous: MusicSample[] = []) {
  const { config, workDir } = pkg.ctx;
  return musicModule.actions['generate-samples'].execute(
    {
      briefs: sampleBriefs(pkg, feedback, previous),
      lengthMs: Math.max(3000, config.format.durationSeconds * 1000),
      modelId: config.music.modelId,
      outDir: path.join(workDir, 'music'),
      firstIndex: previous.length,
      provider: config.music.provider,
      cloudRun: config.music.cloudRun,
    },
    { approval: { approvedBy } },
  );
}

export const generateMusic = createStep({
  id: 'generate-music',
  description: 'Generates several background music samples with the configured music provider. When music is turned off, it uses render.backgroundMusicPath instead.',
  inputSchema: NarratedSchema,
  outputSchema: ScoredSchema,
  execute: async ({ inputData }): Promise<Scored> => {
    const { config } = inputData.ctx;
    if (!config.music.enabled) {
      const file = config.render.backgroundMusicPath;
      const selection = file ? { source: 'file' as const, id: path.basename(file), path: path.resolve(file) } : null;
      return { ...inputData, music: { samples: [], roundSampleIds: [], selection, savedTrackIds: [] } };
    }
    // A person approved the script and the storyboard in the review just before narration.
    const samples = await generateRound(inputData, 'review:storyboard-review');
    const first = samples[0];
    return {
      ...inputData,
      music: {
        samples,
        roundSampleIds: samples.map((s) => s.id),
        selection: { source: 'sample', id: first.id, path: first.path },
        savedTrackIds: [],
      },
    };
  },
});

export const regenerateMusic = createStep({
  id: 'regenerate-music',
  description: 'Generates a new round of music samples from the review notes when the reviewer rejected the last round.',
  inputSchema: ScoredSchema,
  outputSchema: ScoredSchema,
  execute: async ({ inputData }): Promise<Scored> => {
    const { music, musicFeedback } = inputData;
    if (!musicFeedback) return inputData;
    const round = await generateRound(inputData, 'review:music-review', musicFeedback, music.samples);
    // The feedback is kept so that the loop runs the review again and the reviewer sees the notes this round answers.
    return {
      ...inputData,
      music: {
        ...music,
        samples: [...music.samples, ...round],
        roundSampleIds: round.map((s) => s.id),
        selection: { source: 'sample', id: round[0].id, path: round[0].path },
      },
    };
  },
});
