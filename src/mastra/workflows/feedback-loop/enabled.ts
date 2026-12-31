import { createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { videoConfig } from '../../../video.config';
import { saveTopics, readChannelSignals, startDiscovery, suggestTopics } from './audience-feedback';

const { feedback: { enabled, cron, timezone } } = videoConfig;

export const audienceFeedbackWorkflow = createWorkflow({
  id: 'audience-feedback',
  description: 'Reads recent YouTube comments and statistics, then adds suggested topics to the backlog.',
  inputSchema: z.object({}),
  outputSchema: saveTopics.outputSchema,
  ...(enabled ? { schedule: { cron: cron, timezone: timezone, inputData: {} } } : {}),
})
  .then(readChannelSignals)
  .then(suggestTopics)
  .then(saveTopics)
  .then(startDiscovery)
  .commit();
