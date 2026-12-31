import { createStep } from '@mastra/core/workflows';
import { z } from 'zod';
import { PublishedLog, TopicBacklog, TopicIdeaSchema, type TopicIdea } from '../../../modules/store';
import YoutubeModule from '../../../modules/youtube/module';
import { videoConfig } from '../../../video.config';
import { topicDiscoveryWorkflow } from '../topic-discovery';

const youtubeModule = new YoutubeModule();

const SignalsSchema = z.object({
  videos: z.array(
    z.object({
      videoId: z.string(),
      title: z.string(),
      publishedAt: z.string(),
      views: z.number(),
      likes: z.number(),
      commentCount: z.number(),
      comments: z.array(z.object({ text: z.string(), likes: z.number() })),
    }),
  ),
  coveredTopics: z.array(z.string()),
});

// The type that getStepResultAsync infers for the videos is unknown, so the steps cast the result to this type.
type Signals = z.infer<typeof SignalsSchema>;

export const readChannelSignals = createStep({
  id: 'read-channel-signals',
  description: 'Reads statistics and top comments of the most recent uploads.',
  inputSchema: z.object({}),
  outputSchema: SignalsSchema,
  execute: async () => {
    const { feedback } = videoConfig;
    const videos = await youtubeModule.actions['recent-video-signals'].execute({
      maxVideos: feedback.recentVideos,
      maxComments: feedback.maxCommentsPerVideo,
    });
    const published = await new PublishedLog(feedback.publishedLogPath).list();
    const backlog = await new TopicBacklog(feedback.backlogPath).list();
    const coveredTopics = [...new Set([...published.map((p) => p.topic), ...backlog.filter((b) => b.status !== 'pending').map((b) => b.topic)])];
    return { videos, coveredTopics };
  },
});

export const suggestTopics = createStep({
  id: 'suggest-topics',
  description: 'Asks the topic strategist for new topics based on audience interest.',
  inputSchema: SignalsSchema,
  outputSchema: z.object({ ideas: z.array(TopicIdeaSchema) }),
  execute: async ({ inputData, mastra }) => {
    const { content, feedback } = videoConfig;
    const response = await mastra.getAgentById('topic-strategist-agent').generate(
      `Suggest ${feedback.topicSuggestions} new topics for a channel about ${content.niche}.
Audience: ${content.audience}.
Already covered:
${inputData.coveredTopics.map((t) => `- ${t}`).join('\n') || '- nothing yet'}
Recent videos with statistics and comments:
${JSON.stringify(inputData.videos, null, 2)}
If there are no videos or comments yet, suggest strong starter topics and say so in "reason".`,
      { structuredOutput: { schema: z.object({ ideas: z.array(TopicIdeaSchema) }) } },
    );
    return response.object;
  },
});

/** The part of a workflow that the discovery step uses, so that tests can pass a fake. */
export type DiscoveryRunner = {
  createRun(): Promise<{ start(args: { inputData: { seeds?: string[] } }): Promise<{ status: string }> }>;
};

/** Returns one "<topic>: <reason>" text per idea. */
export function seedsFromIdeas(ideas: TopicIdea[]): string[] {
  return ideas.map((idea) => `${idea.topic}: ${idea.reason}`);
}

/** True when at least one video has at least one comment. Without comments, the suggested topics are not based on the audience. */
export function hasAudienceComments(videos: Array<{ comments: unknown[] }>): boolean {
  return videos.some((video) => video.comments.length > 0);
}

/** Adds the ideas to the backlog and marks them with the origin. */
export function addIdeasWithOrigin(backlog: TopicBacklog, ideas: TopicIdea[], origin: 'audience' | 'starter') {
  return backlog.add(ideas.map((idea) => ({ ...idea, origin })));
}

/** Starts a topic-discovery run with seeds from the ideas. A failed run is logged, because the ideas are already saved. */
export async function startDiscoveryRun(options: { ideas: TopicIdea[]; enabled: boolean; hasComments: boolean; workflow: DiscoveryRunner }) {
  const seeds = seedsFromIdeas(options.ideas);
  if (!options.enabled || !options.hasComments || seeds.length === 0) return;
  try {
    const run = await options.workflow.createRun();
    const result = await run.start({ inputData: { seeds } });
    if (result.status !== 'success') console.warn(`The topic-discovery run ended with status "${result.status}".`);
  } catch (error) {
    console.warn('The topic-discovery run could not start:', error instanceof Error ? error.message : error);
  }
}

export const saveTopics = createStep({
  id: 'save-topics',
  description: 'Adds new topics to the backlog that produce-short reads from.',
  inputSchema: z.object({ ideas: z.array(TopicIdeaSchema) }),
  outputSchema: z.object({ added: z.array(TopicIdeaSchema), pendingCount: z.number() }),
  execute: async ({ inputData, getStepResultAsync }) => {
    const signals = (await getStepResultAsync(readChannelSignals)) as Signals | undefined;
    const origin = hasAudienceComments(signals?.videos ?? []) ? 'audience' : 'starter';
    const backlog = new TopicBacklog(videoConfig.feedback.backlogPath);
    const added = await addIdeasWithOrigin(backlog, inputData.ideas, origin);
    const pendingCount = (await backlog.list()).filter((e) => e.status === 'pending').length;
    return { added, pendingCount };
  },
});

// A run started from inside a step, not a nested workflow step: this step must return the output of save-topics, a nested step would return the output of topic-discovery.
export const startDiscovery = createStep({
  id: 'start-discovery',
  description: 'Starts topic-discovery with the topics that were suggested from the comments as seeds.',
  inputSchema: saveTopics.outputSchema,
  outputSchema: saveTopics.outputSchema,
  execute: async ({ inputData, getStepResultAsync }) => {
    const suggested = await getStepResultAsync(suggestTopics);
    const signals = (await getStepResultAsync(readChannelSignals)) as Signals | undefined;
    await startDiscoveryRun({
      ideas: suggested?.ideas ?? [],
      enabled: videoConfig.discovery.enabled,
      hasComments: hasAudienceComments(signals?.videos ?? []),
      workflow: topicDiscoveryWorkflow,
    });
    return inputData;
  },
});
