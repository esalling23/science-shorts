/* ------------------------------------------------------------------ */
/* 8. Publish metadata and human review                                */
/* ------------------------------------------------------------------ */
import { createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { TopicBacklog } from '../../../../modules/store';
import { createReviewStep } from '../../../review/create-review-step';
import { ReviewedSchema, ScriptReviewSchema, ScriptSchema, SourceSchema } from '../../../schemas';
import type { Script } from '../../../schemas';
import { RenderedSchema } from './8-render-video';

/** The publish input plus what the reviewer needs to judge it. */
export const ReviewPackageSchema = ReviewedSchema.extend({
  script: ScriptSchema,
  scriptReview: ScriptReviewSchema.optional(),
  sources: z.array(SourceSchema),
  credits: z.array(z.string()),
});
type ReviewPackage = z.infer<typeof ReviewPackageSchema>;

const toHashtags = (script: Script) => script.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`));

function composeDescription(base: string, pkg: Pick<ReviewPackage, 'sources' | 'credits' | 'script'>): string {
  return [
    base,
    '',
    'Sources:',
    ...pkg.sources.map((s) => `${s.title}: ${s.url}`),
    '',
    'Media credits (photos and clips were cropped and edited):',
    ...pkg.credits,
    '',
    toHashtags(pkg.script).join(' '),
  ].join('\n');
}

export const buildPublishMetadata = createStep({
  id: 'build-publish-metadata',
  description: 'Builds the YouTube title, description, tags and media credits.',
  inputSchema: RenderedSchema,
  outputSchema: ReviewPackageSchema,
  execute: async ({ inputData }) => {
    const { ctx, script, research, scriptReview, candidates, storyboard, render } = inputData;
    const byId = new Map(candidates.flatMap((c) => c.items).map((m) => [m.id, m]));
    const credits = [...new Set(storyboard.shots.map((s) => byId.get(s.candidateId)!).map((m) => `${m.attribution} (${m.pageUrl})`))];
    const sources = research.sources;
    return {
      ctx,
      videoPath: render.videoPath,
      script,
      scriptReview,
      sources,
      credits,
      metadata: {
        title: script.title,
        description: composeDescription(script.description, { sources, credits, script }),
        tags: [...new Set([...ctx.config.youtube.defaultTags, ...script.hashtags.map((h) => h.replace(/^#/, ''))])],
      },
    };
  },
});

function toReviewMarkdown(pkg: ReviewPackage): string {
  return [
    `Video: ${pkg.videoPath}`,
    '',
    '## Narration',
    ...pkg.script.beats.map((beat, i) => `${i + 1}. ${beat.narration}  \n   Visual: ${beat.visual}`),
    '',
    '## Script review',
    pkg.scriptReview
      ? `Score ${pkg.scriptReview.score}/10, approved: ${pkg.scriptReview.approved}\n${pkg.scriptReview.blockingIssues.map((i) => `- BLOCKING: ${i}`).join('\n')}`
      : 'No review recorded.',
    '',
    '## Description',
    pkg.metadata.description,
    '',
    '## Sources',
    ...pkg.sources.map((s) => `- ${s.title}: ${s.url}`),
    '',
    '## Media credits',
    ...pkg.credits.map((c) => `- ${c}`),
  ].join('\n');
}

export const videoReview = createReviewStep({
  id: 'video-review',
  description: 'Sends the rendered video to a human reviewer and waits for approval.',
  schema: ReviewPackageSchema,
  editsSchema: z.object({
    title: z.string().max(100).describe('Replaces the generated title.'),
    description: z.string().describe('Replaces the generated description. Sources, credits and hashtags are still appended.'),
  }),
  present: (pkg) => ({
    dir: pkg.ctx.workDir,
    title: pkg.metadata.title,
    markdown: toReviewMarkdown(pkg),
    details: { videoPath: pkg.videoPath, metadata: pkg.metadata },
  }),
  applyEdits: (pkg, edits) => ({
    ...pkg,
    metadata: {
      ...pkg.metadata,
      title: edits.title ?? pkg.metadata.title,
      description: edits.description ? composeDescription(edits.description, pkg) : pkg.metadata.description,
    },
  }),
  onReject: async (pkg) => {
    await new TopicBacklog(pkg.ctx.config.feedback.backlogPath).mark(pkg.ctx.topic, 'rejected');
  },
});
