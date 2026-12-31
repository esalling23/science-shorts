/* ------------------------------------------------------------------ */
/* 6c. Review Music                                                    */
/* ------------------------------------------------------------------ */
import { createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { MusicLibrary } from '../../../../modules/music/library';
import type { ResolvedMusicTrack } from '../../../../modules/music/library';
import { ChoiceRejectionSchema, createReviewStep } from '../../../review/create-review-step';
import type { ReviewContext } from '../../../review/create-review-step';
import type { MusicSample } from '../../../schemas';
import { ScoredSchema, musicLibraryDir, musicModule, regenerateMusic } from './6b-generate-music';

type Scored = z.infer<typeof ScoredSchema>;

/** The most saved tracks the review lists. */
const MAX_LIBRARY_TRACKS = 10;

const SaveRequestSchema = z.object({
  sampleId: z.string().describe('A sample id from any round of this run.'),
  title: z.string().optional().describe('Name of the saved track. Defaults to the sample tags and the topic.'),
  tags: z.array(z.string()).optional().describe('Extra tags. They are added to the tags of the sample brief.'),
});

const MusicEditsSchema = z.object({
  use: z.string().describe('The music for the video: a sample id, a saved track id, or "none".'),
  save: z.array(SaveRequestSchema).describe('Samples to save to the music library, with their tags.'),
  rejectedSamples: z.array(ChoiceRejectionSchema).describe('Samples the reviewer did not like. Used only when the reviewer asks for new samples.'),
});

function roundSamples(pkg: Scored): MusicSample[] {
  const ids = new Set(pkg.music.roundSampleIds);
  return pkg.music.samples.filter((s) => ids.has(s.id));
}

/** Saved tracks that share a tag with the briefs, best matches first, so that the reviewer can reuse one. */
async function relatedTracks(pkg: Scored): Promise<ResolvedMusicTrack[]> {
  const tags = pkg.ctx.config.music.briefs.flatMap((b) => b.tags);
  const tracks = await musicModule.actions['find-tracks'].execute({ libraryDir: musicLibraryDir(pkg.ctx.config), tags });
  return tracks.slice(0, MAX_LIBRARY_TRACKS);
}

function describeSample(s: MusicSample): string {
  return `\`${s.id}\` (${s.durationSeconds.toFixed(1)} s), tags: ${s.tags.join(', ') || 'none'}`;
}

async function toReviewMarkdown(pkg: Scored): Promise<string> {
  const { music, musicFeedback } = pkg;
  const tracks = await relatedTracks(pkg);
  const earlier = music.samples.filter((s) => !music.roundSampleIds.includes(s.id));
  return [
    `Topic: ${pkg.ctx.topic}`,
    `Script title: ${pkg.script.title}`,
    `Library: ${musicLibraryDir(pkg.ctx.config)}`,
    '',
    ...(musicFeedback
      ? [
          '## Notes this round answers',
          `- Notes: ${musicFeedback.notes ?? '(none)'}`,
          ...musicFeedback.rejected.map((r) => `- Rejected \`${r.id}\`: ${r.reason}`),
          '',
        ]
      : []),
    '## Samples in this round',
    'Play each sample on the review page. Every prompt is in `details.samples`.',
    ...roundSamples(pkg).map((s) => `- ${describeSample(s)}`),
    '',
    ...(earlier.length ? ['## Samples from earlier rounds', 'These can still be used or saved.', ...earlier.map((s) => `- ${describeSample(s)}`), ''] : []),
    '## Saved tracks with matching tags',
    ...(tracks.length
      ? tracks.map((t) => `- \`${t.id}\` "${t.title}" (${t.durationSeconds.toFixed(1)} s), tags: ${t.tags.join(', ')}`)
      : ['None yet.']),
    '',
    `## Choosing`,
    `The video uses \`${music.selection?.id ?? 'none'}\` now.`,
    'In the edit box, set `use` to a sample id, a saved track id, or `"none"`, and press Approve.',
    'To save samples to the library, add them to `save`, for example `[{ "sampleId": "sample-02", "tags": ["ocean"] }]`. A saved track has the tags of its brief plus your tags. Saving happens when you approve.',
    '',
    '## Asking for new samples',
    'Check Reject on the samples you do not like and give a reason, write notes, and press Reject. A new round is generated from your notes and reasons, and this review runs again. ElevenLabs bills every sample.',
  ].join('\n');
}

async function toReviewDetails(pkg: Scored): Promise<Record<string, unknown>> {
  return {
    selection: pkg.music.selection,
    samples: pkg.music.samples,
    savedTracks: await relatedTracks(pkg),
    previousFeedback: pkg.musicFeedback ?? null,
  };
}

async function resolveUse(pkg: Scored, use: string, library: MusicLibrary): Promise<Scored['music']['selection']> {
  if (use === 'none') return null;
  const sample = pkg.music.samples.find((s) => s.id === use);
  if (sample) return { source: 'sample', id: sample.id, path: sample.path };
  const track = await library.get(use);
  if (track) return { source: 'library', id: track.id, path: track.path };
  throw new Error(`"use" is "${use}", which is not a sample id of this run, a saved track id, or "none".`);
}

async function applyMusicEdits(pkg: Scored, edits: Partial<z.infer<typeof MusicEditsSchema>>, context: ReviewContext): Promise<Scored> {
  const libraryDir = musicLibraryDir(pkg.ctx.config);
  const library = new MusicLibrary(libraryDir);
  const selection = edits.use === undefined ? pkg.music.selection : await resolveUse(pkg, edits.use, library);
  const requests = edits.save ?? [];
  const byId = new Map(pkg.music.samples.map((s) => [s.id, s]));
  const unknown = requests.filter((r) => !byId.has(r.sampleId)).map((r) => r.sampleId);
  if (unknown.length) throw new Error(`"save" names sample ids that are not in this run: ${unknown.join(', ')}`);

  const saved = requests.length
    ? await musicModule.actions['save-tracks'].execute({
        libraryDir,
        tracks: requests.map((r) => {
          const { id: _id, path: sourcePath, tags, ...sample } = byId.get(r.sampleId)!;
          return {
            ...sample,
            sourcePath,
            title: r.title ?? `${tags.slice(0, 2).join(' ')} ${pkg.ctx.topic}`,
            tags: [...tags, ...(r.tags ?? [])],
            topic: pkg.ctx.topic,
            runId: context.runId,
          };
        }),
      })
    : [];
  return {
    ...pkg,
    music: { ...pkg.music, selection, savedTrackIds: [...pkg.music.savedTrackIds, ...saved.map((t) => t.id)] },
    musicFeedback: undefined,
  };
}

export const musicReview = createReviewStep({
  id: 'music-review',
  description: 'Lets a human play the music samples, choose the music for the video, and save samples to the library with tags.',
  schema: ScoredSchema,
  editsSchema: MusicEditsSchema,
  skip: (pkg) => !pkg.ctx.config.music.enabled,
  present: async (pkg) => ({
    dir: pkg.ctx.workDir,
    title: `Music: ${pkg.script.title}`,
    markdown: await toReviewMarkdown(pkg),
    details: await toReviewDetails(pkg),
    choices: {
      field: 'rejectedSamples',
      groups: [
        {
          key: 'round',
          title: 'Samples in this round',
          items: roundSamples(pkg).map((s) => ({ id: s.id, title: s.id, audioPath: s.path, note: s.tags.join(', ') })),
        },
      ],
    },
  }),
  currentEdits: (pkg) => ({ use: pkg.music.selection?.id ?? 'none', save: [] }),
  applyEdits: applyMusicEdits,
  reviseOnReject: (pkg, { notes, edits }) => {
    const rejected = (edits.rejectedSamples ?? []).map((r) => ({ id: r.id, reason: r.reason }));
    if (!notes && !rejected.length) throw new Error('Give notes or reject at least one sample with a reason, so that the new round can be different.');
    return { ...pkg, musicFeedback: { notes, rejected } };
  },
});

/** One review, then a new round of samples if the reviewer rejected. Repeat it until musicFeedback is empty. */
export const musicReviewCycle = createWorkflow({
  id: 'music-review-cycle',
  inputSchema: ScoredSchema,
  outputSchema: ScoredSchema,
})
  .then(musicReview)
  .then(regenerateMusic)
  .commit();
