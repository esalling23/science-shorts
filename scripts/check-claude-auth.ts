/**
 * Makes one small structured-output call with the media scout agent (Haiku) to check that
 * Claude authentication works in the mode selected by CLAUDE_AUTH.
 */
import { z } from 'zod';
import { claudeAuthMode } from '../src/mastra/agents/define-agent';
import { mediaScoutAgent } from '../src/mastra/agents';

console.log(`CLAUDE_AUTH mode: ${claudeAuthMode}`);
const response = await mediaScoutAgent.generate(
  'Write search queries for one beat. Beat 0 visual: "a tardigrade walking on moss".',
  {
    structuredOutput: {
      schema: z.object({ beats: z.array(z.object({ beatIndex: z.number().int(), queries: z.array(z.string()) })) }),
    },
  },
);
console.log(JSON.stringify(response.object, null, 2));
