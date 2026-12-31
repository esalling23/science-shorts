/* ------------------------------------------------------------------ */
/* 0. Prepare: resolve config and topic, create the run folder         */
/* ------------------------------------------------------------------ */
import { createStep } from '@mastra/core/workflows';
import { mkdir } from 'fs/promises';
import path from 'path';
import { z } from 'zod';
import { mergeVideoConfig, type VideoConfigInput } from '../../../../config/video-config';
import { TopicBacklog } from '../../../../modules/store';
import { videoConfig } from '../../../../video.config';
import { RunContextSchema } from '../../../schemas';
import { reportNewINaturalistData } from '../../../../modules/providers/inaturalist/INaturalistProvider';

const PrepareRunSchema = z.object({
  topic: z.string().optional().describe('Leave empty to take the highest-priority topic from the backlog.'),
  config: z
    .record(z.string(), z.record(z.string(), z.unknown()))
    .optional()
    .describe('Per-run overrides of VideoConfig, for example { "format": { "durationSeconds": 30 } }.'),
});
const ContextEnvelopeSchema = z.object({ ctx: RunContextSchema });

export const prepareRun = createStep({
  id: 'prepare-run',
  description: 'Merges per-run config overrides over src/video.config.ts and picks the topic.',
  inputSchema: PrepareRunSchema,
  outputSchema: ContextEnvelopeSchema,
  execute: async ({ inputData, runId }) => {
    const config = mergeVideoConfig(videoConfig, inputData.config as VideoConfigInput | undefined);
    if (config.media.providers.includes('inaturalist')) await reportNewINaturalistData();
    let topic = inputData.topic?.trim();
    let leads: { title: string; url: string }[] | undefined;
    if (!topic) {
      const backlog = new TopicBacklog(config.feedback.backlogPath);
      const next = await backlog.next();
      if (!next) {
        throw new Error('No topic was given and the topic backlog is empty. Pass a topic or run the audience-feedback workflow.');
      }
      topic = `${next.topic}: ${next.angle}`;
      leads = next.sources?.map(({ title, url }) => ({ title, url }));
      await backlog.mark(next.topic, 'used');
    }
    const workDir = path.resolve(config.render.outputDir, runId);
    await mkdir(path.join(workDir, 'media'), { recursive: true });
    return { ctx: { config, topic, workDir, ...(leads?.length ? { leads } : {}) } };
  },
});
