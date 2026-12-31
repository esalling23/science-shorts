import { videoConfig } from '../../../video.config';
import { topicScoutAgent, topicVerifierAgent } from '../../agents';
import { createTopicDiscoveryWorkflow } from './steps';

const { enabled, sources } = videoConfig.discovery;

if (enabled && sources.length === 0) {
  console.warn('Topic discovery is enabled, but discovery.sources is empty, so the topic-discovery schedule is not set.');
}

export const topicDiscoveryWorkflow = createTopicDiscoveryWorkflow(
  { config: videoConfig, scout: topicScoutAgent, verifier: topicVerifierAgent },
  { schedule: enabled && sources.length > 0 },
);
