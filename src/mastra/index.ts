import { Mastra } from '@mastra/core/mastra';
import { MastraStorageExporter, Observability, SensitiveDataFilter } from '@mastra/observability';
import { agents } from './agents';
import { reviewRoutes } from './review/review-routes';
import { produceShortWorkflow } from './workflows/produce-short';
import { audienceFeedbackWorkflow } from './workflows/feedback-loop/enabled';
import { topicDiscoveryWorkflow } from './workflows/topic-discovery';
import { storage } from './storage';
import { moduleTools } from './tools/module-tools';

export const mastra = new Mastra({
  bundler: {
    externals: ['@duckdb/node-bindings'],
    // These linked packages export TypeScript source, so the build must compile them and cannot install them from the registry.
    transpilePackages: ['@eeeron/core', '@eeeron/context-libsql'],
  },
  agents,
  workflows: { produceShortWorkflow, audienceFeedbackWorkflow, topicDiscoveryWorkflow },
  // One tool for each module action. Actions that declare `approval` pause an agent until a person approves.
  tools: moduleTools,
  // Review pages for runs, at /reviews on this server.
  server: { apiRoutes: reviewRoutes },
  storage,
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'science-shorts',
        exporters: [new MastraStorageExporter()],
        spanOutputProcessors: [new SensitiveDataFilter()],
      },
    },
  }),
});
